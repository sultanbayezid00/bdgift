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
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
if (!scripts.length) throw new Error('No inline JavaScript found in index.html');
const temp = '.gift-studio-inline-check.mjs';
await writeFile(temp, scripts.map((m) => m[1]).join('\n'));
const result = spawnSync(process.execPath, ['--check', temp], { encoding: 'utf8' });
await unlink(temp);
if (result.status !== 0) { process.stderr.write(result.stderr); process.exit(result.status || 1); }
console.log(`Syntax checks passed: ${files.length} API/library files and ${scripts.length} inline script(s).`);
