import { APP, VERSION, storageReady, adminReady } from '../lib/store.js';
import { sessionReady } from '../lib/auth.js';
import { send } from '../lib/http.js';
export default function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET ব্যবহার করো' });
  return send(res, 200, { ok: true, app: APP, version: VERSION, storage: storageReady(), storageMode: 'public', adminEnabled: adminReady(), sessionSecretEnabled: sessionReady(), sessionSigning: 'derived-from-BLOB_DATA_ENCRYPTION_KEY' });
}
