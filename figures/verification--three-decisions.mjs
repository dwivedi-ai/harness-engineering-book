import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(900, 356);
  // candidates
  ['Candidate A', 'Candidate B', 'Candidate C'].forEach((t, i) => {
    d.box(`c${i}`, { x: 0, y: 108 + i * 46, w: 112, h: 36, text: t, kind: 'muted', size: 13 });
  });
  d.box('sel', { x: 150, y: 128, w: 184, h: 96, text: 'Selection', sub: ['pick one candidate', 'needs: a ranking that is', 'right more often than chance'], bold: true });
  ['c0', 'c1', 'c2'].forEach((c) => d.arrow(`${c}.right`, 'sel.left', { kind: 'light' }));
  d.box('chosen', { x: 372, y: 151, w: 118, h: 50, text: 'Chosen', sub: 'candidate', kind: 'accent', bold: true });
  d.arrow('sel.right', 'chosen.left');

  d.box('adm', { x: 540, y: 14, w: 196, h: 108, text: 'Admission', sub: ['add to a reusable store', 'needs: which inputs passed', 'and failed, under what', 'state'], bold: true });
  d.box('del', { x: 540, y: 222, w: 196, h: 108, text: 'Delivery', sub: ['hand to the user as done', 'needs: an end-to-end check', 'of the exact version, and', 'the user’s acceptance'], bold: true });
  d.arrow('chosen.top', 'adm.left', { route: 'vh' });
  d.arrow('chosen.bottom', 'del.left', { route: 'vh' });

  d.box('lib', { x: 774, y: 26, w: 126, h: 84, text: 'Library', sub: ['later runs reuse', 'it, errors and all'], kind: 'muted', bold: true });
  d.box('user', { x: 774, y: 234, w: 126, h: 84, text: 'User', sub: ['acts on the', 'result'], kind: 'warm', bold: true });
  d.arrow('adm.right', 'lib.left');
  d.arrow('del.right', 'user.left');

  d.text(242, 250, ['A wrong choice costs', 'one candidate; a later', 'check can still catch it'], { kind: 'd-tiny', anchor: 'middle', lineGap: 14 });
  d.arrow([150, 344], [736, 344], { kind: 'light', label: 'evidence required rises', labelPos: 0.5, labelDy: -6 });
  return d.render('Candidates pass a selection gate; the chosen one may then face an admission gate into a reusable library or a delivery gate to the user, each needing stronger evidence.');
}
