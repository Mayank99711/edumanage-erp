export function mobileSettings(values) {
  let origin, db;
  try { origin = new URL(values.ERP_MOBILE_ORIGIN); db = new URL(values.ERP_MOBILE_DATABASE_URL); }
  catch { throw new Error('Configure ERP_MOBILE_ORIGIN and ERP_MOBILE_DATABASE_URL in backend/.env.mobile.'); }
  if (origin.protocol !== 'https:' || !/^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/i.test(origin.hostname) || origin.port || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('Use the exact HTTPS Tailscale Serve origin.');
  if (!['postgres:', 'postgresql:'].includes(db.protocol) || !['127.0.0.1','localhost','[::1]'].includes(db.hostname) || !/^\/education_erp_test_mobile_[a-z0-9_]+$/.test(db.pathname) || !db.username || !db.password || db.username==='USER' || db.password==='PASSWORD' || db.hash || [...db.searchParams].some(([k,v]) => k !== 'schema' || v !== 'public')) throw new Error('Use a separate local education_erp_test_mobile_* database with credentials, never the existing ERP database.');
  if (values.ERP_MOBILE_SYNTHETIC_ONLY !== 'YES') throw new Error('Confirm the preview contains synthetic data only: ERP_MOBILE_SYNTHETIC_ONLY=YES.');
  return {origin: origin.origin, databaseUrl: db.href, databaseName: db.pathname.slice(1)};
}
