import { configurationState, NATIVE_TEST_DATABASE, NATIVE_TEST_FIXTURES } from '../../backend/src/modules/fees/razorpay-policy.js';
import { isolatedDatabase } from '../../backend/scripts/test-db-guard.js';

export const databaseName = NATIVE_TEST_DATABASE;
export const schoolId = NATIVE_TEST_FIXTURES.school;
const localOrigin = 'http://localhost:5173';

export function initialProfile(databaseUrl) {
  let url;
  try { url = new URL(databaseUrl); } catch { throw new Error('Configure a valid local PostgreSQL URL first.'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !['localhost', '127.0.0.1'].includes(url.hostname) || !url.username || !url.password || url.username === 'USER' || url.password === 'PASSWORD' || url.hash || [...url.searchParams].some(([k,v]) => k !== 'schema' || v !== 'public')) {
    throw new Error('Use a valid local PostgreSQL role and public schema.');
  }
  url.pathname = '/' + databaseName;
  url.search = '?schema=public';
  return `# Local-only Razorpay test profile. Never commit or share this file.\nDATABASE_URL="${url.href}"\nRAZORPAY_ENABLED=true\nRAZORPAY_KEY_ID=\nRAZORPAY_KEY_SECRET=\nRAZORPAY_TEST_INSTITUTE_ID=${schoolId}\nRAZORPAY_SYNTHETIC_ONLY=NO\nRAZORPAY_TEST_SCOPE=SINGLE\n`;
}

export function previewEnvironment(values, inherited = {}, {paymentRequired=true} = {}) {
  if (values.RAZORPAY_SYNTHETIC_ONLY !== 'YES') throw new Error('Confirm this separate database is synthetic-only: RAZORPAY_SYNTHETIC_ONLY=YES.');
  const env = { ...inherited, NODE_ENV: 'test', PORT: '4000',
    DATABASE_URL: values.DATABASE_URL || '', ERP_ALLOW_TEST_DATABASE: 'YES',
    FRONTEND_ORIGIN: localOrigin, APP_PUBLIC_URL: localOrigin, VITE_API_URL: '/api/v1',
    SMTP_ENABLED: 'false', SMTP_HOST: '', SMTP_USER: '', SMTP_PASSWORD: '', SMTP_FROM: '', SMTP_SECURE: 'false',
    RAZORPAY_ENABLED: values.RAZORPAY_ENABLED || '', RAZORPAY_KEY_ID: values.RAZORPAY_KEY_ID || '',
    RAZORPAY_KEY_SECRET: values.RAZORPAY_KEY_SECRET || '', RAZORPAY_TEST_INSTITUTE_ID: values.RAZORPAY_TEST_INSTITUTE_ID || '',
    RAZORPAY_TEST_SCOPE: values.RAZORPAY_TEST_SCOPE || 'SINGLE', RAZORPAY_SYNTHETIC_ONLY: values.RAZORPAY_SYNTHETIC_ONLY,
    RAZORPAY_WEBHOOK_SECRET: '', CLOUDINARY_URL: '', CLOUDINARY_CLOUD_NAME: '', CLOUDINARY_API_KEY: '', CLOUDINARY_API_SECRET: '',
    PUBLIC_ADMISSION_DOCUMENTS_ENABLED: 'false', ADMISSION_SCANNER_PATH: '', LMS_STORAGE_PROVIDER: 'local',
    LMS_STORAGE_DIR: '.private-learning-files/razorpay-preview', BOOTSTRAP_ADMIN_EMAIL: '', BOOTSTRAP_ADMIN_NAME: '', BOOTSTRAP_ADMIN_PASSWORD: '' };
  if (isolatedDatabase(env) !== databaseName) throw new Error('Use the exact dedicated Razorpay preview database.');
  if (env.RAZORPAY_TEST_INSTITUTE_ID !== schoolId) throw new Error('Preview requires the reserved synthetic school ID as its anchor.');
  if (!paymentRequired) {
    env.RAZORPAY_ENABLED='false'; env.RAZORPAY_KEY_ID=''; env.RAZORPAY_KEY_SECRET=''; env.RAZORPAY_TEST_SCOPE='SINGLE';
    return env;
  }
  const state = configurationState(env);
  if (state.reason !== 'READY') throw new Error('Razorpay configuration: ' + state.reason + '. Check the local test profile.');
  return env;
}

// A read-only probe; do not print the response payload or credentials.
export async function verifyPreviewAuthentication(configuration, fetcher=fetch) {
  let response;
  try {
    response=await fetcher('https://api.razorpay.com/v1/orders?count=1',{
      headers:{Authorization:'Basic '+Buffer.from(configuration.key+':'+configuration.secret).toString('base64')},
      redirect:'error',signal:AbortSignal.timeout(15000)
    });
  } catch { throw new Error('Razorpay API connection failed. Check network access.'); }
  if(!response.ok)throw new Error('Razorpay TEST API authentication check failed (HTTP '+response.status+'). Check the active matching test key pair.');
}

// Set only the scope; do not print or regenerate credentials or touch the DB.
export function allSyntheticProfile(text,parse){
  const values=parse(text);
  previewEnvironment(values,{}, {paymentRequired:false});
  const updated=text.replace(/^[ \t]*(?:export[ \t]+)?RAZORPAY_TEST_SCOPE[ \t]*=.*$/gm,'').trimEnd()+'\nRAZORPAY_TEST_SCOPE=ALL_SYNTHETIC\n';
  if(parse(updated).RAZORPAY_TEST_SCOPE!=='ALL_SYNTHETIC')throw new Error('Unable to set the synthetic QA scope.');
  return updated;
}
