import fs from 'node:fs';
import path from 'node:path';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import Fastify, { type FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  ALL_CROPS,
  computeFertilizerPlan,
  computeIrrigationAdvice,
  computeWeatherAlerts,
  recommendCrops,
  type CropSeason,
  type SoilTypeKey,
  type WaterNeed,
} from '@mitti-mitra/agri-core';
import type { AppConfig } from './config.js';
import {
  createLlmProvider,
  createMandiProvider,
  createOcrProvider,
  createOpenMeteoWeatherProvider,
  createPestInferenceProvider,
  createSmsProvider,
  createSpeechProvider,
  safeRandomId,
} from './providers/implementations.js';
import {
  cookieOptions,
  createRateLimiter,
  detectMagicMime,
  generateOtpCode,
  hashOtp,
  signToken,
  verifyToken,
  type OtpRecord,
} from './security.js';
import { registerV3Routes } from './v3-routes.js';

function loadRefJson<T>(relativePath: string): T | null {
  const candidates = [
    path.resolve(process.cwd(), relativePath),
    path.resolve(process.cwd(), '../../', relativePath),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
    }
  }
  return null;
}

export async function buildApp(config: AppConfig): Promise<FastifyInstance> {
  const app = Fastify({ logger: config.isProduction });

  await app.register(cors, {
    origin: config.corsOrigin.split(',').map((s) => s.trim()),
    credentials: true,
  });
  await app.register(cookie);
  await app.register(multipart, {
    limits: { fileSize: config.maxUploadBytes, files: 3 },
  });

  // Security headers on every response
  app.addHook('onSend', async (_req, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    reply.header('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
    return payload;
  });

  const weatherProvider = createOpenMeteoWeatherProvider(config);
  const llmProvider = createLlmProvider(config);
  const mandiProvider = createMandiProvider(config);
  const ocrProvider = createOcrProvider(config);
  const speechProvider = createSpeechProvider(config);
  const pestProvider = createPestInferenceProvider(config);
  const smsProvider = createSmsProvider(config);

  const otpStore = new Map<string, OtpRecord>();
  const otpPhoneLimiter = createRateLimiter(3, 10 * 60 * 1000);
  const otpIpLimiter = createRateLimiter(10, 10 * 60 * 1000);
  const chatIpLimiter = createRateLimiter(30, 60 * 1000);

  app.get('/api/health', async () => ({
    status: 'ok',
    service: 'mitti-mitra-api',
    timestamp: new Date().toISOString(),
    databaseMode: config.databaseUrl ? 'postgres_configured' : 'local_device_first',
    mockProviders: config.mockProviders,
  }));

  app.get('/api/status', async () => ({
    mockProviders: config.mockProviders,
    providers: [
      weatherProvider.health(),
      llmProvider.health(),
      mandiProvider.health(),
      ocrProvider.health(),
      speechProvider.health(),
      pestProvider.health(),
      smsProvider.health(),
    ],
  }));

  // --- Auth: Phone + OTP (passwordless) ---
  app.post('/api/auth/otp/request', async (req, reply) => {
    const schema = z.object({ phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number') });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Invalid phone number' });
    }
    const { phone } = parsed.data;
    if (!otpPhoneLimiter(phone) || !otpIpLimiter(req.ip)) {
      return reply.code(429).send({ error: 'Too many OTP requests. Please wait a few minutes.' });
    }

    const code = generateOtpCode();
    otpStore.set(phone, {
      hash: hashOtp(phone, code, config.otpPepper),
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
      used: false,
    });

    const smsRes = await smsProvider.sendOtp(phone, code);
    if (smsRes.status === 'not_configured') {
      return reply.code(503).send({ status: 'not_configured', message: smsRes.message });
    }

    return reply.send({
      status: 'sent',
      devMode: smsRes.status === 'dev_console',
      message: smsRes.message,
      expiresInSeconds: 300,
    });
  });

  app.post('/api/auth/otp/verify', async (req, reply) => {
    const schema = z.object({
      phone: z.string().regex(/^[6-9]\d{9}$/),
      code: z.string().regex(/^\d{6}$/),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Invalid phone number or 6-digit OTP code.' });
    }
    const { phone, code } = parsed.data;
    const rec = otpStore.get(phone);
    if (!rec || rec.used || rec.expiresAt < Date.now()) {
      return reply.code(401).send({ error: 'OTP expired or not requested. Please request a new OTP.' });
    }
    rec.attempts += 1;
    if (rec.attempts > 5) {
      rec.used = true;
      return reply.code(429).send({ error: 'Too many invalid attempts. Request a new OTP.' });
    }
    if (rec.hash !== hashOtp(phone, code, config.otpPepper)) {
      return reply.code(401).send({ error: 'Incorrect OTP code.' });
    }

    rec.used = true;
    const userId = `u_${hashOtp(phone, 'id', config.otpPepper).slice(0, 16)}`;
    const accessToken = signToken({ sub: userId, role: 'farmer' }, config.jwtAccessSecret, 900);
    const refreshToken = signToken({ sub: userId, typ: 'refresh' }, config.jwtRefreshSecret, 7 * 86400);

    reply.setCookie('mm_refresh', refreshToken, cookieOptions(config, 7 * 86400));
    return reply.send({
      accessToken,
      user: { id: userId, phoneMasked: `******${phone.slice(-4)}` },
    });
  });

  app.post('/api/auth/logout', async (_req, reply) => {
    reply.clearCookie('mm_refresh', { path: '/' });
    return reply.send({ ok: true });
  });

  app.get('/api/auth/session', async (req, reply) => {
    const token = req.cookies.mm_refresh;
    if (!token) return reply.send({ authenticated: false });
    const payload = verifyToken(token, config.jwtRefreshSecret);
    if (!payload || typeof payload.sub !== 'string') {
      return reply.send({ authenticated: false });
    }
    return reply.send({ authenticated: true, userId: payload.sub });
  });

  // --- Weather & FAO-56 Irrigation ---
  app.get('/api/weather', async (req, reply) => {
    const schema = z.object({
      lat: z.coerce.number().min(-90).max(90),
      lon: z.coerce.number().min(-180).max(180),
      cropId: z.string().optional(),
      soilType: z
        .enum(['sand', 'sandy_loam', 'loam', 'silt_loam', 'clay_loam', 'clay'])
        .optional(),
      dayAfterSowing: z.coerce.number().int().min(0).max(400).optional(),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Valid lat and lon coordinates are required.' });
    }

    const weather = await weatherProvider.getForecast(parsed.data.lat, parsed.data.lon);
    if (weather.status === 'error') {
      return reply.code(502).send(weather);
    }

    const alerts = computeWeatherAlerts(weather.daily);
    const crop = parsed.data.cropId
      ? ALL_CROPS.find((c) => c.id === parsed.data.cropId)
      : undefined;
    const irrigation =
      crop && parsed.data.soilType
        ? computeIrrigationAdvice({
            crop,
            soilType: parsed.data.soilType as SoilTypeKey,
            dayAfterSowing: parsed.data.dayAfterSowing ?? 30,
            forecast: weather.daily,
          })
        : null;

    return reply.send({ weather, alerts, irrigation });
  });

  // --- Soil Upload (magic bytes, size cap, stored outside web root) ---
  app.post('/api/soil/upload', async (req, reply) => {
    const part = await req.file();
    if (!part) {
      return reply.code(400).send({ error: 'Please attach a JPEG, PNG, or PDF soil report.' });
    }
    const buffer = await part.toBuffer();
    if (buffer.length > config.maxUploadBytes) {
      return reply.code(413).send({ error: 'File exceeds maximum allowed size.' });
    }
    const mime = detectMagicMime(buffer);
    if (!mime) {
      return reply.code(415).send({
        error: 'Unsupported file type. Only valid JPEG, PNG, or PDF files (checked by file header) are accepted.',
      });
    }

    fs.mkdirSync(config.uploadDir, { recursive: true });
    const ext = mime === 'application/pdf' ? '.pdf' : mime === 'image/png' ? '.png' : '.jpg';
    const fileId = `${safeRandomId(16)}${ext}`;
    const dest = path.join(config.uploadDir, fileId);
    fs.writeFileSync(dest, buffer);

    const ocr = await ocrProvider.extractSoilCard(buffer, mime);
    return reply.send({
      uploaded: true,
      fileId,
      detectedMime: mime,
      sizeBytes: buffer.length,
      virusScanStatus: 'hook_not_configured',
      ocr,
    });
  });

  // --- Crop Recommendation (deterministic agri-core) ---
  app.post('/api/crops/recommend', async (req, reply) => {
    const schema = z.object({
      season: z.enum(['kharif', 'rabi', 'zaid', 'annual']).optional(),
      month: z.number().int().min(1).max(12).optional(),
      soilPh: z.number().min(3).max(11).nullable().optional(),
      soilType: z
        .enum(['sand', 'sandy_loam', 'loam', 'silt_loam', 'clay_loam', 'clay'])
        .nullable()
        .optional(),
      avgTempC: z.number().min(-10).max(55).nullable().optional(),
      availableWater: z.enum(['low', 'medium', 'high']).nullable().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Invalid crop recommendation parameters.' });
    }
    return reply.send(
      recommendCrops({
        season: parsed.data.season as CropSeason | undefined,
        month: parsed.data.month,
        soilPh: parsed.data.soilPh,
        soilType: parsed.data.soilType as SoilTypeKey | null | undefined,
        avgTempC: parsed.data.avgTempC,
        availableWater: parsed.data.availableWater as WaterNeed | null | undefined,
      })
    );
  });

  // --- Fertilizer Plan (deterministic agri-core) ---
  app.post('/api/fertilizer/plan', async (req, reply) => {
    const schema = z.object({
      cropId: z.string().min(1),
      region: z.string().min(1),
      condition: z.enum(['irrigated', 'rainfed', 'general']).optional(),
      acres: z.number().positive().max(10000),
      sowingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid fertilizer plan input.' });
    return reply.send(computeFertilizerPlan(parsed.data));
  });

  // --- Mandi Prices & Official MSP ---
  app.get('/api/mandi', async (req, reply) => {
    const schema = z.object({
      commodity: z.string().min(1).default('Wheat'),
      state: z.string().optional(),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid mandi query.' });

    const live = await mandiProvider.getPrices(parsed.data.commodity, parsed.data.state);
    const msp = loadRefJson('reference-data/msp.json');
    return reply.send({ live, msp });
  });

  // --- Government Schemes ---
  app.get('/api/schemes', async () => {
    const schemes = loadRefJson('reference-data/schemes.json');
    return schemes ?? { schemes: [] };
  });

  // --- Baburao Chat (RAG + server-side LLM + honesty guards) ---
  app.post('/api/baburao/chat', async (req, reply) => {
    if (!chatIpLimiter(req.ip)) {
      return reply.code(429).send({ error: 'Too many messages. Please wait a moment.' });
    }
    const schema = z.object({
      message: z.string().min(1).max(1200),
      language: z.string().min(2).max(10).default('en'),
      contextSummary: z.string().max(1000).default(''),
      untrustedDocumentText: z.string().max(2500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Please enter a valid question.' });

    const res = await llmProvider.chat(parsed.data);
    return reply.send(res);
  });

  // --- Pest Triage (honest unavailable fallback) ---
  app.post('/api/pest/analyze', async (req, reply) => {
    const schema = z.object({
      imageCount: z.number().int().min(0).max(5).default(0),
      notes: z.string().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid pest triage request.' });
    const res = await pestProvider.analyzeImages(parsed.data.imageCount, parsed.data.notes);
    return reply.send(res);
  });

  // --- Speech Transcription (Bhashini adapter) ---
  app.post('/api/speech/transcribe', async (req, reply) => {
    const schema = z.object({
      audioBase64: z.string().max(2_000_000).default(''),
      language: z.string().default('mr'),
    });
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid speech request.' });
    const res = await speechProvider.transcribe(parsed.data.audioBase64, parsed.data.language);
    return reply.send(res);
  });

  registerV3Routes(app, config);

  return app;
}
