import { Diagram } from '../build/lib/diagram.mjs';

// Where the four contributors act in the loop (source: 01-foundations/03-where-capability-
// comes-from.md, "Four contributors to observed capability", table at lines 9-14, read
// against the loop of 01-foundations/02-the-harness-loop.md).
export default function () {
  const d = new Diagram(680, 272);
  const W = 140, H = 72;
  const T = 50, B = 186;
  const X = [0, 180, 360, 540];

  d.box('view', { x: X[0], y: T, w: W, h: H, text: 'Harness', sub: ['chooses what the', 'model sees'], kind: 'strong', bold: true });
  d.box('model', { x: X[1], y: T, w: W, h: H, text: 'Model', sub: ['generates and', 'chooses actions'], kind: 'accent', bold: true });
  d.box('act', { x: X[2], y: T, w: W, h: H, text: 'Harness', sub: ['decides which', 'actions exist'], kind: 'strong', bold: true });
  d.box('env', { x: X[3], y: T, w: W, h: H, text: 'Environment', sub: ['what really happens', 'when you act'], kind: 'muted', bold: true });
  d.arrow('view.right', 'model.left');
  d.arrow('model.right', 'act.left');
  d.arrow('act.right', 'env.left');
  d.arrow('env.top', 'view.top', { via: [[X[3] + W / 2, 22], [X[0] + W / 2, 22]], label: 'observation', labelPos: 0.5, labelDy: -7 });

  d.box('eval', { x: X[3], y: B, w: W, h: H, text: 'Evaluator', sub: ['which properties', 'count as success'], kind: 'green', bold: true });
  d.box('stop', { x: X[2], y: B, w: W, h: H, text: 'Harness', sub: ['decides when', 'to stop'], kind: 'strong', bold: true });
  d.arrow('env.bottom', 'eval.top', { label: 'observes', labelDx: 8, labelAnchor: 'start' });
  d.arrow('eval.left', 'stop.right');
  d.arrow('stop.left', 'view.bottom', { route: 'hv', label: 'or go around again', labelPos: 0.3, labelDy: -7 });
  return d.render('The loop with each box named by the contributor that controls it. The harness chooses what the model sees, decides which actions exist and decides when to stop. The model generates and chooses actions. The environment determines what an action actually does. The evaluator observes the environment and decides which properties count as success.');
}
