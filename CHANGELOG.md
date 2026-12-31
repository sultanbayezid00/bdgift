# Changelog

## 4.0.0
- Limited active occasion presets to Birthday and New Year.
- Added a reference-video-inspired New Year flower garden scene with portrait, year and editable headline.
- Added editable theme presets and global color controls.
- Restored the Birthday page-by-page copy and color editor from V3.0, plus New Year headline/message and gift-cover button controls.
- Replaced one-use links with reusable temporary links that expire after 1h/24h/72h/168h.
- Added optional per-link password protection, repeatable same-browser viewer sessions and per-link admin revocation from the current dashboard session.
- Moved gift config, link records and uploaded photos to Public Vercel Blob.
- Added authenticated media streaming via viewer cookies; the app serves images through its media endpoint rather than embedding Blob URLs in the gift data.
- Added deployment, migration and security guidance.
- Fixed private photo references so uploaded images remain authorized and render in temporary gifts.


## 4.1.0
- Root domain now opens the password-protected Creator Panel.
- Recipient gift view is used only for `?gift=...`; authenticated preview uses `?preview=1`.
- `/admin` redirects to `/`.
- Default requested Creator Panel password is `ADMIN1234` (overridable with `ADMIN_PASSWORD`).
- Session-signing key derives from `BLOB_DATA_ENCRYPTION_KEY`; a separate `ADMIN_SESSION_SECRET` is no longer required.
- Updated Bengali setup guide to require Public Blob access and removed incorrect Private Blob instructions.
- Removed the root-page “private gift page” dead-end.
