# GIFT STUDIO V4.0 — বাংলা ডিপ্লয়মেন্ট গাইড

## ১) GitHub-এ আপলোড

1. ZIP Extract করো।
2. `gift-studio-v4.0` ফোল্ডারের **ভেতরের সব ফাইল ও ফোল্ডার** GitHub repository-এর root-এ আপলোড করো। `api`, `lib`, `scripts` ফোল্ডারগুলো root-এ থাকতে হবে; বাড়তি parent folder-এর ভিতরে রেখো না।
3. GitHub repository-টি Vercel-এ Import করো। Framework Preset `Other` রাখো। Build Command ও Output Directory ফাঁকা রাখা যাবে।

## ২) Private Blob Store তৈরি

1. Vercel Project → Storage → Create → Blob-এ যাও।
2. Store তৈরির সময় access অবশ্যই **Private** নির্বাচন করো।
3. নতুন store-টি এই Vercel project-এর সঙ্গে Connect করো।
4. V4-এর জন্য পুরোনো V3 Public Blob Store ব্যবহার কোরো না। Public Store পরে Private করা যায় না; নতুন Private Store লাগবে।

## ৩) Environment Variables

Vercel → Project → Settings → Environment Variables-এ নিচের দুটি variable যোগ করো:

- `ADMIN_PASSWORD`: Admin Panel-এ লগইনের জন্য শক্তিশালী, আলাদা পাসওয়ার্ড।
- `ADMIN_SESSION_SECRET`: কমপক্ষে ৩২ অক্ষরের random secret।

Secret বানাতে নিজের কম্পিউটারের Terminal-এ চালাতে পারো:

```bash
openssl rand -base64 48
```

Private Blob Store Connect করলে Vercel সাধারণত `BLOB_STORE_ID` এবং OIDC credential নিজে যোগ করে। Local development-এ দরকার হলে `.env.example` দেখে Private Store-এর `BLOB_READ_WRITE_TOKEN` ব্যবহার করো।

Environment Variables Production-এ যোগ করে Save করো, তারপর Redeploy করো।

## ৪) Admin Panel ব্যবহার

- `https://তোমার-ডোমেইন/admin` খুলে Admin password দিয়ে লগইন করো।
- Birthday Gift অথবা New Year Garden বেছে নাও।
- নাম, বয়স/সাল, চিঠি, ছবি, মিউজিক, Theme এবং Birthday-এর আটটি পেজের লেখা ও রং বদলাও।
- Save চাপো। তারপর Share থেকে লিংকের মেয়াদ বেছে Temporary Link তৈরি করো।
- একই গিফটের জন্য একাধিক আলাদা লিংক তৈরি করা যায়। Admin পেজ খোলা থাকা অবস্থায় তৈরি লিংকগুলোর তালিকা দেখা ও আলাদা করে Revoke করা যায়। পেজ Refresh করলে তালিকাটি মুছে যায়; তবে তৈরি করা লিংক মেয়াদ শেষ না হওয়া পর্যন্ত চালু থাকবে। তাই লিংক নিজের কাছে নিরাপদে রেখে দাও।
- Gift Password চাইলে অন্তত ৮ অক্ষরের দাও। Password অন্য মাধ্যমে পাঠাও, লিংকের সঙ্গে একই মেসেজে নয়।

## ৫) পাসওয়ার্ড ও গোপনীয়তা

- Admin login password ওয়েবপেজে edit করা হয় না। বদলাতে Vercel Environment Variables-এ `ADMIN_PASSWORD` বদলে Redeploy করো।
- Gift Password প্রতিটি নতুন লিংক তৈরির সময় আলাদাভাবে নির্ধারণ করা যায়।
- Temporary link একটি bearer link: যার কাছে লিংক থাকবে সে সেটি খোলার চেষ্টা করতে পারবে। আলাদা Gift Password অতিরিক্ত সুরক্ষা দেয়, কিন্তু recipient-এর পরিচয় যাচাই করে না।
- V3 Public Blob-এ আগে আপলোড করা ছবি পুরোনো URL-এ public-ই থাকবে। দরকারি ছবি V4 Admin থেকে আবার আপলোড করো, তারপর পুরোনো Public Blob থেকে আগের ছবি delete করো।

## ৬) Local check

Node.js 22 বা নতুন সংস্করণ লাগবে। তারপর:

```bash
npm ci
npm run check
npx vercel dev
```

`npm run check` JavaScript syntax, HTML duplicate ID এবং literal DOM reference যাচাই করে। Live Vercel deployment-এ Private Blob, environment variable, cookie এবং browser flow আলাদা করে পরীক্ষা করতে হবে।
