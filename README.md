# GIFT STUDIO V4.1

A Birthday and New Year gift creator with a password-protected Creator Panel at the root domain and Vercel Public Blob storage.

## Features

- Root domain (`/`) opens the Creator Panel login; no `/admin` route is needed.
- `/admin` redirects to `/` for older bookmarks.
- The recipient gift experience opens only through a Temporary Gift Link (`/?gift=...`).
- Authenticated live preview uses `/?preview=1`.
- Birthday Gift and New Year Garden occasions.
- Birthday screen text and colors, New Year greeting, recipient photo, letter, slideshow, theme and music URL customization.
- Upload images to a Vercel **Public** Blob store.
- Temporary links with 1 hour, 24 hours, 3 days or 7 days expiry, optional separate Gift Password, repeat views until expiry and revoke.
- Backup import/export.

## Deploy to an existing Vercel project

1. Extract this archive and place the contents of `gift-studio-v4.0/` at the root of the GitHub repository. `api/`, `lib/`, `scripts/`, `index.html` and `package.json` must sit directly in the repository root.
2. Use a new Git branch first (for example `gift-studio-v4`) so the existing Production deployment remains unchanged while testing.
3. The existing Vercel project connected to that repository can build a Preview Deployment from the new branch. A second Vercel project is not required.
4. In the existing Vercel project, connect an existing **Public** Blob store or create a new Blob store and explicitly select **Public** access. Do not select Private for this build. Vercel normally provides `BLOB_STORE_ID` and OIDC credentials (`VERCEL_OIDC_TOKEN`) when the store is connected.
5. Set the environment variables below, then redeploy the Preview branch.

## Environment variables

- `ADMIN_PASSWORD`: set this to `ADMIN1234` for the requested default password. If the project already has an older `ADMIN_PASSWORD`, update it to `ADMIN1234`; configured values override the code fallback. Use a stronger unique value before exposing the Creator Panel publicly.
- `BLOB_DATA_ENCRYPTION_KEY`: at least 32 characters of random data. Generate once with `openssl rand -base64 48`. Keep it stable; changing it prevents the app from decrypting previously stored configurations and Temporary Link records.
- `BLOB_STORE_ID` and `VERCEL_OIDC_TOKEN`: provided by Vercel when the Public Blob store is connected. A static `BLOB_READ_WRITE_TOKEN` is generally not needed on Vercel.

A separate `ADMIN_SESSION_SECRET` is no longer required. The app derives its session-signing key from `BLOB_DATA_ENCRYPTION_KEY` using a separate domain label. An existing valid `ADMIN_SESSION_SECRET` is still honored for backwards compatibility.

## Use the Creator Panel

1. Open the normal domain: `https://your-domain.com/`.
2. Enter `ADMIN1234` (or the value configured in `ADMIN_PASSWORD`).
3. Select Birthday Gift or New Year Garden.
4. Customize the recipient and sender, birthday age or year, page text and colors, letter, photos, theme and music.
5. Save and use Preview.
6. Open Share to create a Temporary Gift Link, choose its expiry and optionally set a separate Gift Password.
7. Copy and send the generated link. Recipients open the gift at `/?gift=...`.

## Public Blob and privacy notes

- Images are in Public Blob. Anyone who obtains a raw image URL can view that image directly; the Temporary Gift Link and its optional Gift Password do not make the raw Public Blob URL private. Avoid uploading highly sensitive images.
- A Temporary Gift Link is a bearer link: anyone who receives or is forwarded the link can attempt to open it. An optional Gift Password adds a second gate; send it separately.
- Existing V3 images are not automatically migrated. Re-upload the required images through the V4 Creator Panel.
- `ADMIN1234` is an easy-to-guess starter password. Change `ADMIN_PASSWORD` to a long, unique password before public use.

## Local checks

```bash
npm ci
npm run check
npx vercel dev
```

`npm run check` verifies JavaScript syntax, inline browser JavaScript, duplicate HTML IDs, DOM references, root/editor routing assumptions and session-signing/password smoke tests. A real Vercel Preview is still needed to verify the connected Blob store and browser flows before merging to Production.
