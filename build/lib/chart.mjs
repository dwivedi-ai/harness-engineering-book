// Small SVG chart library for the book. Every function returns { svg, table } where
// `table` is an HTML data table (the accessible twin of the chart, shown under
// "Show the data"). Styling comes from CSS classes in assets/book.css, so charts
// follow the light/dark theme automatically.
//
// Conventions (from the dataviz guidelines):
//   - bars at most 24px thick, 4px rounded data-end, square at the baseline
//   - hairline gridlines, one baseline, no dual axes
//   - a legend whenever there are two or more series; direct value labels on bar ends
//   - text never wears the series colour; series colours are classes s1..s8
//   - every mark has a hover tooltip (data-tip="value | label") and a larger hit area
import fs from 'node:fs';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const fmt = (v, digits = 0) =>
  typeof v === 'number' ? v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : String(v);
export const pct = (v, digits = 0) => `${(v * 100).toFixed(digits)}%`;

// --- data loading helpers -------------------------------------------------------
export function readCSV(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trim();
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  row.push(field); rows.push(row);
  const header = rows.shift();
  return rows.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}
export const readJSON = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

// --- geometry ------------------------------------------------------------------
// Horizontal bar: square at x0 (baseline), rounded (r) at the data end.
export function hbarPath(x0, y, w, h, r = 4) {
  if (w === 0) return '';
  const dir = w > 0 ? 1 : -1;
  const aw = Math.abs(w);
  r = Math.min(r, aw, h / 2);
  const x1 = x0 + w;
  return [
    `M${x0},${y}`,
    `H${x1 - dir * r}`,
    `Q${x1},${y} ${x1},${y + r}`,
    `V${y + h - r}`,
    `Q${x1},${y + h} ${x1 - dir * r},${y + h}`,
    `H${x0}`,
    'Z',
  ].join(' ');
}
// Vertical column: square at the baseline y0, rounded at the top.
export function vbarPath(x, y0, w, h, r = 4) {
  if (h === 0) return '';
  r = Math.min(r, h, w / 2);
  const y1 = y0 - h;
  return `M${x},${y0} V${y1 + r} Q${x},${y1} ${x + r},${y1} H${x + w - r} Q${x + w},${y1} ${x + w},${y1 + r} V${y0} Z`;
}
// Rounded at both ends (segments of a stacked bar that end the stack get r on the end only).
export function rectPath(x, y, w, h, rl = 0, rr = 0) {
  if (w <= 0) return '';
  rl = Math.min(rl, w / 2, h / 2); rr = Math.min(rr, w / 2, h / 2);
  return `M${x + rl},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h - rr} Q${x + w},${y + h} ${x + w - rr},${y + h} H${x + rl} Q${x},${y + h} ${x},${y + h - rl} V${y + rl} Q${x},${y} ${x + rl},${y} Z`;
}

export function niceMax(v, ticks = 5) {
  if (v <= 0) return 1;
  const raw = v / ticks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  return { max: Math.ceil(v / step) * step, step };
}

// Approximate text width for DM Sans at a given size (good enough to lay out labels).
export function textWidth(s, size = 13) {
  let w = 0;
  for (const ch of String(s)) {
    if ('il.,:;|!\'’ '.includes(ch)) w += 0.28;
    else if ('fjrtI()[]'.includes(ch)) w += 0.36;
    else if ('mwMW%'.includes(ch)) w += 0.86;
    else if (ch >= 'A' && ch <= 'Z') w += 0.66;
    else if (ch >= '0' && ch <= '9') w += 0.56;
    else w += 0.53;
  }
  return w * size;
}

function svgOpen(w, h, label) {
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label || '')}" xmlns="http://www.w3.org/2000/svg">`;
}

export function legend(series, x, y, { gap = 18 } = {}) {
  // series: [{name, cls}] ; returns {svg, width}
  let out = '';
  let cx = x;
  for (const s of series) {
    out += `<rect x="${cx}" y="${y - 9}" width="10" height="10" rx="2" class="${s.cls}"/>`;
    out += `<text x="${cx + 15}" y="${y}" class="c-legend">${esc(s.name)}</text>`;
    cx += 15 + textWidth(s.name, 12.5) + gap;
  }
  return { svg: out, width: cx - x };
}

