# Birthday Gift — Version 2.0.0 🎁

বাংলা/ইংরেজি Birthday Gift ওয়েব অ্যাপ। এতে দুটি আলাদা অংশ আছে: সাধারণ Gift Panel (যাকে লিংক পাঠাবে) এবং পাসওয়ার্ড-সুরক্ষিত Admin Panel (শুধু তোমার জন্য)। আগের অ্যানিমেশন, লেআউট, ছবি স্লাইডশো, চিঠি, মিউজিক, প্রিভিউ ও ব্যাকআপ রাখা হয়েছে।

## V2-তে কী ঠিক/যোগ করা হয়েছে

- `/admin` এবং `/admin/`—দুই URL-এই Admin Panel খোলে।
- API উত্তর HTML/404 হলে এখন সেটি স্পষ্টভাবে জানাবে; ভুল করে সব সমস্যাকে “সার্ভারের সাথে যোগাযোগ হচ্ছে না” বলা হবে না।
- API response no-cache করা হয়েছে; Config read error আর চুপচাপ ডিফল্ট ডেটা দেখিয়ে লুকানো হবে না।
- Admin password আর `sessionStorage`-এ রাখা হয় না; ১২ ঘণ্টার HttpOnly, SameSite cookie session ব্যবহার হয়।
- Admin থেকে প্রথম Gift screen-এর ছোট শিরোনাম, প্রেরকের পরের লাইন এবং Open বাটনের লেখা বদলানো যায়।
- পুরোনো V1 config পড়লেও নতুন Cover field-গুলোর ডিফল্ট মান স্বয়ংক্রিয়ভাবে বসবে।
- Node.js 26.x (Vercel-এর বর্তমান ডিফল্ট) নির্ধারণ করা হয়েছে (Blob SDK v2-এর জন্য)।

## ফোল্ডার কাঠামো

```text
index.html        Gift Panel + Admin Panel
api/gift.js       সাধারণ Gift Panel-এর ডেটা
api/login.js      Admin login + secure cookie session
api/logout.js     Admin logout
api/config.js     Admin config read/save
api/upload.js     Admin image upload
api/status.js     API/deployment status
lib/store.js      Vercel Blob data storage + validation
lib/http.js       JSON response + secure Admin session
vercel.json       Vercel routes/cache headers
package.json      Node dependency + runtime version
```

## Deploy (GitHub → Vercel)

**গুরুত্বপূর্ণ:** Vercel Project-এর Root Directory-তে `index.html`, `api/`, `lib/`, `package.json` এবং `vercel.json` একই স্তরে থাকতে হবে।

- GitHub repository-তে ZIP-এর ভেতরের `bdgift` ফোল্ডারের *ভেতরের সব ফাইল* repo root-এ রাখো; অথবা repository-তে `bdgift/` ফোল্ডার থাকলে Vercel → Project → Settings → Build and Deployment → Root Directory-তে `bdgift` নির্বাচন করো।
- Vercel-এ Node.js 26.x নির্বাচন করো।
- Vercel Project → Storage → Create → Blob → Connect to Project করো। এতে `BLOB_READ_WRITE_TOKEN` যুক্ত হবে।
- Vercel Project → Settings → Environment Variables-এ `ADMIN_PASSWORD` যোগ করো। শক্তিশালী পাসওয়ার্ড ব্যবহার করো। চাইলে আলাদা `ADMIN_SESSION_SECRET` যোগ করতে পারো; না দিলে session signature-এর জন্য `ADMIN_PASSWORD` ব্যবহার হবে।
- Environment Variables যোগ/পরিবর্তনের পর Redeploy করো।

## ব্যবহার

- সাধারণ Gift Panel: `https://<project>.vercel.app/`
- Admin Panel: `https://<project>.vercel.app/admin` (শেষে `/` দিলেও কাজ করবে)
- V2 Admin Panel-এ `পেজের লেখা` অংশ থেকে প্রথম স্ক্রিনের লেখা বদলানো যায়। `গিফট তথ্য`, `চিঠি`, `ছবি`, `মিউজিক`-ও আগের মতো থাকবে।

## API পরীক্ষা

Deploy সম্পন্ন হলে ব্রাউজারে এই URL খুলে JSON দেখা উচিত:

- `https://<project>.vercel.app/api/status`
- `https://<project>.vercel.app/api/gift`

`/api/status`-এ `version: "2.0.0"` আসা উচিত। যদি API URL-এ HTML/404 আসে, তবে Vercel Project Root Directory-তে `api/` ফোল্ডার নেই বা ভুল folder deploy হয়েছে—Root Directory ঠিক করে Redeploy করো।

## Local test

```bash
npm install
npx vercel dev
```

লোকাল Admin login ও data save পরীক্ষা করতে `.env.local`-এ `ADMIN_PASSWORD`, `BLOB_READ_WRITE_TOKEN` (Vercel Blob token) এবং প্রয়োজনে `ADMIN_SESSION_SECRET` দাও। `.env.local` কখনো GitHub-এ upload করবে না।

## সীমাবদ্ধতা

- সর্বোচ্চ ১৫০টি ছবি। JPG/PNG/WEBP/GIF সমর্থিত; HEIC সরাসরি আপলোডের নিশ্চয়তা নেই।
- ছবি ১৬০০px-এর মধ্যে compress করা হয়; একেকটি আপলোড সর্বোচ্চ প্রায় ৩ MB।
- V2-র Admin editor নিরাপদভাবে পেজের লেখা/কনটেন্ট বদলায়; arbitrary HTML/JavaScript source editor যোগ করা হয়নি, কারণ ভুল কোড দিলে পুরো পেজ ভেঙে যেতে পারে।
