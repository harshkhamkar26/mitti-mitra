import path from 'node:path';

export interface AppConfig {
  nodeEnv: string;
  isProduction: boolean;
  port: number;
  host: string;
  corsOrigin: string;
  uploadDir: string;
  maxUploadBytes: number;
  mockProviders: boolean;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  otpPepper: string;
  openMeteoBaseUrl: string;
  weatherCacheTtlMs: number;
  geminiApiKey: string;
  geminiModel: string;
  llmDailyTokenCap: number;
  bhashiniUserId: string;
  bhashiniApiKey: string;
  bhashiniPipelineUrl: string;
  dataGovApiKey: string;
  agmarknetResourceId: string;
  smsProvider: string;
  smsApiKey: string;
  ocrProvider: string;
  ocrApiKey: string;
  pestInferenceUrl: string;
  pestInferenceApiKey: string;
  databaseUrl: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const nodeEnv = env.NODE_ENV ?? 'development';
  const isProduction = nodeEnv === 'production';
  const requestedMock = env.MOCK_PROVIDERS === 'true';

  if (isProduction && requestedMock) {
    throw new Error('SECURITY ERROR: MOCK_PROVIDERS=true is forbidden when NODE_ENV=production.');
  }

  return {
    nodeEnv,
    isProduction,
    port: Number(env.PORT ?? 4000),
    host: env.HOST ?? '127.0.0.1',
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
    uploadDir: path.resolve(env.UPLOAD_DIR ?? (env.VERCEL ? '/tmp/mitti-uploads' : './storage/uploads')),
    maxUploadBytes: Number(env.MAX_UPLOAD_BYTES ?? 8 * 1024 * 1024),
    mockProviders: !isProduction && requestedMock,
    jwtAccessSecret: env.JWT_ACCESS_SECRET ?? 'dev-only-access-secret-not-for-production',
    jwtRefreshSecret: env.JWT_REFRESH_SECRET ?? 'dev-only-refresh-secret-not-for-production',
    otpPepper: env.OTP_PEPPER ?? 'dev-only-otp-pepper',
    openMeteoBaseUrl: env.OPEN_METEO_BASE_URL ?? 'https://api.open-meteo.com/v1',
    weatherCacheTtlMs: Number(env.WEATHER_CACHE_TTL_MS ?? 30 * 60 * 1000),
    geminiApiKey: env.GEMINI_API_KEY ?? '',
    geminiModel: env.GEMINI_MODEL ?? 'gemini-2.5-flash',
    llmDailyTokenCap: Number(env.LLM_DAILY_TOKEN_CAP ?? 50000),
    bhashiniUserId: env.BHASHINI_USER_ID ?? '',
    bhashiniApiKey: env.BHASHINI_API_KEY ?? '',
    bhashiniPipelineUrl:
      env.BHASHINI_PIPELINE_URL ??
      'https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline',
    dataGovApiKey: env.DATA_GOV_API_KEY ?? '',
    agmarknetResourceId:
      env.AGMARKNET_RESOURCE_ID ?? '9ef84268-d588-465a-a308-a864a43d0070',
    smsProvider: env.SMS_PROVIDER ?? 'none',
    smsApiKey: env.SMS_API_KEY ?? '',
    ocrProvider: env.OCR_PROVIDER ?? 'none',
    ocrApiKey: env.OCR_API_KEY ?? '',
    pestInferenceUrl: env.PEST_INFERENCE_URL ?? '',
    pestInferenceApiKey: env.PEST_INFERENCE_API_KEY ?? '',
    databaseUrl: env.DATABASE_URL ?? '',
  };
}
