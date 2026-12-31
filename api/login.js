import { send, readJson } from '../lib/http.js';
import { adminReady } from '../lib/store.js';
import { createSessionCookie, sessionReady, sameOrigin, verifyAdminPassword } from '../lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST ব্যবহার করো' });
  if (!sameOrigin(req)) return send(res, 403, { error: 'নিরাপত্তার কারণে অনুরোধটি গ্রহণ করা হয়নি' });
  if (!adminReady()) return send(res, 503, { error: 'ADMIN_PASSWORD সেট করা নেই' });
  if (!sessionReady()) return send(res, 503, { error: 'BLOB_DATA_ENCRYPTION_KEY সেট করা নেই। Vercel Environment Variables-এ কমপক্ষে ৩২ অক্ষরের একটি Secret যোগ করো। আলাদা ADMIN_SESSION_SECRET আর প্রয়োজন নেই।' });
  try {
    const body = await readJson(req);
    if (!verifyAdminPassword(body.password)) return send(res, 401, { error: 'পাসওয়ার্ড ভুল' });
    res.setHeader('Set-Cookie', createSessionCookie());
    return send(res, 200, { ok: true, expiresIn: 28800 });
  } catch {
    return send(res, 400, { error: 'ভুল অনুরোধ' });
  }
}
