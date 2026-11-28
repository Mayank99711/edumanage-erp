import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { root, run, runNpm } from './lib/commands.mjs';
import { mobileSettings } from '../backend/src/hosting/mobile-policy.js';
try {
  const config=mobileSettings(parse(readFileSync(resolve(root,'backend/.env.mobile'))));
  if(process.argv[2]!==`--confirm-db=${config.databaseName}`||process.argv.length!==3)throw new Error('Confirm the exact isolated database: --confirm-db='+config.databaseName);
  const password=process.env.ERP_FIXTURE_PASSWORD;
  if(!password||password.length<16||password.length>128)throw new Error('Set a separate ERP_FIXTURE_PASSWORD (16–128 characters) in this shell only.');
  const env={...process.env,DATABASE_URL:config.databaseUrl,NODE_ENV:'test',SMTP_ENABLED:'false',RAZORPAY_ENABLED:'false',FRONTEND_ORIGIN:config.origin,APP_PUBLIC_URL:config.origin};
  run(process.execPath,['backend/scripts/seed-specialized-hierarchy.js','--check-db',`--confirm-db=${config.databaseName}`],{env});
  runNpm(['run','db:deploy'],{env});
  run(process.execPath,['backend/scripts/seed-functional-hierarchy.js','--apply',`--confirm-db=${config.databaseName}`,'--publish-test-institutions','--repeat-check'],{env});
  run(process.execPath,['backend/scripts/seed-specialized-hierarchy.js','--apply',`--confirm-db=${config.databaseName}`,'--publish-test-institutions','--repeat-check'],{env});
  console.log('Synthetic mobile database prepared. Existing ERP database was not selected.');
}catch(e){console.error(e.message);process.exitCode=1;}
