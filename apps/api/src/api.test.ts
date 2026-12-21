import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';
import { buildApp } from './app.js';

describe('api security & honest provider-not-configured tests', () => {
  it('blocks MOCK_PROVIDERS=true when NODE_ENV=production', () => {
    expect(() =>
      loadConfig({ NODE_ENV: 'production', MOCK_PROVIDERS: 'true' })
    ).toThrow(/forbidden/);
  });

  it('exposes honest not_configured states on /api/status', async () => {
    const app = await buildApp(loadConfig({ NODE_ENV: 'test', MOCK_PROVIDERS: 'false' }));
    const res = await app.inject({ method: 'GET', url: '/api/status' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.mockProviders).toBe(false);
    const llm = body.providers.find((p: { name: string }) => p.name.includes('llm'));
    const mandi = body.providers.find((p: { name: string }) => p.name.includes('mandi'));
    const pest = body.providers.find((p: { name: string }) => p.name.includes('pest'));
    expect(llm.status).toBe('not_configured');
    expect(mandi.status).toBe('not_configured');
    expect(pest.status).toBe('not_configured');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    await app.close();
  });

  it('rejects invalid file upload by magic bytes', async () => {
    const app = await buildApp(loadConfig({ NODE_ENV: 'test' }));
    const boundary = '----MittiBoundary';
    const body = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="fake.jpg"',
      'Content-Type: image/jpeg',
      '',
      'not actually a jpeg file!',
      `--${boundary}--`,
      '',
    ].join('\r\n');

    const res = await app.inject({
      method: 'POST',
      url: '/api/soil/upload',
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: body,
    });
    expect(res.statusCode).toBe(415);
    await app.close();
  });

  it('returns honest unavailable response for pest analysis and mandi live prices', async () => {
    const app = await buildApp(loadConfig({ NODE_ENV: 'test' }));
    const pest = await app.inject({ method: 'POST', url: '/api/pest/analyze', payload: { imageCount: 3 } });
    expect(pest.json().status).toBe('not_configured');
    expect(pest.json().candidates).toHaveLength(0);

    const mandi = await app.inject({ method: 'GET', url: '/api/mandi?commodity=Wheat' });
    expect(mandi.json().live.status).toBe('not_configured');
    expect(mandi.json().msp.entries.length).toBeGreaterThan(0);
    await app.close();
  });

  it('rate limits OTP requests per phone number', async () => {
    const app = await buildApp(loadConfig({ NODE_ENV: 'test', SMS_PROVIDER: 'none' }));
    for (let i = 0; i < 3; i++) {
      const ok = await app.inject({
        method: 'POST',
        url: '/api/auth/otp/request',
        payload: { phone: '9876543210' },
      });
      expect(ok.statusCode).toBe(200);
    }
    const limited = await app.inject({
      method: 'POST',
      url: '/api/auth/otp/request',
      payload: { phone: '9876543210' },
    });
    expect(limited.statusCode).toBe(429);
    await app.close();
  });

  it('returns Baburao cited RAG fallback honestly when GEMINI_API_KEY missing', async () => {
    const app = await buildApp(loadConfig({ NODE_ENV: 'test' }));
    const res = await app.inject({
      method: 'POST',
      url: '/api/baburao/chat',
      payload: { message: 'How to collect a soil sample?', language: 'en' },
    });
    const body = res.json();
    expect(body.status).toBe('not_configured');
    expect(body.citations.length).toBeGreaterThan(0);
    expect(body.text).toContain('Soil Health Card');
    await app.close();
  });

  it('v3 endpoints expose honest satellite status and idempotent sync deduplication', async () => {
    const app = await buildApp(loadConfig({ NODE_ENV: 'test' }));
    const sat = await app.inject({ method: 'GET', url: '/api/v3/satellite?plotId=p1' });
    expect(sat.statusCode).toBe(200);
    expect(sat.json().status).toBe('not_configured');
    expect(sat.json().observation).toBeNull();

    const batch = {
      events: [
        { eventId: 'evt-12345678', entityType: 'ledger', entityId: 'l1', operation: 'create', clientUpdatedAt: new Date().toISOString() },
      ],
    };
    const sync1 = await app.inject({ method: 'POST', url: '/api/v3/sync', payload: batch });
    expect(sync1.json().results[0].status).toBe('accepted');
    const sync2 = await app.inject({ method: 'POST', url: '/api/v3/sync', payload: batch });
    expect(sync2.json().results[0].status).toBe('duplicate_ignored');
    await app.close();
  });
});
