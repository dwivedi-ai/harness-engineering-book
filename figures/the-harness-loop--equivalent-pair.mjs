import { Diagram } from '../build/lib/diagram.mjs';

// The Matplotlib case as an observationally equivalent pair (source:
// 01-foundations/02-the-harness-loop.md, "Can the observer tell a good state from the failure
// that matters?"; the case itself is in experiments/coding/README.md).
export default function () {
  const d = new Diagram(680, 244);
  const A = 170, B = 450, CW = 230;
  // column heads: the two worlds
  d.box('wa', { x: A, y: 0, w: CW, h: 64, text: 'Before the fix: the bug', sub: ['hidden axes is in the list', 'and is drawn'], kind: 'red', bold: true });
  d.box('wb', { x: B, y: 0, w: CW, h: 64, text: 'After the submitted fix', sub: ['hidden axes is in the list', 'but is not drawn'], kind: 'green', bold: true });

  // row 1: inspect the list
  const R1 = 96, R2 = 184, RH = 56;
  d.text(0, R1 + 24, 'Inspect the list', { kind: 'd-title' });
  d.text(0, R1 + 42, 'the generated test', { kind: 'd-small' });
  d.box('la', { x: A, y: R1, w: CW, h: RH, text: 'List has 2 axes', kind: 'muted' });
  d.box('lb', { x: B, y: R1, w: CW, h: RH, text: 'List has 2 axes', kind: 'muted' });
  d.text((A + CW + B) / 2, R1 + RH / 2 + 4, 'same', { kind: 'd-label', anchor: 'middle' });

  // row 2: inspect the render
  d.text(0, R2 + 24, 'Inspect the render', { kind: 'd-title' });
  d.text(0, R2 + 42, 'the upstream test', { kind: 'd-small' });
  d.box('ra', { x: A, y: R2, w: CW, h: RH, text: 'Hidden axes appear', sub: 'in the image', kind: 'muted' });
  d.box('rb', { x: B, y: R2, w: CW, h: RH, text: 'Hidden axes absent', sub: 'from the image', kind: 'muted' });
  d.text((A + CW + B) / 2, R2 + RH / 2 + 4, 'differ', { kind: 'd-label', anchor: 'middle' });

  d.text(0, 26, 'Two worlds', { kind: 'd-title' });
  d.text(0, 44, ['that need opposite', 'verdicts'], { kind: 'd-small' });
  return d.render('Two worlds, the bug and the fix, both keep the hidden axes in the list. Inspecting the list gives the same observation for both; inspecting the render separates them.');
}
