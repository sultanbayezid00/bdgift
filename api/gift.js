import { readConfig } from '../lib/store.js';
import { send } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET ব্যবহার করো' });
  try {
    const cfg = await readConfig();
    send(res, 200, {
      recipientName: cfg.recipientName,
      age: cfg.age,
      senderName: cfg.senderName,
      message: cfg.message,
      photos: cfg.photos,
      music: cfg.music,
      coverLabel: cfg.coverLabel,
      coverMessage: cfg.coverMessage,
      openButtonText: cfg.openButtonText,
      pages: cfg.pages,
    });
  } catch (err) {
    send(res, 500, { error: 'গিফট লোড করা যায়নি: ' + err.message });
  }
}
