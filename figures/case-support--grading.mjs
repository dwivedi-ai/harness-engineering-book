import { Diagram } from '../build/lib/diagram.mjs';

// How a tau2-bench telecom run is graded (03-case-studies/customer-support.md, section 3;
// experiments/dual-control/replay.py for the reward bases and the early-zero rule).
export default function () {
  const d = new Diagram(900, 540);
  d.box('task', { x: 40, y: 20, w: 300, h: 60, text: 'Task specification', sub: 'initial state, gold actions, assertions, reward basis', kind: 'muted' });
  d.box('run', { x: 560, y: 20, w: 300, h: 60, text: 'Recorded run', sub: 'tool calls and messages from both actors', kind: 'muted' });

  d.box('ref', { x: 40, y: 130, w: 300, h: 60, text: 'Reference environment', sub: 'initial state + gold actions' });
  d.box('pred', { x: 560, y: 130, w: 300, h: 60, text: 'Predicted environment', sub: 'initial state + recorded actions, replayed' });
  d.arrow('task.bottom', 'ref.top');
  d.arrow('task.bottom:0.85', 'pred.top:0.15', { via: [[295, 105], [605, 105]] });
  d.arrow('run.bottom:0.6', 'pred.top:0.6');

  d.box('db', { x: 40, y: 250, w: 250, h: 66, text: 'Databases match?', sub: ['hash provider and device', 'databases on both sides'] });
  d.box('as', { x: 325, y: 250, w: 250, h: 66, text: 'Assertions hold?', sub: ['checked against the', 'predicted world'] });
  d.box('ac', { x: 610, y: 250, w: 250, h: 66, text: 'Required actions present?', sub: ['action matcher searches', 'the recorded trajectory'] });
  d.arrow('ref.bottom:0.5', 'db.top:0.6');
  d.arrow('pred.bottom:0.1', 'db.top:0.9');
  d.arrow('pred.bottom:0.35', 'as.top:0.8');
  d.arrow('run.right', 'ac.right', { via: [[882, 50], [882, 283]] });

  d.box('diag', { x: 40, y: 370, w: 250, h: 56, text: 'Recorded as a diagnostic', sub: 'does not decide the reward', kind: 'ghost' });
  d.box('basis', { x: 325, y: 370, w: 250, h: 56, text: 'Reward basis selects', sub: 'assertions, or assertions + actions', kind: 'accent' });
  d.arrow('db.bottom', 'diag.top');
  d.arrow('as.bottom', 'basis.top');
  d.arrow('ac.bottom', 'basis.right', { route: 'vh' });

  d.box('reward', { x: 325, y: 470, w: 250, h: 50, text: 'Reward: 1 or 0' });
  d.box('early', { x: 610, y: 470, w: 250, h: 50, text: 'Run ended at a limit', sub: 'too many steps or errors: reward 0' });
  d.arrow('basis.bottom', 'reward.top');
  d.arrow('early.left', 'reward.right', {});
  return d.render('The evaluator replays recorded actions into a predicted environment and gold actions into a reference environment, computes database equality, assertions and required actions, and the reward basis selects which count. Runs that ended at a limit get zero.');
}
