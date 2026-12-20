import { loadConfig } from './config.js';
import { buildApp } from './app.js';

const config = loadConfig();
const app = await buildApp(config);

try {
  await app.listen({ port: config.port, host: config.host });
  console.log(`Mitti Mitra API listening on http://${config.host}:${config.port} (env=${config.nodeEnv}, mock=${config.mockProviders})`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
