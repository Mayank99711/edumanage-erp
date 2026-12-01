import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { root, runNpm, run } from './lib/commands.mjs';
import { initialProfile, previewEnvironment, databaseName, verifyPreviewAuthentication, allSyntheticProfile } from './lib/razorpay-preview-policy.mjs';
import { configurationState, NATIVE_TEST_FIXTURES, enabledTestInstitutes } from '../backend/src/modules/fees/razorpay-policy.js';
import { verifyConnection } from '../backend/scripts/hierarchy/runner.js';

const path = resolve(root, 'backend/.env.razorpay');
async function verifyDatabase(env, seeded, allNative=false) {
  // Explicit datasource override; never consult the normal backend .env for this connection.
  const { PrismaClient } = await import('@prisma/client');
  const db = new PrismaClient({ datasourceUrl: env.DATABASE_URL });
  try {
    await verifyConnection(db, databaseName);
    if (seeded) {
      const enabled = allNative?Object.values(NATIVE_TEST_FIXTURES):enabledTestInstitutes(configurationState(env).configuration);
      for (const [slug,id] of Object.entries(NATIVE_TEST_FIXTURES)) {
        if (!enabled.includes(id)) continue;
        const fixture = await db.institute.findFirst({ where: { id, slug: 'erp-hierarchy-demo-'+slug, approved: true, published: true }, select: { id: true } });
        if (!fixture || !await db.feeCharge.count({ where: { instituteId: id } })) throw new Error('Synthetic fixture fees are not prepared: '+slug);
      }
    }
  } catch { throw new Error(seeded ? 'Isolated database or fixtures not ready. Complete razorpay:prepare first.' : 'Cannot connect to the isolated database. Create it in pgAdmin and verify the local role/password.'); }
  finally { await db.$disconnect(); }
}
async function main() {
  const [mode, confirmation, ...extra] = process.argv.slice(2);
  if (!['init','prepare','seed-specialized','check','dev','qa-dev','enable-all'].includes(mode) || extra.length || (['prepare','seed-specialized'].includes(mode) ? confirmation !== '--confirm-db=' + databaseName : confirmation !== undefined)) throw new Error('Use razorpay:init, razorpay:prepare or razorpay:seed:specialized with exact database confirmation, razorpay:check, razorpay:dev, razorpay:enable-all or qa:dev.');
  if (mode === 'init') {
    if (existsSync(path)) { console.log('Local Razorpay profile already exists; preserved.'); return; }
    const source = parse(readFileSync(resolve(root, 'backend/.env')));
    writeFileSync(path, initialProfile(source.DATABASE_URL), { flag: 'wx', mode: 0o600 });
    console.log('Created backend/.env.razorpay. Create the empty database ' + databaseName + ', then enter TEST keys and confirm synthetic-only data locally.');
    return;
  }
  if (!existsSync(path)) throw new Error('Run npm run razorpay:init first.');
  if(mode==='enable-all'){
    const updated=allSyntheticProfile(readFileSync(path,'utf8'),parse);
    writeFileSync(path,updated,{encoding:'utf8',mode:0o600});
    console.log('All eligible synthetic fee tenants enabled in the dedicated QA profile. Run razorpay:check to verify credentials and database.');
    return;
  }
  const env = previewEnvironment(parse(readFileSync(path)), process.env,{paymentRequired:!['qa-dev','seed-specialized'].includes(mode)});
  env.DOTENV_CONFIG_PATH = path;
  if (mode === 'prepare') {
    const password = process.env.ERP_FIXTURE_PASSWORD;
    if (!password || password.length < 16 || password.length > 128) throw new Error('Set a test-only ERP_FIXTURE_PASSWORD (16-128 characters) for this preparation.');
    await verifyDatabase(env, false);
    runNpm(['run', 'db:deploy'], { env });
    run(process.execPath, ['backend/scripts/seed-functional-hierarchy.js', '--apply', '--confirm-db=' + databaseName, '--publish-test-institutions'], { env });
    await verifyDatabase(env, true);
    console.log('Razorpay preview prepared; normal ERP database was not selected.');
  } else if (mode === 'seed-specialized') {
    const password=process.env.ERP_FIXTURE_PASSWORD;
    if(!password||password.length<16||password.length>128)throw new Error('Use the original fixture-only ERP_FIXTURE_PASSWORD (16-128 characters).');
    await verifyDatabase(env,true,true);
    run(process.execPath,['backend/scripts/seed-specialized-hierarchy.js','--apply','--confirm-db='+databaseName,'--publish-test-institutions'],{env});
    console.log('Specialized QA fixtures prepared in the isolated database. Native fee fixtures were not reseeded.');
  } else if (mode === 'qa-dev') {
    await verifyDatabase(env,true,true);
    delete env.ERP_FIXTURE_PASSWORD;
    console.log('QA preview: http://localhost:5173 (isolated database; online checkout deliberately disabled).');
    runNpm(['run','dev'],{env});
  } else {
    await verifyDatabase(env, true);
    // Fail before serving an enabled checkout with an already rejected key pair.
    await verifyPreviewAuthentication(configurationState(env).configuration);
    if (mode === 'check') {
      const c=configurationState(env).configuration;
      console.log('READY: isolated database, '+enabledTestInstitutes(c).length+' baseline synthetic fee institution(s), and Razorpay TEST API authentication verified. '+(c.allSynthetic?'All eligible synthetic tenants enabled. ':'')+'Checkout still requires browser testing.');
    } else {
      delete env.ERP_FIXTURE_PASSWORD;
      const c=configurationState(env).configuration;
      console.log('Razorpay TEST preview: http://localhost:5173 (isolated database only; '+(c.allSynthetic?'all eligible synthetic tenants':enabledTestInstitutes(c).length+' authorized synthetic fee institution(s)')+'). Stop with Ctrl+C; npm run dev restores normal workflow.');
      runNpm(['run', 'dev'], { env });
    }
  }
}
main().catch(error => {
  // Never emit raw Prisma/provider errors or configuration values.
  const message = error.code === 'ENOENT' ? 'Required local file not found. Check backend/.env and project dependencies.' : String(error.message || 'Preview failed.').replace(/postgres(?:ql)?:\/\/[^\s]+/gi,'[database URL redacted]');
  console.error('Razorpay preview stopped: ' + message); process.exitCode = 1;
});
