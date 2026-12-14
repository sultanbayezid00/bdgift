# Changelog

## 2.0.0 — 2026-12-14

- Improved API failure detection so missing Vercel Functions are reported as an API deployment/root-directory issue rather than a generic connection warning.
- Made config read failures visible instead of silently switching to default values.
- Added 12-hour signed HttpOnly admin sessions and a logout endpoint; removed browser-side password storage.
- Added admin controls for the public gift cover label, sender line, and open button text.
- Kept the original Gift Panel animations and existing admin features/data fields.
- Added `/admin/` and `/gift/` route handling, no-cache API response headers, V1 config migration defaults, and Node.js 26 runtime configuration.
