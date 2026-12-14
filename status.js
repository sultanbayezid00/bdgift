import { APP, storageReady, adminReady } from '../lib/store.js';
import { send } from '../lib/http.js';

export default function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET ব্যবহার করো' });
  send(res, 200, {
    ok: true,
    app: APP,
    storage: storageReady(),
    adminEnabled: adminReady(),
  });
}
