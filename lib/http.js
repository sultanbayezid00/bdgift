import { createHmac, timingSafeEqual } from 'node:crypto';
import { APP, adminReady } from './store.js';

const SESSION_COOKIE = 'bg_admin_session';
const SESSION_SECONDS = 12 * 60 * 60;

export function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-App', APP);
  res.end(JSON.stringify(body));
}

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || '';
}

function signExpiry(expiry) {
  return createHmac('sha256', sessionSecret()).update(String(expiry)).digest('hex');
}

function getCookie(req, name) {
  const raw = String(req.headers?.cookie || '');
  for (const part of raw.split(';')) {
    const item = part.trim();
    const index = item.indexOf('=');
    if (index < 0 || item.slice(0, index) !== name) continue;
    try { return decodeURIComponent(item.slice(index + 1)); } catch { return ''; }
  }
  return '';
}

function secureCookie(req) {
  return process.env.VERCEL === '1' || String(req.headers?.['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function cookieHeader(req, value, maxAge) {
  const attributes = [
    `${SESSION_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
  ];
  if (secureCookie(req)) attributes.push('Secure');
  return attributes.join('; ');
}

export function setAdminSession(res, req) {
  const expiry = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  res.setHeader('Set-Cookie', cookieHeader(req, `${expiry}.${signExpiry(expiry)}`, SESSION_SECONDS));
}

export function clearAdminSession(res, req) {
  res.setHeader('Set-Cookie', cookieHeader(req, '', 0));
}

export function requireAdmin(req, res) {
  if (!adminReady()) {
    send(res, 503, { error: 'Vercel-এ ADMIN_PASSWORD environment variable সেট করা নেই। সেট করে Redeploy করো।' });
    return false;
  }

  const value = getCookie(req, SESSION_COOKIE);
  const [expiryText, signature] = value.split('.');
  const expiry = Number(expiryText);
  const now = Math.floor(Date.now() / 1000);
  const validWindow = Number.isSafeInteger(expiry) && expiry > now && expiry <= now + SESSION_SECONDS + 60;
  const expected = validWindow ? signExpiry(expiry) : '';
  const actualBuffer = Buffer.from(signature || '');
  const expectedBuffer = Buffer.from(expected);
  const valid = validWindow && actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);

  if (!valid) {
    send(res, 401, { error: 'অ্যাডমিন সেশন নেই বা মেয়াদ শেষ। আবার লগইন করো।' });
    return false;
  }
  return true;
}

export async function readJson(req) {
  if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString('utf8') || '{}');
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}
