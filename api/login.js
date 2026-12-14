import { timingSafeEqual } from 'node:crypto';
import { adminReady } from '../lib/store.js';
import { send, readJson, setAdminSession } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST ব্যবহার করো' });
  if (!adminReady()) {
    return send(res, 503, { error: 'Vercel-এ ADMIN_PASSWORD environment variable সেট করা নেই। সেট করে Redeploy করো।' });
  }
  try {
    const body = await readJson(req);
    const given = Buffer.from(String(body.password || ''));
    const wanted = Buffer.from(process.env.ADMIN_PASSWORD);
    const ok = given.length === wanted.length && timingSafeEqual(given, wanted);
    if (!ok) return send(res, 401, { error: 'পাসওয়ার্ড ভুল' });
    setAdminSession(res, req);
    return send(res, 200, { ok: true, expiresIn: 43200 });
  } catch {
    return send(res, 400, { error: 'ভুল অনুরোধ' });
  }
}
