import { Diagram } from '../build/lib/diagram.mjs';

// The six steps from proposal to delivery, redrawn from the flowchart in
// 02-building-harnesses/09-worked-example.md ("The six steps from proposal to delivery").
export default function () {
  const d = new Diagram(900, 296);
  const y = 56, h = 66, w = 132;
  d.box('s1', { x: 0, y, w, h, text: '1. Edit a candidate', sub: ['on a branch of r17'], size: 13.5 });
  d.box('s2', { x: 170, y, w, h, text: '2. Cheap checks', sub: ['structure, ranges,', 'audio reference'], size: 13.5 });
  d.box('s3', { x: 340, y, w, h, text: '3. Render', sub: ['as an external', 'effect'], size: 13.5 });
  d.box('s4', { x: 510, y, w, h, text: '4. Verify', sub: ['the decoded', 'preview'], size: 13.5 });
  d.box('s5', { x: 680, y, w: 220, h, text: '5. Has the base moved?', sub: 'since r17', bold: true, size: 13.5 });
  d.box('f', { x: 486, y: 214, w: 180, h: 66, text: 'Compare read and', sub: ['write sets; reapply', 'or recompute'], kind: 'warm', size: 13.5 });
  d.box('s6', { x: 760, y: 214, w: 140, h: 66, text: '6. Deliver', sub: ['with evidence, or an', 'explicit failure'], kind: 'green', size: 13.5 });

  d.arrow('s1.right', 's2.left');
  d.arrow('s2.right', 's3.left', { label: 'pass' });
  d.arrow('s3.right', 's4.left');
  d.arrow('s4.right', 's5.left');
  d.arrow('s2.top', 's1.top', { via: [[236, 24], [66, 24]], label: 'fail: edit again', labelPos: 0.5 });
  d.arrow('s5.bottom:0.682', 's6.top:0.5', { label: 'no', labelDx: 8, labelDy: 4, labelAnchor: 'start' });
  d.arrow('s5.bottom:0.145', 'f.right', { route: 'vh', label: 'yes: r18', labelPos: 0.3, labelDx: 8, labelAnchor: 'start' });
  d.arrow('f.top', 's4.bottom', { label: 'verify again', labelDx: 8, labelDy: 4, labelAnchor: 'start' });

  return d.render('Six steps: edit a candidate on a branch of r17, run cheap checks (on failure, edit again), render as an external effect, verify the decoded preview, then check whether the base moved. If it moved to r18, compare read and write sets, reapply or recompute, and verify again. Otherwise deliver with evidence or an explicit failure.');
}