export function dataTable(headers, rows, { numeric = [] } = {}) {
  const th = headers.map((h, i) => `<th${numeric.includes(i) ? ' style="text-align:right"' : ''}>${esc(h)}</th>`).join('');
  const tr = rows
    .map((r) => `<tr>${r.map((c, i) => `<td${numeric.includes(i) ? ' style="text-align:right"' : ''}>${esc(c)}</td>`).join('')}</tr>`)
    .join('');
  return `<div class="table-wrap"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}

function xAxis({ x0, x1, y, yTop, max, step, format, title, min = 0 }) {
  let out = '';
  const sx = (v) => x0 + ((v - min) / (max - min)) * (x1 - x0);
  for (let v = min; v <= max + 1e-9; v += step) {
    const x = sx(v);
    out += `<line class="c-grid" x1="${x}" x2="${x}" y1="${yTop}" y2="${y}"/>`;
    out += `<text class="c-axis" x="${x}" y="${y + 16}" text-anchor="middle">${esc(format(v))}</text>`;
  }
  if (title) out += `<text class="c-axis-title" x="${(x0 + x1) / 2}" y="${y + 34}" text-anchor="middle">${esc(title)}</text>`;
  return out;
}

// --- 1. horizontal bars, one series ---------------------------------------------
// rows: [{label, value, sub?, tip?, cls?, valueLabel?}]
export function hbar({ rows, width = 680, max, format = (v) => fmt(v), axisTitle, labelWidth, barHeight = 20, gap = 14, cls = 's1', title, unitLabel }) {
  const lw = labelWidth ?? Math.min(260, Math.max(...rows.map((r) => textWidth(r.label, 13))) + 16);
  const hasSub = rows.some((r) => r.sub);
  const rowH = barHeight + gap + (hasSub ? 8 : 0);
  const top = title ? 30 : 8;
  const plotH = rows.length * rowH;
  const x0 = lw;
  const valMax = Math.max(...rows.map((r) => r.value));
  const nm = niceMax(max ?? valMax);
  const mx = max ?? nm.max;
  const x1 = width - 48;
  const sx = (v) => x0 + (v / mx) * (x1 - x0);
  const h = top + plotH + (axisTitle ? 44 : 26);
  let s = svgOpen(width, h, title);
  if (title) s += `<text class="c-title" x="0" y="16">${esc(title)}</text>`;
  s += xAxis({ x0, x1, y: top + plotH, yTop: top, max: mx, step: nm.step, format, title: axisTitle });
  rows.forEach((r, i) => {
    const y = top + i * rowH + gap / 2;
    const w = sx(r.value) - x0;
    const tipTxt = r.tip ?? `${r.valueLabel ?? format(r.value)}${unitLabel ? ` ${unitLabel}` : ''} | ${r.label}`;
    s += `<g class="mark" tabindex="0" data-tip="${esc(tipTxt)}">`;
    s += `<rect class="hit" x="0" y="${y - gap / 2}" width="${width}" height="${rowH}"/>`;
    s += `<text class="c-label" x="${x0 - 10}" y="${y + barHeight / 2 + (hasSub && r.sub ? -1 : 4.5)}" text-anchor="end">${esc(r.label)}</text>`;
    if (r.sub) s += `<text class="c-label-2" x="${x0 - 10}" y="${y + barHeight / 2 + 13}" text-anchor="end">${esc(r.sub)}</text>`;
    s += `<path class="bar ${r.cls || cls}" d="${hbarPath(x0, y, w, barHeight)}"/>`;
    s += `<text class="c-value" x="${x0 + w + 6}" y="${y + barHeight / 2 + 4.5}">${esc(r.valueLabel ?? format(r.value))}</text>`;
    s += `</g>`;
  });
  s += `<line class="c-base" x1="${x0}" x2="${x0}" y1="${top}" y2="${top + plotH}"/>`;
  s += '</svg>';
  const table = dataTable(['Item', 'Value'], rows.map((r) => [r.label + (r.sub ? ` (${r.sub})` : ''), r.valueLabel ?? format(r.value)]), { numeric: [1] });
  return { svg: s, table };
}

// --- 2. horizontal stacked bars ---------------------------------------------------
// series: [{name, cls}] ; rows: [{label, sub?, values:[...], tips?:[...] }]
// percent: draw each row as shares of its own total.
export function hstack({ rows, series, width = 680, percent = false, max, format = (v) => fmt(v), axisTitle, labelWidth, barHeight = 22, gap = 16, title, showTotal = true, insideLabels = true, legendPos = 'top' }) {
  const lw = labelWidth ?? Math.min(240, Math.max(...rows.map((r) => textWidth(r.label, 13))) + 16);
  const hasSub = rows.some((r) => r.sub);
  const rowH = barHeight + gap + (hasSub ? 8 : 0);
  const legendH = 26;
  const top = (title ? 28 : 0) + (legendPos === 'top' ? legendH : 0) + 6;
  const plotH = rows.length * rowH;
  const x0 = lw;
  const x1 = width - (showTotal && !percent ? 52 : 12);
  const totals = rows.map((r) => r.values.reduce((a, b) => a + b, 0));
  const nm = percent ? { max: 1, step: 0.25 } : niceMax(max ?? Math.max(...totals));
  const mx = percent ? 1 : max ?? nm.max;
  const sx = (v) => ((x1 - x0) * v) / mx;
  const axisFormat = percent ? (v) => `${Math.round(v * 100)}%` : format;
  const h = top + plotH + (axisTitle ? 44 : 26);
  let s = svgOpen(width, h, title);
  if (title) s += `<text class="c-title" x="0" y="16">${esc(title)}</text>`;
  if (legendPos === 'top') s += legend(series, x0, (title ? 28 : 0) + 14).svg;
  s += xAxis({ x0, x1, y: top + plotH, yTop: top, max: mx, step: nm.step, format: axisFormat, title: axisTitle });
  rows.forEach((r, i) => {
    const y = top + i * rowH + gap / 2;
    const total = totals[i];
    s += `<text class="c-label" x="${x0 - 10}" y="${y + barHeight / 2 + (r.sub ? -1 : 4.5)}" text-anchor="end">${esc(r.label)}</text>`;
    if (r.sub) s += `<text class="c-label-2" x="${x0 - 10}" y="${y + barHeight / 2 + 13}" text-anchor="end">${esc(r.sub)}</text>`;
    let cx = x0;
    const nz = r.values.map((v, k) => (v > 0 ? k : -1)).filter((k) => k >= 0);
    r.values.forEach((v, k) => {
      if (v <= 0) return;
      const share = percent ? v / total : v;
      let w = sx(share);
      const isLast = k === nz[nz.length - 1];
      const gapW = isLast ? 0 : 2;
      const pw = Math.max(0.5, w - gapW);
      const tipTxt = r.tips?.[k] ?? `${format(v)}${percent ? ` (${Math.round((v / total) * 100)}%)` : ''} | ${r.label} · ${series[k].name}`;
      s += `<g class="mark" tabindex="0" data-tip="${esc(tipTxt)}">`;
      s += `<rect class="hit" x="${cx}" y="${y - 4}" width="${w}" height="${barHeight + 8}"/>`;
      s += `<path class="bar ${series[k].cls}" d="${rectPath(cx, y, pw, barHeight, k === nz[0] ? 0 : 0, isLast ? 4 : 0)}"/>`;
      const lab = percent ? `${Math.round((v / total) * 100)}%` : format(v);
      if (insideLabels && textWidth(lab, 12) + 10 < pw) {
        // Gray segments change from light to dark with the theme, so their labels use the text color.
        const cls = /\bs-(muted|neutral)\b/.test(series[k].cls) ? 'c-inside-muted' : series[k].insideDark ? 'c-inside-dark' : 'c-inside';
        s += `<text class="${cls}" x="${cx + 6}" y="${y + barHeight / 2 + 4}">${esc(lab)}</text>`;
      }
      s += `</g>`;
      cx += w;
    });
    if (showTotal && !percent) s += `<text class="c-value" x="${cx + 6}" y="${y + barHeight / 2 + 4.5}">${esc(format(total))}</text>`;
  });
  s += `<line class="c-base" x1="${x0}" x2="${x0}" y1="${top}" y2="${top + plotH}"/>`;
  s += '</svg>';
  const table = dataTable(['Item', ...series.map((x) => x.name), 'Total'], rows.map((r, i) => [r.label + (r.sub ? ` (${r.sub})` : ''), ...r.values.map((v) => format(v)), format(totals[i])]), {
    numeric: series.map((_, i) => i + 1).concat([series.length + 1]),
  });
  return { svg: s, table };
}

// --- 3. grouped horizontal bars ---------------------------------------------------
// series: [{name, cls}] ; rows: [{label, values:[...]}]
export function hgroup({ rows, series, width = 680, max, format = (v) => fmt(v), axisTitle, labelWidth, barHeight = 14, innerGap = 3, gap = 18, title }) {
  const lw = labelWidth ?? Math.min(240, Math.max(...rows.map((r) => textWidth(r.label, 13))) + 16);
  const groupH = series.length * barHeight + (series.length - 1) * innerGap;
  const rowH = groupH + gap;
  const top = (title ? 28 : 0) + 32;
  const plotH = rows.length * rowH;
  const x0 = lw;
  const x1 = width - 48;
  const nm = niceMax(max ?? Math.max(...rows.flatMap((r) => r.values)));
  const mx = max ?? nm.max;
  const sx = (v) => ((x1 - x0) * v) / mx;
  const h = top + plotH + (axisTitle ? 44 : 26);
  let s = svgOpen(width, h, title);
  if (title) s += `<text class="c-title" x="0" y="16">${esc(title)}</text>`;
  s += legend(series, x0, (title ? 28 : 0) + 14).svg;
  s += xAxis({ x0, x1, y: top + plotH, yTop: top, max: mx, step: nm.step, format, title: axisTitle });
  rows.forEach((r, i) => {
    const y = top + i * rowH + gap / 2;
    s += `<text class="c-label" x="${x0 - 10}" y="${y + groupH / 2 + 4.5}" text-anchor="end">${esc(r.label)}</text>`;
    r.values.forEach((v, k) => {
      const by = y + k * (barHeight + innerGap);
      const w = sx(v);
      const tipTxt = `${format(v)} | ${r.label} · ${series[k].name}`;
      s += `<g class="mark" tabindex="0" data-tip="${esc(tipTxt)}"><rect class="hit" x="${x0}" y="${by - innerGap / 2}" width="${x1 - x0 + 40}" height="${barHeight + innerGap}"/>`;
      s += `<path class="bar ${series[k].cls}" d="${hbarPath(x0, by, w, barHeight)}"/>`;
      s += `<text class="c-value-2" x="${x0 + w + 5}" y="${by + barHeight / 2 + 4}">${esc(format(v))}</text></g>`;
    });
  });
  s += `<line class="c-base" x1="${x0}" x2="${x0}" y1="${top}" y2="${top + plotH}"/>`;
  s += '</svg>';
  const table = dataTable(['Item', ...series.map((x) => x.name)], rows.map((r) => [r.label, ...r.values.map((v) => format(v))]), { numeric: series.map((_, i) => i + 1) });
  return { svg: s, table };
}

// --- 4. diverging bars around zero ------------------------------------------------
// rows: [{label, value}] ; positive bars use posCls, negative use negCls
export function diverging({ rows, width = 680, min, max, format = (v) => fmt(v), axisTitle, labelWidth, barHeight = 16, gap = 10, posCls = 's1', negCls = 's8', title, step }) {
  const lw = labelWidth ?? Math.min(240, Math.max(...rows.map((r) => textWidth(r.label, 13))) + 16);
  const rowH = barHeight + gap;
  const top = title ? 30 : 8;
  const plotH = rows.length * rowH;
  const vmin = min ?? Math.min(0, ...rows.map((r) => r.value));
  const vmax = max ?? Math.max(0, ...rows.map((r) => r.value));
  const x0 = lw;
  const x1 = width - 44;
  const sx = (v) => x0 + ((v - vmin) / (vmax - vmin)) * (x1 - x0);
  const st = step ?? niceMax(vmax - vmin, 6).step;
  const h = top + plotH + (axisTitle ? 44 : 26);
  let s = svgOpen(width, h, title);
  if (title) s += `<text class="c-title" x="0" y="16">${esc(title)}</text>`;
  for (let v = Math.ceil(vmin / st) * st; v <= vmax + 1e-9; v += st) {
    const x = sx(v);
    s += `<line class="c-grid" x1="${x}" x2="${x}" y1="${top}" y2="${top + plotH}"/>`;
    s += `<text class="c-axis" x="${x}" y="${top + plotH + 16}" text-anchor="middle">${esc(format(v))}</text>`;
  }
  if (axisTitle) s += `<text class="c-axis-title" x="${(x0 + x1) / 2}" y="${top + plotH + 34}" text-anchor="middle">${esc(axisTitle)}</text>`;
  const z = sx(0);
  rows.forEach((r, i) => {
    const y = top + i * rowH + gap / 2;
    const w = sx(r.value) - z;
    s += `<g class="mark" tabindex="0" data-tip="${esc(r.tip ?? `${format(r.value)} | ${r.label}`)}"><rect class="hit" x="0" y="${y - gap / 2}" width="${width}" height="${rowH}"/>`;
    s += `<text class="c-label" x="${x0 - 10}" y="${y + barHeight / 2 + 4.5}" text-anchor="end">${esc(r.label)}</text>`;
    if (r.value !== 0) s += `<path class="bar ${r.cls || (r.value >= 0 ? posCls : negCls)}" d="${hbarPath(z, y, w, barHeight)}"/>`;
    const lx = r.value >= 0 ? z + w + 5 : z + w - 5;
    s += `<text class="c-value-2" x="${lx}" y="${y + barHeight / 2 + 4}" text-anchor="${r.value >= 0 ? 'start' : 'end'}">${esc(r.valueLabel ?? format(r.value))}</text></g>`;
  });
  s += `<line class="c-base" x1="${z}" x2="${z}" y1="${top}" y2="${top + plotH}"/>`;
  s += '</svg>';
  return { svg: s, table: dataTable(['Item', 'Value'], rows.map((r) => [r.label, r.valueLabel ?? format(r.value)]), { numeric: [1] }) };
}

// --- 5. dumbbell (before -> after per row) ------------------------------------------
// rows: [{label, a, b}] ; aName/bName name the two ends
export function dumbbell({ rows, aName, bName, width = 680, min = 0, max, format = (v) => fmt(v), axisTitle, labelWidth, rowH = 30, title, aCls = 's-neutral', bCls = 's1', labels = 'b' }) {
  // labels: 'b' prints the second value at the right end of each row; 'both' prints each
  // value on the outer side of its own dot.
  const lw = labelWidth ?? Math.min(240, Math.max(...rows.map((r) => textWidth(r.label, 13))) + 16);
  const top = (title ? 28 : 0) + 32;
  const plotH = rows.length * rowH;
  const x0 = lw + (labels === 'both' ? 44 : 8);
  const x1 = width - 50;
  const nm = niceMax(max ?? Math.max(...rows.flatMap((r) => [r.a, r.b])));
  const mx = max ?? nm.max;
  const sx = (v) => x0 + ((v - min) / (mx - min)) * (x1 - x0);
  const h = top + plotH + (axisTitle ? 44 : 26);
  let s = svgOpen(width, h, title);
  if (title) s += `<text class="c-title" x="0" y="16">${esc(title)}</text>`;
  s += legend([{ name: aName, cls: aCls }, { name: bName, cls: bCls }], x0, (title ? 28 : 0) + 14).svg;
  s += xAxis({ x0, x1, y: top + plotH, yTop: top, max: mx, min, step: nm.step, format, title: axisTitle });
  rows.forEach((r, i) => {
    const cy = top + i * rowH + rowH / 2;
    const xa = sx(r.a), xb = sx(r.b);
    s += `<g class="mark" tabindex="0" data-tip="${esc(`${aName} ${format(r.a)}, ${bName} ${format(r.b)} | ${r.label}`)}"><rect class="hit" x="0" y="${cy - rowH / 2}" width="${width}" height="${rowH}"/>`;
    s += `<text class="c-label" x="${lw - 2}" y="${cy + 4.5}" text-anchor="end">${esc(r.label)}</text>`;
    s += `<line x1="${xa}" x2="${xb}" y1="${cy}" y2="${cy}" class="c-line k-muted"/>`;
    s += `<circle class="dot ${aCls} c-ring" cx="${xa}" cy="${cy}" r="5.5"/><circle class="dot ${bCls} c-ring" cx="${xb}" cy="${cy}" r="5.5"/>`;
    // Label both ends, each on its outer side, so a reader sees where the change starts and ends.
    if (labels === 'both') {
      const [lo, hi] = xa <= xb ? [[xa, r.a], [xb, r.b]] : [[xb, r.b], [xa, r.a]];
      s += `<text class="c-value-2" x="${lo[0] - 10}" y="${cy + 4}" text-anchor="end">${esc(format(lo[1]))}</text>`;
      s += `<text class="c-value-2" x="${hi[0] + 10}" y="${cy + 4}">${esc(format(hi[1]))}</text>`;
    } else {
      s += `<text class="c-value-2" x="${Math.max(xa, xb) + 10}" y="${cy + 4}">${esc(format(r.b))}</text>`;
    }
    s += '</g>';
  });
  s += '</svg>';
  return { svg: s, table: dataTable(['Item', aName, bName], rows.map((r) => [r.label, format(r.a), format(r.b)]), { numeric: [1, 2] }) };
}

// --- 6. waffle / unit chart ---------------------------------------------------------
// groups: [{name, count, cls}] ; one square per unit
export function waffle({ groups, width = 680, perRow = 30, cell = 14, gap = 3, title, legendCols }) {
  const total = groups.reduce((a, g) => a + g.count, 0);
  const rowsN = Math.ceil(total / perRow);
  const top = (title ? 28 : 0) + 6;
  const gridW = perRow * (cell + gap) - gap;
  const x0 = Math.max(0, (width - gridW) / 2) * 0;
  let s = '';
  let k = 0;
  groups.forEach((g) => {
    for (let i = 0; i < g.count; i++, k++) {
      const r = Math.floor(k / perRow), c = k % perRow;
      s += `<rect class="${g.cls}" x="${x0 + c * (cell + gap)}" y="${top + r * (cell + gap)}" width="${cell}" height="${cell}" rx="2.5" data-tip="${esc(`${fmt(g.count)} of ${fmt(total)} | ${g.name}`)}"/>`;
    }
  });
  const gridH = rowsN * (cell + gap);
  // legend below, wraps
  let ly = top + gridH + 22;
  let lx = 0;
  let leg = '';
  for (const g of groups) {
    const label = `${g.name} (${fmt(g.count)})`;
    const w = 15 + textWidth(label, 12.5) + 20;
    if (lx + w > width) { lx = 0; ly += 22; }
    leg += `<rect x="${lx}" y="${ly - 9}" width="10" height="10" rx="2" class="${g.cls}"/><text x="${lx + 15}" y="${ly}" class="c-legend">${esc(label)}</text>`;
    lx += w;
  }
  const h = ly + 10;
  let out = svgOpen(width, h, title);
  if (title) out += `<text class="c-title" x="0" y="16">${esc(title)}</text>`;
  out += s + leg + '</svg>';
  return { svg: out, table: dataTable(['Group', 'Count', 'Share'], groups.map((g) => [g.name, fmt(g.count), pct(g.count / total, 1)]), { numeric: [1, 2] }) };
}

// --- 7. categorical cell grid (e.g. sampler x defect: caught / missed) ---------------
// rows: [{label}] ; cols: [{label}] ; cells[r][c] = {state, text?, tip?}
// states: {key: {name, cls, inside?: 'c-inside'|'c-inside-dark'}}
export function cellGrid({ rows, cols, cells, states, width = 680, labelWidth, cellH = 34, title, colHeaderH = 40 }) {
  const lw = labelWidth ?? Math.min(260, Math.max(...rows.map((r) => textWidth(r.label, 13))) + 16);
  const top = (title ? 28 : 0) + colHeaderH;
  const cw = (width - lw) / cols.length;
  let s = '';
  cols.forEach((c, j) => {
    const lines = Array.isArray(c.label) ? c.label : [c.label];
    lines.forEach((ln, li) => {
      s += `<text class="c-label-2" x="${lw + j * cw + cw / 2}" y="${top - 10 - (lines.length - 1 - li) * 14}" text-anchor="middle">${esc(ln)}</text>`;
    });
  });
  rows.forEach((r, i) => {
    const y = top + i * cellH;
    s += `<text class="c-label" x="${lw - 10}" y="${y + cellH / 2 + 4.5}" text-anchor="end">${esc(r.label)}</text>`;
    cols.forEach((c, j) => {
      const cell = cells[i][j];
      const st = states[cell.state];
      const x = lw + j * cw;
      const tipTxt = cell.tip ?? `${st.name} | ${r.label} · ${Array.isArray(c.label) ? c.label.join(' ') : c.label}`;
      s += `<g class="mark" tabindex="0" data-tip="${esc(tipTxt)}">`;
      if (st.cls === 'empty') s += `<rect class="c-cell-empty" x="${x + 2}" y="${y + 2}" width="${cw - 4}" height="${cellH - 4}" rx="4"/>`;
      else s += `<rect class="bar ${st.cls}" x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${cellH - 2}" rx="4"/>`;
      const txt = cell.text ?? st.short ?? '';
      if (txt) s += `<text class="${/\bs-(muted|neutral)\b/.test(st.cls || '') ? 'c-inside-muted' : st.inside || 'c-inside'}" x="${x + cw / 2}" y="${y + cellH / 2 + 4}" text-anchor="middle">${esc(txt)}</text>`;
      s += `</g>`;
    });
  });
  const gridBottom = top + rows.length * cellH;
  const leg = legend(Object.values(states).filter((x) => x.cls !== 'empty').map((x) => ({ name: x.name, cls: x.cls })), lw, gridBottom + 24);
  let emptyLeg = '';
  const empties = Object.values(states).filter((x) => x.cls === 'empty');
  if (empties.length) {
    const ex = lw + leg.width;
    emptyLeg = `<rect x="${ex}" y="${gridBottom + 15}" width="10" height="10" rx="2" class="c-cell-empty"/><text x="${ex + 15}" y="${gridBottom + 24}" class="c-legend">${esc(empties[0].name)}</text>`;
  }
  const h = gridBottom + 34;
  let out = svgOpen(width, h, title);
  if (title) out += `<text class="c-title" x="0" y="16">${esc(title)}</text>`;
  out += s + leg.svg + emptyLeg + '</svg>';
  const table = dataTable(['', ...cols.map((c) => (Array.isArray(c.label) ? c.label.join(' ') : c.label))], rows.map((r, i) => [r.label, ...cols.map((_, j) => cells[i][j].text || states[cells[i][j].state].name)]));
  return { svg: out, table };
}

