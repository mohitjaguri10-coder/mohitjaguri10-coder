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
