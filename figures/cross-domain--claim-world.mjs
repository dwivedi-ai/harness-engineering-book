import { Diagram } from '../build/lib/diagram.mjs';

// A claim depends on the world in which it was checked, and two ways to keep it honest
// (03-case-studies/cross-domain-lessons.md, "The common abstraction").
export default function () {
  const d = new Diagram(680, 298);
  d.box('claim', { x: 0, y: 28, w: 180, h: 64, text: 'Claim', sub: ['"the chart winner is A"'], kind: 'accent', bold: true });
  d.box('world', { x: 252, y: 28, w: 200, h: 64, text: 'Checked in a world', sub: ['population, denominator,', 'data snapshot'], kind: 'muted', bold: true });
  d.arrow('claim.right', 'world.left', { label: 'holds in' });
  d.box('change', { x: 490, y: 28, w: 190, h: 64, text: 'The world changes', sub: ['cohorts reweighted,', 'new rows arrive'], kind: 'red', bold: true });
  d.arrow('world.right', 'change.left');

  d.text(0, 136, 'Two ways to keep the claim honest', { kind: 'd-title' });
  d.box('rec', { x: 0, y: 152, w: 320, h: 88, text: 'Record the dependencies', sub: ['store what the check read;', 'a change to any input', 'invalidates the claim'], kind: 'green', bold: true });
  d.box('rc', { x: 360, y: 152, w: 320, h: 88, text: 'Recompute at a boundary', sub: ['rerun the check at a conservative', 'point, such as just before', 'delivery or publication'], kind: 'green', bold: true });
  d.text(0, 270, 'Works best where state and artifacts can be inspected. Taste, delayed human', { kind: 'd-small' });
  d.text(0, 288, 'choices and partly observable physical worlds still need judgment.', { kind: 'd-small' });

  return d.render('A claim, such as the chart winner is A, holds in the world where it was checked: a population, a denominator and a data snapshot. When that world changes, the claim may stop being true. Two remedies: record the dependencies so a change invalidates the claim, or recompute the check at a conservative boundary such as just before delivery.');
}
