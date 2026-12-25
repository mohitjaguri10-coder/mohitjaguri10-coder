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
