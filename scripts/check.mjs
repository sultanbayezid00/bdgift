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
console.log(`Checks passed: ${files.length} API/library files, ${scripts.length} inline script(s), ${ids.length} unique HTML IDs and ${domRefs.length} literal DOM references.`);
