import { Diagram } from '../build/lib/diagram.mjs';

// Sequence diagram of the recommended protocol for the ambiguous interval
// (02-building-harnesses/04-execution-and-recovery.md, "A protocol for the interval").
export default function () {
  const d = new Diagram(680, 520);
  const H = 100, D = 360, P = 590; // lifeline x positions
  const bottom = 506;
  d.box('h', { x: H - 80, y: 4, w: 160, h: 44, text: 'Harness', bold: true });
  d.box('d', { x: D - 90, y: 4, w: 180, h: 44, text: 'Durable run store', kind: 'green', bold: true });
  d.box('p', { x: P - 80, y: 4, w: 160, h: 44, text: 'Tool provider', kind: 'warm', bold: true });
  for (const x of [H, D, P]) d.line([[x, 48], [x, bottom]], { kind: 'dashed' });

  const msg = (y, a, b, label, opts = {}) => d.arrow([a, y], [b, y], { label, ...opts });

  msg(104, H, D, ['1. Save authorized intent I', 'and input revision R']);
  msg(156, H, P, '2. Submit I for R (with its operation key)');
  // self message on the provider
  d.arrow([P, 196], [P, 230], { via: [[P + 44, 196], [P + 44, 230]] });
  d.text(P - 12, 218, '3. Commit job J', { kind: 'd-label', anchor: 'end' });

  // the crash
  d.box('crash', { x: 30, y: 252, w: 620, h: 40, text: 'The worker can disappear here; a replacement harness takes over', kind: 'red', size: 13 });

  msg(336, H, D, '4. Reopen pending intent I');
  msg(392, H, P, ['5. Look up I, or resubmit under', 'its deduplication contract']);
  msg(436, P, H, '6. Existing job J and its input revision', { kind: 'dashed' });
  msg(488, H, D, ['7. Attach receipt, then verify', 'the resulting artifact']);

  return d.render('Sequence: save intent, submit, provider commits, crash, replacement reopens the intent, asks the provider, gets the existing job, attaches the receipt and verifies.');
}
