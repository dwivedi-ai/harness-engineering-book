// A small diagram builder for the book's explanatory figures (boxes, arrows, regions,
// labels). Output is plain SVG styled by CSS classes in assets/book.css, so diagrams
// follow the light/dark theme. Coordinates are in viewBox units; 680 wide matches the
// text column, 900 suits a `wide` figure.
//
//   import { Diagram } from '../build/lib/diagram.mjs';
//   export default function () {
//     const d = new Diagram(680, 260);
//     d.box('m', { x: 40, y: 40, w: 150, h: 56, text: 'Model', sub: 'proposes', kind: 'accent' });
//     d.box('h', { x: 300, y: 40, w: 150, h: 56, text: 'Harness' });
//     d.arrow('m.right', 'h.left', { label: 'tool call' });
//     return d.render('Short description for screen readers');
//   }
//
// Box kinds: '' (default), 'muted', 'accent', 'warm', 'green', 'red', 'ghost', 'strong'
// (combine with spaces). Arrow kinds: '', 'accent', 'warm', 'green', 'red', 'light',
// 'dashed', 'thick'. Text kinds: 'd-text', 'd-small', 'd-label', 'd-title', 'd-mono' ...
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export class Diagram {
  constructor(width = 680, height = 300) {
    this.w = width;
    this.h = height;
    this.layers = { region: [], edge: [], node: [], label: [] };
    this.nodes = {};
    this.heads = new Set();
  }

  // ---- nodes
  box(id, { x, y, w, h, text = '', sub = '', kind = '', r = 8, align = 'middle', size = 14, subSize = 12, tip, bold = false, lineGap } = {}) {
    this.nodes[id] = { x, y, w, h };
    const lines = Array.isArray(text) ? text : text ? [text] : [];
    const subs = Array.isArray(sub) ? sub : sub ? [sub] : [];
    const lh = lineGap ?? size * 1.3;
    const slh = subSize * 1.35;
    const blockH = lines.length * lh + subs.length * slh - (lines.length ? lh - size : 0);
    let ty = y + h / 2 - blockH / 2 + size * 0.82;
    const tx = align === 'start' ? x + 12 : align === 'end' ? x + w - 12 : x + w / 2;
    let s = `<g${tip ? ` data-tip="${esc(tip)}"` : ''}>`;
    s += `<rect class="d-box ${kind}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
    for (const ln of lines) {
      s += `<text class="d-text${bold ? ' bold' : ''}" x="${tx}" y="${ty}" text-anchor="${align}" style="font-size:${size}px">${esc(ln)}</text>`;
      ty += lh;
    }
    if (subs.length) ty += lines.length ? 1 : 0;
    for (const ln of subs) {
      s += `<text class="d-sub" x="${tx}" y="${ty - (lines.length ? lh - slh : 0)}" text-anchor="${align}" style="font-size:${subSize}px">${esc(ln)}</text>`;
      ty += slh;
    }
    s += '</g>';
    this.layers.node.push(s);
    return this;
  }

  // invisible anchor point (for arrows that start or end in empty space)
  point(id, x, y) {
    this.nodes[id] = { x, y, w: 0, h: 0 };
    return this;
  }

  // a shaded or dashed background area with an optional uppercase label
  region({ x, y, w, h, label = '', kind = '', r = 12, labelPos = 'top-left' } = {}) {
    let s = `<rect class="d-region ${kind}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
    if (label) {
      const lx = labelPos.endsWith('right') ? x + w - 12 : labelPos.endsWith('center') ? x + w / 2 : x + 12;
      const anchor = labelPos.endsWith('right') ? 'end' : labelPos.endsWith('center') ? 'middle' : 'start';
      const ly = labelPos.startsWith('bottom') ? y + h - 10 : y + 18;
      s += `<text class="d-region-label" x="${lx}" y="${ly}" text-anchor="${anchor}">${esc(label)}</text>`;
    }
    this.layers.region.push(s);
    return this;
  }

  text(x, y, text, { kind = 'd-label', anchor = 'start', size, weight, lineGap } = {}) {
    const lines = Array.isArray(text) ? text : [text];
    const fs = size ? `font-size:${size}px;` : '';
    const fw = weight ? `font-weight:${weight};` : '';
    const lh = lineGap ?? (size || 12) * 1.35;
    lines.forEach((ln, i) => {
      this.layers.label.push(`<text class="${kind}" x="${x}" y="${y + i * lh}" text-anchor="${anchor}"${fs || fw ? ` style="${fs}${fw}"` : ''}>${esc(ln)}</text>`);
    });
    return this;
  }

  // numbered circle, e.g. step markers
  badge(x, y, label, { r = 10 } = {}) {
    this.layers.label.push(`<circle class="d-badge" cx="${x}" cy="${y}" r="${r}"/><text class="d-badge-text" x="${x}" y="${y + 3.8}" text-anchor="middle">${esc(label)}</text>`);
    return this;
  }

  dot(x, y, { r = 4, kind = '' } = {}) {
    this.layers.label.push(`<circle class="d-dot ${kind}" cx="${x}" cy="${y}" r="${r}"/>`);
    return this;
  }

  line(points, { kind = '' } = {}) {
    this.layers.edge.push(`<path class="d-line ${kind}" d="${points.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')}"/>`);
    return this;
  }

  raw(svg, layer = 'label') {
    this.layers[layer].push(svg);
    return this;
  }

  // ---- anchors: 'id.side' or 'id.side:0.3' (fraction along the side) or [x, y]
  anchor(ref) {
    if (Array.isArray(ref)) return ref;
    const m = ref.match(/^([^.]+)\.(top|bottom|left|right|center)(?::([\d.]+))?$/);
    if (!m) throw new Error(`bad anchor ${ref}`);
    const n = this.nodes[m[1]];
    if (!n) throw new Error(`unknown node ${m[1]}`);
    const f = m[3] !== undefined ? parseFloat(m[3]) : 0.5;
    switch (m[2]) {
      case 'top': return [n.x + n.w * f, n.y];
      case 'bottom': return [n.x + n.w * f, n.y + n.h];
      case 'left': return [n.x, n.y + n.h * f];
      case 'right': return [n.x + n.w, n.y + n.h * f];
      default: return [n.x + n.w / 2, n.y + n.h / 2];
    }
  }

  // ---- arrows
  // route: 'straight' (default), 'hv' (horizontal then vertical), 'vh', 'hvh', 'vhv', or explicit via points
  arrow(from, to, { kind = '', label = '', labelPos = 0.5, labelDx = 0, labelDy = -7, labelAnchor = 'middle', route = 'straight', via = [], head = true, tail = false, radius = 8, gap = 2, labelKind = 'd-label' } = {}) {
    let a = this.anchor(from);
    let b = this.anchor(to);
    let pts = [a];
    if (via.length) pts.push(...via);
    else if (route === 'hv') pts.push([b[0], a[1]]);
    else if (route === 'vh') pts.push([a[0], b[1]]);
    else if (route === 'hvh') { const mx = (a[0] + b[0]) / 2; pts.push([mx, a[1]], [mx, b[1]]); }
    else if (route === 'vhv') { const my = (a[1] + b[1]) / 2; pts.push([a[0], my], [b[0], my]); }
    pts.push(b);
    // pull the end back so the head sits just outside the target
    const shorten = (p, q, d) => {
      const dx = q[0] - p[0], dy = q[1] - p[1];
      const len = Math.hypot(dx, dy) || 1;
      return [q[0] - (dx / len) * d, q[1] - (dy / len) * d];
    };
    if (head) pts[pts.length - 1] = shorten(pts[pts.length - 2], pts[pts.length - 1], gap);
    if (tail) pts[0] = shorten(pts[1], pts[0], gap);
    const path = roundedPath(pts, radius);
    const headKind = kind.split(' ').filter((k) => ['accent', 'warm', 'green', 'red', 'light'].includes(k)).join(' ');
    const mk = `ah-${headKind || 'base'}`;
    this.heads.add(headKind || 'base');
    this.layers.edge.push(`<path class="d-arrow ${kind}" d="${path}"${head ? ` marker-end="url(#${mk})"` : ''}${tail ? ` marker-start="url(#${mk}-s)"` : ''}/>`);
    if (label) {
      // place label at fraction along the polyline
      const segs = [];
      let total = 0;
      for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); total += l; }
      let t = total * labelPos;
      let lx = pts[0][0], ly = pts[0][1];
      for (let i = 0; i < segs.length; i++) {
        if (t <= segs[i]) { const f = segs[i] ? t / segs[i] : 0; lx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f; ly = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f; break; }
        t -= segs[i];
      }
      const lines = Array.isArray(label) ? label : [label];
      lines.forEach((ln, i) => this.layers.label.push(`<text class="${labelKind}" x="${lx + labelDx}" y="${ly + labelDy + i * 15 - (lines.length - 1) * 15 * (labelDy < 0 ? 1 : 0)}" text-anchor="${labelAnchor}" paint-order="stroke" style="stroke:var(--bg);stroke-width:4px;stroke-linejoin:round">${esc(ln)}</text>`));
    }
    return this;
  }

  render(ariaLabel = '') {
    const defs = [...this.heads]
      .map((k) => {
        const cls = k === 'base' ? 'd-head' : `d-head ${k}`;
        return `<marker id="ah-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="${cls}" d="M0,0.8 L9.5,5 L0,9.2 Z"/></marker>` +
          `<marker id="ah-${k}-s" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="${cls}" d="M0,0.8 L9.5,5 L0,9.2 Z"/></marker>`;
      })
      .join('');
    return `<svg viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(ariaLabel)}" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${this.layers.region.join('')}${this.layers.edge.join('')}${this.layers.node.join('')}${this.layers.label.join('')}</svg>`;
  }
}

function roundedPath(pts, r) {
  if (pts.length < 3 || r <= 0) return pts.map((p, i) => `${i ? 'L' : 'M'}${round(p[0])},${round(p[1])}`).join(' ');
  let d = `M${round(pts[0][0])},${round(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
    const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    const a = [p1[0] - ((p1[0] - p0[0]) / (d1 || 1)) * rr, p1[1] - ((p1[1] - p0[1]) / (d1 || 1)) * rr];
    const b = [p1[0] + ((p2[0] - p1[0]) / (d2 || 1)) * rr, p1[1] + ((p2[1] - p1[1]) / (d2 || 1)) * rr];
    d += ` L${round(a[0])},${round(a[1])} Q${round(p1[0])},${round(p1[1])} ${round(b[0])},${round(b[1])}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${round(last[0])},${round(last[1])}`;
  return d;
}
const round = (v) => Math.round(v * 10) / 10;
