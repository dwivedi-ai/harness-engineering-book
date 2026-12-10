import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(900, 392);
  const lanes = [
    ['People', 0, 92],
    ['Editor', 104, 150],
    ['Worker', 266, 126],
  ];
  for (const [name, y, h] of lanes) {
    d.region({ x: 0, y, w: 900, h, r: 10 });
    d.text(14, y + h / 2 + 5, name, { kind: 'd-title' });
  }
  const col = [100, 262, 424, 586, 748];
  const W = 148;
  // people
  d.box('ask', { x: col[0], y: 18, w: W, h: 56, text: 'Customer asks', sub: 'raise button contrast', kind: 'warm', bold: true, size: 13, subSize: 11.5 });
  d.box('mate', { x: col[3], y: 18, w: W, h: 56, text: 'Teammate edits', sub: 'the same token', kind: 'warm', bold: true, size: 13, subSize: 11.5 });
  d.box('ok', { x: col[4], y: 18, w: W, h: 56, text: 'Customer approves', sub: 'one exact candidate', kind: 'warm', bold: true, size: 13, subSize: 11.5 });
  // editor
  const eY = 122, eH = 114;
  d.box('job', { x: col[0], y: eY, w: W, h: eH, text: 'Create job', sub: ['component, base', 'revision, states,', 'tenant, permitted', 'effect; private branch'], bold: true, size: 13, subSize: 11.5 });
  d.box('stage', { x: col[1], y: eY, w: W, h: eH, text: 'Stage tool', sub: ['object exists?', 'base revision', 'matches? returns', 'candidate + receipt'], bold: true, size: 13, subSize: 11.5 });
  d.box('verify', { x: col[2], y: eY, w: W, h: eH, text: 'Render and verify', sub: ['each state vs', 'baseline; measure', 'contrast; store', 'against candidate'], kind: 'green', bold: true, size: 13, subSize: 11.5 });
  d.box('cas', { x: col[3], y: eY, w: W, h: eH, text: 'Compare-and-set', sub: ['base changed:', 'keep new document,', 'restage and', 're-render'], bold: true, size: 13, subSize: 11.5 });
  d.box('pub', { x: col[4], y: eY, w: W, h: eH, text: 'Publish', sub: ['check candidate,', 'current authority,', 'approval; record', 'commit receipt'], kind: 'green', bold: true, size: 13, subSize: 11.5 });
  // worker
  d.box('explore', { x: col[0] + 40, y: 290, w: 270, h: 76, text: 'Explore private checkout', sub: ['code and tests; the costly', 'investigation stays here'], kind: 'accent', bold: true, size: 13, subSize: 11.5 });

  d.arrow('ask.bottom', 'job.top');
  d.arrow([col[0] + 74, eY + eH], [col[0] + 74, 290], { label: 'brief', labelAnchor: 'end', labelDx: -6, labelDy: 4 });
  d.arrow([col[1] + 74, 290], [col[1] + 74, eY + eH], { label: ['stage a', 'candidate'], labelAnchor: 'start', labelDx: 6, labelDy: 0 });
  d.arrow('stage.right', 'verify.left');
  d.arrow('verify.right', 'cas.left');
  d.arrow('mate.bottom', 'cas.top', { kind: 'warm' });
  d.arrow('cas.right', 'pub.left');
  d.arrow('ok.bottom', 'pub.top', { kind: 'warm' });
  // restage loop back to verification
  d.arrow([col[3] + 74, eY + eH], [col[2] + 74, eY + eH], { via: [[col[3] + 74, 254], [col[2] + 74, 254]], kind: 'dashed', label: 're-render', labelPos: 0.5, labelDy: 16 });
  const badges = [[col[0], eY, '1'], [col[0] + 40, 290, '2'], [col[2], eY, '3'], [col[3], eY, '4'], [col[4], eY, '5']];
  for (const [x, y, n] of badges) d.badge(x + 2, y + 2, n, { r: 9 });
  return d.render('Swimlanes for the worked design: the customer asks, the editor creates the job, the worker explores and stages a candidate through the editor tool, the editor renders and verifies, handles a teammate edit by compare-and-set, and publishes after approval.');
}
