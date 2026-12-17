// Convert a vanGogh design (GET /api/files/:id/document, saved as JSON) to a themable SVG for the book.
// usage: node build/vg-to-svg.mjs design.json figures/<chapter>--<name>.svg [--keep-white] [--label "aria label"] [--source "note"]
// Colours from the book's diagram palette (STYLE.md) become CSS variables, so the figure follows light/dark themes.
// --keep-white keeps white text white (labels inside saturated chart bars); otherwise white text becomes var(--bg).
import fs from 'node:fs';

const [inp, out, ...rest] = process.argv.slice(2);
const keepWhite = rest.includes('--keep-white');
const li = rest.indexOf('--label');
const aria = li >= 0 ? rest[li + 1] : '';
const si = rest.indexOf('--source');
const source = si >= 0 ? rest[si + 1] : '';
const doc = JSON.parse(fs.readFileSync(inp, 'utf8'));
const N = doc.nodes;

// light-theme hex -> book CSS variable
const PALETTE = {
  'fcfbf9': '--bg', 'ffffff': '--d-fill', 'f4f2ee': '--d-fill-2', 'a9a49b': '--d-stroke',
  '1c1c1b': '--d-ink', '5c5a56': '--d-ink-2', '85827c': '--text-3', '76736d': '--text-3', 'cfcbc3': '--rule-strong',
  '1d5bb8': '--d-accent', 'e8f0fb': '--d-accent-fill', 'b5532b': '--d-warm', 'fbeee6': '--d-warm-fill',
  '2f7d3a': '--d-green', 'e9f4ea': '--d-green-fill', 'c23b2e': '--d-red', 'fbeae7': '--d-red-fill',
  'f1eee8': '--d-region', 'c4c0b8': '--series-muted', '257de0': '--series-1', 'f47230': '--series-2',
  'e9e6e0': '--grid', 'bdb8af': '--baseline', 'e5e2dc': '--rule',
};
const PAL = Object.entries(PALETTE).map(([h, v]) => [[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), v, h]);
const unknown = new Set();
function colour(c, { text = false } = {}) {
  const rgb = [c.r, c.g, c.b].map((x) => Math.round(x * 255));
  const hex = rgb.map((x) => x.toString(16).padStart(2, '0')).join('');
  if (text && hex === 'ffffff') return keepWhite ? '#ffffff' : 'var(--bg)';
  let best = null, bd = 1e9;
  for (const [p, v] of PAL) { const d = Math.hypot(p[0] - rgb[0], p[1] - rgb[1], p[2] - rgb[2]); if (d < bd) { bd = d; best = v; } }
  if (bd <= 8) return `var(${best})`;
  unknown.add('#' + hex);
  return '#' + hex;
}
const paint = (list, opts) => {
  const p = (list || []).find((f) => f.visible !== false && f.type === 'solid');
  if (!p) return null;
  const a = (p.opacity ?? 1) * (p.color.a ?? 1);
  return { c: colour(p.color, opts), a };
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n2 = (x) => +(+x).toFixed(2);

const kids = {};
for (const n of Object.values(N)) if (n.parent) (kids[n.parent] ||= []).push(n);
for (const k in kids) kids[k].sort((a, b) => (a.index < b.index ? -1 : a.index > b.index ? 1 : 0));

const ASC = 0.992, DESC = 0.31; // DM Sans hhea metrics (units per em = 1000)

function styleOf(fill, stroke, n) {
  const s = [];
  s.push(`fill:${fill ? fill.c : 'none'}`);
  if (fill && fill.a < 1) s.push(`fill-opacity:${n2(fill.a)}`);
  if (stroke && n.strokeWeight > 0) {
    s.push(`stroke:${stroke.c}`, `stroke-width:${n2(n.strokeWeight)}`);
    if (stroke.a < 1) s.push(`stroke-opacity:${n2(stroke.a)}`);
    const st = n.strokeStyle;
    if (st?.dashes?.length) s.push(`stroke-dasharray:${st.dashes.map(n2).join(' ')}`);
    if (st?.join) s.push(`stroke-linejoin:${st.join}`);
    if (st?.cap && st.cap !== 'none') s.push(`stroke-linecap:${st.cap}`);
  }
  return s.join(';');
}

function vectorPath(v) {
  const V = v.vertices, out = [];
  let cur = null;
  for (const s of v.segments) {
    const a = V[s.start], b = V[s.end];
    if (cur !== s.start) out.push(`M${n2(a.x)} ${n2(a.y)}`);
    const t1 = s.tangentStart || { x: 0, y: 0 }, t2 = s.tangentEnd || { x: 0, y: 0 };
    if (t1.x || t1.y || t2.x || t2.y) out.push(`C${n2(a.x + t1.x)} ${n2(a.y + t1.y)} ${n2(b.x + t2.x)} ${n2(b.y + t2.y)} ${n2(b.x)} ${n2(b.y)}`);
    else out.push(`L${n2(b.x)} ${n2(b.y)}`);
    cur = s.end;
  }
  if (v.regions?.length) out.push('Z');
  return out.join('');
}

function render(n, depth) {
  if (n.visible === false) return '';
  const t = n.transform;
  const tf = (t.a === 1 && t.b === 0 && t.c === 0 && t.d === 1) ? (t.e || t.f ? ` transform="translate(${n2(t.e)} ${n2(t.f)})"` : '') : ` transform="matrix(${[t.a, t.b, t.c, t.d, t.e, t.f].map(n2).join(' ')})"`;
  const op = n.opacity != null && n.opacity < 1 ? ` opacity="${n2(n.opacity)}"` : '';
  const { w, h } = n.size;
  let body = '';
  if (n.kind === 'text') {
    const T = n.text, fill = paint(n.fills, { text: true });
    const lines = T.characters.split('\n');
    const S = T.fontSize, L = T.lineHeight || h / lines.length;
    const anchor = T.align === 'center' ? 'middle' : T.align === 'right' ? 'end' : 'start';
    const x = anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0;
    const ls = T.letterSpacing && typeof T.letterSpacing === 'object' ? (T.letterSpacing.unit === 'percent' ? `${n2(T.letterSpacing.value / 100)}em` : `${n2(T.letterSpacing.value)}px`) : (T.letterSpacing ? `${n2(T.letterSpacing)}px` : '');
    const st = [`fill:${fill ? fill.c : 'var(--d-ink)'}`, `font-size:${n2(S)}px`, `font-weight:${T.fontWeight || 400}`];
    if (ls && ls !== '0em' && ls !== '0px') st.push(`letter-spacing:${ls}`);
    if (T.italic) st.push('font-style:italic');
    if (/mono/i.test(T.fontFamily || '')) st.push('font-family:var(--mono)');
    // styled runs (offsets into the full string, newlines included): only fontWeight is used so far
    const runs = T.runs || [];
    const runStyle = (r) => [r.style.fontWeight ? `font-weight:${r.style.fontWeight}` : '', r.style.italic ? 'font-style:italic' : ''].filter(Boolean).join(';');
    let off = 0;
    const tspans = lines.map((ln, i) => {
      const base = i * L + (L - (ASC + DESC) * S) / 2 + ASC * S;
      const start = off, end = off + ln.length; off = end + 1;
      const cuts = new Set([start, end]);
      for (const r of runs) for (const c of [r.start, r.end]) if (c > start && c < end) cuts.add(c);
      const pts = [...cuts].sort((a, b) => a - b);
      let inner = '';
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1], seg = T.characters.slice(a, b);
        const r = runs.find((r) => r.start <= a && r.end >= b);
        inner += r && runStyle(r) ? `<tspan style="${runStyle(r)}">${esc(seg)}</tspan>` : esc(seg);
      }
      return `<tspan x="${n2(x)}" y="${n2(base)}">${inner}</tspan>`;
    }).join('');
    body = `<text text-anchor="${anchor}" style="${st.join(';')}">${tspans}</text>`;
  } else if (n.kind === 'vector') {
    const fill = paint(n.fills), stroke = paint(n.strokes);
    body = `<path d="${vectorPath(n.vector)}" style="${styleOf(fill, stroke, n)}"/>`;
  } else if (n.kind === 'ellipse') {
    const fill = paint(n.fills), stroke = paint(n.strokes);
    body = `<ellipse cx="${n2(w / 2)}" cy="${n2(h / 2)}" rx="${n2(w / 2)}" ry="${n2(h / 2)}" style="${styleOf(fill, stroke, n)}"/>`;
  } else if (['frame', 'rectangle', 'rect', 'component', 'instance'].includes(n.kind) && depth > 0) {
    const fill = paint(n.fills), stroke = paint(n.strokes);
    if (fill || (stroke && n.strokeWeight > 0)) {
      const r = n.cornerRadius ? ` rx="${n2(n.cornerRadius)}"` : '';
      body = `<rect width="${n2(w)}" height="${n2(h)}"${r} style="${styleOf(fill, stroke, n)}"/>`;
    }
  } else if (!['group', 'frame', 'boolean', 'line'].includes(n.kind)) {
    process.stderr.write(`unhandled kind ${n.kind} (${n.name})\n`);
  }
  if (n.kind === 'line') {
    const stroke = paint(n.strokes);
    body = `<line x1="0" y1="0" x2="${n2(w)}" y2="0" style="${styleOf(null, stroke, n)}"/>`;
  }
  const inner = (kids[n.id] || []).map((k) => render(k, depth + 1)).join('');
  if (depth === 0) return inner;
  const label = n.name ? ` data-name="${esc(n.name)}"` : '';
  return `<g${tf}${op}${label}>${body}${inner}</g>`;
}

const frames = Object.values(N).filter((n) => n.kind === 'frame' && N[n.parent]?.kind === 'page');
const root = frames[frames.length - 1];
const { w, h } = root.size;
const svg = `${source ? `<!-- ${source.replace(/--/g, '-')} -->\n` : ''}<svg viewBox="0 0 ${n2(w)} ${n2(h)}" role="img" aria-label="${esc(aria)}" xmlns="http://www.w3.org/2000/svg" class="vg-figure" style="font-family:var(--sans)">${render(root, 0)}</svg>\n`;
fs.writeFileSync(out, svg);
if (unknown.size) process.stderr.write(`colours outside the palette: ${[...unknown].join(' ')}\n`);
console.log(`${out}: ${n2(w)}x${n2(h)}, ${svg.length} bytes`);
