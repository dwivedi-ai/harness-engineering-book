import { Diagram } from '../build/lib/diagram.mjs';

// The three phases of Anthropic's compiler project as summarized in
// 02-building-harnesses/07-parallel-work.md ("Evidence 1: the compiler project").
export default function () {
  const d = new Diagram(900, 318);
  const panels = [
    { x: 0, label: 'Phase 1: many failing tests' },
    { x: 310, label: 'Phase 2: one failing kernel build' },
    { x: 620, label: 'Phase 3: GCC as a diagnostic oracle' },
  ];
  const W = 280, yEv = 96, hEv = 44, yW = 196, hW = 40;
  panels.forEach((p) => d.region({ x: p.x, y: 0, w: W, h: 258, label: p.label }));
  const slots = (px) => [0, 1, 2].map((i) => px + 14 + i * 88);

  // workers in every panel
  panels.forEach((p, k) => slots(p.x).forEach((x, i) => d.box(`w${k}${i}`, { x, y: yW, w: 76, h: hW, text: `Worker ${i + 1}`, kind: 'accent', size: 12 })));

  // phase 1: one failing test per worker
  slots(panels[0].x).forEach((x, i) => {
    d.box(`t${i}`, { x, y: yEv, w: 76, h: hEv, text: 'failing', sub: `test ${'ABC'[i]}`, kind: 'red', size: 12 });
    d.arrow(`t${i}.bottom`, `w0${i}.top`);
  });

  // phase 2: one failure seen by all
  d.box('kern', { x: panels[1].x + 40, y: yEv, w: 200, h: hEv, text: 'kernel build fails', sub: 'the same failure for all', kind: 'red', size: 12 });
  [0, 1, 2].forEach((i) => d.arrow(`kern.bottom:${[0.15, 0.5, 0.85][i]}`, `w1${i}.top`));

  // phase 3: GCC for everything else, candidate compiler for one subset per worker
  d.box('gcc', { x: panels[2].x + 14, y: 36, w: 252, h: 36, text: 'GCC compiles most files', kind: 'green', size: 12 });
  slots(panels[2].x).forEach((x, i) => {
    d.box(`s${i}`, { x, y: yEv, w: 76, h: hEv, text: `subset ${i + 1}`, sub: 'fails', kind: 'red', size: 12 });
    d.arrow(`s${i}.bottom`, `w2${i}.top`);
  });

  const foot = [
    ['Separate evidence,', 'separate work'],
    ['Same evidence: workers converge', 'and overwrite each other'],
    ['Localized evidence again;', 'some failures need pairs of files'],
  ];
  panels.forEach((p, k) => d.text(p.x + W / 2, 282, foot[k], { kind: 'd-small', anchor: 'middle', lineGap: 16 }));

  return d.render('Three phases of the compiler project. With many failing tests, each of three workers had its own failing test. With one failing kernel build, all three workers saw the same failure and converged on the same bug. With GCC compiling most files and the candidate compiler compiling one subset per worker, each worker had a localized failure again, though some failures needed pairs of files.');
}
