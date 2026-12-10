import { Diagram } from '../build/lib/diagram.mjs';

// The proposed protocol for the ambiguous interval (design recommendation).
// Source: 03-case-studies/execution.md §5 (sequence diagram).
export default function () {
  const d = new Diagram(680, 440);
  const H = 90, D = 340, P = 590;
  d.box('h', { x: H - 80, y: 0, w: 160, h: 44, text: 'Harness', bold: true, kind: 'strong' });
  d.box('d', { x: D - 80, y: 0, w: 160, h: 44, text: 'Durable run store', bold: true, kind: 'green' });
  d.box('p', { x: P - 80, y: 0, w: 160, h: 44, text: 'Tool provider', bold: true, kind: 'muted' });
  for (const x of [H, D, P]) d.line([[x, 44], [x, 430]], { kind: 'dashed' });

  const msg = (from, to, y, label, opts = {}) => d.arrow([from, y], [to, y], { label, labelDy: -7, ...opts });
  msg(H, D, 84, 'Save intent I and input revision R');
  msg(H, P, 128, 'Submit I for R');
  d.arrow([P, 158], [P, 186], { via: [[P + 44, 158], [P + 44, 186]] });
  d.text(P - 10, 176, 'Commit job J', { kind: 'd-label', anchor: 'end' });

  d.box('gap', { x: 36, y: 206, w: 634, h: 34, text: 'The worker can disappear here', kind: 'red', size: 13 });

  msg(H, D, 290, 'Next worker reopens pending intent I');
  msg(H, P, 334, 'Look up I, or resubmit under its dedup contract');
  msg(P, H, 376, 'Existing job J and its input revision', { kind: 'dashed' });
  msg(H, D, 418, 'Attach receipt, verify the artifact');
  [[84, '1'], [128, '2'], [223, '3'], [290, '4'], [334, '5'], [376, '6'], [418, '7']].forEach(([y, n]) => d.badge(14, y, n, { r: 9 }));
  return d.render('Sequence: the harness saves intent I and revision R, submits to the provider, the provider commits job J, the worker disappears; the next worker reopens I, looks it up, gets job J back and attaches the receipt.');
}
