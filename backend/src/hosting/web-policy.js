export function isApiPath(path) { return /^\/api(?:\/|$)/i.test(path); }
export function isWebPath(path) {
  try {
    const decoded = decodeURIComponent(path);
    return !isApiPath(decoded) && !decoded.includes('\\') && !decoded.split('/').some(s => s.startsWith('.'));
  } catch { return false; }
}
