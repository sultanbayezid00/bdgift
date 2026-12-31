import { get } from '@vercel/blob';
import { Readable } from 'node:stream';
import { getTemporaryLink, isAllowedGiftPhoto } from '../lib/store.js';
import { hasAdminSession, hasGiftViewerSession } from '../lib/auth.js';
import { send } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET ব্যবহার করো' });
  const file = String(req.query?.file || '');
  const code = String(req.query?.gift || '');
  if (!file.startsWith('gift-studio/private/photos/') || file.includes('..') || file.includes('\\')) {
    return send(res, 400, { error: 'ছবির ঠিকানা সঠিক নয়' });
  }
  try {
    if (code) {
      const record = await getTemporaryLink(code, '', { skipPin: true });
      if (!isAllowedGiftPhoto(record.gift, file) || !hasGiftViewerSession(req, code, record.expiresAt)) {
        return send(res, 403, { error: 'এই ছবিটি দেখার অনুমতি নেই' });
      }
    } else if (!hasAdminSession(req)) {
      return send(res, 401, { error: 'লগইন বা গিফট লিংক প্রয়োজন' });
    }
    const result = await get(file, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return send(res, 404, { error: 'ছবিটি পাওয়া যায়নি' });
    res.statusCode = 200;
    res.setHeader('Content-Type', result.blob.contentType || 'application/octet-stream');
    if (Number.isFinite(result.blob?.size) && result.blob.size >= 0) {
      res.setHeader('Content-Length', String(result.blob.size));
    }
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    Readable.fromWeb(result.stream).pipe(res);
  } catch (error) {
    return send(res, error.status || 500, { error: error.message || 'ছবি লোড করা যায়নি' });
  }
}
