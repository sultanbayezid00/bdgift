import { uploadPhoto, storageReady } from '../lib/store.js';
import { send, readJson, requireAdmin } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST ব্যবহার করো' });
  if (!requireAdmin(req, res)) return;
  if (!storageReady()) {
    return send(res, 503, { error: 'Vercel Blob সেট করা নেই। Vercel Dashboard থেকে Blob store যোগ করো' });
  }
  try {
    const body = await readJson(req);
    const url = await uploadPhoto(String(body.data || ''));
    send(res, 200, { url });
  } catch (err) {
    send(res, 400, { error: err.message || 'ছবি আপলোড হয়নি' });
  }
}
