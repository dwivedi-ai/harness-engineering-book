import path from 'node:path';
import { readJSON } from '../build/lib/chart.mjs';
import { Diagram } from '../build/lib/diagram.mjs';

// Group rejection in the tldraw starter. The label sequence Draft -> First -> Final is the probe's
// schedule "reject two sequential labels as one group" (probe.mjs); the before/after labels are read
// from experiments/native-editing/observed.json.
export default function ({ repo }) {
  const data = readJSON(path.join(repo, 'experiments/native-editing/observed.json'));
  const run = data.observed.find((o) => o.name === 'reject two sequential labels as one group');
  const finalLabel = run.before.card.text; // after both agent actions
  const result = run.checkpoints.find((c) => c.event === 'Reject').state.card.text;
  const statuses = run.checkpoints.find((c) => c.event === 'Reject').state.actions.map((a) => a[1]).join(', ');

  const d = new Diagram(680, 290);
  d.region({ x: 0, y: 0, w: 680, h: 118, label: 'The agent streams two label actions' });
  d.box('a0', { x: 24, y: 38, w: 120, h: 56, text: 'Draft', sub: 'original', bold: true });
  d.box('a1', { x: 280, y: 38, w: 120, h: 56, text: 'First', sub: 'after action 1', kind: 'accent', bold: true });
  d.box('a2', { x: 536, y: 38, w: 120, h: 56, text: finalLabel, sub: 'after action 2', kind: 'accent', bold: true });
  d.arrow('a0.right', 'a1.left', { label: 'action 1' });
  d.arrow('a1.right', 'a2.left', { label: 'action 2' });

  d.region({ x: 0, y: 138, w: 680, h: 152, label: 'One Reject click, undone in original order' });
  d.box('u1', { x: 24, y: 178, w: 180, h: 60, text: '1. Undo action 1', sub: 'writes its before: Draft', bold: true });
  d.box('u2', { x: 250, y: 178, w: 180, h: 60, text: '2. Undo action 2', sub: 'writes its before: First', bold: true });
  d.box('res', { x: 476, y: 178, w: 180, h: 60, text: `Card shows ${result}`, sub: 'not the original Draft', kind: 'red', bold: true });
  d.arrow('u1.right', 'u2.left', {});
  d.arrow('u2.right', 'res.left', {});
  d.text(24, 268, `Both chat actions say: ${statuses}. Undoing in reverse order would have ended at Draft.`, { kind: 'd-small' });

  return {
    svg: d.render(`Two agent label actions, Draft to First to ${finalLabel}. One Reject undoes them in original order, writing Draft then First, so the card shows ${result}.`),
    source: 'Data: <code>experiments/native-editing/observed.json</code> (schedule “reject two sequential labels as one group”)',
  };
}
