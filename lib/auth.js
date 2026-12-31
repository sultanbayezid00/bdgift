import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const SESSION_SECONDS = 8 * 60 * 60;
const ADMIN_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-gift_admin' : 'gift_admin';

function secret() {
  const value = process.env.ADMIN_SESSION_SECRET || '';
  return Buffer.byteLength(value, 'utf8') >= 32 ? value : null;
}
function sign(value) { return createHmac('sha256', secret()).update(value).digest('base64url'); }
function parseCookies(header = '') {
  const result = {};
  for (const part of String(header).split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    try { result[key] = decodeURIComponent(part.slice(i + 1).trim()); } catch { /* ignore malformed cookie */ }
  }
  return result;
}
function cookieSecure() { return process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'; }
function secureAttribute() { return cookieSecure() ? '; Secure' : ''; }

export function sessionReady() { return Boolean(secret()); }
export function createSessionCookie() {
  const payload = Buffer.from(JSON.stringify({
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
    nonce: randomBytes(24).toString('base64url'),
  })).toString('base64url');
  return `${ADMIN_COOKIE}=${encodeURIComponent(`${payload}.${sign(payload)}`)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secureAttribute()}`;
}
export function clearSessionCookie() {
  return `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureAttribute()}`;
}
export function hasAdminSession(req) {
  if (!secret()) return false;
  try {
    const value = parseCookies(req.headers.cookie || '')[ADMIN_COOKIE];
    if (!value) return false;
    const [payload, signature, extra] = value.split('.');
    if (!payload || !signature || extra) return false;
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return false;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Number.isInteger(data.exp) && data.exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}

function giftHash(code) { return createHash('sha256').update(String(code)).digest('hex'); }
function viewerCookieName(code) { return `gift_viewer_${giftHash(code).slice(0, 16)}`; }
export function createGiftViewerCookie(code, expiresAt) {
  if (!secret()) throw new Error('ADMIN_SESSION_SECRET সেট করা নেই');
  const hash = giftHash(code);
  const exp = Math.floor(Number(expiresAt) / 1000);
  const payload = `${hash}.${exp}`;
  const maxAge = Math.max(0, Math.min(7 * 24 * 60 * 60, exp - Math.floor(Date.now() / 1000)));
  return `${viewerCookieName(code)}=${encodeURIComponent(`${payload}.${sign(payload)}`)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureAttribute()}`;
}
export function hasGiftViewerSession(req, code, expiresAt) {
  if (!secret()) return false;
  try {
    const hash = giftHash(code);
    const value = parseCookies(req.headers.cookie || '')[viewerCookieName(code)];
    if (!value) return false;
    const [storedHash, expText, signature, extra] = value.split('.');
    if (extra || storedHash !== hash || !expText || !signature) return false;
    const exp = Number(expText);
    const now = Math.floor(Date.now() / 1000);
    if (!Number.isSafeInteger(exp) || exp <= now || exp > Math.floor(Number(expiresAt) / 1000)) return false;
    const payload = `${storedHash}.${expText}`;
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch { return false; }
}

export function verifyAdminPassword(given) {
  const wantedText = process.env.ADMIN_PASSWORD || '';
  if (!wantedText) return false;
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(wantedText);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  try { return new URL(origin).origin === `${proto}://${host}`; } catch { return false; }
}
