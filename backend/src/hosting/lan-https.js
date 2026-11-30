import { createServer } from 'node:https';
import { readFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { networkInterfaces } from 'node:os';
import { isPrivateLanIPv4 } from './mobile-policy.js';

// Neither a spoofed forwarding header nor a wildcard host may grant access.
export function isAllowedLanRequest(config, remoteAddress, hostHeader) {
  return config.mode === 'lan' && isPrivateLanIPv4(config.host) &&
    isPrivateLanIPv4(config.clientIp) && config.host !== config.clientIp &&
    (remoteAddress === config.clientIp || remoteAddress === config.host) &&
    hostHeader === new URL(config.origin).host;
}

export function assertLocalLanAddress(host, interfaces = networkInterfaces()) {
  if (!isPrivateLanIPv4(host) || !Object.values(interfaces).flat().some(info => info && !info.internal && info.family === 'IPv4' && info.address === host)) {
    throw new Error('LAN origin IP is not assigned to this computer. Check ipconfig.');
  }
}

export function createLanHttpsServer(app, config, env = process.env) {
  assertLocalLanAddress(config.host);
  if (!env.ERP_MOBILE_TLS_PFX_PATH || !isAbsolute(env.ERP_MOBILE_TLS_PFX_PATH) || !env.ERP_MOBILE_TLS_PFX_PASSWORD) {
    throw new Error('Set the absolute local PFX path and its password in this shell before starting LAN HTTPS.');
  }
  const pfx = readFileSync(env.ERP_MOBILE_TLS_PFX_PATH);
  // No HTTP fallback and no unencrypted listener on the LAN.
  const server = createServer({ pfx, passphrase: env.ERP_MOBILE_TLS_PFX_PASSWORD, minVersion: 'TLSv1.2' }, (req,res) => {
    if (!isAllowedLanRequest(config, req.socket.remoteAddress, req.headers.host)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Private mobile preview: device or host not allowed.');
      return;
    }
    app(req,res);
  });
  return server;
}
