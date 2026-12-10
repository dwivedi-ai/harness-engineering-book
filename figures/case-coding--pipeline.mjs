import { Diagram } from '../build/lib/diagram.mjs';

// The Agentless v1.5.0 pipeline (03-case-studies/coding.md, "The pipeline (Agentless)").
export default function () {
  const d = new Diagram(900, 400);
  d.region({ x: 150, y: 0, w: 750, h: 262, label: 'Agentless pipeline: the application fixes the stages' });
  d.region({ x: 590, y: 282, w: 310, h: 118, label: 'Evaluation harness' });

  d.box('issue', { x: 0, y: 106, w: 128, h: 64, text: 'Issue + repo', sub: ['at the commit', 'before the fix'], kind: 'muted', bold: true });

  d.box('loc', { x: 166, y: 40, w: 244, h: 74, text: 'Localize', sub: ['files (prompting and retrieval vote),', 'then code elements, edit locations'], kind: 'accent', bold: true });
  d.box('sample', { x: 444, y: 40, w: 206, h: 74, text: 'Sample patches', sub: ['several candidates for', 'each proposed location'], kind: 'accent', bold: true });
  d.box('run', { x: 692, y: 40, w: 192, h: 74, text: 'Run tests', sub: ['regression and reproduction', 'tests on each candidate'], bold: true });

  d.box('repro', { x: 166, y: 166, w: 244, h: 74, text: 'Generate reproduction tests', sub: ['should fail on the old code', 'and pass after a fix'], kind: 'accent', bold: true });
  d.box('select', { x: 444, y: 166, w: 206, h: 74, text: 'Check tests first', sub: ['candidate tests can be run', 'on the old program'], bold: true });
  d.box('rank', { x: 692, y: 166, w: 192, h: 74, text: 'Rank, pick one', sub: ['by rule: votes and', 'test results'], bold: true });

  d.box('grader', { x: 692, y: 314, w: 192, h: 70, text: 'SWE-bench grader', sub: ['scores the chosen patch', 'independently'], kind: 'green', bold: true });

  d.arrow('issue.right:0.3', 'loc.left', { route: 'hvh' });
  d.arrow('issue.right:0.7', 'repro.left', { route: 'hvh' });
  d.arrow('loc.right', 'sample.left');
  d.arrow('sample.right:0.3', 'run.left:0.3');
  d.arrow('repro.right', 'select.left');
  d.arrow('select.right', 'run.left:0.75', { route: 'hvh' });
  d.arrow('run.bottom', 'rank.top');
  d.arrow('rank.bottom', 'grader.top', { label: 'one patch', labelDx: 40, labelDy: 4 });

  d.text(166, 290, 'Blue stages: a model fills in the artifact.', { kind: 'd-small' });
  d.text(166, 310, 'Other stages: fixed harness code. Each stage writes its outputs to files.', { kind: 'd-small' });

  return d.render('The Agentless pipeline: localize, sample candidate patches, generate and check reproduction tests, run regression and reproduction tests, rank and pick one patch; the SWE-bench grader scores it independently.');
}
