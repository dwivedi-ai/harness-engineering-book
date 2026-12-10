import { Diagram } from '../build/lib/diagram.mjs';

// The design procedure of 02-building-harnesses/01-design-method.md, in the order of its
// sections: start from a real failure, diagnose, choose where to spend complexity, define the
// work and its proof, match control topology (and baseline), pick an ownership boundary.
export default function () {
  const d = new Diagram(900, 176);
  const W = 136, G = 16.8, H = 104, Y = 14;
  const steps = [
    ['Walk through', ['three real tasks by', 'hand; note what', 'changed your course']],
    ['Name the event', ['proposal, operation,', 'artifact or', 'delivery']],
    ['Run the test', ['that tells competing', 'explanations apart', 'before building']],
    ['Write one record', ['the work and its', 'proof: target, effects,', 'requirements']],
    ['Choose a topology', ['who picks the next', 'step, and a baseline', 'that fits the question']],
    ['Draw the boundary', ['what stays in your', 'product, what a', 'worker may do']],
  ];
  steps.forEach(([t, s], i) => {
    const x = i * (W + G);
    d.box(`s${i}`, { x, y: Y, w: W, h: H, text: t, sub: s, bold: true, kind: i === 0 ? 'warm' : '' });
    d.badge(x + W / 2, Y, String(i + 1));
    if (i) d.arrow(`s${i - 1}.right`, `s${i}.left`, { gap: 1 });
  });
  d.text(450, Y + H + 32, 'The cheap baseline (a cheap model plus a fixed workflow) runs alongside step 1 and shows which parts of the walk-through still need a person.', { kind: 'd-small', anchor: 'middle' });
  return d.render('Six steps in order: walk through three real tasks by hand; name which of the four events failed; run the test that tells competing explanations apart; write the work and its proof as one record; choose a control topology and a matching baseline; draw the ownership boundary with any existing agent. A cheap baseline runs alongside the first step.');
}