// --- 8. vertical columns, one series (for short categorical sequences) ---------------
export function columns({ rows, width = 680, height = 260, max, format = (v) => fmt(v), axisTitle, cls = 's1', title, barWidth = 24 }) {
  const top = (title ? 30 : 10) + 14;
  const left = 40;
  const bottom = height - 40;
  const nm = niceMax(max ?? Math.max(...rows.map((r) => r.value)));
  const mx = max ?? nm.max;
  const sy = (v) => bottom - ((bottom - top) * v) / mx;
  const band = (width - left) / rows.length;
  let s = svgOpen(width, height + (axisTitle ? 18 : 0), title);
  if (title) s += `<text class="c-title" x="0" y="16">${esc(title)}</text>`;
  for (let v = 0; v <= mx + 1e-9; v += nm.step) {
    s += `<line class="c-grid" x1="${left}" x2="${width}" y1="${sy(v)}" y2="${sy(v)}"/><text class="c-axis" x="${left - 8}" y="${sy(v) + 4}" text-anchor="end">${esc(format(v))}</text>`;
  }
  rows.forEach((r, i) => {
    const cx = left + band * i + band / 2;
    const bw = Math.min(barWidth, band * 0.6);
    s += `<g class="mark" tabindex="0" data-tip="${esc(`${format(r.value)} | ${r.label}`)}"><rect class="hit" x="${cx - band / 2}" y="${top}" width="${band}" height="${bottom - top}"/>`;
    s += `<path class="bar ${r.cls || cls}" d="${vbarPath(cx - bw / 2, bottom, bw, bottom - sy(r.value))}"/>`;
    s += `<text class="c-value" x="${cx}" y="${sy(r.value) - 6}" text-anchor="middle">${esc(r.valueLabel ?? format(r.value))}</text>`;
    const lines = Array.isArray(r.label) ? r.label : [r.label];
    lines.forEach((ln, li) => (s += `<text class="c-label-2" x="${cx}" y="${bottom + 16 + li * 14}" text-anchor="middle">${esc(ln)}</text>`));
    s += `</g>`;
  });
  s += `<line class="c-base" x1="${left}" x2="${width}" y1="${bottom}" y2="${bottom}"/>`;
  if (axisTitle) s += `<text class="c-axis-title" x="${left + (width - left) / 2}" y="${height + 12}" text-anchor="middle">${esc(axisTitle)}</text>`;
  s += '</svg>';
  return { svg: s, table: dataTable(['Item', 'Value'], rows.map((r) => [Array.isArray(r.label) ? r.label.join(' ') : r.label, r.valueLabel ?? format(r.value)]), { numeric: [1] }) };
}
