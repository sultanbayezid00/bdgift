# GIFT STUDIO — V4.0.0

A Vercel-ready, mobile-friendly gift experience with two active stages: **Birthday Gift** and **New Year Garden**. The New Year stage is inspired by the uploaded reference video: a dreamy twilight flower garden, a personal photo portrait, a custom headline, then a private letter and photo memories.

## What is included

- Admin dashboard at `/admin` with server-verified admin login.
- Two occasion presets only for this release: Birthday and New Year.
- Birthday sequence: intro, birthday reveal, cake, envelope, letter, photo slideshow and finale.
- New Year sequence: animated flower garden, first-photo portrait, editable headline/year, letter, photo slideshow and finale.
- Theme Studio: Garden, Rose, Midnight and Gold presets, plus background/accent/text color pickers.
- Restored page-by-page editor for the eight Birthday screens: title, subtitle, kicker, background color and text color.
- Editable New Year headline, garden message and year; editable cover button text.
- Recipient/sender details, birthday age, New Year year, letter, photos and optional music URL.
- Images are compressed in the browser and uploaded into **Private Vercel Blob**. The app streams them only after admin-session or valid gift-link authorization.
- Multiple independent temporary links can be created for a saved gift. Each link snapshots the gift when it is created, can be opened repeatedly until expiry, and can optionally require a separate 8–64 character password.
- Link lifetimes: 1 hour, 24 hours, 3 days or 7 days. Links created in the currently open dashboard session are listed and individually revocable. The on-page history clears after refresh; issued links remain active until expiry or revocation.
- Backup export/import, preview mode, reset, and logout.

## Deploy on Vercel

1. Extract this ZIP and push the **contents** of this folder to the root of a GitHub repository (do not add an extra parent folder).
2. Import the repository in Vercel. Framework Preset: **Other**. Root Directory: `./`. Build Command and Output Directory can remain empty.
3. Create a **new Private Blob store** and connect it to this Vercel project. Use Vercel Dashboard → Storage → Create → Blob → choose **Private**. Do not connect the old V3 public store.
4. Add these environment variables in Vercel → Project → Settings → Environment Variables (Production and Preview only when intended):
   - `ADMIN_PASSWORD`: a long, unique admin login password.
   - `ADMIN_SESSION_SECRET`: at least 32 random characters. Generate with `openssl rand -base64 48`. Keep it stable.
   - `BLOB_STORE_ID`: usually injected automatically when the private store is connected.
   - `BLOB_READ_WRITE_TOKEN`: only needed for local development or non-Vercel use; it must belong to the new Private Blob store. Vercel Functions use OIDC by default when configured.
5. Redeploy after setting the variables. Open `/admin`, log in, choose Birthday or New Year, fill the recipient and sender details, upload images, edit the theme, and press Save.
6. Open Share → choose the link expiry → optionally set a gift password → create the temporary link → copy and send it. The same link works repeatedly until it expires or is revoked.

### Local development

- Node.js 22 or newer (Vercel currently supports 22.x, 24.x and 26.x; new projects default to 26.x).
- `npm ci`
- `npm run check`
- `npx vercel dev` (requires a linked Vercel project and a Private Blob store/token).

## Important migration notes

- Vercel Blob access mode is selected when a store is created; it cannot be changed from Public to Private later. V4 therefore requires a **new Private Blob store**.
- Photos uploaded by V3.0/V3.1 to the older Public Blob store remain public at their old URLs. V4 does not magically privatize those existing files. Re-upload the photos into V4, then delete old public blobs from the old store if you no longer want their URLs to work.
- V3.1 gift-link records and public config are not imported. Create a new V4 gift and issue fresh temporary links.
- For privacy, V4 does not accept arbitrary external photo URLs; upload images through the admin panel. Music remains an external HTTPS URL and is not made private by this app.
- The temporary URL is a bearer link: anyone who has the URL can attempt to open it. Set a separate Gift Password and send it through a different channel when stronger protection is needed. This is not identity verification and the recipient can still forward both pieces of information.
- The optional Gift Password is separate from the admin login password. The admin password is intentionally not editable in the webpage; change `ADMIN_PASSWORD` in Vercel Environment Variables and redeploy.

## Security notes

- Admin auth uses a signed, 8-hour HttpOnly session cookie. The admin password is never returned to the browser. Changing `ADMIN_SESSION_SECRET` invalidates existing admin and viewer cookies.
- Private photo requests require either an active admin session or a viewer cookie minted after a valid temporary link (and optional password) is redeemed. Private photo paths alone do not authorize reads.
- Revoking a link deletes its private link record; subsequent media requests for that link are rejected. A currently streaming response cannot be recalled after it has started.
- Gift links are reusable by design until expiry; separate creates produce independent links/snapshots. This is not one-time-use.
- A distributed login/PIN rate limiter is not included. Configure Vercel Firewall/rate limiting before exposing the admin login publicly.
- A link record that expires is denied on the next request; automatic scheduled cleanup of unvisited expired records is not included.
- Avoid putting highly sensitive material into a gift letter. A person who can unlock the gift can read and save its contents.

## Checks

Run `npm run check` for JavaScript syntax, duplicate HTML ID and literal DOM-reference checks. Development review also ran mocked storage/API flows for private config and photo handling, PIN validation, reusable links, revoke, and media authorization. The mock test does not replace a live Vercel deployment test: storage credentials, Private Blob access mode, cookies and real browser flows must be verified after deployment.
