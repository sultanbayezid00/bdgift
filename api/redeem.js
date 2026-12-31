import { getTemporaryLink } from '../lib/store.js';
import { createGiftViewerCookie, hasGiftViewerSession } from '../lib/auth.js';
import { send, readJson } from '../lib/http.js';
import { sameOrigin } from '../lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST ব্যবহার করো' });
  if (!sameOrigin(req)) return send(res, 403, { error: 'নিরাপত্তার কারণে অনুরোধটি গ্রহণ করা হয়নি' });
  try {
    const body = await readJson(req);
    const code = String(body.code || '');
    const existing = await getTemporaryLink(code, '', { skipPin: true });
    const alreadyUnlocked = hasGiftViewerSession(req, code, existing.expiresAt);
    const record = alreadyUnlocked ? existing : await getTemporaryLink(code, String(body.password || ''));
    res.setHeader('Set-Cookie', createGiftViewerCookie(code, record.expiresAt));
    const gift = record.gift;
    const publicGift = {
      occasion: gift.occasion,
      celebrationYear: gift.celebrationYear,
      recipientName: gift.recipientName,
      age: gift.age,
      senderName: gift.senderName,
      headline: gift.headline,
      stageMessage: gift.stageMessage,
      openButtonText: gift.openButtonText,
      pages: gift.pages,
      message: gift.message,
      music: gift.music,
      theme: gift.theme,
      photos: gift.photos.map((photo) => {
        const pathname = photo.slice('media://'.length);
        return '/api/media?gift=' + encodeURIComponent(code) + '&file=' + encodeURIComponent(pathname);
      }),
    };
    return send(res, 200, publicGift);
  } catch (error) {
    return send(res, error.status || 500, { error: error.message || 'গিফট খোলা যায়নি', code: error.code || undefined });
  }
}
