import { Diagram } from '../build/lib/diagram.mjs';

// The SayCan paper's kitchen loop vs the released tabletop notebook's loop.
export default function () {
  const d = new Diagram(900, 370);
  // left: paper
  d.region({ x: 0, y: 0, w: 430, h: 370, label: 'Paper: kitchen loop' });
  const L = 40, LW = 280;
  d.box('p1', { x: L, y: 44, w: LW, h: 54, text: 'Estimate affordances', sub: 'learned, from the current state', kind: 'muted' });
  d.box('p2', { x: L, y: 128, w: LW, h: 54, text: 'Score every skill', sub: 'language score times affordance' });
  d.box('p3', { x: L, y: 212, w: LW, h: 54, text: 'Pick the top skill', sub: 'stop if "done" wins', kind: 'accent' });
  d.box('p4', { x: L, y: 296, w: LW, h: 54, text: 'Run its controller', sub: 'the world changes' });
  d.arrow('p1.bottom', 'p2.top');
  d.arrow('p2.bottom', 'p3.top');
  d.arrow('p3.bottom', 'p4.top');
  d.arrow('p4.right', 'p1.right', { via: [[342, 323], [342, 71]] });
  d.text(352, 182, ['re-estimate', 'before', 'every step'], { kind: 'd-tiny', lineGap: 14 });

  // right: notebook
  d.region({ x: 460, y: 0, w: 440, h: 370, label: 'Released notebook: tabletop' });
  const R = 490, RW = 280;
  d.box('n1', { x: R, y: 44, w: RW, h: 54, text: 'Detect objects once', sub: 'a list of names', kind: 'muted' });
  d.box('n2', { x: R, y: 128, w: RW, h: 54, text: 'Affordance = name lookup', sub: '1 if names detected, 0 if not; "done" 0.2' });
  d.box('n3', { x: R, y: 212, w: RW, h: 54, text: 'Plan the next step', sub: 'pick top skill, extend the language history', kind: 'accent' });
  d.box('n4', { x: R, y: 296, w: RW, h: 54, text: 'Run the whole plan', sub: 'if execution is enabled' });
  d.arrow('n1.bottom', 'n2.top');
  d.arrow('n2.bottom', 'n3.top');
  d.arrow('n3.bottom', 'n4.top', { label: 'plan complete', labelDx: 50, labelDy: 4 });
  d.arrow('n3.right:0.75', 'n3.right:0.25', { via: [[792, 252.5], [792, 225.5]] });
  d.text(802, 212, ['repeat until', '"done" or the', 'step limit;', 'no new', 'detection'], { kind: 'd-tiny', lineGap: 14 });
  return d.render('Left: the paper re-estimates affordances before every step. Right: the notebook detects once, plans the whole sequence, then executes.');
}
