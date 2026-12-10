import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(680, 318);
  const H = 54;
  // top row: the "done" path
  d.box('tests', { x: 330, y: 14, w: 170, h: H, text: 'Run tests', sub: 'on the working tree', kind: 'green' });
  d.box('deliver', { x: 540, y: 14, w: 140, h: H, text: 'Submit or continue', sub: 'if tests fail: retry' });
  // middle row: the action path
  d.box('history', { x: 0, y: 136, w: 120, h: H, text: 'History', sub: 'task + results', kind: 'muted' });
  d.box('view', { x: 160, y: 136, w: 140, h: H, text: 'Select the view', sub: 'what the model sees' });
  d.box('model', { x: 355, y: 136, w: 120, h: H, text: 'model(…)', sub: 'proposes', kind: 'accent strong', bold: true });
  d.box('run', { x: 530, y: 136, w: 150, h: H, text: 'Validate and run', sub: 'the tool call' });
  // bottom row
  d.box('env', { x: 530, y: 252, w: 150, h: H, text: 'Repository checkout', sub: 'where edits land', kind: 'muted' });
  d.box('record', { x: 160, y: 252, w: 140, h: H, text: 'Record the result', sub: 'append to history' });

  d.arrow('history.right', 'view.left');
  d.arrow('view.right', 'model.left');
  d.arrow('model.right', 'run.left', { label: 'tool call' });
  d.arrow('run.bottom', 'env.top', { label: 'action', labelDx: 26, labelDy: 4 });
  d.arrow('env.left', 'record.right', { label: 'result' });
  d.arrow('record.left', 'history.bottom', { route: 'hv' });
  d.arrow('model.top', [415, 68], { label: 'says “done”', labelDx: 44, labelDy: 18 });
  d.arrow('tests.right', 'deliver.left');

  // decision badges
  d.badge(160, 136, '1');
  d.badge(530, 136, '2');
  d.badge(160, 252, '3');
  d.badge(330, 14, '4');
  ['What the model sees', 'What it can change', 'What survives a crash', 'What counts as done'].forEach((t, i) => {
    d.badge(10, 22 + i * 24, String(i + 1), { r: 8 });
    d.text(26, 26 + i * 24, t, { kind: 'd-small' });
  });
  return d.render('The minimal agent loop with the four harness decisions marked.');
}
