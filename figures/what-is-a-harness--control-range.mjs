import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(680, 340);
  // left: model-directed loop
  d.region({ x: 0, y: 0, w: 300, h: 340, label: 'Model-directed loop' });
  d.text(16, 44, 'SWE-agent · mini-SWE-agent · Codex CLI', { kind: 'd-small' });
  d.box('pick', { x: 60, y: 70, w: 180, h: 50, text: 'Model picks', sub: 'the next action', kind: 'accent' });
  d.box('exec', { x: 60, y: 160, w: 180, h: 50, text: 'Harness runs it', sub: 'and reports back' });
  d.box('obs', { x: 60, y: 250, w: 180, h: 50, text: 'Observation', sub: 'added to the view', kind: 'muted' });
  d.arrow('pick.bottom', 'exec.top');
  d.arrow('exec.bottom', 'obs.top');
  d.arrow('obs.left', 'pick.left', { via: [[30, 275], [30, 95]] });
  d.text(264, 186, ['repeat', 'until', 'done'], { kind: 'd-tiny', anchor: 'middle', lineGap: 14 });

  // right: fixed workflow
  d.region({ x: 330, y: 0, w: 350, h: 340, label: 'Fixed workflow' });
  d.text(346, 44, 'Agentless v1.5.0', { kind: 'd-small' });
  const stages = [['Localize', 'files to change'], ['Sample patches', 'model fills in'], ['Generate reproduction tests', 'model fills in'], ['Run tests', 'regression + reproduction'], ['Rank and pick one', 'voting + test results']];
  stages.forEach(([t, s], i) => {
    d.box(`s${i}`, { x: 380, y: 60 + i * 54, w: 250, h: 38, text: t, sub: s, kind: s === 'model fills in' ? 'accent' : '', size: 13, subSize: 11 });
    if (i) d.arrow(`s${i - 1}.bottom`, `s${i}.top`);
  });
  return d.render('Left: a model-directed loop. Right: the fixed five-stage Agentless pipeline.');
}
