import { Diagram } from '../build/lib/diagram.mjs';

// Two "gather evidence" calls in one action, run in order vs hypothetically overlapped
// (03-case-studies/evidence-research.md, section 3, "ordered tool execution").
export default function () {
  const d = new Diagram(900, 380);
  d.region({ x: 0, y: 0, w: 900, h: 128, label: 'In order (what PaperQA2 does)' });
  const steps = [
    ['Call 1', ['sets the question', 'to q1'], 'accent'],
    ['Call 1', ['gathers evidence', 'for q1'], 'accent'],
    ['Call 1', ['restores the', 'original question'], 'accent'],
    ['Call 2', ['sets the question', 'to q2'], ''],
    ['Call 2', ['gathers evidence', 'for q2'], ''],
    ['Call 2', ['restores the', 'original question'], ''],
  ];
  const X = (i) => 16 + i * 147;
  steps.forEach(([t, s, k], i) => d.box(`o${i}`, { x: X(i), y: 42, w: 126, h: 66, text: t, sub: s, kind: k, size: 13, bold: true }));
  for (let i = 0; i < 5; i++) d.arrow(`o${i}.right`, `o${i + 1}.left`);

  d.region({ x: 0, y: 148, w: 900, h: 232, label: 'Overlapping (hypothetical)' });
  d.text(16, 214, 'Call 1', { kind: 'd-label' });
  d.text(16, 300, 'Call 2', { kind: 'd-label' });
  const L1 = 186, L2 = 272, BW = 118, BH = 60;
  const T = (i) => 76 + i * 137;
  d.box('a0', { x: T(0), y: L1, w: BW, h: BH, text: 'sets q1', sub: 'saves original', kind: 'ghost', size: 13 });
  d.box('a1', { x: T(2), y: L1, w: BW, h: BH, text: 'gathers', sub: ['but q2 is now', 'in place'], kind: 'red', size: 13 });
  d.box('a2', { x: T(4), y: L1, w: BW, h: BH, text: 'restores', sub: 'the original', kind: 'ghost', size: 13 });
  d.box('b0', { x: T(1), y: L2, w: BW, h: BH, text: 'sets q2', sub: 'saves q1', kind: 'ghost', size: 13 });
  d.box('b1', { x: T(3), y: L2, w: BW, h: BH, text: 'gathers', sub: 'for q2', kind: 'ghost', size: 13 });
  d.box('b2', { x: T(5), y: L2, w: BW, h: BH, text: 'restores q1', sub: ['not the original', 'question'], kind: 'red', size: 13 });
  d.arrow('a0.right', 'a1.left');
  d.arrow('a1.right', 'a2.left');
  d.arrow('b0.right', 'b1.left');
  d.arrow('b1.right', 'b2.left');
  d.text(76, 362, 'Time runs left to right. Contexts gathered by call 1 attach to the wrong query, and the session ends with the wrong question.', { kind: 'd-label' });
  return d.render('Top: two gather-evidence calls run in order, each setting, using and restoring the session question. Bottom: if they overlapped, call 1 would gather under call 2 question and call 2 would restore q1 instead of the original.');
}
