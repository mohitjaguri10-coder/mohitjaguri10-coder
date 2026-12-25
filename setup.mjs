#!/usr/bin/env node
// ============================================================================
//  GitHub profile README generator: one file, everything inside.
//
//  Put this file in an empty folder (this will become your profile repo, which
//  must be named exactly like your GitHub username) and run:
//
//      node setup.mjs
//
//  It writes the whole project (config, renderer, fetcher, GitHub Action,
//  photo), runs npm install (creates package-lock.json), and renders the
//  README + 32 SVG cards. Then:  git add -A && git commit -m "profile" && git push
//
//  Edit profile/config.json later to change any detail, then: npm run render
//  Needs Node 20+.   Flags: --no-install  --no-render
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const self = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8');
const body = self.slice(self.indexOf('/*' + '@@PAYLOAD') + 12, self.lastIndexOf('*' + '/'));
const parts = body.split(/^@@@(b64)? ?/m).slice(1); // [flag, "path\ncontent", ...]
let n = 0;
for (let i = 0; i < parts.length; i += 2) {
  const flag = parts[i], [file, ...rest] = parts[i + 1].split('\n');
  const data = rest.join('\n');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (flag) fs.writeFileSync(file, Buffer.from(data.replace(/\s+/g, ''), 'base64'));
  else if (fs.existsSync(file) && file === 'profile/config.json') { console.log('kept existing ' + file); continue; }
  else fs.writeFileSync(file, data);
  n++;
}
console.log('Wrote ' + n + ' files.');
const run = (cmd, args) => { const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' }); if (r.status) process.exit(r.status); };
if (!process.argv.includes('--no-install')) run('npm', ['install']);
if (!process.argv.includes('--no-render')) { run('node', ['profile/render.mjs']); run('node', ['profile/check.mjs']); }
console.log('\nDone. Preview locally: npm run preview   (then open http://localhost:4173/)');
console.log('Publish: git add -A && git commit -m "profile" && git push');
console.log('Then run the "profile-cards" workflow once (Actions tab) to pull your real GitHub numbers.');
process.exit(0);

/*@@PAYLOAD
@@@ package.json
{
  "name": "mohitjaguri10-coder-profile",
  "private": true,
  "type": "module",
  "scripts": {
    "fetch": "node profile/fetch.mjs",
    "render": "node profile/render.mjs",
    "check": "node profile/check.mjs",
    "preview": "node profile/preview.mjs"
  },
  "dependencies": {
    "@fontsource/jetbrains-mono": "5.3.1",
    "sharp": "0.35.6",
    "simple-icons": "16.41.0",
    "subset-font": "2.10.0"
  }
}
@@@ .gitignore
node_modules
profile/data
profile/preview
@@@ .github/workflows/profile-cards.yml
name: profile-cards

on:
  schedule:
    - cron: "17 3 * * *"
  workflow_dispatch:
  push:
    paths:
      - "profile/**"
      - "!profile/cards/**"
      - "package.json"
      - "package-lock.json"

permissions:
  contents: write

concurrency:
  group: profile-cards
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - name: Fetch GitHub data
        run: node profile/fetch.mjs
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      - name: Render cards
        run: node profile/render.mjs
      - name: Commit if changed
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add profile/cards README.md
          if git diff --cached --quiet; then
            echo "No changes."
          else
            git commit -m "chore: refresh profile cards"
            git push
          fi
@@@ profile/config.json
{
  "username": "mohitjaguri10-coder",
  "name": "Mohit",
  "role": "Full stack developer · websites & portfolio sites",
  "location": "Dehradun, India",
  "photo": "profile/assets/photo.jpg",
  "photoCrop": {
    "left": 0,
    "top": 0,
    "size": 1
  },
  "about": [
    {
      "message": "feat: working on a real project, UniconAds",
      "date": "Dec 2026",
      "head": true
    },
    {
      "message": "learn: new skills, FDE by Anthropic",
      "date": "Dec 2026"
    },
    {
      "message": "feat: graduated BCA, HNB Garhwal University",
      "date": "Jun 2026"
    },
    {
      "message": "chore: joined UniconAds as backend web developer",
      "date": "Feb 2026"
    },
    {
      "message": "docs: earned Cyber Security Analyst cert, NCVET",
      "date": "2025"
    }
  ],
  "stack": [
    {
      "name": "JavaScript",
      "slug": "javascript"
    },
    {
      "name": "TypeScript",
      "slug": "typescript"
    },
    {
      "name": "Python",
      "slug": "python"
    },
    {
      "name": "Node.js",
      "slug": "nodedotjs"
    },
    {
      "name": "Express",
      "slug": "express"
    },
    {
      "name": "FastAPI",
      "slug": "fastapi"
    },
    {
      "name": "React",
      "slug": "react"
    },
    {
      "name": "Next.js",
      "slug": "nextdotjs"
    },
    {
      "name": "Tailwind",
      "slug": "tailwindcss"
    },
    {
      "name": "PostgreSQL",
      "slug": "postgresql"
    },
    {
      "name": "Prisma",
      "slug": "prisma"
    },
    {
      "name": "MongoDB",
      "slug": "mongodb"
    },
    {
      "name": "Redis",
      "slug": "redis"
    },
    {
      "name": "Docker",
      "slug": "docker"
    },
    {
      "name": "Actions",
      "slug": "githubactions"
    },
    {
      "name": "Linux",
      "slug": "linux"
    }
  ],
  "projects": [
    {
      "name": "HabitTracker",
      "url": "https://github.com/mohitjaguri10-coder/HabitTracker",
      "description": "Social habit tracking platform with JWT auth and a fully containerized dev setup.",
      "language": "TypeScript",
      "tags": [
        "Prisma",
        "PostgreSQL",
        "Docker"
      ]
    },
    {
      "name": "Randomly",
      "url": "https://github.com/mohitjaguri10-coder/Randomly",
      "description": "Real-time anonymous chat built on WebSockets and Redis Pub/Sub.",
      "language": "JavaScript",
      "tags": [
        "WebSockets",
        "Redis",
        "Real-time"
      ]
    },
    {
      "name": "ask-pdf",
      "url": "https://github.com/mohitjaguri10-coder/ask-pdf",
      "description": "Ask questions about any PDF in plain language using vector search.",
      "language": "Python",
      "tags": [
        "FastAPI",
        "LlamaIndex",
        "Pinecone"
      ]
    },
    {
      "name": "mohitjaguri10-coder",
      "url": "https://github.com/mohitjaguri10-coder/mohitjaguri10-coder",
      "description": "This profile: animated SVG cards drawn from squares and refreshed daily.",
      "language": "JavaScript",
      "tags": [
        "Node.js",
        "SVG",
        "GitHub Actions"
      ]
    }
  ],
  "links": [
    {
      "label": "Instagram",
      "sub": "say hi",
      "url": "https://www.instagram.com/",
      "slug": "instagram"
    },
    {
      "label": "GitHub",
      "sub": "@mohitjaguri10-coder",
      "url": "https://github.com/mohitjaguri10-coder",
      "slug": "github"
    },
    {
      "label": "LinkedIn",
      "sub": "mohit-jaguri",
      "url": "https://linkedin.com/in/mohit-jaguri",
      "slug": "linkedin"
    },
    {
      "label": "Email",
      "sub": "mohitjaguri10@gmail.com",
      "url": "mailto:mohitjaguri10@gmail.com",
      "slug": "gmail"
    }
  ],
  "photoFlip": true,
  "photoCutout": "profile/assets/photo-mask.png"
}
@@@ profile/lib.mjs
// Shared helpers: themes, card factory (CSS keyframes + subset font), icons, 5x7 pixel font.
import fs from 'node:fs/promises';
import subsetFont from 'subset-font';
import * as si from 'simple-icons';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url)); // works on Windows paths with spaces too
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function hash7(s) {
  let h = 0x811c9dc5;
  for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  return h.toString(16).padStart(8, '0').slice(0, 7);
}

export function rng(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function ramp(stops, n) {
  return Array.from({ length: n }, (_, i) => {
    const p = (i / (n - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(p));
    const f = p - k, a = hx(stops[k]), b = hx(stops[k + 1]);
    return '#' + a.map((v, j) => Math.round(v + (b[j] - v) * f).toString(16).padStart(2, '0')).join('');
  });
}

const light = {
  name: 'light', bg: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', sub: '#7A5E5A',
  sq: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
  s7: ramp(['#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'], 7), sweep: '#FFFFFF',
};
const dark = {
  name: 'dark', bg: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', sub: '#A98F8B',
  sq: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
  s7: ramp(['#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'], 7), sweep: '#FFD9D9',
};
light.hi = light.sq[3]; dark.hi = dark.sq[4];
export const themes = { light, dark };

// ---------- fonts ----------
const fdir = root + 'node_modules/@fontsource/jetbrains-mono/files/';
const FONT = {
  400: await fs.readFile(fdir + 'jetbrains-mono-latin-400-normal.woff2'),
  700: await fs.readFile(fdir + 'jetbrains-mono-latin-700-normal.woff2'),
};

// ---------- card factory ----------
const FROM = {
  pop: 'transform:scale(.2)', drop: 'transform:translateY(-30px)', flip: 'transform:scaleX(0)',
  fade: '', slide: 'transform:translateX(-14px)',
};
function kfCss(T, kind, q) {
  const p = (s) => ((s / T) * 100).toFixed(3);
  const t0 = q * 0.05, t1 = t0 + 0.45, tc = T - 1.3, te = T - 0.8;
  const f = FROM[kind];
  const ease = kind === 'pop' || kind === 'drop' ? 'cubic-bezier(.2,1.5,.4,1)' : 'ease-out';
  return `@keyframes ${kind}${q}{0%,${p(t0)}%{opacity:0;${f};animation-timing-function:${ease}}${p(t1)}%,${p(tc)}%{opacity:1;transform:none}${p(te)}%,100%{opacity:0;${f}}}` +
    `.${kind}${q}{animation:${kind}${q} ${T}s linear infinite;transform-box:fill-box;transform-origin:center}`;
}

export function card(w, h, th, { T = 12 } = {}) {
  const c = {
    w, h, th, T, chars: new Set(), out: [], kf: new Map(), css: [], defs: [], bold: false,
    add(s) { this.out.push(s); return this; },
    an(kind, delay) { const q = Math.round(delay / 0.05); this.kf.set(kind + q, [kind, q]); return kind + q; },
    g(kind, delay) { return `<g class="${this.an(kind, delay)}">`; },
    text(x, y, s, o = {}) {
      const { size = 16, fill = th.text, weight = 400, anchor = 'start', kind, delay = 0 } = o;
      for (const ch of s) c.chars.add(ch);
      if (weight === 700) c.bold = true;
      const cls = kind ? ` class="${c.an(kind, delay)}"` : '';
      c.out.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}${cls}>${esc(s)}</text>`);
    },
    rect(x, y, s, fill, o = {}) {
      const { rx = 2, kind, delay = 0, h: hh = s, stroke } = o;
      const cls = kind ? ` class="${c.an(kind, delay)}"` : '';
      c.out.push(`<rect x="${x}" y="${y}" width="${s}" height="${hh}" rx="${rx}" fill="${fill}"${stroke ? ` stroke="${stroke}"` : ''}${cls}/>`);
    },
    icon(slug, x, y, size, color) { c.out.push(icon(slug, x, y, size, color)); },
  };
  return c;
}

export async function seal(c, name, alt) {
  const { th, T } = c;
  const text = [...c.chars].join('') + '0123456789 ';
  const faces = [];
  for (const [wt, buf] of Object.entries(FONT)) {
    if (wt === '700' && !c.bold) continue;
    const sub = await subsetFont(buf, text, { targetFormat: 'woff2' });
    faces.push(`@font-face{font-family:'JB';font-weight:${wt};src:url(data:font/woff2;base64,${sub.toString('base64')}) format('woff2')}`);
  }
  const kfs = [...c.kf.values()].map(([k, q]) => kfCss(T, k, q)).join('');
  const css = faces.join('') + `text{font-family:'JB',ui-monospace,monospace}` + kfs + c.css.join('') +
    `@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${c.w}" height="${c.h}" viewBox="0 0 ${c.w} ${c.h}" role="img" aria-label="${esc(alt)}">` +
    `<title>${esc(alt)}</title><defs><style>${css}</style>${c.defs.join('')}</defs>` +
    `<rect x=".5" y=".5" width="${c.w - 1}" height="${c.h - 1}" rx="16" fill="${th.bg}" stroke="${th.border}"/>` +
    c.out.join('') + `</svg>\n`;
  await fs.writeFile(`${root}profile/cards/${name}-${th.name}.svg`, svg);
  return svg;
}

// ---------- icons ----------
const bySlug = new Map(Object.values(si).filter((x) => x && x.slug).map((x) => [x.slug, x]));
const LINE = {
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v6M8 7.5v.01M12 17v-6M12 13c0-1.5 1-2 2.2-2S17 11.5 17 13v4"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  default: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14"/>',
};
export function icon(slug, x, y, size, color) {
  const s = size / 24, i = bySlug.get(slug);
  if (i) return `<path transform="translate(${x} ${y}) scale(${s})" d="${i.path}" fill="${color}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LINE[slug] || LINE.default}</g>`;
}

// ---------- 5x7 pixel font ----------
const GLYPHS = 'A:0E,11,11,1F,11,11,11;B:1E,11,11,1E,11,11,1E;C:0E,11,10,10,10,11,0E;D:1E,11,11,11,11,11,1E;E:1F,10,10,1E,10,10,1F;F:1F,10,10,1E,10,10,10;G:0E,11,10,17,11,11,0F;H:11,11,11,1F,11,11,11;I:0E,04,04,04,04,04,0E;J:07,02,02,02,02,12,0C;K:11,12,14,18,14,12,11;L:10,10,10,10,10,10,1F;M:11,1B,15,15,11,11,11;N:11,11,19,15,13,11,11;O:0E,11,11,11,11,11,0E;P:1E,11,11,1E,10,10,10;Q:0E,11,11,11,15,12,0D;R:1E,11,11,1E,14,12,11;S:0F,10,10,0E,01,01,1E;T:1F,04,04,04,04,04,04;U:11,11,11,11,11,11,0E;V:11,11,11,11,11,0A,04;W:11,11,11,15,15,15,0A;X:11,11,0A,04,0A,11,11;Y:11,11,0A,04,04,04,04;Z:1F,01,02,04,08,10,1F';
const GMAP = Object.fromEntries(GLYPHS.split(';').map((g) => [g[0], g.slice(2).split(',').map((h) => parseInt(h, 16))]));
export function glyph(ch) {
  const rows = GMAP[ch.toUpperCase()];
  if (!rows) return { w: 3, rows: Array.from({ length: 7 }, () => [0, 0, 0]) };
  return { w: 5, rows: rows.map((r) => [4, 3, 2, 1, 0].map((b) => (r >> b) & 1)) };
}
@@@ profile/fetch.mjs
// Reads public GitHub data via the GraphQL API and saves profile/data/github.json.
import fs from 'node:fs/promises';
import { root } from './lib.mjs';

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set: skipping fetch. Cards will use sample data (labelled).');
  process.exit(0);
}
const cfg = JSON.parse(await fs.readFile(root + 'profile/config.json', 'utf8'));

const query = `query($login:String!){
  user(login:$login){
    login
    followers{totalCount}
    pullRequests{totalCount}
    issues{totalCount}
    contributionsCollection{
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
    }
    repositories(ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, first:100, orderBy:{field:PUSHED_AT,direction:DESC}){
      totalCount
      nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name color } } } }
    }
  }
}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
  body: JSON.stringify({ query, variables: { login: cfg.username } }),
});
if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
const json = await res.json();
if (json.errors || !json.data?.user) throw new Error('GraphQL error: ' + JSON.stringify(json.errors ?? 'user not found'));

const u = json.data.user;
const cc = u.contributionsCollection;
const langs = new Map();
let stars = 0;
for (const r of u.repositories.nodes) {
  stars += r.stargazerCount;
  for (const e of r.languages.edges) {
    const l = langs.get(e.node.name) ?? { name: e.node.name, color: e.node.color, size: 0 };
    l.size += e.size; langs.set(e.node.name, l);
  }
}
const out = {
  login: u.login,
  fetchedAt: new Date().toISOString(),
  totals: {
    commits: cc.totalCommitContributions, // last 12 months
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    stars,
    repos: u.repositories.totalCount,
    followers: u.followers.totalCount,
  },
  calendar: {
    total: cc.contributionCalendar.totalContributions,
    weeks: cc.contributionCalendar.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))),
  },
  languages: [...langs.values()].sort((a, b) => b.size - a.size),
};
await fs.mkdir(root + 'profile/data', { recursive: true });
await fs.writeFile(root + 'profile/data/github.json', JSON.stringify(out, null, 2));
console.log(`Saved profile/data/github.json (${out.calendar.total} contributions, ${out.totals.repos} repos).`);
@@@ profile/render.mjs
// Draws every card twice (light + dark) into profile/cards/ and writes README.md.
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { root, esc, hash7, rng, themes, card, seal, glyph } from './lib.mjs';

const cfg = JSON.parse(await fs.readFile(root + 'profile/config.json', 'utf8'));
let real = false, D;
try { D = JSON.parse(await fs.readFile(root + 'profile/data/github.json', 'utf8')); real = true; } catch { D = sample(); }
await fs.mkdir(root + 'profile/cards', { recursive: true });

// ---------- data helpers ----------
function sample() {
  const r = rng(7), end = new Date(); end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end); start.setUTCDate(start.getUTCDate() - (52 * 7 + end.getUTCDay()));
  const weeks = []; let total = 0;
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start); dt.setUTCDate(start.getUTCDate() + w * 7 + d);
      if (dt > end) break;
      const wk = d > 0 && d < 6, n = r() < (wk ? 0.66 : 0.3) ? Math.floor(r() * r() * 12) + 1 : 0;
      total += n; days.push({ date: dt.toISOString().slice(0, 10), count: n });
    }
    weeks.push(days);
  }
  return {
    totals: { commits: 312, prs: 41, issues: 18, stars: 27, repos: 14, followers: 9 },
    calendar: { total, weeks },
    languages: [{ name: 'TypeScript', size: 46 }, { name: 'JavaScript', size: 28 }, { name: 'Python', size: 14 }, { name: 'CSS', size: 7 }, { name: 'HTML', size: 5 }],
  };
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${MON[m - 1]} ${d}, ${y}`; };
const fmtNum = (n) => (n >= 1000 ? (n / (n >= 10000 ? 1000 : 1000)).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n));

const days = D.calendar.weeks.flat();
const maxCount = Math.max(1, ...days.map((d) => d.count));
const lvl = (n) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / maxCount) * 4)));
function streaks() {
  let best = { len: 0, s: 0, e: -1 }, cur = 0, cs = 0;
  days.forEach((d, i) => { if (d.count > 0) { if (!cur) cs = i; cur++; if (cur > best.len) best = { len: cur, s: cs, e: i }; } else cur = 0; });
  let i = days.length - 1; if (i >= 0 && days[i].count === 0) i--;
  let len = 0; while (i >= 0 && days[i].count > 0) { len++; i--; }
  return { best, cur: { len, s: len ? days[i + 1].date : null, e: len ? days[i + len].date : null } };
}
const ST = streaks();
const range = (a, b) => (a && b ? `${fmtDate(a)} - ${fmtDate(b)}` : 'no streak yet');
const sampleTag = (c) => { if (!real) c.text(c.w - 24, 46, 'Sample data', { size: 12, fill: c.th.sub, anchor: 'end' }); };
const title = (c, s, sub) => { c.text(32, 46, s, { size: 20, weight: 700 }); if (sub) c.text(32 + s.length * 12 + 12, 46, sub, { size: 13, fill: c.th.sub }); };

// ---------- photo -> 40x40 shade grid ----------
const G = 40;
async function photoGrid() {
  const buf = await sharp(root + cfg.photo).rotate().toBuffer();
  const m = await sharp(buf).metadata(), pc = cfg.photoCrop, s = Math.round(pc.size * m.width);
  let pipe = sharp(buf).extract({ left: Math.round(pc.left * m.width), top: Math.round(pc.top * m.height), width: s, height: s })
    .resize(G, G, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha();
  if (cfg.photoFlip) pipe = pipe.flop(); // mirror
  const { data } = await pipe.raw().toBuffer({ resolveWithObject: true });
  const inPoly = (u, v) => { const P = cfg.photoMask || []; let o = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > v) !== (P[b][1] > v) && u < ((P[b][0] - P[a][0]) * (v - P[a][1])) / (P[b][1] - P[a][1]) + P[a][0]) o = !o; return o; };
  let cov = null; // cut-out mask made once with a background-removal model (see profile/assets)
  if (cfg.photoCutout) {
    try {
      let cp = sharp(root + cfg.photoCutout).extract({ left: Math.round(pc.left * m.width), top: Math.round(pc.top * m.height), width: s, height: s })
        .resize(G, G, { fit: 'fill', kernel: 'lanczos3' }).greyscale();
      if (cfg.photoFlip) cp = cp.flop();
      cov = await cp.raw().toBuffer();
    } catch { cov = null; }
  }
  let mask = new Uint8Array(G * G), lum = new Float32Array(G * G);
  for (let i = 0; i < G * G; i++) {
    const r = data[i * 3] / 255, g = data[i * 3 + 1] / 255, b = data[i * 3 + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    const sat = mx ? d / mx : 0;
    const px = i % G, py = (i / G) | 0;
    const prior = ((px - 16) / 11) ** 2 + ((py - 13) / 9.5) ** 2 <= 1 || (py >= 20 && px >= 4 && px <= 36); // head+hat ellipse, torso band
    if (cov) mask[i] = cov[i] > 110 ? 1 : 0; // background-removal cut-out
    else if (Array.isArray(cfg.photoMask)) { const u = cfg.photoFlip ? 1 - (px + 0.5) / G : (px + 0.5) / G; mask[i] = inPoly(u, (py + 0.5) / G) ? 1 : 0; } // hand-drawn subject outline
    else mask[i] = prior && !(h >= 70 && h <= 260 && sat > 0.2 && mx > 0.1) ? 1 : 0; // green/teal/blue scenery = background
    lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const at = (a, x, y) => (x < 0 || y < 0 || x >= G || y >= G ? 0 : a[y * G + x]);
  for (let it = 0; it < 2; it++) { // majority filter
    const n = new Uint8Array(G * G);
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) c += at(mask, x + dx, y + dy); n[y * G + x] = c >= 5 ? 1 : 0; }
    mask = n;
  }
  const flood = (seedFn, pred) => { const seen = new Uint8Array(G * G), st = []; for (let i = 0; i < G * G; i++) if (seedFn(i) && pred(i)) { seen[i] = 1; st.push(i); }
    while (st.length) { const i = st.pop(), x = i % G, y = (i / G) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue; const j = ny * G + nx; if (!seen[j] && pred(j)) { seen[j] = 1; st.push(j); } } }
    return seen; };
  // keep the largest subject component
  let bestC = null, left = mask.slice();
  for (let i = 0; i < G * G; i++) if (left[i]) { const c = flood((k) => k === i, (k) => left[k]); const n = c.reduce((a, b) => a + b, 0); for (let k = 0; k < G * G; k++) if (c[k]) left[k] = 0; if (!bestC || n > bestC.n) bestC = { c, n }; }
  mask = bestC ? bestC.c : mask;
  const outside = flood((k) => k % G === 0 || k % G === G - 1 || k < G || k >= G * (G - 1), (k) => !mask[k]); // fill holes
  for (let i = 0; i < G * G; i++) if (!outside[i]) mask[i] = 1;
  const base = Float32Array.from(lum); // local contrast boost so eyes, nose and hat edge read at 40x40
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { let sum = 0, n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < G && Y < G && mask[Y * G + X]) { sum += base[Y * G + X]; n++; } } if (n) lum[y * G + x] = base[y * G + x] + 1.1 * (base[y * G + x] - sum / n); }
  const ls = [...lum].filter((_, i) => mask[i]).sort((a, b) => a - b);
  const p5 = ls[Math.floor(ls.length * 0.05)] ?? 0, p95 = ls[Math.floor(ls.length * 0.95)] ?? 1;
  const norm = Array.from(lum, (v) => Math.min(1, Math.max(0, (v - p5) / (p95 - p5 || 1))));
  return { mask, norm };
}
const photo = await photoGrid();

// ---------- cards ----------
function header(th) {
  const c = card(1280, 420, th, { T: 13 });
  const P = 9, x0 = 40, y0 = 30, dark = th.name === 'dark';
  for (let i = 0; i < G * G; i++) { // face
    const x = i % G, y = (i / G) | 0, X = x0 + x * P, Y = y0 + y * P;
    if (!photo.mask[i]) { c.rect(X, Y, 8, th.sq[0]); continue; }
    const l = dark ? photo.norm[i] : 1 - photo.norm[i];
    c.rect(X, Y, 8, th.s7[Math.round(l * 6)], { kind: 'pop', delay: (x + y) * 0.03 });
  }
  const cols = 58, rows = 20, gx = 430, gy = 28, pitch = 14, r = rng(42);
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) { // random contribution graph
    const v = r(), L = v < 0.62 ? 0 : v < 0.9 ? 1 : 2;
    c.rect(gx + col * pitch, gy + row * pitch, 11, th.sq[L], { kind: 'pop', delay: col * 0.03 + r() * 0.2 });
  }
  const name = cfg.name.toUpperCase(), gl = [...name].map(glyph);
  const ncols = gl.reduce((a, g) => a + g.w, 0) + (gl.length - 1), scale = Math.max(1, Math.floor(cols / ncols));
  const sc = Math.floor((cols - ncols * scale) / 2), sr = Math.floor((rows - 7 * scale) / 2);
  const cells = []; let cx = 0;
  for (const g of gl) { g.rows.forEach((row, ry) => row.forEach((on, rx) => { if (on) for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) cells.push([sc + (cx + rx) * scale + a, sr + ry * scale + b]); })); cx += g.w + 1; }
  let mk = '';
  for (const [col, row] of cells) {
    const X = gx + col * pitch, Y = gy + row * pitch;
    c.rect(X, Y, 11, th.hi, { kind: 'pop', delay: 1.9 + ((col - sc) / (ncols * scale)) * 1.8 });
    mk += `<rect x="${X}" y="${Y}" width="11" height="11" rx="2" fill="#fff"/>`;
  }
  const W = cols * pitch, p = (s) => ((s / c.T) * 100).toFixed(3);
  c.defs.push(`<mask id="nm" maskUnits="userSpaceOnUse" x="${gx}" y="${gy}" width="${W}" height="${rows * pitch}">${mk}</mask>` +
    `<linearGradient id="sw" x1="0" x2="1"><stop offset="0" stop-color="${th.sweep}" stop-opacity="0"/><stop offset=".5" stop-color="${th.sweep}" stop-opacity=".75"/><stop offset="1" stop-color="${th.sweep}" stop-opacity="0"/></linearGradient>`);
  c.css.push(`@keyframes sweep{0%,${p(4.2)}%{transform:translateX(0);opacity:0}${p(4.4)}%,${p(6.0)}%{opacity:1}${p(6.3)}%,100%{transform:translateX(${W + 170}px);opacity:0}}.sweep{animation:sweep ${c.T}s linear infinite}`);
  c.add(`<g mask="url(#nm)"><rect class="sweep" x="${gx - 170}" y="${gy}" width="170" height="${rows * pitch}" fill="url(#sw)"/></g>`);
  c.text(gx, 350, cfg.role, { size: 21, weight: 700, kind: 'fade', delay: 4.4 });
  c.rect(gx, 366, 12, th.hi, { kind: 'pop', delay: 4.7 });
  c.text(gx + 24, 378, cfg.location, { size: 16, fill: th.sub, kind: 'fade', delay: 4.7 });
  return [c, 'header', `${cfg.name}: ${cfg.role}, ${cfg.location}. Photo and name drawn as squares.`];
}

function about(th) {
  const n = cfg.about.length, H = 110 + n * 52 + 24, c = card(1280, H, th, { T: 12 });
  [th.sq[1], th.sq[2], th.sq[3]].forEach((f, i) => c.rect(32 + i * 18, 30, 12, f));
  c.text(112, 42, `$ git log --graph --oneline`, { size: 17, fill: th.sub });
  const y = (i) => 120 + i * 52, p = (s) => ((s / c.T) * 100).toFixed(3), d1 = 0.5, d2 = 0.5 + n * 0.55;
  c.css.push(`@keyframes draw{0%,${p(d1)}%{transform:scaleY(0);opacity:1}${p(d2)}%,${p(c.T - 1.3)}%{transform:scaleY(1);opacity:1}${p(c.T - 0.8)}%,100%{transform:scaleY(1);opacity:0}}.draw{animation:draw ${c.T}s linear infinite;transform-box:fill-box;transform-origin:50% 0}`);
  c.add(`<rect class="draw" x="58" y="${y(0)}" width="4" height="${y(n - 1) - y(0)}" fill="${th.sq[2]}"/>`);
  cfg.about.forEach((a, i) => {
    const d = 0.5 + i * 0.55, hs = hash7(a.message);
    c.rect(52, y(i) - 8, 16, a.head ? th.hi : th.sq[3], { kind: 'pop', delay: d });
    c.text(96, y(i) + 6, hs, { size: 18, fill: th.hi, weight: 700, kind: 'slide', delay: d });
    let x = 96 + 7 * 10.8 + 14;
    if (a.head) { const t = '(HEAD -> main)'; c.text(x, y(i) + 6, t, { size: 18, fill: th.hi, weight: 700, kind: 'slide', delay: d }); x += t.length * 10.8 + 12; }
    c.text(x, y(i) + 6, a.message, { size: 18, kind: 'slide', delay: d + 0.1 });
    c.text(1248, y(i) + 6, a.date, { size: 15, fill: th.sub, anchor: 'end', kind: 'fade', delay: d + 0.1 });
  });
  return [c, 'about', 'git log graph of recent activity: ' + cfg.about.map((a) => a.message).join('; ')];
}

function stack(th) {
  const items = cfg.stack, rows = Math.ceil(items.length / 8), H = 76 + (rows - 1) * 150 + 132 + 36;
  const c = card(1280, H, th, { T: 13 });
  c.text(32, 46, 'stack', { size: 20, weight: 700 }); c.text(110, 46, `${items.length} tools`, { size: 13, fill: th.sub });
  const x0 = 49;
  items.forEach((it, i) => {
    const X = x0 + (i % 8) * 150, Y = 76 + Math.floor(i / 8) * 150;
    c.add(c.g('flip', 0.4 + i * 0.17));
    c.rect(X, Y, 132, th.sq[0], { rx: 12, stroke: th.border, h: 132 });
    c.rect(X + 110, Y + 12, 10, th.sq[2], { rx: 2 });
    c.icon(it.slug, X + 42, Y + 24, 48, th.text);
    c.text(X + 66, Y + 106, it.name, { size: 15, weight: 700, anchor: 'middle' });
    c.add('</g>');
  });
  return [c, 'stack', 'Tech stack tiles: ' + items.map((i) => i.name).join(', ')];
}

function stats(th) {
  const c = card(630, 410, th, { T: 11 }), t = D.totals;
  const vals = [['commits', t.commits], ['PRs', t.prs], ['issues', t.issues], ['stars', t.stars], ['repos', t.repos]];
  title(c, 'stats'); sampleTag(c);
  const mx = Math.max(...vals.map((v) => v[1])), base = 350;
  vals.forEach(([lab, v], i) => {
    const cx = 35 + i * 112 + 56, n = v <= 0 ? 0 : Math.max(1, Math.round((Math.log1p(v) / Math.log1p(mx)) * 8));
    for (let j = 0; j < n; j++) c.rect(cx - 14, base - 32 * (j + 1) + 4, 28, th.sq[1 + Math.min(3, Math.floor(j / 2))], { kind: 'drop', delay: 0.3 + i * 0.3 + j * 0.09, rx: 3 });
    c.text(cx, base - 32 * n - 8 + (n ? 0 : 0), fmtNum(v), { size: 20, weight: 700, anchor: 'middle', kind: 'fade', delay: 0.3 + i * 0.3 + n * 0.09 });
    c.text(cx, 378, lab, { size: 13, fill: th.sub, anchor: 'middle' });
  });
  c.add(`<rect x="32" y="354" width="566" height="2" fill="${th.border}"/>`);
  c.text(32, 398, 'commits: last 12 months · log scale', { size: 11, fill: th.sub });
  return [c, 'stats', `GitHub stats on a log scale: ${vals.map(([l, v]) => `${v} ${l}`).join(', ')}${real ? '' : ' (sample data)'}`];
}

function languages(th) {
  const c = card(630, 410, th, { T: 12 }), L = D.languages;
  title(c, 'languages'); sampleTag(c);
  const total = L.reduce((a, l) => a + l.size, 0) || 1;
  const top = L.slice(0, 4).map((l) => ({ name: l.name, pct: (l.size / total) * 100 }));
  const rest = Math.max(0, 100 - top.reduce((a, l) => a + l.pct, 0));
  const groups = [...top, ...(rest > 0.5 ? [{ name: 'Other', pct: rest }] : [])];
  const raw = groups.map((g) => g.pct), sq = raw.map(Math.floor);
  let left = 100 - sq.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - sq[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { sq[i]++; left--; } });
  const colors = [th.sq[3], th.sq[4], th.sq[2], th.sq[1], th.sub];
  let k = 0;
  groups.forEach((g, gi) => { for (let j = 0; j < sq[gi]; j++, k++) c.rect(32 + (k % 10) * 30, 76 + Math.floor(k / 10) * 30, 26, colors[gi], { kind: 'pop', delay: 0.3 + k * 0.03 }); });
  for (; k < 100; k++) c.rect(32 + (k % 10) * 30, 76 + Math.floor(k / 10) * 30, 26, th.sq[0]);
  groups.forEach((g, i) => {
    const y = 110 + i * 46;
    c.rect(352, y - 14, 18, colors[i], { kind: 'fade', delay: 0.6 + i * 0.3 });
    c.text(382, y, g.name, { size: 16, weight: 700, kind: 'fade', delay: 0.6 + i * 0.3 });
    c.text(382, y + 20, `${sq[i]}%`, { size: 13, fill: th.sub, kind: 'fade', delay: 0.6 + i * 0.3 });
  });
  c.text(32, 398, '1 square = 1% of code on public repos', { size: 11, fill: th.sub });
  return [c, 'languages', `Language breakdown on a 10 by 10 grid: ${groups.map((g, i) => `${g.name} ${sq[i]}%`).join(', ')}${real ? '' : ' (sample data)'}`];
}

function streak(th) {
  const c = card(1280, 300, th, { T: 14 }), weeks = D.calendar.weeks, P = 17;
  title(c, 'contributions'); sampleTag(c);
  const pos = new Map(); let lastM = -1;
  weeks.forEach((w, wi) => {
    w.forEach((d) => {
      const row = new Date(d.date + 'T00:00:00Z').getUTCDay(), X = 36 + wi * P, Y = 92 + row * P;
      pos.set(d.date, [X, Y]);
      c.rect(X, Y, 14, th.sq[lvl(d.count)], { kind: 'pop', delay: wi * 0.035 + row * 0.01, rx: 3 });
    });
    const m = Number(w[0].date.slice(5, 7)) - 1;
    if (m !== lastM && wi < weeks.length - 2 && !(wi === 0 && weeks[3] && Number(weeks[3][0].date.slice(5, 7)) - 1 !== m)) { c.text(36 + wi * P, 80, MON[m], { size: 11, fill: th.sub }); lastM = m; }
  });
  const { best } = ST;
  if (best.len > 0) {
    const step = Math.min(0.1, 3.4 / best.len);
    for (let i = best.s; i <= best.e; i++) {
      const [X, Y] = pos.get(days[i].date), n = i - best.s;
      c.rect(X, Y, 14, th.sq[4], { kind: 'pop', delay: 2.8 + n * step, rx: 3, stroke: th.text });
    }
  }
  c.text(36, 240, 'less', { size: 11, fill: th.sub });
  th.sq.forEach((f, i) => c.rect(70 + i * 17, 230, 14, f, { rx: 3 }));
  c.text(70 + 5 * 17 + 6, 240, 'more', { size: 11, fill: th.sub });
  c.rect(300, 230, 14, th.sq[4], { rx: 3, stroke: th.text });
  c.text(322, 240, 'longest streak', { size: 11, fill: th.sub });
  const first = days[0].date, last = days[days.length - 1].date;
  const blocks = [
    [String(D.calendar.total), 'total contributions', range(first, last)],
    [`${ST.cur.len} ${ST.cur.len === 1 ? 'day' : 'days'}`, 'current streak', range(ST.cur.s, ST.cur.e)],
    [`${best.len} ${best.len === 1 ? 'day' : 'days'}`, 'longest streak', best.len ? range(days[best.s].date, days[best.e].date) : 'no streak yet'],
  ];
  blocks.forEach(([n, l, r], i) => {
    const yb = 62 + i * 76, d = 1.0 + i * 0.5;
    c.text(980, yb + 30, n, { size: 32, weight: 700, fill: i === 2 ? th.hi : th.text, kind: 'fade', delay: d });
    c.text(980, yb + 50, l, { size: 13, kind: 'fade', delay: d });
    c.text(980, yb + 68, r, { size: 12, fill: th.sub, kind: 'fade', delay: d });
  });
  return [c, 'streak', `Contribution graph for the last year: ${D.calendar.total} contributions, current streak ${ST.cur.len} days, longest streak ${best.len} days${real ? '' : ' (sample data)'}`];
}

function projectsTitle(th) {
  const c = card(1280, 140, th, { T: 11 }), r = rng(9);
  c.text(40, 72, 'projects', { size: 30, weight: 700 });
  c.text(40, 104, `${cfg.projects.length} repos · click a card to open it`, { size: 15, fill: th.sub });
  for (let row = 0; row < 4; row++) for (let col = 0; col < 28; col++) {
    const v = r(), L = v < 0.3 ? 0 : v < 0.6 ? 1 : v < 0.85 ? 2 : 3;
    c.rect(760 + col * 17, 36 + row * 17, 14, th.sq[L], { kind: 'pop', delay: col * 0.05 + row * 0.04, rx: 3 });
  }
  return [c, 'projects-title', 'Projects heading'];
}

function wrap(s, n) { const out = []; let line = ''; for (const w of s.split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; }
function project(th, p, idx) {
  const c = card(630, 232, th, { T: 12 }), r = rng(parseInt(hash7(p.name), 16));
  c.text(32, 56, p.name, { size: 22, weight: 700, kind: 'fade', delay: 0.3 });
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) c.rect(547 + col * 17, 30 + row * 17, 14, th.sq[Math.floor(r() * 5)], { kind: 'pop', delay: 0.3 + (row + col) * 0.12, rx: 3 });
  wrap(p.description, 52).forEach((l, i) => c.text(32, 96 + i * 24, l, { size: 15, fill: th.sub, kind: 'fade', delay: 0.7 + i * 0.15 }));
  const lc = { TypeScript: th.sq[3], JavaScript: th.sq[2], Python: th.sq[4] }[p.language] || th.sq[1];
  c.rect(32, 158, 12, lc, { kind: 'pop', delay: 1.1 });
  c.text(54, 169, p.language, { size: 14, weight: 700, kind: 'fade', delay: 1.1 });
  let x = 32;
  p.tags.forEach((t, j) => {
    const w = Math.round(t.length * 7.8 + 22), d = 1.4 + j * 0.2;
    c.add(c.g('pop', d)); c.rect(x, 188, w, th.sq[0], { rx: 6, h: 26, stroke: th.border });
    c.text(x + w / 2, 206, t, { size: 13, anchor: 'middle' }); c.add('</g>'); x += w + 10;
  });
  return [c, `project-${idx + 1}`, `${p.name}: ${p.description} ${p.language}; ${p.tags.join(', ')}`];
}

function link(th, l, idx) {
  const c = card(300, 96, th, { T: 10 });
  c.add(c.g('pop', 0.2 + idx * 0.25));
  c.icon(l.slug, 24, 26, 36, th.text);
  c.text(76, 47, l.label, { size: 20, weight: 700 });
  c.text(76, 72, l.sub, { size: 13, fill: th.sub });
  [1, 2, 3].forEach((L, i) => c.rect(300 - 24 - 3 * 12 + i * 14 - 2, 18, 10, th.sq[L], { rx: 2 }));
  c.add('</g>');
  return [c, `link-${idx + 1}`, `${l.label}: ${l.sub}`];
}

function footer(th) {
  const c = card(1280, 190, th, { T: 11 }), txt = '$ git push origin main', tw = txt.length * 14.4, tx = 40;
  c.add(c.g('fade', 0));
  c.text(tx, 64, txt, { size: 24, weight: 700 });
  const p = (s) => ((s / c.T) * 100).toFixed(3);
  c.css.push(`@keyframes type{0%,${p(0.4)}%{transform:translateX(-${tw}px);animation-timing-function:steps(${txt.length},end)}${p(2.0)}%,100%{transform:translateX(0)}}.type{animation:type ${c.T}s linear infinite}`);
  c.add(`<g class="type"><rect x="${tx + tw}" y="36" width="${tw + 60}" height="36" fill="${th.bg}"/><rect x="${tx + tw}" y="38" width="12" height="30" fill="${th.hi}"/></g>`);
  c.add('</g>');
  c.text(40, 112, 'Writing objects', { size: 15, fill: th.sub, kind: 'fade', delay: 2.1 });
  for (let i = 0; i < 48; i++) c.rect(230 + i * 18, 98, 14, th.sq[3], { kind: 'pop', delay: 2.2 + i * 0.05, rx: 3 });
  c.text(230 + 48 * 18 + 10, 112, '100%', { size: 15, weight: 700, kind: 'fade', delay: 4.7 });
  c.text(40, 160, 'Everything up-to-date', { size: 24, weight: 700, fill: th.hi, kind: 'fade', delay: 5.0 });
  return [c, 'footer', 'Terminal footer: git push origin main, Everything up-to-date'];
}

// ---------- render all ----------
const builders = [header, about, stack, stats, languages, streak, projectsTitle, ...cfg.projects.map((p, i) => (th) => project(th, p, i)), ...cfg.links.map((l, i) => (th) => link(th, l, i)), footer];
const alts = {};
for (const th of Object.values(themes)) {
  for (const b of builders) { const [c, name, alt] = await b(th); alts[name] = alt; await seal(c, name, alt); }
}

// ---------- README ----------
const pic = (name, width, href) => {
  const p = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" alt="${esc(alts[name])}" width="${width}"></picture>`;
  return href ? `<a href="${esc(href)}">${p}</a>` : p;
};
const P = cfg.projects, Lk = cfg.links;
const readme = `<!-- Generated by profile/render.mjs. Edit profile/config.json instead. -->
<p align="center">${pic('header', '100%')}</p>
<p align="center">${pic('about', '100%')}</p>
<p align="center">${pic('stack', '100%')}</p>
<p align="center">${pic('stats', '49%')} ${pic('languages', '49%')}</p>
<p align="center">${pic('streak', '100%')}</p>
<p align="center">${pic('projects-title', '100%')}</p>
${P.map((_, i) => i % 2 === 0 ? `<p align="center">${pic(`project-${i + 1}`, '49%', P[i].url)}${P[i + 1] ? ' ' + pic(`project-${i + 2}`, '49%', P[i + 1].url) : ''}</p>` : '').filter(Boolean).join('\n')}
<p align="center">${Lk.map((l, i) => pic(`link-${i + 1}`, '23%', l.url)).join(' ')}</p>
<p align="center">${pic('footer', '100%')}</p>
`;
await fs.writeFile(root + 'README.md', readme);
console.log(`Rendered ${builders.length * 2} SVG cards + README.md (${real ? 'live GitHub data' : 'SAMPLE data'}).`);
@@@ profile/check.mjs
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
@@@ profile/preview.mjs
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
@@@b64 profile/assets/photo.jpg
/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwQDAwQEBAQFBQQFBwsHBwYGBw4KCggLEA4RERAOEA8SFBoWEhMYEw8QFh8XGBsb
HR0dERYgIh8cIhocHRz/2wBDAQUFBQcGBw0HBw0cEhASHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc
HBwcHBwcHBz/wAARCAMgAyADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUF
BAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVW
V1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi
4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAEC
AxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVm
Z2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq
8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3601/4g38hKSLEE65XrWlHp3jfU5R5uqIh/3KgvPiXnMcWlfN/smqLePdbmj3QaaYlX+L
NeXYSaNq78I+K3QiTV0de/y1TtPh/fzNi4vNwPX5azh4w1gQPcySgk9t3Sqln411e7dmbVVtkHtmnYfOjtV+F2ixRiS8myv8WWxV
U6Z4K0qQ7Bv2/wC3XF6r4jW6ULJrjzH+IBcVkwaho6gho5J5D3oDnPSh48trLfBpsSwwH7xLZzWafilNbTFEjMv4VyFrDayybl0q
R8/dw1bY0y+nQCDSCqeuKEyedsS7+MOoiVkgtQp75rH1Dx74lv4zsj4PYLW0PCU0hDSWW1h68VONMubAjBjQDsadxcrfU4cP4svB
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
BiDirMehWbN8gqlBp94rN5jj25rTs4ZIm5nVfxouFiN9KhjJ6j0qP7KVPyORVu7vGhH+vWTPp2rGbUxvO48U7hymrDZyFgHIbdU7
acIyCOD7VmQ6zbxsCcn+lSXHiBG/1Skmi4cpZNuQ2TlwP0q7BE83yqdgrkrjVr8tkIQD04qNNQ1OXKrIVo5hpHoUGgLcI4kuVJPT
Jqa78MWenRozXEZLf7QrzfydVJ3teMo9jTWhabie6mY/U0cxXKd9Pp+neU5kuIyB0+YVTl0qyuIlMMif99CuQa1s44TvSab05IxU
du8Sj/R7aXcP9o0XHyHoFroUZUbNm1fvZ71oHTSIlW1aMHviuGTUNVFuVjiaNfr1qlbanrFhMZgGP40XJcGd5e6NJ5gM1wqPjjjr
WVcwi3Pz7HHriuZvtY1rVGQqxjcdPerdtYanNGouZvnPqaLi5GbCXVoEbdECR2FZM4trqXKN5bDoK6K10vTbeBTcyqZD15rX03Sf
Dtw4LEbvrVXGos5BDfJGAvQfdIp6LJMP9JJr1IadoCxiPcFH86HtvDlpH93fVJotUrnlq2Dqx8pS4b9KesUsB+aLB+len21xoCsD
FbN7/LUGq3mhSLgoU/4DRoU6J5dKk7TBggYD9KubLh0ASIj6VsTz6NFITHKxBPIxVyPxJo8QVUhJYd8U7oz9m72OUktbi2Kh8hpu
ladrpqW8XnXbA9+TWR4j8VRy3itEoUR9q56bXZ9Rcctj60mj2cNS5Y3O1vNfQKsMHA9qqwFmbe7GsmwtpWTzGFa1uDJxSOtFsTFu
F7VMm5+tIkWwVNG22mA+IYyB1pjkq+G5qWM+afQirsdopG5hnFWiWzIa3kkb5AcGoGs5Q+K6JgXXbEu0L196g3ImQxy1UgMLyHh3
HIGfas+dTKxBcflXQXUDSchsL9KzJYNowkZLetMlnMz2WJepOfakSyBJGOK6V7OYwEFU3N0JPSqMVnPbgmR429s0cyJdznru1jiz
vXr04rClBDkJnFdldwySEbygT61mS2QGTGqt9DVpoXNY53M6/dQNn9Kh82XcVeEc1vG2DE7Y9rDrzVG5tJBnCVamiWzEuLEu284X
2z1rMuLZwxyMpW29tIGyyn25qMgA/MnFVzJkpa3OUn09i4eP5XHIqitzPZytOxODw2eR+VddKI8thM561l3SQkFdnWplZmm4nhXW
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
@@@b64 profile/assets/photo-mask.png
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
*/
