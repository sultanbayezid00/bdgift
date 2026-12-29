import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const SESSION_SECONDS = 8 * 60 * 60;
const COOKIE_NAME = process.env.NODE_ENV === 'production' ? '__Host-gift_admin' : 'gift_admin';

function secret() {
  const value = process.env.ADMIN_SESSION_SECRET || '';
  if (Buffer.byteLength(value, 'utf8') < 32) return null;
  return value;
}
function sign(value) {
  return createHmac('sha256', secret()).update(value).digest('base64url');
}
function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map((part) => {
    const i = part.indexOf('=');
    return i < 0 ? ['', ''] : [part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim())];
  }).filter(([key]) => key));
}
export function sessionReady() { return Boolean(secret()); }
export function createSessionCookie() {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS, nonce: randomBytes(24).toString('base64url') })).toString('base64url');
  const value = `${payload}.${sign(payload)}`;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secure}`;
}
export function clearSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}
export function hasAdminSession(req) {
  if (!secret()) return false;
  try {
    const value = parseCookies(req.headers.cookie || '')[COOKIE_NAME];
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
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  try { return new URL(origin).origin === `${proto}://${host}`; } catch { return false; }
}
