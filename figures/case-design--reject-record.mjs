import path from 'node:path';
import { readJSON } from '../build/lib/chart.mjs';
import { Diagram } from '../build/lib/diagram.mjs';

// Who owns a shape after an agent edits it? Values come from experiments/native-editing/observed.json:
//   "reject after move on target"  -> the starter's Reject
//   "guard after unrelated move"   -> our label-only guard
// The starting record (label Draft at x = 10) is created by probe.mjs setup().
export default function ({ repo }) {
  const data = readJSON(path.join(repo, 'experiments/native-editing/observed.json'));
  const run = (name) => data.observed.find((o) => o.name === name);
  const rej = run('reject after move on target');
  const guard = run('guard after unrelated move');
  const agent = rej.before.card; // after the agent's label action
  const moved = rej.checkpoints.find((c) => c.event === 'move').state.card;
  const rejected = rej.checkpoints.find((c) => c.event === 'Reject').state.card;
  const guarded = guard.checkpoints.find((c) => c.event === 'guard').state.card;
  const start = { text: 'Draft', x: 10 };

  const d = new Diagram(900, 350);
  const W = 190, H = 112;
  const rec = (id, x, y, title, fields, kind = '', note) => {
    d.box(id, { x, y, w: W, h: H, kind });
    d.text(x + 14, y + 25, title, { kind: 'd-title', size: 13 });
    fields.forEach(([k, v, cls], i) => d.text(x + 14, y + 54 + i * 21, `${k}: ${v}`, { kind: `d-label d-mono ${cls || ''}` }));
    if (note) d.text(x + 14, y + H - 12, note, { kind: `d-small ${note.cls || ''}`.trim(), size: 11.5 });
  };

  // top row: the timeline, and our guard at the end
  rec('s1', 0, 30, '1. Before the agent', [['label', start.text], ['x', start.x]]);
  rec('s2', 236, 30, '2. Agent sets label', [['label', agent.text, 'accent'], ['x', agent.x]], 'accent');
  rec('s3', 472, 30, '3. User moves card', [['label', moved.text], ['x', moved.x, 'warm']]);
  rec('s4b', 710, 30, '4. Label-only guard', [['label', guarded.text], ['x', guarded.x, 'warm']], 'green');
  d.text(724, 130, 'the move is kept', { kind: 'd-small', size: 11.5 });

  d.arrow('s1.right', 's2.left', {});
  d.arrow('s2.right', 's3.left', {});
  d.arrow('s3.right', 's4b.left', {});

  // the captured diff: complete before/after records
  d.box('diff', { x: 120, y: 214, w: 380, h: 112, kind: 'muted' });
  d.text(134, 239, 'Captured diff: whole records, not one field', { kind: 'd-title', size: 13 });
  d.text(134, 266, 'before', { kind: 'd-small' });
  d.text(134, 287, `label: ${start.text}`, { kind: 'd-label d-mono' });
  d.text(134, 308, `x: ${start.x}`, { kind: 'd-label d-mono' });
  d.text(320, 266, 'after', { kind: 'd-small' });
  d.text(320, 287, `label: ${agent.text}`, { kind: 'd-label d-mono' });
  d.text(320, 308, `x: ${agent.x}`, { kind: 'd-label d-mono' });
  d.arrow('s2.bottom:0.5', [331, 214], {});

  // the starter's Reject writes the whole "before" record
  rec('s4a', 710, 214, '4. Starter Reject', [['label', rejected.text], ['x', rejected.x, 'red']], 'red');
  d.text(724, 314, 'the move is lost', { kind: 'd-small red', size: 11.5 });
  d.arrow('s3.bottom:0.5', 's4a.left:0.25', { route: 'vh', label: 'user clicks Reject', labelPos: 0.3, labelAnchor: 'start', labelDx: 10, labelDy: 4 });
  d.arrow('diff.right:0.7', 's4a.left:0.7', { label: 'writes the before record back', labelDy: -8 });

  return {
    svg: d.render(`A card goes from ${start.text} at x ${start.x}, to ${agent.text} by the agent, to x ${moved.x} by the user. The starter's Reject restores ${rejected.text} at x ${rejected.x}; a label-only guard gives ${guarded.text} at x ${guarded.x}.`),
    source: 'Data: <code>experiments/native-editing/observed.json</code> (schedules “reject after move on target” and “guard after unrelated move”)',
  };
}
