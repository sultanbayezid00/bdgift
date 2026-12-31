import { uploadPhoto, storageReady } from '../lib/store.js';
import { send, readJson, requireAdmin } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST ব্যবহার করো' });
  if (!requireAdmin(req, res)) return;
  if (!storageReady()) return send(res, 503, { error: 'Vercel Private Blob Store সংযুক্ত নেই' });
  try {
    const body = await readJson(req);
    const photo = await uploadPhoto(String(body.data || ''));
    return send(res, 200, { photo });
  } catch (err) {
    return send(res, 400, { error: err.message || 'ছবি আপলোড হয়নি' });
  }
}
