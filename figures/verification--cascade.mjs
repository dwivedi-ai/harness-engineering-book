import { Diagram } from '../build/lib/diagram.mjs';

// Illustrative numbers from 02-building-harnesses/05-verification-and-acceptance.md
// ("When a cheap filter pays for itself"): c = 1, r = 10, q = 0.3.
export default function () {
  const c = 1, r = 10, q = 0.3;
  const d = new Diagram(900, 290);
  d.box('cand', { x: 0, y: 30, w: 128, h: 64, text: 'Candidates', sub: 'every one', kind: 'muted', bold: true });
  d.box('cheap', { x: 176, y: 22, w: 190, h: 80, text: 'Cheap check', sub: [`cost c = ${c}`, 'runs on every candidate'], bold: true });
  d.box('full', { x: 456, y: 22, w: 190, h: 80, text: 'Full check', sub: [`cost r = ${r}`, 'runs on survivors only'], bold: true });
  d.box('pass', { x: 712, y: 30, w: 188, h: 64, text: 'Passes both', sub: 'goes forward', kind: 'green', bold: true });
  d.arrow('cand.right', 'cheap.left');
  d.arrow('cheap.right', 'full.left', { label: `survive: q = ${q}` });
  d.arrow('full.right', 'pass.left');

  d.box('rej', { x: 176, y: 176, w: 190, h: 64, text: 'Rejected early', sub: `fraction 1 - q = ${(1 - q).toFixed(1)}`, kind: 'red', bold: true });
  d.box('audit', { x: 456, y: 176, w: 190, h: 64, text: 'Audit a sample', sub: ['full check on some rejects:', 'how many were good?'], kind: 'ghost', bold: true });
  d.arrow('cheap.bottom', 'rej.top');
  d.arrow('rej.right', 'audit.left', { kind: 'dashed', label: 'sample' });

  // cost panel
  d.region({ x: 696, y: 128, w: 204, h: 150, label: 'Cost per candidate' });
  const lines = [
    [`cascade: c + q r`, `= ${c} + ${q * r} = ${c + q * r}`],
    [`full check on all: r`, `= ${r}`],
    [`saves when c < (1 - q) r`, `${c} < ${(1 - q) * r}: it saves`],
  ];
  lines.forEach(([a, b], i) => {
    d.text(710, 168 + i * 38, a, { kind: 'd-small' });
    d.text(710, 184 + i * 38, b, { kind: 'd-text', size: 13 });
  });
  return d.render('An evaluation cascade: a cheap check on every candidate, a full check on the 30 percent that survive, and an audit of a sample of rejected candidates.');
}
