import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildApp } from '../apps/api/dist/app.js';
import { loadConfig } from '../apps/api/dist/config.js';

let appPromise: ReturnType<typeof buildApp> | null = null;

async function getApp() {
  if (!appPromise) {
    appPromise = buildApp(loadConfig()).then(async (app) => {
      await app.ready();
      return app;
    });
  }
  return appPromise;
}

/**
 * Vercel Serverless Function entrypoint serving ALL /api/* and /api/v3/* routes
 * from the exact same Fastify 5 application used in local/Docker deployments.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getApp();
  app.server.emit('request', req, res);
}
