import { Diagram } from '../build/lib/diagram.mjs';

// One LangGraph superstep in which one sibling fails.
// Source: 03-case-studies/execution.md §3 (Pregel phases, runner commit, pending writes).
export default function () {
  const d = new Diagram(900, 350);
  d.box('ck0', { x: 0, y: 112, w: 120, h: 64, text: 'Checkpoint', sub: 'state at step N', kind: 'green', bold: true });

  d.region({ x: 148, y: 0, w: 480, h: 262, label: 'Superstep N+1' });
  d.box('a', { x: 170, y: 40, w: 170, h: 60, text: 'Node A', sub: 'runs and succeeds', bold: true });
  d.box('b', { x: 170, y: 176, w: 170, h: 60, text: 'Node B', sub: 'worker dies mid-run', kind: 'red', bold: true });
  d.box('saved', { x: 400, y: 40, w: 206, h: 60, text: 'A’s writes saved', sub: 'pending, keyed by task ID', kind: 'green' });
  d.box('rerun', { x: 400, y: 176, w: 206, h: 60, text: 'On resume: rerun B only', sub: 'A is matched and skipped' });

  d.box('apply', { x: 660, y: 112, w: 116, h: 64, text: 'Apply writes', sub: 'reducers merge', size: 13, subSize: 11.5 });
  d.box('ck1', { x: 796, y: 112, w: 104, h: 64, text: 'Checkpoint', sub: 'step N+1', kind: 'green', bold: true });

  d.box('queue', { x: 170, y: 282, w: 170, h: 56, text: 'Render queue', sub: 'its own transactions', kind: 'muted' });
  d.text(360, 304, 'If B submitted a job before dying, the job is here.', { kind: 'd-small' });
  d.text(360, 322, 'Checkpoint keys mean nothing to this service.', { kind: 'd-small' });

  d.arrow('ck0.right:0.3', 'a.left', { route: 'hvh' });
  d.arrow('ck0.right:0.7', 'b.left', { route: 'hvh' });
  d.text(180, 134, 'Both start from the', { kind: 'd-small' });
  d.text(180, 150, 'same channel values', { kind: 'd-small' });
  d.arrow('a.right', 'saved.left');
  d.arrow('b.right', 'rerun.left', { kind: 'dashed', label: 'resume' });
  d.arrow('saved.right', 'apply.left:0.3', { route: 'hvh' });
  d.arrow('rerun.right', 'apply.left:0.7', { route: 'hvh' });
  d.arrow('apply.right', 'ck1.left');
  d.arrow('b.bottom', 'queue.top', { kind: 'light', label: 'submits', labelDx: 30, labelDy: 4 });
  return d.render('A LangGraph superstep: node A succeeds and its writes are saved by task ID, node B crashes; on resume only B reruns, then writes are applied and a new checkpoint saved. An external render queue keeps separate records.');
}
