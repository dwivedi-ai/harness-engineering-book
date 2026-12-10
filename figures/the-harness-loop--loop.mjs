import { Diagram } from '../build/lib/diagram.mjs';

// The harness loop as a causal model (source: 01-foundations/02-the-harness-loop.md, the
// flowchart and the eight numbered steps). Top row: the path from the world to the model and
// back. Middle: the harness's policy and run state. Bottom: acceptance and the decision.
export default function () {
  const d = new Diagram(900, 410);
  const T = 54, TH = 78; // top row
  const B = 206, BH = 58; // policy and run state
  const L = 336, LH = 60; // bottom row

  // top row: observe -> project -> model -> validate -> world
  d.box('obs', { x: 0, y: T, w: 150, h: TH, text: 'Observation', sub: ['what the harness', 'reads back'] });
  d.box('proj', { x: 185, y: T, w: 150, h: TH, text: 'Projection', sub: ['the model view:', 'what the model sees'] });
  d.box('model', { x: 370, y: T, w: 140, h: TH, text: 'Model', sub: ['proposes a tool', 'call or an answer'], kind: 'accent', bold: true });
  d.box('val', { x: 545, y: T, w: 160, h: TH, text: ['Validate and', 'dispatch'], sub: 'or reject with an error' });
  d.box('world', { x: 740, y: T, w: 160, h: TH, text: 'World', sub: ['repository, user,', 'services; versioned'], kind: 'muted', bold: true });

  d.arrow('obs.right', 'proj.left');
  d.arrow('proj.right', 'model.left');
  d.arrow('model.right', 'val.left');
  d.arrow('val.right', 'world.left');
  // the world is read back into an observation
  d.arrow('world.top', 'obs.top', { via: [[820, 24], [75, 24]], label: 'the harness reads part of the world', labelPos: 0.5, labelDy: -7 });

  // policy and run state
  d.box('state', { x: 0, y: B, w: 700, h: BH, text: 'Harness policy and run state', sub: 'rules for the view, the actions and acceptance; the task, history, outcomes and decisions so far', kind: 'strong', bold: true });
  d.arrow([260, B], [260, T + TH], { label: 'selects the view', labelAnchor: 'start', labelDx: 8, labelDy: 4, labelPos: 0.5 });
  d.arrow([585, B], [585, T + TH], { label: 'authority, tool contract', labelAnchor: 'end', labelDx: -8, labelDy: 4, labelPos: 0.5 });
  d.arrow([665, T + TH], [665, B], { label: 'typed outcome', labelAnchor: 'start', labelDx: 8, labelDy: 4, labelPos: 0.5 });

  // bottom row: user, decide, acceptance
  d.box('user', { x: 0, y: L, w: 190, h: LH, text: 'User', sub: 'task and authority', kind: 'warm', bold: true });
  d.box('decide', { x: 400, y: L, w: 240, h: LH, text: 'Decide', sub: 'continue, deliver or escalate' });
  d.box('acc', { x: 720, y: L, w: 180, h: LH, text: 'Acceptance check', sub: 'an independent verifier', kind: 'green' });
  d.arrow('user.top', [95, B + BH]);
  d.arrow([820, T + TH], [820, L], { label: 'observes the result', labelAnchor: 'end', labelDx: -8, labelDy: 4, labelPos: 0.76 });
  d.arrow('acc.left', 'decide.right');
  d.arrow('decide.top', [520, B + BH], { label: 'updates the run state', labelAnchor: 'start', labelDx: 8, labelDy: 4 });

  // step numbers, matching the list in the text
  const b = (x, y, n) => d.badge(x + 15, y + 15, n);
  b(740, T, '1');
  b(0, T, '2');
  b(185, T, '3');
  b(370, T, '4');
  b(545, T, '5');
  d.badge(722.5, T + TH / 2 - 16, '6');
  b(720, L, '7');
  b(400, L, '8');
  return d.render('The harness loop: the world is observed, projected into a model view, the model proposes, the harness validates and dispatches the action into the world, records a typed outcome, an acceptance check observes the result, and the harness decides to continue, deliver or escalate.');
}
