import { put, list } from '@vercel/blob';
import { randomUUID } from 'node:crypto';

export const APP = 'BirthdayGift';
export const VERSION = '3.0.0';
export const CONFIG_PATH = 'birthday-gift/config.json';
export const MAX_PHOTOS = 150;
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 3 * 1024 * 1024;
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
  coverLabel: 'A SPECIAL GIFT',
  coverMessage: 'made this just for you.',
  openButtonText: 'Open the gift',
  pages: {
    open: { title: 'For {name}', subtitle: 'From {sender} — made this just for you.', kicker: 'A SPECIAL GIFT', background: '#fff6f0', color: '#3a1f14', image: '' },
    intro: { title: 'A little surprise', subtitle: 'Something special is waiting for you.', kicker: '', background: '#ffd6e4', color: '#5a1a33', image: '' },
    reveal: { title: 'Happy Birthday, {name}!', subtitle: 'and just like that, you are turning {age} ✨', kicker: "it's officially your day", background: '#ffd6e4', color: '#5a1a33', image: '' },
    cake: { title: 'First things first 🎂', subtitle: 'Baking something sweet...', kicker: 'Make a wish 🕯️', background: '#1a0d2b', color: '#ffffff', image: '' },
    envelope: { title: 'One last thing, {name}...', subtitle: '{sender} wrote you a letter.', kicker: '👆 Tap to open your letter', background: '#1a0d2b', color: '#ffffff', image: '' },
    letter: { title: 'Dear {name},', subtitle: 'tap to finish • tap again to continue', kicker: '', background: '#1a0d2b', color: '#ffffff', image: '' },
    party: { title: '', subtitle: '', kicker: 'Skip ›', background: '#1a0d2b', color: '#ffffff', image: '' },
    finale: { title: 'HAPPY BIRTHDAY', subtitle: 'Made with love just for you — {sender}', kicker: 'tap anywhere to watch again', background: '#1a0d2b', color: '#ffffff', image: '' },
  },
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

  const coverLabel = text(data.coverLabel ?? DEFAULT_CONFIG.coverLabel).trim().slice(0, 60);
  const coverMessage = text(data.coverMessage ?? DEFAULT_CONFIG.coverMessage).trim().slice(0, 100);
  const openButtonText = text(data.openButtonText ?? DEFAULT_CONFIG.openButtonText).trim().slice(0, 40);
  if (!openButtonText) throw new Error('গিফট খোলার বাটনের লেখা দিতে হবে');

  const pageKeys = Object.keys(DEFAULT_CONFIG.pages);
  const pages = {};
  for (const key of pageKeys) {
    const src = data.pages && typeof data.pages[key] === 'object' ? data.pages[key] : {};
    const base = DEFAULT_CONFIG.pages[key];
    const background = text(src.background || base.background).trim();
    const color = text(src.color || base.color).trim();
    const image = text(src.image || '').trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(background) || !/^#[0-9a-fA-F]{6}$/.test(color)) {
      throw new Error('প্রতিটি পেজের রং অবশ্যই HEX রঙ হতে হবে');
    }
    if (image && !/^https?:\/\//.test(image)) throw new Error('পেজের ব্যাকগ্রাউন্ড ছবির লিংক https:// দিয়ে শুরু হতে হবে');
    pages[key] = {
      title: text(src.title ?? base.title).slice(0, 140),
      subtitle: text(src.subtitle ?? base.subtitle).slice(0, 220),
      kicker: text(src.kicker ?? base.kicker).slice(0, 100),
      background, color, image: image.slice(0, 500),
    };
  }

  return {
    recipientName: name,
    age,
    senderName: sender,
    message,
    photos,
    music: music.slice(0, 500),
    coverLabel,
    coverMessage,
    openButtonText,
    pages,
  };
}

export async function readConfig() {
  if (!storageReady()) return structuredClone(DEFAULT_CONFIG);
  try {
    const { blobs } = await list({ prefix: CONFIG_PATH, limit: 5 });
    const hit = blobs.find((b) => b.pathname === CONFIG_PATH);
    if (!hit) return structuredClone(DEFAULT_CONFIG);
    const res = await fetch(hit.url, { cache: 'no-store' });
    if (!res.ok) throw new Error('Blob ফাইল পড়তে HTTP ' + res.status + ' উত্তর দিয়েছে');
    return sanitizeConfig(await res.json());
  } catch (err) {
    console.error('readConfig failed:', err);
    throw new Error('Vercel Blob থেকে গিফটের তথ্য পড়া যায়নি। Blob Store ও BLOB_READ_WRITE_TOKEN পরীক্ষা করো।');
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


export async function uploadAudio(dataUrl) {
  const match = /^data:(audio\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
  const allowed = new Set(['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm']);
  if (!match || !allowed.has(match[1].toLowerCase())) throw new Error('MP3, M4A, AAC, OGG, WAV বা WEBM অডিও ফাইল দাও');
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length) throw new Error('অডিও ফাইলটি খালি');
  if (buffer.length > MAX_AUDIO_BYTES) throw new Error('অডিও ফাইল সর্বোচ্চ ৩ MB হতে পারবে');
  const ext = ({'audio/mpeg':'mp3','audio/mp3':'mp3','audio/mp4':'m4a','audio/aac':'aac','audio/ogg':'ogg','audio/wav':'wav','audio/x-wav':'wav','audio/webm':'webm'})[match[1].toLowerCase()];
  const blob = await put('birthday-gift/music/' + randomUUID() + '.' + ext, buffer, {
    access: 'public', addRandomSuffix: false, contentType: match[1].toLowerCase(), cacheControlMaxAge: 31536000,
  });
  return blob.url;
}
