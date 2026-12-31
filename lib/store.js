import { put, get, del } from '@vercel/blob';
import { createHash, createCipheriv, createDecipheriv, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const APP = 'GiftStudio';
export const VERSION = '4.1.0';
const ENV_SCOPE = process.env.VERCEL_ENV === 'production' ? 'production' : (process.env.VERCEL_ENV || 'development');
export const CONFIG_PATH = `gift-studio-v4/${ENV_SCOPE}/encrypted/config.json`;
export const LINK_PREFIX = `gift-studio-v4/${ENV_SCOPE}/encrypted/links/`;
export const PHOTO_PREFIX = `gift-studio-v4/${ENV_SCOPE}/photos/`;
export const MAX_PHOTOS = 80;
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export const DEFAULT_PAGES = {
  open: { title: 'For {name}', subtitle: 'From {sender} — made this just for you.', kicker: 'A SPECIAL GIFT', background: '#fff6f0', color: '#3a1f14' },
  intro: { title: 'A little surprise', subtitle: 'Something special is waiting for you.', kicker: '', background: '#ffd6e4', color: '#5a1a33' },
  reveal: { title: 'Happy Birthday, {name}!', subtitle: 'and just like that, you are turning {age} ✨', kicker: "it's officially your day", background: '#ffd6e4', color: '#5a1a33' },
  cake: { title: 'First things first 🎂', subtitle: 'Baking something sweet...', kicker: 'Make a wish 🕯️', background: '#1a0d2b', color: '#ffffff' },
  envelope: { title: 'One last thing, {name}...', subtitle: '{sender} wrote you a letter.', kicker: '👆 Tap to open your letter', background: '#1a0d2b', color: '#ffffff' },
  letter: { title: 'Dear {name},', subtitle: 'tap to finish • tap again to continue', kicker: '', background: '#1a0d2b', color: '#ffffff' },
  party: { title: 'A few memories for you', subtitle: 'Every picture holds a little piece of joy.', kicker: 'Skip ›', background: '#1a0d2b', color: '#ffffff' },
  finale: { title: 'HAPPY BIRTHDAY', subtitle: 'Made with love just for you — {sender}', kicker: 'tap anywhere to watch again', background: '#1a0d2b', color: '#ffffff' },
};

export const DEFAULT_CONFIG = {
  occasion: 'Birthday',
  celebrationYear: '2027',
  recipientName: '',
  age: 0,
  senderName: '',
  headline: 'My favourite part of {year} is you.',
  stageMessage: 'নতুন বছরের প্রতিটি সকাল তোমার জীবনে নতুন আলো, আনন্দ আর ভালোবাসা নিয়ে আসুক। ✨',
  openButtonText: 'Open the gift',
  message: 'তোমার নতুন বছরটি আনন্দ, শান্তি আর ভালোবাসায় ভরে উঠুক। প্রতিটি নতুন দিন তোমার জন্য সুন্দর কিছু নিয়ে আসুক। Happy New Year! ✨',
  photos: [],
  music: '',
  pages: structuredClone(DEFAULT_PAGES),
  theme: {
    preset: 'garden',
    background: '#17102b',
    accent: '#ff83ad',
    text: '#fff8fb',
  },
};

export function storageReady() {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

// ADMIN_PASSWORD can override the requested default password ADMIN1234.
export function adminReady() { return true; }

function text(value) { return value === undefined || value === null ? '' : String(value); }

function mediaPath(value) {
  const raw = text(value).trim();
  if (!raw.startsWith('media://')) return '';
  const pathname = raw.slice('media://'.length);
  if (!pathname.startsWith(PHOTO_PREFIX) || pathname.includes('..') || pathname.includes('\\')) return '';
  return pathname;
}

function sanitizePages(source) {
  const input = source && typeof source === 'object' && !Array.isArray(source) ? source : {};
  const pages = {};
  for (const [key, defaults] of Object.entries(DEFAULT_PAGES)) {
    const page = input[key] && typeof input[key] === 'object' && !Array.isArray(input[key]) ? input[key] : {};
    const title = text(page.title === undefined ? defaults.title : page.title).slice(0, 140);
    const subtitle = text(page.subtitle === undefined ? defaults.subtitle : page.subtitle).slice(0, 240);
    const kicker = text(page.kicker === undefined ? defaults.kicker : page.kicker).slice(0, 100);
    const background = /^#[0-9a-fA-F]{6}$/.test(text(page.background)) ? text(page.background) : defaults.background;
    const color = /^#[0-9a-fA-F]{6}$/.test(text(page.color)) ? text(page.color) : defaults.color;
    pages[key] = { title, subtitle, kicker, background, color };
  }
  return pages;
}

export function sanitizeConfig(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('ভুল ডেটা পাঠানো হয়েছে');
  if (data.__reset) return structuredClone(DEFAULT_CONFIG);

  const occasion = ['Birthday', 'New Year'].includes(text(data.occasion)) ? text(data.occasion) : 'Birthday';
  const name = text(data.recipientName).trim().slice(0, 40);
  if (!name) throw new Error('প্রাপকের নাম লিখো');
  const sender = text(data.senderName).trim().slice(0, 40);
  if (!sender) throw new Error('প্রেরকের নাম লিখো');
  const ageText = text(data.age).trim();
  let age = 0;
  if (occasion === 'Birthday') {
    age = Number(ageText);
    if (ageText === '' || !Number.isInteger(age) || age < 0 || age > 150) throw new Error('জন্মদিনের বয়স ০ থেকে ১৫০-এর মধ্যে পূর্ণ সংখ্যা হতে হবে');
  } else if (ageText && (!Number.isInteger(Number(ageText)) || Number(ageText) < 0 || Number(ageText) > 150)) {
    throw new Error('বয়স ০ থেকে ১৫০-এর মধ্যে হতে হবে');
  } else if (ageText) age = Number(ageText);

  const year = text(data.celebrationYear || DEFAULT_CONFIG.celebrationYear).trim();
  if (!/^20\d{2}$/.test(year)) throw new Error('বছরটি ২০০০–২০৯৯-এর মধ্যে দাও');

  const headline = text(data.headline === undefined ? DEFAULT_CONFIG.headline : data.headline).trim().slice(0, 100);
  const stageMessage = text(data.stageMessage === undefined ? DEFAULT_CONFIG.stageMessage : data.stageMessage).trim().slice(0, 240);
  const openButtonText = text(data.openButtonText === undefined ? DEFAULT_CONFIG.openButtonText : data.openButtonText).trim().slice(0, 40) || DEFAULT_CONFIG.openButtonText;
  const pages = sanitizePages(data.pages);
  const message = text(data.message).replace(/\r\n/g, '\n').trim();
  if (message.length > 4000) throw new Error('চিঠি ৪০০০ অক্ষরের বেশি হবে না');

  if (!Array.isArray(data.photos)) throw new Error('ছবির তালিকা ঠিক নেই');
  const photos = [...new Set(data.photos.map(mediaPath).filter(Boolean).map((pathname) => 'media://' + pathname))].slice(0, MAX_PHOTOS);

  const music = text(data.music).trim();
  if (music && !/^https:\/\//i.test(music)) throw new Error('মিউজিকের লিংক https:// দিয়ে শুরু হতে হবে');

  const sourceTheme = data.theme && typeof data.theme === 'object' ? data.theme : {};
  const theme = {
    preset: ['garden', 'rose', 'midnight', 'gold'].includes(text(sourceTheme.preset)) ? text(sourceTheme.preset) : 'garden',
    background: /^#[0-9a-fA-F]{6}$/.test(text(sourceTheme.background)) ? text(sourceTheme.background) : DEFAULT_CONFIG.theme.background,
    accent: /^#[0-9a-fA-F]{6}$/.test(text(sourceTheme.accent)) ? text(sourceTheme.accent) : DEFAULT_CONFIG.theme.accent,
    text: /^#[0-9a-fA-F]{6}$/.test(text(sourceTheme.text)) ? text(sourceTheme.text) : DEFAULT_CONFIG.theme.text,
  };

  return { occasion, celebrationYear: year, recipientName: name, age, senderName: sender, headline, stageMessage, openButtonText, message, photos, music: music.slice(0, 500), pages, theme };
}

function encryptionKey() {
  const secret = String(process.env.BLOB_DATA_ENCRYPTION_KEY || '');
  if (secret.length < 32) throw new Error('BLOB_DATA_ENCRYPTION_KEY কমপক্ষে ৩২ অক্ষরের হতে হবে');
  return createHash('sha256').update('GiftStudioV4-public-blob-encryption:' + secret).digest();
}

function encryptJson(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64url'), tag: cipher.getAuthTag().toString('base64url'), data: ciphertext.toString('base64url') });
}

function decryptJson(payload) {
  const envelope = typeof payload === 'string' ? JSON.parse(payload) : payload;
  if (!envelope || envelope.v !== 1 || !envelope.iv || !envelope.tag || !envelope.data) {
    throw new Error('Encrypted Blob data format সঠিক নয়');
  }
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(envelope.iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64url'));
  const clear = Buffer.concat([decipher.update(Buffer.from(envelope.data, 'base64url')), decipher.final()]).toString('utf8');
  return JSON.parse(clear);
}

async function readEncryptedJson(pathname) {
  const result = await get(pathname, { access: 'public', useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const raw = await new Response(result.stream).text();
  return decryptJson(raw);
}

export async function readConfig() {
  if (!storageReady()) return structuredClone(DEFAULT_CONFIG);
  try {
    const saved = await readEncryptedJson(CONFIG_PATH);
    return saved ? sanitizeConfig(saved) : structuredClone(DEFAULT_CONFIG);
  } catch (error) {
    if (error?.name === 'BlobNotFoundError' || error?.status === 404) return structuredClone(DEFAULT_CONFIG);
    console.error('readConfig failed:', error);
    throw new Error('Public Blob থেকে encrypted কনফিগারেশন পড়া যায়নি। Public Blob Store সংযোগ এবং BLOB_DATA_ENCRYPTION_KEY (কমপক্ষে ৩২ অক্ষর) পরীক্ষা করো।');
  }
}

export async function writeConfig(cfg) {
  if (!storageReady()) throw new Error('Vercel Public Blob Store সংযুক্ত নেই');
  await put(CONFIG_PATH, encryptJson(sanitizeConfig(cfg)), {
    access: 'public', addRandomSuffix: false, allowOverwrite: true,
    contentType: 'application/json', cacheControlMaxAge: 60,
  });
}

export async function uploadPhoto(dataUrl) {
  if (!storageReady()) throw new Error('Vercel Public Blob Store সংযুক্ত নেই');
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(String(dataUrl || ''));
  if (!match || !ALLOWED_MIME[match[1].toLowerCase()]) throw new Error('শুধু JPG, PNG, WEBP বা GIF ছবি আপলোড করা যাবে');
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length) throw new Error('ছবিটি খালি');
  if (buffer.length > MAX_UPLOAD_BYTES) throw new Error('ছবি ৩ MB-এর মধ্যে রাখো');
  const ext = ALLOWED_MIME[match[1].toLowerCase()];
  const pathname = PHOTO_PREFIX + randomBytes(18).toString('hex') + '.' + ext;
  await put(pathname, buffer, {
    access: 'public', addRandomSuffix: false, contentType: match[1].toLowerCase(),
    cacheControlMaxAge: 60,
  });
  return 'media://' + pathname;
}

function linkPath(code) {
  const hash = createHash('sha256').update(String(code)).digest('hex');
  return { hash, pathname: LINK_PREFIX + hash + '.json' };
}

export async function createTemporaryLink({ expiresInHours, password }) {
  if (!storageReady()) throw new Error('Vercel Public Blob Store সংযুক্ত নেই');
  const hours = Number(expiresInHours);
  if (![1, 24, 72, 168].includes(hours)) throw new Error('লিংকের মেয়াদ নির্বাচন ঠিক নেই');
  const code = randomBytes(24).toString('base64url');
  const { pathname } = linkPath(code);
  const pin = text(password).trim();
  if (pin && (pin.length < 8 || pin.length > 64)) throw new Error('ঐচ্ছিক গিফট পাসওয়ার্ড কমপক্ষে ৮ এবং সর্বোচ্চ ৬৪ অক্ষরের হতে হবে');
  const pinSalt = pin ? randomBytes(16).toString('base64url') : '';
  const pinHash = pin ? scryptSync(pin, pinSalt, 64).toString('base64url') : '';
  const gift = await readConfig();
  const createdAt = Date.now();
  const expiresAt = createdAt + hours * 60 * 60 * 1000;
  const record = { version: 1, createdAt, expiresAt, gift, pinSalt, pinHash };
  await put(pathname, encryptJson(record), {
    access: 'public', addRandomSuffix: false, allowOverwrite: false,
    contentType: 'application/json', cacheControlMaxAge: 60,
  });
  return { code, expiresAt };
}

export async function getTemporaryLink(code, password = '', options = {}) {
  if (!/^[A-Za-z0-9_-]{32}$/.test(String(code || ''))) {
    const error = new Error('গিফট লিংকটি সঠিক নয়'); error.status = 404; throw error;
  }
  const { pathname } = linkPath(code);
  let record;
  try { record = await readEncryptedJson(pathname); }
  catch (e) { if (e?.name === 'BlobNotFoundError' || e?.status === 404) record = null; else throw e; }
  if (!record) { const error = new Error('গিফট লিংকটি পাওয়া যায়নি'); error.status = 404; throw error; }
  if (Date.now() >= Number(record.expiresAt)) { const error = new Error('এই গিফট লিংকের মেয়াদ শেষ হয়েছে'); error.status = 410; throw error; }
  if (record.pinHash && !options.skipPin) {
    if (!password) { const error = new Error('এই গিফটটি খুলতে পাসওয়ার্ড দরকার'); error.status = 401; error.code = 'PIN_REQUIRED'; throw error; }
    const supplied = scryptSync(text(password), record.pinSalt, 64);
    const saved = Buffer.from(record.pinHash, 'base64url');
    if (saved.length !== supplied.length || !timingSafeEqual(saved, supplied)) {
      const error = new Error('পাসওয়ার্ডটি সঠিক নয়'); error.status = 401; error.code = 'PIN_INVALID'; throw error;
    }
  }
  return { ...record, pathname };
}

export async function revokeTemporaryLink(code) {
  const { pathname } = linkPath(code);
  await del(pathname);
  return true;
}

export function isAllowedGiftPhoto(gift, pathname) {
  return Array.isArray(gift?.photos) && gift.photos.includes('media://' + pathname) && pathname.startsWith(PHOTO_PREFIX) && !pathname.includes('..');
}
