import { timingSafeEqual } from 'node:crypto';
import { APP, adminReady } from './store.js';

export function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-App', APP);
  res.end(JSON.stringify(body));
}

export function requireAdmin(req, res) {
  if (!adminReady()) {
    send(res, 503, { error: 'Vercel-এ ADMIN_PASSWORD environment variable সেট করা নেই' });
    return false;
  }
  const given = Buffer.from(String(req.headers['x-admin-password'] || ''));
  const wanted = Buffer.from(process.env.ADMIN_PASSWORD);
  const ok = given.length === wanted.length && timingSafeEqual(given, wanted);
  if (!ok) send(res, 401, { error: 'পাসওয়ার্ড ভুল বা মেয়াদ শেষ' });
  return ok;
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
