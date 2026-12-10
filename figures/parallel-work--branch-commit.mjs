import { Diagram } from '../build/lib/diagram.mjs';

// "Parallelism inside one interactive loop" and the checklist in
// 02-building-harnesses/07-parallel-work.md, drawn as one pattern.
export default function () {
  const d = new Diagram(900, 340);

  d.box('parent', { x: 0, y: 116, w: 130, h: 84, text: 'Parent', sub: ['assigns inputs', 'and write sets'], kind: 'muted', bold: true });

  d.region({ x: 170, y: 0, w: 316, h: 300, label: 'Private branches, in parallel' });
  const ys = [36, 124, 212];
  ys.forEach((y, i) => {
    d.box(`w${i}`, { x: 186, y, w: 284, h: 70, text: `Worker ${i + 1}`, sub: ['returns evidence, a proposed', 'change and the read set it used'], kind: 'accent', bold: true });
    d.arrow('parent.right', `w${i}.left`, { route: 'hvh' });
  });

  d.box('owner', { x: 530, y: 104, w: 190, h: 108, text: 'One owner', sub: ['commits one change at a', 'time; if its read set moved,', 're-check or redo it'], kind: 'warm', bold: true });
  ys.forEach((_, i) => d.arrow(`w${i}.right`, `owner.left:${[0.2, 0.5, 0.8][i]}`, { route: 'hvh' }));

  d.box('state', { x: 760, y: 104, w: 140, h: 108, text: 'Shared state', sub: ['current version;', 'only the owner', 'writes it'], kind: 'green', bold: true });
  d.arrow('owner.right', 'state.left');

  d.box('final', { x: 760, y: 250, w: 140, h: 70, text: 'Integrated check', sub: 'on the merged result', kind: 'green', bold: true });
  d.arrow('state.bottom', 'final.top');

  d.arrow('owner.bottom', 'w2.bottom', { kind: 'dashed', via: [[625, 320], [328, 320]], label: 'stale: redo on the current version', labelPos: 0.5, labelDy: -6 });

  return d.render('Branch privately, commit serially. A parent assigns inputs and write sets to three workers on private branches. Each returns evidence, a proposed change and the read set it used. One owner commits changes one at a time to the shared state, and sends a change back to be redone if its read set has moved. An integrated check runs on the merged result.');
}
