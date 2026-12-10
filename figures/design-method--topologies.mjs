import { Diagram } from '../build/lib/diagram.mjs';

// Four control topologies named in 02-building-harnesses/01-design-method.md line 92:
// a fixed workflow the application schedules, a loop where the model picks each action,
// a population search, and several workers.
export default function () {
  const d = new Diagram(900, 300);
  const PW = 210, PG = 20, top = 0, PH = 300;
  const px = (i) => i * (PW + PG);
  const titles = ['Fixed workflow', 'Model-directed loop', 'Population search', 'Several workers'];
  titles.forEach((t, i) => d.region({ x: px(i), y: top, w: PW, h: PH, label: t }));
  const inner = (i, dx = 0) => px(i) + 20 + dx;
  const IW = PW - 40;

  // 1. fixed workflow: the application fixes the stage order; the model fills in each stage
  ['Localize', 'Generate candidates', 'Test and rank'].forEach((s, k) => {
    d.box(`f${k}`, { x: inner(0), y: 44 + k * 62, w: IW, h: 40, text: s, size: 13 });
    if (k) d.arrow(`f${k - 1}.bottom`, `f${k}.top`);
  });
  d.text(px(0) + PW / 2, 248, ['the application fixes', 'the order of stages'], { kind: 'd-small', anchor: 'middle' });

  // 2. model-directed loop: the model picks each next action
  d.box('m', { x: inner(1), y: 50, w: IW, h: 44, text: 'Model', kind: 'accent', bold: true });
  d.box('t', { x: inner(1), y: 168, w: IW, h: 44, text: 'Typed tools', sub: 'validated by the harness', size: 13 });
  d.arrow('m.bottom:0.3', 't.top:0.3', { label: 'action', labelAnchor: 'end', labelDx: -6 });
  d.arrow('t.top:0.7', 'm.bottom:0.7', { label: 'result', labelDx: 6, labelAnchor: 'start' });
  d.text(px(1) + PW / 2, 248, ['the model picks each', 'next action'], { kind: 'd-small', anchor: 'middle' });

  // 3. population search: many candidates, cheap rejection, expensive confirmation
  d.box('g', { x: inner(2), y: 44, w: IW, h: 36, text: 'Generate many', kind: 'accent', size: 13 });
  for (let k = 0; k < 6; k++) d.box(`c${k}`, { x: px(2) + PW / 2 - 74 + k * 26, y: 98, w: 18, h: 18, r: 4 });
  d.box('cheap', { x: inner(2), y: 134, w: IW, h: 36, text: 'Cheap rejection', size: 13 });
  d.box('conf', { x: inner(2), y: 188, w: IW, h: 36, text: 'Expensive confirmation', size: 13, kind: 'green' });
  d.arrow('g.bottom', [px(2) + PW / 2, 97]);
  d.arrow([px(2) + PW / 2, 117], 'cheap.top');
  d.arrow('cheap.bottom', 'conf.top');
  d.text(px(2) + PW / 2, 248, ['an evaluator selects', 'among many candidates'], { kind: 'd-small', anchor: 'middle' });

  // 4. several workers: work split across workers, then integrated
  d.box('co', { x: inner(3), y: 44, w: IW, h: 36, text: 'Split the work', size: 13 });
  for (let k = 0; k < 3; k++) {
    d.box(`w${k}`, { x: inner(3) + k * 58, y: 116, w: 54, h: 36, text: `W${k + 1}`, size: 13, kind: 'accent' });
    d.arrow([inner(3) + k * 58 + 27, 80], `w${k}.top`);
    d.arrow(`w${k}.bottom`, [inner(3) + k * 58 + 27, 188]);
  }
  d.box('int', { x: inner(3), y: 188, w: IW, h: 36, text: 'Integrate and check', size: 13, kind: 'green' });
  d.text(px(3) + PW / 2, 248, ['workers bring back', 'separate evidence'], { kind: 'd-small', anchor: 'middle' });
  return d.render('Four small schematics. Fixed workflow: the application runs localize, generate candidates, and test and rank in a fixed order. Model-directed loop: the model sends an action to typed tools and gets a result back, choosing each next action. Population search: a generator produces many candidates, a cheap check rejects most, and an expensive check confirms the rest. Several workers: the work is split across three workers whose results are integrated and checked.');
}
