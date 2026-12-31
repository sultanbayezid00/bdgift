import { createTemporaryLink, revokeTemporaryLink } from '../lib/store.js';
import { send, readJson, requireAdmin } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST' && req.method !== 'DELETE') return send(res, 405, { error: 'POST বা DELETE ব্যবহার করো' });
  if (!requireAdmin(req, res)) return;
  try {
    const body = await readJson(req);
    if (req.method === 'POST') {
      const result = await createTemporaryLink({ expiresInHours: body.expiresInHours, password: body.password });
      return send(res, 200, {
        code: result.code,
        expiresAt: result.expiresAt,
        expiresAtLabel: new Date(result.expiresAt).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' }),
      });
    }
    const code = String(body.code || '');
    if (!/^[A-Za-z0-9_-]{32}$/.test(code)) return send(res, 400, { error: 'লিংক কোডটি সঠিক নয়' });
    await revokeTemporaryLink(code);
    return send(res, 200, { ok: true });
  } catch (error) {
    return send(res, 500, { error: error.message || 'লিংক পরিচালনা করা যায়নি' });
  }
}
