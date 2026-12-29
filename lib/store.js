import { put, list } from '@vercel/blob';
import { randomUUID } from 'node:crypto';

export const APP = 'BirthdayGift';
export const CONFIG_PATH = 'birthday-gift/config.json';
export const LINK_PREFIX = 'gift-studio-v3/links/';
export const MAX_PHOTOS = 150;
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export const DEFAULT_CONFIG = {
  recipientName: 'Ruhani',
  age: 9,
  senderName: 'Raiyan',
  message: 'Happy birthday to you, my cute sister!\n\nMay all your wishes come true this year. Love you lots!',
  photos: [],
  music: '',
};

export function storageReady() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function adminReady() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

function text(value) {
  return value === undefined || value === null ? '' : String(value);
}

export function sanitizeConfig(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('ভুল ডেটা পাঠানো হয়েছে');
  }
  if (data.__reset) return structuredClone(DEFAULT_CONFIG);

  const name = text(data.recipientName).trim().slice(0, 40);
  if (!name) throw new Error('প্রাপকের নাম লিখো');

  const ageText = text(data.age).trim();
  const age = Number(ageText);
  if (ageText === '' || !Number.isInteger(age) || age < 0 || age > 150) {
    throw new Error('বয়স ০ থেকে ১৫০ এর মধ্যে পূর্ণ সংখ্যা হতে হবে');
  }

  const sender = text(data.senderName).trim().slice(0, 40);
  if (!sender) throw new Error('প্রেরকের নাম লিখো');

  const message = text(data.message).replace(/\r\n/g, '\n').trim();
  if (message.length > 2000) throw new Error('চিঠি ২০০০ অক্ষরের বেশি হবে না');

  if (!Array.isArray(data.photos)) throw new Error('ছবির তালিকা ঠিক নেই');
  const photos = data.photos
    .map((p) => text(p).trim())
    .filter((p) => /^https?:\/\//.test(p))
    .slice(0, MAX_PHOTOS);

  const music = text(data.music).trim();
  if (music && !/^https?:\/\//.test(music)) {
    throw new Error('মিউজিকের লিংক https:// দিয়ে শুরু হতে হবে');
  }

  return { recipientName: name, age, senderName: sender, message, photos, music: music.slice(0, 500) };
}

export async function readConfig() {
  if (!storageReady()) return structuredClone(DEFAULT_CONFIG);
  try {
    const { blobs } = await list({ prefix: CONFIG_PATH, limit: 5 });
    const hit = blobs.find((b) => b.pathname === CONFIG_PATH);
    if (!hit) return structuredClone(DEFAULT_CONFIG);
    const res = await fetch(hit.url, { cache: 'no-store' });
    if (!res.ok) return structuredClone(DEFAULT_CONFIG);
    return sanitizeConfig(await res.json());
  } catch (err) {
    console.error('readConfig failed:', err);
    return structuredClone(DEFAULT_CONFIG);
  }
}

export async function writeConfig(cfg) {
  await put(CONFIG_PATH, JSON.stringify(cfg, null, 2), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
}

export async function uploadPhoto(dataUrl) {
  const match = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
  if (!match || !ALLOWED_MIME[match[1]]) {
    throw new Error('শুধু JPG, PNG, WEBP বা GIF ছবি দেওয়া যাবে');
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) throw new Error('ছবিটি খালি');
  if (buffer.length > MAX_UPLOAD_BYTES) throw new Error('ছবি খুব বড়, আরেকটি ছোট ছবি দাও');

  const ext = ALLOWED_MIME[match[1]];
  const pathname = 'birthday-gift/photos/' + randomUUID() + '.' + ext;
  const blob = await put(pathname, buffer, {
    access: 'public',
    addRandomSuffix: false,
    contentType: match[1],
    cacheControlMaxAge: 31536000,
  });
  return blob.url;
}


export async function createOneTimeLink({ occasion, expiresInHours }) {
  if (!storageReady()) throw new Error('Vercel Blob storage সংযুক্ত নেই');
  const { randomBytes, createHash } = await import('node:crypto');
  const code = randomBytes(18).toString('base64url');
  const hash = createHash('sha256').update(code).digest('hex');
  const expiresAt = Date.now() + expiresInHours * 60 * 60 * 1000;
  const gift = await readConfig();
  const record = { occasion: String(occasion || 'Birthday').slice(0,40), createdAt: Date.now(), expiresAt, used: false, gift };
  await put(LINK_PREFIX + hash + '.json', JSON.stringify(record), { access: 'public', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json', cacheControlMaxAge: 0 });
  return { code, expiresAt };
}

export async function redeemOneTimeLink(code) {
  if (!storageReady()) throw new Error('Gift storage is unavailable');
  const { createHash } = await import('node:crypto');
  const hash = createHash('sha256').update(String(code || '')).digest('hex');
  const pathname = LINK_PREFIX + hash + '.json';
  const { blobs } = await list({ prefix: pathname, limit: 5 });
  const blob = blobs.find((b) => b.pathname === pathname);
  if (!blob) { const e = new Error('লিংকটি সঠিক নয়'); e.status = 404; throw e; }
  const response = await fetch(blob.url, { cache: 'no-store' });
  if (!response.ok) throw new Error('লিংক যাচাই করা যায়নি');
  const record = await response.json();
  if (record.used || Date.now() > record.expiresAt) { const e = new Error('লিংকটি আগে ব্যবহার হয়েছে অথবা মেয়াদ শেষ'); e.status = 410; throw e; }
  record.used = true; record.usedAt = Date.now();
  await put(pathname, JSON.stringify(record), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 0 });
  const cfg = record.gift || await readConfig();
  return { recipientName: cfg.recipientName, age: cfg.age, senderName: cfg.senderName, message: cfg.message, photos: cfg.photos, music: cfg.music, occasion: record.occasion };
}
