import { send, clearAdminSession } from '../lib/http.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST ব্যবহার করো' });
  clearAdminSession(res, req);
  return send(res, 200, { ok: true });
}
