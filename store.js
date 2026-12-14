import { put, list } from '@vercel/blob';
import { randomUUID } from 'node:crypto';

export const APP = 'BirthdayGift';
export const CONFIG_PATH = 'birthday-gift/config.json';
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
