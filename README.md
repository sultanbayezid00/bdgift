# Birthday Gift 🎁

ব্যক্তিগত বার্থডে গিফট পেজ + পাসওয়ার্ড-সুরক্ষিত অ্যাডমিন প্যানেল। Vercel-এ deploy করা যায়, কম্পিউটার বন্ধ থাকলেও লিংক কাজ করে।

## ফোল্ডার

```
index.html        গিফট পেজ + অ্যাডমিন প্যানেল (একটাই ফাইল)
api/gift.js       গিফট ডেটা (সবার জন্য খোলা)
api/login.js      অ্যাডমিন পাসওয়ার্ড যাচাই
api/config.js     সেটিংস পড়া / সেভ (অ্যাডমিন)
api/upload.js     ছবি আপলোড (অ্যাডমিন)
api/status.js     সার্ভার অবস্থা
lib/store.js      Blob স্টোরেজ ও ডেটা যাচাই
lib/http.js       রেসপন্স, অ্যাডমিন চেক
vercel.json       রাউটিং (/admin, /gift)
package.json      @vercel/blob ডিপেন্ডেন্সি
```

## Deploy (GitHub → Vercel)

1. GitHub-এ নতুন repo বানাও (যেমন `birthday-gift`) এবং এই সব ফাইল আপলোড করো।
   অথবা টার্মিনালে:
   ```bash
   git init && git add . && git commit -m "birthday gift"
   git branch -M main && git remote add origin https://github.com/<তোমার-নাম>/birthday-gift.git
   git push -u origin main
   ```
2. [vercel.com](https://vercel.com) → **Add New → Project** → GitHub repo টা select করো → **Deploy**।
3. ডাটাবেস যোগ করো: Vercel Dashboard → তোমার প্রজেক্ট → **Storage** → **Create** → **Blob** → প্রজেক্টের সাথে **Connect** করো।
   এতে `BLOB_READ_WRITE_TOKEN` নিজে থেকে যুক্ত হবে।
4. অ্যাডমিন পাসওয়ার্ড সেট করো: **Settings → Environment Variables** → Name: `ADMIN_PASSWORD`, Value: তোমার পাসওয়ার্ড → Save।
5. **Deployments** থেকে সর্বশেষ deployment-এ **Redeploy** করো (নতুন env variable কার্যকর হওয়ার জন্য)।

## ব্যবহার

- অ্যাডমিন প্যানেল: `https://<তোমার-প্রজেক্ট>.vercel.app/admin` — পাসওয়ার্ড দিয়ে লগইন।
- গিফট লিংক: `https://<তোমার-প্রজেক্ট>.vercel.app/` — এটা যাকে খুশি পাঠাও।
- কম্পিউটার বন্ধ থাকলেও গিফট লিংক কাজ করবে, কারণ সবকিছু Vercel-এ চলে।

## পরের আপডেট

কোড বদলে GitHub-এ `git push` করলেই Vercel নিজে থেকে নতুন version deploy করে।

## লিমিট

- একটা ছবি আপলোডের আগে ব্রাউজারে ছোট (১৬০০px, ~২.৬ MB এর নিচে) করা হয়।
- সর্বোচ্চ ১৫০টি ছবি।
- মুছে ফেলা ছবির ফাইল Blob-এ থেকে যায় (তালিকা থেকে সরে যায়)। দরকার হলে Vercel Dashboard থেকে মুছতে পারো।
- Vercel Blob-এর free plan-এ storage সীমা আছে; অনেক বড় ছবি দিলে plan দেখে নিও।

## লোকাল টেস্ট (ঐচ্ছিক)

```bash
npm install
npx vercel dev
```
ADMIN_PASSWORD ও BLOB_READ_WRITE_TOKEN ছাড়াও পেজ খুলবে; তবে সেভ ও আপলোড করতে Blob token লাগবে।
