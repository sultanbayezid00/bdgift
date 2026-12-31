import { readdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const roots = ['api', 'lib'];
let files = [];
for (const root of roots) {
  for (const name of await readdir(root)) if (name.endsWith('.js')) files.push(join(root, name));
}
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) { process.stderr.write(result.stderr); process.exit(result.status || 1); }
}
const html = await readFile('index.html', 'utf8');
const ids = [...html.matchAll(/\bid=[\"']([^\"']+)[\"']/g)].map((m) => m[1]);
const idCounts = new Map();
for (const id of ids) idCounts.set(id, (idCounts.get(id) || 0) + 1);
const duplicates = [...idCounts].filter(([, count]) => count > 1).map(([id]) => id);
if (duplicates.length) throw new Error('Duplicate HTML IDs: ' + duplicates.join(', '));
const domRefs = [...new Set([...html.matchAll(/\$\([\"']([^\"']+)[\"']\)/g)].map((m) => m[1]))];
const missingRefs = domRefs.filter((id) => !idCounts.has(id));
if (missingRefs.length) throw new Error('Missing DOM IDs referenced by $(): ' + missingRefs.join(', '));
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
if (!scripts.length) throw new Error('No inline JavaScript found in index.html');
const temp = '.gift-studio-inline-check.mjs';
await writeFile(temp, scripts.map((m) => m[1]).join('\n'));
const result = spawnSync(process.execPath, ['--check', temp], { encoding: 'utf8' });
await unlink(temp);
if (result.status !== 0) { process.stderr.write(result.stderr); process.exit(result.status || 1); }
// Verify the requested root-domain editor routing and that only gift/preview query routes show recipient UI.
if (!html.includes('const IS_GIFT_VIEW = IS_PREVIEW || HAS_GIFT_LINK;')) throw new Error('Root/editor route check failed');
if (!html.includes("if (IS_GIFT_VIEW) {")) throw new Error('Gift/editor boot branch missing');
if (html.includes('এটি একটি gift page। যিনি গিফট বানিয়েছেন')) throw new Error('Old root-page dead-end message remains');
const vercel = JSON.parse(await readFile('vercel.json', 'utf8'));
if (!vercel.redirects?.some((entry) => entry.source === '/admin' && entry.destination === '/')) throw new Error('/admin must redirect to root');

// Auth smoke test: default password ADMIN1234 and derived session signing without ADMIN_SESSION_SECRET.
process.env.BLOB_DATA_ENCRYPTION_KEY = 'test-master-key-'.repeat(4);
delete process.env.ADMIN_SESSION_SECRET;
delete process.env.ADMIN_PASSWORD;
process.env.NODE_ENV = 'test';
const auth = await import('../lib/auth.js?check=' + Date.now());
if (!auth.sessionReady()) throw new Error('Session key was not derived from BLOB_DATA_ENCRYPTION_KEY');
if (!auth.verifyAdminPassword('ADMIN1234') || auth.verifyAdminPassword('admin1234')) throw new Error('Default Creator Panel password check failed');
const adminCookie = auth.createSessionCookie().split(';')[0];
if (!auth.hasAdminSession({ headers: { cookie: adminCookie } })) throw new Error('Derived admin session cookie check failed');
const giftCode = '0123456789abcdefghijklmnopqrstuv';
const viewerCookie = auth.createGiftViewerCookie(giftCode, Date.now() + 60_000).split(';')[0];
if (!auth.hasGiftViewerSession({ headers: { cookie: viewerCookie } }, giftCode, Date.now() + 60_000)) throw new Error('Derived viewer session cookie check failed');

console.log(`Checks passed: ${files.length} API/library files, ${scripts.length} inline script(s), ${ids.length} unique HTML IDs, ${domRefs.length} literal DOM references, root Creator Panel routing and auth smoke tests.`);
