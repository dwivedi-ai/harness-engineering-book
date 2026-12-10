import { Diagram } from '../build/lib/diagram.mjs';

// The independent cap-set checker and its negative control.
// Source: experiments/certificate/README.md ("Setup", "Results") and check.py.
export default function () {
  const d = new Diagram(900, 340);
  const y = 40, h = 64;
  d.box('file', { x: 0, y, w: 140, h, text: 'Released file', sub: 'pinned commit', kind: 'muted', bold: true });
  d.box('hash', { x: 180, y, w: 140, h, text: 'Hash', sub: 'SHA-256 matches' });
  d.box('shape', { x: 360, y, w: 140, h, text: 'Shape', sub: '8 values in {0,1,2}' });
  d.box('uniq', { x: 540, y, w: 130, h, text: 'Unique', sub: '512 distinct rows' });
  d.box('line', { x: 710, y, w: 190, h, text: 'Line test', sub: 'all 130,816 pairs', kind: 'strong', bold: true });
  [['hash', 180], ['shape', 360], ['uniq', 540], ['line', 710]].forEach(([, x], i) => d.badge(x + 14, y - 16, String(i + 1)));

  d.arrow('file.right', 'hash.left');
  d.arrow('hash.right', 'shape.left');
  d.arrow('shape.right', 'uniq.left');
  d.arrow('uniq.right', 'line.left');

  d.box('ok', { x: 750, y: 160, w: 150, h: 52, text: 'Released: 0', sub: 'violating pairs', kind: 'green', bold: true });
  d.box('bad', { x: 750, y: 250, w: 150, h: 52, text: 'Altered: 57', sub: 'violating pairs', kind: 'red', bold: true });
  d.arrow('line.bottom:0.1', 'ok.left', { via: [[729, 186]] });
  d.arrow('line.bottom:0.1', 'bad.left', { via: [[729, 276]] });

  d.box('neg', { x: 440, y: 190, w: 260, h: 64, text: 'Negative control', sub: ['last point replaced by the third', 'point of the first two'] });
  d.arrow('neg.top:0.6346', 'uniq.bottom', { label: 'same size, distinct, well formed', labelAnchor: 'end', labelDx: -8, labelDy: 4 });

  d.region({ x: 0, y: 150, w: 400, h: 180, label: 'Not used by the checker', labelPos: 'top-left' });
  d.box('n1', { x: 16, y: 190, w: 176, h: 44, text: 'Language model', kind: 'ghost', size: 13 });
  d.box('n2', { x: 208, y: 190, w: 176, h: 44, text: 'Search history', kind: 'ghost', size: 13 });
  d.box('n3', { x: 16, y: 260, w: 176, h: 44, text: 'Generated heuristic', kind: 'ghost', size: 13 });
  d.box('n4', { x: 208, y: 260, w: 176, h: 44, text: 'FunSearch evaluator', kind: 'ghost', size: 13 });
  return d.render('The checker. The released file passes four steps: the SHA-256 hash matches, each row has eight values in 0 to 2, all 512 rows are distinct, and for all 130,816 pairs the third point on their line is not in the set; result 0 violating pairs. A negative control with the last point replaced by the third point of the first two passes uniqueness but the line test finds 57 violating pairs. The language model, search history, generated heuristic and FunSearch evaluator are not used.');
}
