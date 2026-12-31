import { readConfig } from '../lib/store.js';
import { send, requireAdmin } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET ব্যবহার করো' });
  if (req.query?.preview !== '1') return send(res, 404, { error: 'এই গিফটটি ব্যক্তিগত। প্রেরকের দেওয়া temporary link ব্যবহার করো।' });
  if (!requireAdmin(req, res)) return;
  try {
    const gift = await readConfig();
    return send(res, 200, { ...gift, photos: gift.photos.map((item) => '/api/media?file=' + encodeURIComponent(item.slice('media://'.length))) });
  } catch (error) {
    return send(res, 500, { error: error.message || 'প্রিভিউ লোড করা যায়নি' });
  }
}
