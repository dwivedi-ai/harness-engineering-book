import { Diagram } from '../build/lib/diagram.mjs';

// Binding evidence to its inputs and invalidating it when an input changes (source:
// 01-foundations/02-the-harness-loop.md, "When does the evidence apply?"). The revision and
// version labels are illustrative.
export default function () {
  const d = new Diagram(680, 290);
  const IW = 170, IH = 42;
  d.box('src', { x: 0, y: 0, w: IW, h: IH, text: 'Source at revision r41', kind: 'muted', size: 13 });
  d.box('env', { x: 0, y: 56, w: IW, h: IH, text: 'Test environment E', kind: 'muted', size: 13 });
  d.box('dep', { x: 0, y: 112, w: IW, h: IH, text: 'Dependency v1.2', kind: 'muted', size: 13 });
  d.box('run', { x: 220, y: 56, w: 120, h: IH, text: 'Run the tests', size: 13 });
  d.arrow('src.right', 'run.left:0.3', { route: 'hvh' });
  d.arrow('env.right', 'run.left');
  d.arrow('dep.right', 'run.left:0.7', { route: 'hvh' });
  d.box('ev', { x: 400, y: 36, w: 280, h: 82, text: 'Evidence: tests pass', sub: ['bound to source r41, dependency v1.2', 'and environment E'], kind: 'green', bold: true });
  d.arrow('run.right', 'ev.left');

  d.box('worker', { x: 0, y: 211, w: 250, h: 60, text: 'A parallel worker', sub: 'changes the dependency to v1.3', kind: 'warm', bold: true });
  d.box('stale', { x: 400, y: 200, w: 280, h: 82, text: 'Stale: re-run before use', sub: ['an input this evidence was', 'bound to has changed'], kind: 'red', bold: true });
  d.arrow('worker.right', 'stale.left', { label: 'v1.2 no longer current', labelPos: 0.5 });
  d.arrow('worker.top:0.3', 'dep.bottom:0.44', { kind: 'warm', label: 'edits', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  d.arrow('ev.bottom', 'stale.top', { kind: 'dashed', label: 'invalidate', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  return d.render('A test pass is recorded with the source revision, environment and dependency version it ran against. When a parallel worker changes the dependency, the pass is marked stale.');
}
