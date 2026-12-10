import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(900, 372);
  const L = 70, W = 560;
  // the harness policy bracket on the left
  d.region({ x: 0, y: 0, w: 52, h: 372, kind: '' , r: 10 });
  d.raw('<text class="d-title" x="31" y="186" text-anchor="middle" transform="rotate(-90 31 186)" style="font-size:13px">Harness policy runs through every layer</text>');
  // the stack
  d.box('app', { x: L, y: 0, w: W, h: 64, text: 'Agentic application', sub: 'wants the figure fixed · decides who may merge · defines what “fixed” means', kind: 'warm', bold: true });
  d.box('orch', { x: L, y: 80, w: W, h: 64, text: 'Orchestrator', sub: 'runs ten agents on ten issues, or splits one issue across workers', kind: 'muted', bold: true });
  d.box('runtime', { x: L, y: 160, w: W, h: 116, text: '', kind: '' });
  d.text(L + 14, 184, 'Runtime', { kind: 'd-title' });
  d.text(L + 14, 204, ['schedules model and tool calls,', 'records them, could resume', 'after a crash'], { kind: 'd-small', lineGap: 16 });
  d.box('model', { x: L + 300, y: 176, w: 240, h: 84, text: 'Model', sub: ['model(view, tools)', 'weights + inference settings'], kind: 'accent', bold: true });
  d.box('env', { x: L, y: 292, w: W, h: 64, text: 'Execution environment', sub: 'repository checkout and shell, where edits take effect', kind: 'muted', bold: true });

  // evaluation harness, outside
  d.region({ x: 676, y: 0, w: 224, h: 372, kind: 'outline', label: 'Outside the agent', labelPos: 'bottom-left' });
  d.box('eval', { x: 692, y: 120, w: 192, h: 132, text: ['Evaluation', 'harness'], sub: ['SWE-bench grader:', 'held-out tests on a', 'clean copy of the repo'], kind: 'green', bold: true });
  d.arrow([L + W, 32], 'eval.top', { route: 'hv', label: 'submitted patch', labelPos: 0.42, labelDy: -8 });
  d.arrow('eval.bottom', [788, 330], { kind: 'light', label: 'score', labelDx: 22, labelDy: 6, head: true });
  return d.render('Six layers around a model applied to a coding agent, with the evaluation harness outside.');
}
