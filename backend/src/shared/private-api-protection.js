import { HttpError } from './errors.js';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const PRIVATE_PATH = /^\/(?:auth|institutes|platform)(?:\/|$)/i;

// All authenticated API namespaces share a fail-closed origin policy.
// Public discovery and the separately mounted, signed Razorpay webhook are unaffected.
export function privateApiProtection(origin) {
  return (req, res, next) => {
    if (!PRIVATE_PATH.test(req.path)) return next();
    res.set('Cache-Control', 'no-store');
    if (!SAFE_METHODS.has(req.method) && (!origin || req.get('origin') !== origin)) {
      return next(new HttpError(403, 'INVALID_ORIGIN', 'Request origin is not allowed'));
    }
    return next();
  };
}
