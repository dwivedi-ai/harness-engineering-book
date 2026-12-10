import { Diagram } from '../build/lib/diagram.mjs';

// The Voyager loop and the two ways the skill library feeds back.
// Source: 03-case-studies/search-and-skills.md §3 (steps 1-5), §4.4 (retrieval vs execution)
// and §4.5 (critic, error events).
export default function () {
  const d = new Diagram(900, 340);
  const y = 60, h = 64;
  d.box('cur', { x: 0, y, w: 160, h, text: 'Curriculum agent', sub: 'proposes a task', kind: 'accent', bold: true });
  d.box('act', { x: 220, y, w: 180, h, text: 'Action agent', sub: 'writes JavaScript', kind: 'accent', bold: true });
  d.box('mc', { x: 460, y, w: 170, h, text: 'Minecraft', sub: 'runs the routine', kind: 'muted', bold: true });
  d.box('critic', { x: 690, y, w: 210, h, text: 'Critic', sub: 'inventory, environment, chests', kind: 'strong', bold: true });
  d.box('lib', { x: 220, y: 230, w: 410, h: 64, text: 'Skill library', sub: 'code + description, stored by name', kind: 'green', bold: true });

  d.arrow('cur.right', 'act.left', { label: 'task' });
  d.arrow('act.right', 'mc.left', { label: 'code' });
  d.arrow('mc.right', 'critic.left', { label: 'state' });
  d.arrow('critic.top', 'act.top', { via: [[795, 24], [310, 24]], kind: 'red', label: 'failure: critique, retry within a fixed budget', labelDy: -6 });
  d.arrow('critic.bottom', 'lib.right', { route: 'vh', kind: 'green', label: 'success: eligible as skill', labelAnchor: 'end', labelDx: -8, labelPos: 0.45 });
  d.arrow('lib.top:0.2195', 'act.bottom', { label: ['retrieval: code of a few', 'similar skills, as examples'], labelAnchor: 'start', labelDx: 8, labelDy: 0 });
  d.arrow('lib.top:0.7927', 'mc.bottom', { label: ['execution: every skill', 'is callable'], labelAnchor: 'start', labelDx: 8, labelDy: 0 });

  d.text(0, 326, 'What the model is shown (retrieval) and what the running program can call (execution) are different sets.', { kind: 'd-small' });
  return d.render('The Voyager loop. The curriculum agent proposes a task; the action agent writes JavaScript; the routine runs in Minecraft; the critic judges the resulting state. On failure the critique returns to the action agent for a retry within a fixed budget; on success the routine is saved to the skill library. The library feeds back by retrieval, showing a few similar skills to the action agent, and by execution, making every skill callable in the game.');
}
