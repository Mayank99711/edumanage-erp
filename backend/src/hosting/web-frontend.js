import express from 'express';
import { existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { isApiPath, isWebPath } from './web-policy.js';

// Serve only the compiled Vite frontend, never the workspace or uploaded files.
export function mountWebFrontend(app, directory) {
  const root = resolve(directory);
  const index = resolve(root, 'index.html');
  if (!existsSync(index)) throw new Error('Build the frontend before starting the HTTPS preview.');
  const staticFiles = express.static(root, { index: false, dotfiles: 'deny', redirect: false, setHeaders(res, file) {
    res.setHeader('Cache-Control', file.includes('/assets/') || file.includes('\\assets\\') ? 'public, max-age=31536000, immutable' : 'no-cache');
  }});
  app.use((req, res, next) => {
    if (isApiPath(req.path) || !['GET', 'HEAD'].includes(req.method)) return next();
    if (!isWebPath(req.path)) return next();
    return staticFiles(req, res, next);
  });
  app.use((req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method) || !isWebPath(req.path) || extname(decodeURIComponent(req.path)) || req.path.startsWith('/assets/') || !req.accepts('html')) return next();
    res.set('Cache-Control', 'no-store');
    return res.sendFile(index);
  });
}

export { isApiPath, isWebPath } from "./web-policy.js";
