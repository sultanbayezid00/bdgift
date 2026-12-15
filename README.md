# Birthday Gift Studio — Version 3.0.0 🎁

Birthday Gift ওয়েব অ্যাপ: পাবলিক Gift Page এবং password-protected Admin Dashboard। V3-তে আগের animation/photo/letter flow রেখে প্রতিটি screen-এর লেখা, background colour, text colour ও background image URL আলাদাভাবে কাস্টমাইজ করা যায়। Music URL অথবা নিজের audio file upload—দুটিই সমর্থিত।

## V3 Features
- ৮টি screen আলাদাভাবে customize: Cover, Surprise, Reveal, Cake, Envelope, Letter, Photo Party, Finale।
- প্রতিটি screen-এর title, subtitle, ছোট নির্দেশনা, background colour, text colour ও background image URL।
- `{name}`, `{age}`, `{sender}` placeholder স্বয়ংক্রিয়ভাবে বসে।
- MP3/M4A/AAC/OGG/WAV/WEBM URL অথবা নিজের audio file upload (সর্বোচ্চ ৩ MB)।
- Photo upload + photo URL + slideshow order।
- HttpOnly, SameSite admin session cookie; password browser storage-এ রাখা হয় না।
- Backup export/import, preview, save, reset।

## গুরুত্বপূর্ণ: Vercel Blob Store Type
এই build-এর ছবি, অডিও এবং gift config public website থেকে সরাসরি পড়া হয়। তাই **Vercel Blob Store অবশ্যই Public access store হতে হবে**। Private store-এর token দিয়ে `access: 'public'` upload করলে `cannot use public access on private store` conflict হবে।

যদি বর্তমানে Private Blob Store থাকে:
1. পুরোনো Store delete কোরো না; আগে backup রেখে দাও।
2. Vercel Dashboard → Storage → Create → Blob Store তৈরি করার সময় **Public** access নির্বাচন করো।
3. নতুন Public store-টি এই Vercel project-এর সঙ্গে Connect করো।
4. Project → Settings → Environment Variables-এ `BLOB_READ_WRITE_TOKEN` নতুন Public store-এর token হয়েছে কি না নিশ্চিত করো। পুরোনো private token-এর duplicate value থাকলে সরিয়ে নতুন token বসাও।
5. `ADMIN_PASSWORD` সেট আছে কি না দেখো। চাইলে আলাদা দীর্ঘ random `ADMIN_SESSION_SECRET` দাও।
6. Redeploy করো।

Public Blob-এ gift content, ছবি ও গান থাকবে—এগুলো recipient-এর কাছে দেখানোর জন্য public। Admin password, session secret বা অন্য কোনো secret কখনো Blob config-এ রাখা হয় না।

## GitHub → Vercel Deploy
- ZIP-এর ভেতরের সব ফাইল সরাসরি GitHub repository root-এ রাখবে: `index.html`, `api/`, `lib/`, `package.json`, `package-lock.json`, `vercel.json`।
- Vercel → Project Settings → Build and Deployment → Root Directory ফাঁকা রাখবে যদি ফাইলগুলো repository root-এ থাকে।
- Framework Preset: Other; Build Command এবং Output Directory সাধারণত override করার দরকার নেই।
- Node.js 26.x runtime ব্যবহার করা হয়েছে।
- GitHub-এ commit/push করলে Vercel connected থাকলে স্বয়ংক্রিয় deployment হবে; না হলে Deployments → Redeploy।

## Environment Variables
- `ADMIN_PASSWORD` — Admin login password (required)।
- `ADMIN_SESSION_SECRET` — optional, strong random secret recommended।
- `BLOB_READ_WRITE_TOKEN` — connected Public Blob Store token (required for save/upload)।

`.env.local` বা secret token GitHub-এ commit করবে না। `.env.example`-এ শুধু placeholder আছে।

## URLs
- Gift page: `https://YOUR-PROJECT.vercel.app/`
- Admin: `https://YOUR-PROJECT.vercel.app/admin`
- Health check: `https://YOUR-PROJECT.vercel.app/api/status`
- Gift data: `https://YOUR-PROJECT.vercel.app/api/gift`

Health check-এ version `3.0.0`, `storage: true`, `adminEnabled: true` থাকা উচিত।

## Upload Limits
- Photo: up to 3 MB per compressed upload; maximum 150 photos.
- Audio: up to 3 MB per file.
- Audio uploads use browser Base64 request and therefore intentionally have a small file-size limit to stay under serverless request limits.

## Local development
```bash
npm install
npx vercel dev
```
Set `ADMIN_PASSWORD`, `BLOB_READ_WRITE_TOKEN`, and optionally `ADMIN_SESSION_SECRET` in local `.env.local`. Never commit `.env.local`.
