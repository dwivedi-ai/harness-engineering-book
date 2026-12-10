import { Diagram } from '../build/lib/diagram.mjs';

// Several control topologies inside one product (03-case-studies/cross-domain-lessons.md,
// "Match control topology to the task"): branch three private candidates, ask the user,
// commit one through a single serialized authority.
export default function () {
  const d = new Diagram(680, 300);
  d.region({ x: 0, y: 0, w: 300, h: 300, label: 'Search: private branches' });
  d.region({ x: 320, y: 0, w: 360, h: 300, label: 'Choice and commit (one writer)' });

  d.box('req', { x: 16, y: 120, w: 84, h: 56, text: 'Edit', sub: 'request', bold: true });
  const ys = [44, 120, 196];
  ['A', 'B', 'C'].forEach((k, i) => {
    d.box(`c${k}`, { x: 150, y: ys[i], w: 130, h: 56, text: `Candidate ${k}`, sub: 'private branch', kind: 'accent', bold: true });
    d.arrow('req.right', `c${k}.left`, { route: i === 1 ? 'straight' : 'hvh' });
  });
  d.box('user', { x: 340, y: 120, w: 120, h: 56, text: 'User', sub: 'states a preference', kind: 'warm', bold: true });
  ['A', 'B', 'C'].forEach((k, i) => d.arrow(`c${k}.right`, 'user.left', { route: i === 1 ? 'straight' : 'hvh' }));
  d.box('commit', { x: 516, y: 120, w: 148, h: 56, text: 'Commit one', sub: 'single writer, receipt', kind: 'green', bold: true });
  d.arrow('user.right', 'commit.left', { label: 'choice' });
  d.text(340, 222, ['Other candidates stay private;', 'nothing reaches the shared', 'document until the commit.'], { kind: 'd-small' });
  d.text(16, 286, 'More model personas are only one way to add search or critique.', { kind: 'd-tiny' });

  return d.render('One product using two topologies. On the left, an edit request branches into three private candidates. On the right, the user states a preference and a single serialized writer commits the chosen candidate with a receipt.');
}
