# GIFT STUDIO V4.1 — বাংলা ডিপ্লয়মেন্ট গাইড

## ১) GitHub-এ আপলোড

1. ZIP Extract করো।
2. `gift-studio-v4.1` ফোল্ডারের ভেতরের সব ফাইল ও ফোল্ডার GitHub repository-এর root-এ রাখো। `api`, `lib`, `scripts`, `index.html`, `package.json` সরাসরি root-এ থাকতে হবে।
3. আগে আলাদা branch (যেমন `gift-studio-v4`) ব্যবহার করো, যাতে বর্তমান Live V3.1 অক্ষত থাকে।
4. Vercel-এ একই Existing Project-এর Preview Deployment পরীক্ষা করো। আলাদা Vercel Project বাধ্যতামূলক নয়।

## ২) Public Blob Store

1. Vercel Project → Storage → Create → Blob-এ যাও।
2. Store তৈরির সময় অবশ্যই **Public** access নির্বাচন করো।
3. Store-টি তোমার Existing Vercel Project-এর সঙ্গে Connect করো।
4. বর্তমান Project-এ আগে থেকেই Public Blob Store সংযুক্ত থাকলে সেটিই ব্যবহার করা যাবে; নতুন Store বাধ্যতামূলক নয়।
5. Vercel-এর স্বাভাবিক OIDC connection `BLOB_STORE_ID` ও `VERCEL_OIDC_TOKEN` সরবরাহ করে। Static token সাধারণত প্রয়োজন হয় না।

## ৩) Environment Variables

Vercel → Project → Settings → Environment Variables-এ যাচাই করো:

- `ADMIN_PASSWORD`: এই build-এর চাওয়া password `ADMIN1234`। যদি পুরোনো `ADMIN_PASSWORD` আগে থেকেই থাকে, সেটির value-ও `ADMIN1234` করে Save করো।
- `BLOB_DATA_ENCRYPTION_KEY`: কমপক্ষে ৩২ অক্ষরের random secret। একবার তৈরি করে স্থায়ীভাবে রাখবে।
- Blob Store Connect করলে `BLOB_STORE_ID` ও `VERCEL_OIDC_TOKEN` Vercel নিজে যোগ করে।

Secret বানানোর উদাহরণ (Terminal):

```bash
openssl rand -base64 48
```

এটি `BLOB_DATA_ENCRYPTION_KEY`-এ বসাও। আলাদা `ADMIN_SESSION_SECRET` আর লাগবে না; session signing key এই master key থেকে স্বয়ংক্রিয়ভাবে derive হয়। পুরোনো dedicated `ADMIN_SESSION_SECRET` থাকলে backward compatibility-এর জন্য সেটি ব্যবহার হবে।

**গুরুত্বপূর্ণ:** `BLOB_DATA_ENCRYPTION_KEY` বদলালে আগে সংরক্ষিত encrypted gift configuration ও link record আর পড়া যাবে না। এটি হারাবে না বা বদলাবে না।

## ৪) ব্যবহার করার নিয়ম

1. তোমার স্বাভাবিক ডোমেইন খুলবে: `https://তোমার-ডোমেইন/`। `/admin` লিখতে হবে না।
2. Password হিসেবে `ADMIN1234` দাও (অথবা Vercel Environment Variable-এ যে value সেট করেছো)।
3. Creator Panel-এ Birthday Gift বা New Year Garden নির্বাচন করো।
4. নাম, বয়স/সাল, ছবি, চিঠি, মিউজিক, page text ও theme কাস্টমাইজ করো।
5. Save করে Preview দেখো।
6. Share সেকশন থেকে ১ ঘণ্টা, ২৪ ঘণ্টা, ৩ দিন বা ৭ দিনের Temporary Gift Link তৈরি করো। চাইলে আলাদা Gift Password দাও।
7. লিংকটি কপি করে প্রাপককে পাঠাও। প্রাপক `/?gift=...` লিংকে গিফট দেখবে।
8. পুরোনো `/admin` URL এখন স্বয়ংক্রিয়ভাবে `/`-এ redirect হবে।

## ৫) Public Blob সম্পর্কে

- ছবি Public Blob-এ রাখা হয়। যার কাছে আসল Blob URL থাকবে, সে ছবিটি সরাসরি দেখতে পারবে; Temporary Gift Link-এর Password এই raw URL-কে private করে না।
- Temporary Gift Link হলো bearer link: যার কাছে লিংক থাকবে সে এটি খুলতে পারবে। Optional Gift Password আলাদা মাধ্যমে পাঠালে অতিরিক্ত সুরক্ষা দেয়।
- V3-এর ছবি V4-এ স্বয়ংক্রিয়ভাবে migrate হয় না। V4 Creator Panel থেকে দরকারি ছবি পুনরায় upload করতে হবে।
- এই build-এর password `ADMIN1234` সহজে অনুমান করা যায়। Public audience-এর জন্য খোলার আগে Vercel-এ `ADMIN_PASSWORD`-কে দীর্ঘ ও অনন্য password-এ পরিবর্তন করো।

## ৬) পরীক্ষা

```bash
npm ci
npm run check
npx vercel dev
```

`npm run check` syntax, duplicate HTML ID, DOM reference, root/editor routing assumptions এবং auth key derivation smoke test করে। বাস্তব Vercel Preview-এ login, Public Blob upload/read, gift preview, link create/redeem, optional PIN এবং revoke পরীক্ষা করে তারপর Production-এ merge করবে।
