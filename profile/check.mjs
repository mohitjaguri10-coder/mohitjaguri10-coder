// Validates every SVG (XML well-formed, no scripts/external refs, no NaN) and the README.
import fs from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { root } from './lib.mjs';

const dir = root + 'profile/cards/';
const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.svg')).sort();
let bad = 0;
const fail = (f, m) => { bad++; console.log(`FAIL ${f}: ${m}`); };
const xl = spawnSync('xmllint', ['--version']);
for (const f of files) {
  const svg = await fs.readFile(dir + f, 'utf8');
  if (!xl.error) { const r = spawnSync('xmllint', ['--noout', dir + f], { encoding: 'utf8' }); if (r.status) fail(f, r.stderr.trim().split('\n')[0]); }
  else { try { await sharp(Buffer.from(svg)).metadata(); } catch (e) { fail(f, e.message); } }
  if (/<script|onload=|onclick=|:hover/i.test(svg)) fail(f, 'script/hover found');
  if (/(href|src)=["']https?:|url\(["']?https?:|@import/i.test(svg)) fail(f, 'external file reference');
  if (/NaN|undefined|Infinity/.test(svg)) fail(f, 'NaN/undefined in output');
  if (!/@font-face/.test(svg) || !/prefers-reduced-motion/.test(svg)) fail(f, 'missing font or reduced-motion rule');
  if (!/<title>.+<\/title>/.test(svg)) fail(f, 'no title');
}
const readme = await fs.readFile(root + 'README.md', 'utf8');
for (const m of readme.matchAll(/<img [^>]*>/g)) if (!/alt="[^"]+"/.test(m[0])) fail('README.md', 'img without alt');
for (const m of readme.matchAll(/(?:srcset|src)="([^"]+)"/g)) if (!files.includes(m[1].split('/').pop())) fail('README.md', 'missing card ' + m[1]);
const pairs = files.filter((f) => f.endsWith('-light.svg')).every((f) => files.includes(f.replace('-light', '-dark')));
if (!pairs) fail('cards', 'a light card has no dark twin');
const kb = (await Promise.all(files.map(async (f) => (await fs.stat(dir + f)).size))).reduce((a, b) => a + b, 0) / 1024;
console.log(`${files.length} SVGs checked, ${(kb / 1024).toFixed(2)} MB total, ${bad ? bad + ' problem(s)' : 'all valid'}.`);
process.exit(bad ? 1 : 0);
