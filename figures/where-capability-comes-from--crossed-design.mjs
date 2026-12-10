import { Diagram } from '../build/lib/diagram.mjs';

// The proposed crossed design (source: 01-foundations/03-where-capability-comes-from.md,
// "A proposed way to measure the difference", lines 89-99). A design recommendation, not run.
export default function () {
  const d = new Diagram(680, 346);
  const C1 = 190, C2 = 470, CW = 190, CH = 58;
  const R1 = 46, R2 = 150;

  d.text(C1 + CW / 2, 18, 'Original tool schema', { kind: 'd-title', anchor: 'middle' });
  d.text(C2 + CW / 2, 18, 'Revised tool schema', { kind: 'd-title', anchor: 'middle' });
  d.text(0, R1 + 26, 'Base model', { kind: 'd-title' });
  d.text(0, R1 + 44, 'not trained on either', { kind: 'd-small' });
  d.text(0, R2 + 26, 'Harness-trained', { kind: 'd-title' });
  d.text(0, R2 + 44, ['fine-tuned on trajectories', 'from the original schema'], { kind: 'd-small' });

  d.box('a', { x: C1, y: R1, w: CW, h: CH, text: 'Cell A' });
  d.box('b', { x: C2, y: R1, w: CW, h: CH, text: 'Cell B' });
  d.box('c', { x: C1, y: R2, w: CW, h: CH, text: 'Cell C', kind: 'accent' });
  d.box('e', { x: C2, y: R2, w: CW, h: CH, text: 'Cell D', kind: 'accent' });
  d.arrow('a.right', 'b.left');
  d.arrow('c.right', 'e.left');
  d.badge((C1 + CW + C2) / 2, R1 + CH / 2 - 16, '1');
  d.badge((C1 + CW + C2) / 2, R2 + CH / 2 - 16, '2');

  const L = 252;
  d.badge(10, L - 5, '1');
  d.text(28, L, 'What the revision does for a model that learned neither schema', { kind: 'd-label', size: 13 });
  d.badge(10, L + 21, '2');
  d.text(28, L + 26, 'What the revision does for the model that learned the original schema', { kind: 'd-label', size: 13 });
  d.box('note', {
    x: 0, y: L + 46, w: 680, h: 46, kind: 'muted', size: 12,
    text: ['All four cells run on held-out task families. Count tool-format failures, valid edits,', 'recovery and acceptance in each. Measure the cost of producing training trajectories separately.'],
  });
  return d.render('A two by two design. Rows: a base model, and a model fine-tuned on trajectories collected with the original tool schema. Columns: the original and the revised tool schema. Comparison 1 is the revision\'s effect on the base model; comparison 2 is its effect on the harness-trained model. All cells run on held-out task families and count tool-format failures, valid edits, recovery and acceptance; the cost of training trajectories is measured separately.');
}
