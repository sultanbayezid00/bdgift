# GIFT STUDIO — Version 3.1.0 🎁

A Vercel-ready single-page celebration and personal gift app, upgraded from the supplied V3 source archive. This is a source-code package; it is not deployed automatically.

## Features
- Animated gift reveal, letter, photo slideshow and optional background music.
- Admin dashboard celebration shortcuts: Birthday, Anniversary, Friendship Day, Eid, Valentine's Day, Proposal, Congratulations and Just Because.
- Admin-created temporary gift codes with 1h/24h/72h/168h expiry. Each link snapshots the saved gift at creation.
- Admin password is checked only on the server. The browser no longer stores or sends the admin password after login.
- Admin login now issues an 8-hour `HttpOnly`, `SameSite=Lax`, `Secure` (production) signed session cookie. API writes require that session and a same-origin request. Logout clears the browser cookie.
- Backup import/export and photo upload.

## Deploy on Vercel
1. Extract this ZIP. Push the **contents** of the folder to the GitHub repository root; do not push an extra parent folder.
2. Import the repository in Vercel. Framework Preset: **Other**. Root Directory: `./` (where `package.json` and `index.html` are located). Leave Build Command and Output Directory empty unless your project settings require otherwise.
3. Connect a Vercel Blob store to the project.
4. In Vercel → Project → Settings → Environment Variables, add these for Production (and Preview only if you intentionally use Preview deployments):
   - `ADMIN_PASSWORD`: a long, unique admin password.
   - `ADMIN_SESSION_SECRET`: at least 32 random characters. Generate with `openssl rand -base64 48`. Keep this value stable across deployments; changing it logs out all existing sessions.
   - Blob credentials: connect Blob to the project. If using a static token, set `BLOB_READ_WRITE_TOKEN` from Vercel; OIDC may be available automatically in Vercel Functions.
5. Redeploy after setting the environment variables.
6. Open `/admin` and sign in. The session remains valid for up to 8 hours, including across page reloads/browser restarts where the browser retains cookies. Press Logout to clear it.

## Local checks
- Node.js 20+ recommended.
- `npm ci`
- `npm run check`
- `npx vercel dev` (requires Vercel CLI login and linked Blob store for storage features).

## Security notes — read before production
- The admin password is not stored in `localStorage` or `sessionStorage`. Session credentials are held in an HttpOnly cookie and verified on the server.
- This build uses a signed, time-limited stateless session. Logout clears the browser cookie, but a previously copied/stolen cookie cannot be centrally revoked before its 8-hour expiry. Rotating `ADMIN_SESSION_SECRET` invalidates all sessions. For immediate per-session revocation, use a persistent session database (for example, a transactional Postgres/KV store).
- The app's existing Vercel Blob integration uses public blobs for the existing gift media/config compatibility. Public Blob URLs can be read by anyone who obtains the URL. Do not store highly sensitive/private content here. Vercel Blob store access mode cannot be switched after creation; private media needs a private Blob store and authenticated delivery routes.
- One-time gift redemption currently marks a Blob record as used. Blob writes are not an atomic compare-and-swap transaction, so simultaneous redemption requests may race. For strict single-use guarantees, use a transactional database with an atomic conditional update. Do not use this as a secure document vault.
- No reliable distributed login rate limiter is bundled because Vercel Functions may run in multiple instances. Add Vercel Firewall/rate limiting in the project before exposing the admin login publicly.
- Background music requires a user gesture in many browsers and only works with a reachable, browser-compatible audio URL. Use music you own or are licensed to use.

## Environment variables
See `.env.example`. Never commit real secrets to GitHub or place them in frontend HTML/JavaScript.

## Source provenance
The separately mentioned `birthday-gift-v2-github-ready.zip` was not available in the working files when this package was prepared. This package updates the available `GIFT-STUDIO-V3.zip`; it is not represented as a verified merge of that unavailable V2 archive.
