// Two hypothetical suites with the same mean success and different pass^2
// (the example in the source chapter's reliability section).
import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(680, 330);
  const panel = (x0, title, subtitle, cell, footer) => {
    d.region({ x: x0, y: 0, w: 330, h: 330, label: title });
    d.text(x0 + 16, 42, subtitle, { kind: 'd-small' });
    d.text(x0 + 150, 72, 'Trial 1', { kind: 'd-small', anchor: 'middle' });
    d.text(x0 + 256, 72, 'Trial 2', { kind: 'd-small', anchor: 'middle' });
    for (let i = 0; i < 4; i++) {
      const y = 84 + i * 40;
      d.text(x0 + 16, y + 21, `Task ${i + 1}`, { kind: 'd-label' });
      [0, 1].forEach((k) => {
        const [text, kind] = cell(i, k);
        d.box(`${x0}-${i}-${k}`, { x: x0 + 100 + k * 106, y, w: 100, h: 32, text, kind, size: 13 });
      });
    }
    d.text(x0 + 16, 270, footer[0], { kind: 'd-label' });
    d.text(x0 + 16, 294, footer[1], { kind: 'd-label', weight: 600 });
  };
  panel(0, 'Suite A', 'Each task always passes or always fails',
    (i) => (i < 2 ? ['pass', 'green'] : ['fail', 'red']),
    ['Mean success: 4 of 8 trials = 1/2', 'pass^2: 2 of 4 tasks pass twice = 1/2']);
  panel(350, 'Suite B', 'Each trial passes with chance 1/2, independently',
    () => ['chance 1/2', 'muted'],
    ['Mean success: 1/2', 'Expected pass^2: 1/2 x 1/2 = 1/4']);
  return d.render('Two suites with mean success one half. In suite A pass^2 is one half; in suite B the expected pass^2 is one quarter.');
}
