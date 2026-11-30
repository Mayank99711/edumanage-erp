import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'dotenv';
import { mobileSettings } from '../src/hosting/mobile-policy.js';
import { createLanHttpsServer } from '../src/hosting/lan-https.js';

async function main() {
  // Dedicated file only; no real backend .env or provider credentials loaded.
  const mobileFile = fileURLToPath(new URL('../.env.mobile', import.meta.url));
  const config = mobileSettings(parse(readFileSync(mobileFile)));
  process.env.DOTENV_CONFIG_PATH = mobileFile;
  Object.assign(process.env, { NODE_ENV: 'production', PORT: '4173', DATABASE_URL: config.databaseUrl,
    FRONTEND_ORIGIN: config.origin, APP_PUBLIC_URL: config.origin, SMTP_ENABLED: 'false',
    SMTP_HOST: '', SMTP_USER: '', SMTP_PASSWORD: '', SMTP_FROM: '', SMTP_SECURE: 'false',
    RAZORPAY_ENABLED: 'false', RAZORPAY_KEY_ID:'', RAZORPAY_KEY_SECRET:'', RAZORPAY_WEBHOOK_SECRET:'',
    RAZORPAY_TEST_INSTITUTE_ID:'', CLOUDINARY_URL:'', CLOUDINARY_CLOUD_NAME:'', CLOUDINARY_API_KEY:'', CLOUDINARY_API_SECRET:'',
    PUBLIC_ADMISSION_DOCUMENTS_ENABLED:'false', ADMISSION_SCANNER_PATH:'', LMS_STORAGE_PROVIDER:'local',
    LMS_STORAGE_DIR: fileURLToPath(new URL('../.private-learning-files/mobile-preview/', import.meta.url)) });
  const marker = JSON.parse(readFileSync(new URL('../../frontend/dist/.erp-mobile-build.json', import.meta.url), 'utf8'));
  if (marker.api !== '/api/v1' || marker.mode !== 'private-mobile-preview') throw new Error('Run npm run build:mobile before preview.');
  const { PrismaClient } = await import('@prisma/client');
  const db = new PrismaClient();
  try {
    const [actual] = await db.$queryRaw`SELECT current_database() AS name, current_schema() AS schema`;
    if (actual?.name !== config.databaseName || actual?.schema !== 'public') throw new Error('Preview database identity mismatch.');
    const { createApp } = await import('../src/app.js');
    const app = createApp({ db, origin: config.origin, webRoot: fileURLToPath(new URL('../../frontend/dist',import.meta.url)) });
    const server = config.mode === 'lan'
      ? createLanHttpsServer(app, config).listen(4173, config.host, () => console.log('Private LAN HTTPS preview: '+config.origin+' (only configured phone and laptop IP allowed)'))
      : app.listen(4173, '127.0.0.1', () => console.log('Private HTTPS preview upstream: http://127.0.0.1:4173; expected origin: '+config.origin));
    server.on('error', async () => { await db.$disconnect(); console.error('Preview listener failed.'); process.exitCode=1; });
    for (const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>server.close(async()=>{await db.$disconnect();process.exit(0);}));
  } catch (err) { await db.$disconnect(); throw err; }
}
main().catch(e=>{console.error('Preview stopped: '+String(e.message).replace(/postgres(?:ql)?:\/\/[^\s]+/gi,'[database URL redacted]'));process.exitCode=1;});
