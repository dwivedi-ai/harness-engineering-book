// Lesson 1: the route from the request to the delivered title card, and where each
// check looks. Numbers are parsed from the results table in
// experiments/visual/editability.md (the experiment has no separate data file).
import fs from 'node:fs';
import path from 'node:path';
import { Diagram } from '../build/lib/diagram.mjs';

function readRows(repo) {
  const md = fs.readFileSync(path.join(repo, 'experiments/visual/editability.md'), 'utf8');
  const rows = {};
  for (const line of md.split('\n')) {
    const m = line.match(/^\|\s*(\d)×,\s*([\d ]+)×\s*([\d ]+)\|\s*([\d,]+)\s*\|\s*([\d,]+)\s*\|\s*(\d+)\s*\/\s*(\d+)\s*\|/);
    if (m) rows[m[1]] = { compared: m[4], differ: m[5], native: m[6], flat: m[7] };
  }
  if (!rows['1'] || !rows['2']) throw new Error('editability table not found');
  return rows;
}

export default function ({ repo }) {
  const r = readRows(repo);
  const d = new Diagram(680, 344);

  d.region({ x: 168, y: 22, w: 224, h: 216, kind: 'outline', label: 'SVG source' });
  d.region({ x: 410, y: 22, w: 268, h: 216, kind: 'outline', label: 'Rendered pixels' });

  d.box('req', { x: 0, y: 113, w: 140, h: 70, text: 'User request', sub: ['title card whose', 'title stays editable'], kind: 'warm', bold: true });
  d.box('nat', { x: 180, y: 58, w: 200, h: 64, text: 'Native SVG', sub: 'text element with ID title' });
  d.box('flat', { x: 180, y: 160, w: 200, h: 64, text: 'Flattened SVG', sub: 'title drawn into a PNG' });
  d.box('ren', { x: 422, y: 113, w: 110, h: 70, text: 'Render', sub: 'at 1x or 2x' });
  d.box('cmp', { x: 558, y: 113, w: 110, h: 70, text: 'Compare', sub: ['pixels with', 'a reference'] });
  d.arrow('req.right', 'nat.left', { route: 'hvh' });
  d.arrow('req.right', 'flat.left', { route: 'hvh' });
  d.arrow('nat.right', 'ren.left', { route: 'hvh' });
  d.arrow('flat.right', 'ren.left', { route: 'hvh' });
  d.arrow('ren.right', 'cmp.left');

  d.box('sq', { x: 180, y: 268, w: 200, h: 72, text: 'Source query', sub: ['text nodes with ID title:', `native ${r['1'].native}, flattened ${r['1'].flat}`], kind: 'green', bold: true });
  d.box('px', { x: 422, y: 268, w: 256, h: 72, text: 'Pixel check', sub: [`1x: ${r['1'].differ} of ${r['1'].compared} pixels differ`, `2x: ${r['2'].differ} of ${r['2'].compared} pixels differ`], kind: 'muted', bold: true });
  d.arrow('flat.bottom', 'sq.top', { kind: 'dashed' });
  d.arrow('cmp.bottom', 'px.top:0.746', { kind: 'dashed' });
  return d.render(`Lesson 1 route: the title is an addressable object only in the SVG source; after rendering only pixels remain. Source query: native ${r['1'].native}, flattened ${r['1'].flat}. Pixel check: ${r['1'].differ} of ${r['1'].compared} differ at 1x, ${r['2'].differ} of ${r['2'].compared} at 2x.`);
}
