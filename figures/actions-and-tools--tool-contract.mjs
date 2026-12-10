import { Diagram } from '../build/lib/diagram.mjs';

// The recommended tool contract (02-building-harnesses/02-actions-and-tool-interfaces.md,
// "A useful tool contract"): read fields, write fields, executor, typed outcomes.
export default function () {
  const d = new Diagram(900, 372);

  d.box('model', { x: 0, y: 62, w: 120, h: 76, text: 'Model', sub: 'proposes a write', kind: 'accent' });

  // write request
  d.region({ x: 150, y: 0, w: 330, h: 204, label: 'A write describes' });
  const wx = [166, 321], wy = [34, 90, 146];
  const writes = [
    ['Intent', 'what it is for'],
    ['Target', 'a native ID'],
    ['Expected version', 'of the target'],
    ['Parameters', 'the change itself'],
    ['Permitted scope', 'what it may touch'],
    ['Expected effect', 'what should change'],
  ];
  writes.forEach(([t, s], i) => {
    d.box(`w${i}`, { x: wx[i % 2], y: wy[Math.floor(i / 2)], w: 145, h: 46, text: t, sub: s, size: 13 });
  });

  d.box('exec', { x: 514, y: 56, w: 200, h: 88, text: 'Executor', sub: ['checks fields and version,', 'then updates or queues a job'], bold: true });

  // typed outcomes
  d.region({ x: 744, y: 0, w: 156, h: 300, label: 'Typed outcome' });
  const outs = [
    ['rejected', 'refused', ''],
    ['stale', 'version moved', ''],
    ['pending', 'accepted, not done', ''],
    ['applied', 'took effect', 'green'],
    ['unknown', 'cannot tell', 'red'],
  ];
  outs.forEach(([t, s, k], i) => {
    d.box(`o${i}`, { x: 756, y: 32 + i * 52, w: 132, h: 44, text: t, sub: s, kind: k, size: 13, subSize: 11.5 });
  });
  d.text(822, 324, ['An HTTP 200 can carry', 'any of these'], { kind: 'd-small', anchor: 'middle' });

  d.arrow('model.right', [150, 100]);
  d.arrow([480, 100], 'exec.left');
  d.arrow('exec.right', [744, 100]);

  // read result
  d.region({ x: 150, y: 240, w: 580, h: 118, label: 'A read returns' });
  const reads = [
    ['Native ID', 'stable address'],
    ['Revision', 'which version'],
    ['Provenance', 'its source'],
    ['Scope', 'who may see it'],
    ['Handle', 'to full output'],
  ];
  reads.forEach(([t, s], i) => {
    d.box(`r${i}`, { x: 166 + i * 112, y: 276, w: 104, h: 56, text: t, sub: s, size: 13 });
  });
  d.arrow([150, 304], 'model.bottom', { route: 'hv' });

  return d.render('The tool contract: the model proposes a write with six fields; the executor checks them and returns one of five typed outcomes; a read returns five fields to the model.');
}
