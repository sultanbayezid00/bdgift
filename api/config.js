import { readConfig, writeConfig, sanitizeConfig, storageReady } from '../lib/store.js';
import { send, readJson, requireAdmin } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return send(res, 405, { error: 'GET বা POST ব্যবহার করো' });
  }
  if (!requireAdmin(req, res)) return;

  try {
    if (req.method === 'GET') {
      return send(res, 200, await readConfig());
    }
    if (!storageReady()) {
      return send(res, 503, { error: 'Vercel Blob সেট করা নেই। Vercel Dashboard থেকে Blob store যোগ করো' });
    }
    const cfg = sanitizeConfig(await readJson(req));
    await writeConfig(cfg);
    return send(res, 200, cfg);
  } catch (err) {
    return send(res, 400, { error: err.message || 'সেভ করা যায়নি' });
  }
}
