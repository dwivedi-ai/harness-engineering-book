import path from 'node:path';
import { readJSON } from '../build/lib/chart.mjs';
import { Diagram } from '../build/lib/diagram.mjs';

// Two ways to stop a stream in the tldraw starter. States are read from
// experiments/native-editing/observed.json (the two "incomplete create ..." runs).
export default function ({ repo }) {
  const data = readJSON(path.join(repo, 'experiments/native-editing/observed.json'));
  const end = data.observed.find((o) => o.name === 'incomplete create followed by end of stream');
  const cancel = data.observed.find((o) => o.name === 'incomplete create followed by explicit cancellation');
  const p0 = end.before.preview; // same barrier state in both runs
  const chat = (s) => (s.actions.length ? `chat: action ${s.actions[0][1]}` : 'chat: action removed');
  const prev = (p) => (p ? `x: ${p.x}, locked: ${p.locked}` : 'preview: none');

  const d = new Diagram(680, 330);
  const rec = (id, x, y, w, h, title, lines, kind = '') => {
    d.box(id, { x, y, w, h, kind });
    d.text(x + 14, y + 24, title, { kind: 'd-title', size: 13 });
    lines.forEach(([t, cls], i) => d.text(x + 14, y + 50 + i * 20, t, { kind: `d-label d-mono ${cls || ''}`.trim() }));
  };

  rec('start', 0, 112, 206, 96, 'Partial create applied', [[`x: ${p0.x}, locked: ${p0.locked}`], [chat(end.before)]], 'accent');

  d.box('e1', { x: 250, y: 22, w: 180, h: 60, text: 'Server closes', sub: 'the stream cleanly', bold: true });
  d.box('e2', { x: 250, y: 238, w: 180, h: 60, text: 'User cancels,', sub: 'then the stream closes', bold: true, kind: 'warm' });
  d.arrow('start.top:0.5', 'e1.left', { route: 'vh' });
  d.arrow('start.bottom:0.5', 'e2.left', { route: 'vh' });

  rec('o1', 474, 12, 206, 80, 'Preview removed', [[prev(end.after.preview)], [chat(end.after)]]);
  rec('o2', 474, 228, 206, 80, 'Preview survives', [[prev(cancel.after.preview), 'red'], [chat(cancel.after)]], 'red');
  d.arrow('e1.right', 'o1.left', {});
  d.arrow('e2.right', 'o2.left', {});

  d.text(250, 104, ['client reverts the unfinished diff'], { kind: 'd-small' });
  d.text(250, 206, ['revert skipped (cancelled); leaving', 'working mode unlocks the shape'], { kind: 'd-small' });

  return {
    svg: d.render('One partial create, stopped two ways. A clean end of stream removes the preview and the chat item. An explicit cancel leaves the preview at x 50, unlocked, and the chat item pending.'),
    source: 'Data: <code>experiments/native-editing/observed.json</code> (the two “incomplete create” runs)',
  };
}
