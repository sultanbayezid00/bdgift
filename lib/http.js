import { APP } from './store.js';
import { hasAdminSession, sameOrigin } from './auth.js';

export function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-App', APP);
  res.end(JSON.stringify(body));
}
export function requireAdmin(req, res) {
  if (!hasAdminSession(req)) {
    send(res, 401, { error: 'অ্যাডমিন সেশন নেই বা শেষ হয়েছে। আবার লগইন করো।' });
    return false;
  }
  if (req.method !== 'GET' && !sameOrigin(req)) {
    send(res, 403, { error: 'নিরাপত্তার কারণে অনুরোধটি গ্রহণ করা হয়নি' });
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
