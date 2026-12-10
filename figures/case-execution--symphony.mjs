import { Diagram } from '../build/lib/diagram.mjs';

// Symphony's poll loop and where its durable state lives.
// Source: 03-case-studies/execution.md §3 (service specification §§3-8, orchestrator.ex).
export default function () {
  const d = new Diagram(900, 310);

  // left: durable inputs
  d.box('tracker', { x: 0, y: 30, w: 150, h: 64, text: 'Issue tracker', sub: ['which issues are', 'eligible (durable)'], kind: 'green', bold: true });
  d.box('repo', { x: 0, y: 170, w: 150, h: 64, text: 'Repository file', sub: ['workflow config', 'and task prompt'], kind: 'muted', bold: true });

  // centre: the orchestrator and its loop
  d.box('orch', { x: 240, y: 16, w: 270, h: 232, text: '', kind: 'strong' });
  d.text(258, 42, 'Orchestrator', { kind: 'd-title' });
  d.text(258, 60, 'one serialized process', { kind: 'd-small' });
  const steps = ['Reconcile running work', 'Check configuration', 'Fetch eligible issues,'];
  steps.forEach((t, i) => {
    d.badge(272, 92 + i * 34, String(i + 1));
    d.text(290, 96 + i * 34, t, { kind: 'd-text', size: 13 });
  });
  d.text(290, 96 + 2 * 34 + 16, 'fill free worker slots', { kind: 'd-text', size: 13 });
  d.line([[256, 196], [494, 196]], { kind: 'dashed' });
  d.text(258, 216, 'Holds claims, running workers,', { kind: 'd-small' });
  d.text(258, 232, 'retry timers (rebuilt on restart)', { kind: 'd-small' });

  // right: workers and their workspaces
  const W = [['wa', 20, 'Worker: issue A', ''], ['wb', 104, 'Worker: issue B', ''], ['wc', 188, 'Free slot', 'ghost']];
  for (const [id, y, t, kind] of W) {
    d.box(id, { x: 610, y, w: 166, h: 60, text: t, sub: kind ? 'filled on next poll' : 'thread with coding agent', kind, size: 13, subSize: 11.5 });
    if (!kind) {
      d.box(`${id}-ws`, { x: 800, y: y + 6, w: 100, h: 48, text: 'Workspace', sub: 'on disk', kind: 'green', size: 13, subSize: 11.5 });
      d.arrow(`${id}.right`, `${id}-ws.left`, { kind: 'light' });
    }
  }

  d.arrow('tracker.right', 'orch.left:0.18', { label: 'issue states', labelDy: -8 });
  d.arrow('repo.right', 'orch.left:0.76', { label: 'config', labelDy: -8 });
  d.arrow('orch.right:0.2', 'wa.left', { label: 'start', labelPos: 0.45 });
  d.arrow('orch.right:0.53', 'wb.left', { label: 'stop / retry', labelPos: 0.45 });
  d.arrow('orch.right:0.86', 'wc.left', { kind: 'dashed' });

  d.text(450, 280, 'After a restart, the orchestrator rebuilds its scheduling state from the tracker and the workspaces on disk.', { kind: 'd-small', anchor: 'middle' });
  d.text(450, 300, 'A durable orchestrator database is optional.', { kind: 'd-small', anchor: 'middle' });
  return d.render('Symphony: an orchestrator polls the issue tracker, reads config from the repository, and runs one worker per eligible issue, each with a workspace on disk.');
}
