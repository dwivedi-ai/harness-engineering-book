import path from 'node:path';
import { Diagram } from '../build/lib/diagram.mjs';
import { readJSON } from '../build/lib/chart.mjs';

// Traces A and B from experiments/embodied/observed.json, drawn as states per step.
export default function ({ repo }) {
  const obs = readJSON(path.join(repo, 'experiments/embodied/observed.json'));
  const traces = [
    ['A', obs.calvin.find((c) => c.case === 'achieve both and maintain light')],
    ['B', obs.calvin.find((c) => c.case === 'undo light while achieving drawer')],
  ];
  const d = new Diagram(900, 356);
  const X0 = 96, SW = 128, GAP = 44;
  const sx = (i) => X0 + i * (SW + GAP);
  const cx = (i) => sx(i) + SW / 2;
  // step headers
  ['Step 0 (start)', 'Step 1', 'Step 2'].forEach((t, i) => d.text(cx(i), 18, t, { kind: 'd-small', anchor: 'middle', weight: 600 }));
  d.text(700, 18, 'Final scene', { kind: 'd-small', anchor: 'middle', weight: 600 });
  d.text(845, 18, 'Score', { kind: 'd-small', anchor: 'middle', weight: 600 });
  // subtask windows
  const win = (i0, i1, y, label, sub) => {
    d.line([[cx(i0), y + 6], [cx(i0), y], [cx(i1), y], [cx(i1), y + 6]], { kind: 'strong' });
    d.text((cx(i0) + cx(i1)) / 2, y - 18, label, { kind: 'd-small', anchor: 'middle', weight: 600 });
    d.text((cx(i0) + cx(i1)) / 2, y - 5, sub, { kind: 'd-tiny', anchor: 'middle' });
  };
  win(0, 1, 62, 'Subtask 1: turn on the LED', 'checks LED went from off to on');
  win(1, 2, 104, 'Subtask 2: open the drawer', 'checks drawer moved more than 0.12');
  const rowY = [132, 240];
  traces.forEach(([name, tr], r) => {
    const y = rowY[r];
    d.text(0, y + 28, `Trace ${name}`, { kind: 'd-title' });
    tr.input_states.forEach(([led, drawer], i) => {
      const undone = i === 2 && led === 0;
      d.box(`${name}${i}`, { x: sx(i), y, w: SW, h: 56, text: `LED ${led ? 'on' : 'off'}`, sub: `drawer ${drawer}`, kind: undone ? 'red' : '', size: 14 });
      if (i) d.arrow(`${name}${i - 1}.right`, `${name}${i}.left`);
    });
    const [led, drawer] = tr.terminal_state;
    d.box(`${name}f`, { x: 630, y, w: 140, h: 56, text: led ? 'Light on' : 'Light off', sub: drawer > 0.12 ? 'drawer open' : 'drawer closed', kind: led ? 'green' : 'red', bold: true });
    d.box(`${name}s`, { x: 800, y, w: 90, h: 56, text: `${tr.completed_prefix}/${tr.subtasks.length}`, sub: 'full marks', kind: 'green', bold: true, size: 16 });
    d.arrow(`${name}2.right`, `${name}f.left`, { kind: 'light dashed' });
  });
  // check markers
  d.text(cx(1), 212, 'LED check passes', { kind: 'd-tiny', anchor: 'middle' });
  d.text(cx(2), 212, 'drawer check passes', { kind: 'd-tiny', anchor: 'middle' });
  d.text(cx(1), 320, 'LED check passes', { kind: 'd-tiny', anchor: 'middle' });
  d.text(cx(2), 320, 'drawer check passes', { kind: 'd-tiny', anchor: 'middle' });
  d.text(cx(2), 340, 'LED is never checked again', { kind: 'd-label red', anchor: 'middle' });
  d.text(700, 212, 'not checked', { kind: 'd-tiny', anchor: 'middle' });
  d.text(700, 320, 'not checked', { kind: 'd-tiny', anchor: 'middle' });
  return d.render('Two CALVIN traces. Both turn the LED on at step 1 and open the drawer at step 2; trace B turns the LED off again. Both score 2 of 2.');
}
