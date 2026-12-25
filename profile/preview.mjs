// Local preview at GitHub README width (830px), light and dark.
//   node profile/preview.mjs                    -> writes profile/preview/index.html and serves on :4173
//   node profile/preview.mjs --standalone out   -> writes one self-contained HTML file (cards inlined)
import fs from 'node:fs/promises';
import http from 'node:http';
import { root } from './lib.mjs';

const readme = await fs.readFile(root + 'README.md', 'utf8');
const standalone = process.argv.includes('--standalone') ? process.argv[process.argv.indexOf('--standalone') + 1] : null;
const themed = async (theme) => {
  let html = readme.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/<picture>[\s\S]*?<img src="([^"]+)"([^>]*)>[\s\S]*?<\/picture>/g, (_, src, rest) => `<img src="${src.replace('-light', '-' + theme)}"${rest}>`);
  if (standalone) {
    for (const m of [...html.matchAll(/src="(profile\/cards\/[^"]+)"/g)]) {
      const b64 = (await fs.readFile(root + m[1])).toString('base64');
      html = html.replaceAll(`"${m[1]}"`, `"data:image/svg+xml;base64,${b64}"`);
    }
  }
  return html;
};
const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>README preview</title>${standalone ? '' : '<base href="/">'}
<style>body{margin:0;font:14px system-ui,sans-serif;background:#eaeef2}h2{margin:0;padding:14px 20px;font-size:14px}
.pane{margin:24px auto;width:830px;max-width:100%;border:1px solid #d0d7de;border-radius:6px;overflow:hidden}
.pane .body{padding:24px;box-sizing:border-box}.pane p{margin:0 0 16px;line-height:0}
.pane img{vertical-align:top}.light{background:#fff;color:#1f2328}.dark{background:#0d1117;color:#e6edf3;border-color:#30363d}
.note{text-align:center;color:#57606a;padding-top:16px}</style></head><body>
<div class="note">GitHub README width (830px). Cards loop every 10-14 s.</div>
<div class="pane light"><h2>Light mode</h2><div class="body">${await themed('light')}</div></div>
<div class="pane dark"><h2>Dark mode</h2><div class="body">${await themed('dark')}</div></div></body></html>`;
if (standalone) { await fs.writeFile(standalone, page); console.log('Wrote ' + standalone); process.exit(0); }
await fs.mkdir(root + 'profile/preview', { recursive: true });
await fs.writeFile(root + 'profile/preview/index.html', page);
const port = Number(process.env.PORT) || 4173;
http.createServer(async (req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const f = root + (p === '/' ? 'profile/preview/index.html' : p.slice(1));
  try { const b = await fs.readFile(f); res.writeHead(200, { 'Content-Type': f.endsWith('.svg') ? 'image/svg+xml' : 'text/html' }); res.end(b); }
  catch { res.writeHead(404); res.end('not found'); }
}).listen(port, () => console.log(`Preview: http://localhost:${port}/`));
