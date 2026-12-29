import { send } from '../lib/http.js';
import { clearSessionCookie, sameOrigin } from '../lib/auth.js';
export default function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST ব্যবহার করো' });
  if (!sameOrigin(req)) return send(res, 403, { error: 'নিরাপত্তার কারণে অনুরোধটি গ্রহণ করা হয়নি' });
  res.setHeader('Set-Cookie', clearSessionCookie());
  return send(res, 200, { ok: true });
}
