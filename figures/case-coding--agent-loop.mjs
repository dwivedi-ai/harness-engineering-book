import { Diagram } from '../build/lib/diagram.mjs';

// The agent-loop contract shared by SWE-agent and mini-SWE-agent
// (03-case-studies/coding.md, "The agent loop").
export default function () {
  const d = new Diagram(680, 318);
  d.region({ x: 0, y: 0, w: 452, h: 318, label: 'Agent loop: SWE-agent, mini-SWE-agent' });
  d.region({ x: 476, y: 0, w: 204, h: 318, label: 'Evaluation harness' });

  d.box('model', { x: 20, y: 52, w: 186, h: 64, text: 'Model', sub: ['reads the issue and view,', 'emits one action'], kind: 'accent', bold: true });
  d.box('env', { x: 250, y: 52, w: 186, h: 64, text: 'Environment', sub: ['runs a shell command, or', 'search, view, edit, submit'], bold: true });
  d.box('obs', { x: 250, y: 196, w: 186, h: 64, text: 'Observation', sub: ['output, possibly trimmed', 'or summarized'], kind: 'muted', bold: true });
  d.box('budget', { x: 20, y: 196, w: 186, h: 64, text: 'Budget check', sub: ['steps, cost, time;', 'if left, query again'], bold: true });

  d.arrow('model.right', 'env.left', { label: 'action' });
  d.arrow('env.bottom', 'obs.top');
  d.arrow('obs.left', 'budget.right');
  d.arrow('budget.top', 'model.bottom');
  d.text(113, 292, 'loop ends when a budget is spent', { kind: 'd-small', anchor: 'middle' });

  d.box('patch', { x: 492, y: 52, w: 172, h: 64, text: 'Submitted patch', sub: ['handed over when', 'the model submits'], bold: true });
  d.box('grader', { x: 492, y: 196, w: 172, h: 64, text: 'Grader', sub: ['held-out tests on', 'a clean copy'], kind: 'green', bold: true });
  d.arrow('env.right', 'patch.left', { label: 'submit' });
  d.arrow('patch.bottom', 'grader.top');

  return d.render('The agent loop: the model emits an action, the environment runs it, the observation is formatted, a budget check decides whether to query the model again. A submitted patch goes to a separate grader.');
}
