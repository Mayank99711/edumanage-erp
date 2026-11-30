// Explicitly allow RFC1918 IPv4 only, not public IPs, loopback or wildcards.
export function isPrivateLanIPv4(value) {
  if (typeof value !== 'string' || !/^(?:0|[1-9][0-9]{0,2})(?:\.(?:0|[1-9][0-9]{0,2})){3}$/.test(value)) return false;
  const [a,b,c,d] = value.split('.').map(Number);
  if ([a,b,c,d].some(n => n > 255)) return false;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export function mobileSettings(values) {
  let origin, db;
  try { origin = new URL(values.ERP_MOBILE_ORIGIN); db = new URL(values.ERP_MOBILE_DATABASE_URL); }
  catch { throw new Error('Configure ERP_MOBILE_ORIGIN and ERP_MOBILE_DATABASE_URL in backend/.env.mobile.'); }
  const mode = values.ERP_MOBILE_ACCESS || 'tailscale';
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('Use an exact HTTPS origin without a path or credentials.');
  let host = '127.0.0.1', clientIp;
  if (mode === 'tailscale') {
    if (!/^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/i.test(origin.hostname) || origin.port) throw new Error('Use the exact HTTPS Tailscale Serve origin.');
  } else if (mode === 'lan') {
    if (!isPrivateLanIPv4(origin.hostname) || origin.port !== '4173' || values.ERP_MOBILE_ORIGIN !== origin.origin) throw new Error('LAN preview requires an exact RFC1918 HTTPS IPv4 origin on port 4173.');
    host = origin.hostname;
    clientIp = values.ERP_MOBILE_LAN_CLIENT_IP;
    if (!isPrivateLanIPv4(clientIp) || clientIp === host) throw new Error('Set ERP_MOBILE_LAN_CLIENT_IP to the phone private IPv4 address, distinct from the laptop.');
  } else throw new Error('ERP_MOBILE_ACCESS must be tailscale or lan.');
  if (!['postgres:', 'postgresql:'].includes(db.protocol) || !['127.0.0.1','localhost','[::1]'].includes(db.hostname) || !/^\/education_erp_test_mobile_[a-z0-9_]+$/.test(db.pathname) || !db.username || !db.password || db.username==='USER' || db.password==='PASSWORD' || db.hash || [...db.searchParams].some(([k,v]) => k !== 'schema' || v !== 'public')) throw new Error('Use a separate local education_erp_test_mobile_* database with credentials, never the existing ERP database.');
  if (values.ERP_MOBILE_SYNTHETIC_ONLY !== 'YES') throw new Error('Confirm the preview contains synthetic data only: ERP_MOBILE_SYNTHETIC_ONLY=YES.');
  return {origin: origin.origin, databaseUrl: db.href, databaseName: db.pathname.slice(1), mode, host, clientIp};
}
