import { Diagram } from '../build/lib/diagram.mjs';

// Lines and cap sets in the 3 by 3 grid (dimension 2 over the integers modulo 3).
// Illustration for the cap-set definition in experiments/certificate/README.md ("Setup").
// Every highlighted triple satisfies a + b + c = 0 (mod 3) in each coordinate.
export default function () {
  const d = new Diagram(900, 250);
  const step = 40;
  const panels = [
    { title: 'A row is a line', pts: [[0, 1], [1, 1], [2, 1]], kind: 'accent', note: ['(0,1) (1,1) (2,1)', 'x all different, y all same'] },
    { title: 'A diagonal is a line', pts: [[0, 0], [1, 1], [2, 2]], kind: 'accent', note: ['(0,0) (1,1) (2,2)', 'x and y all different'] },
    { title: 'So is a wrap-around line', pts: [[0, 0], [1, 2], [2, 1]], kind: 'accent', note: ['(0,0) (1,2) (2,1)', 'x and y all different'] },
    { title: 'Cap set: 4 points, no line', pts: [[0, 0], [0, 1], [1, 0], [1, 1]], kind: 'green', note: ['no three of these', 'form a line'] },
    { title: 'Add (2,2): two lines', pts: [[0, 0], [0, 1], [1, 0], [1, 1]], kind: 'green', extra: [2, 2], note: ['(0,0) (1,1) (2,2)', '(0,1) (1,0) (2,2)'] },
  ];
  panels.forEach((p, k) => {
    const cx = 90 + k * 180; // panel centre
    const x0 = cx - step, y0 = 150; // grid origin (0,0) at bottom left
    d.text(cx, 22, p.title, { kind: 'd-label', anchor: 'middle' });
    for (let i = 0; i < 3; i++) {
      d.line([[x0 + i * step, y0 + 14], [x0 + i * step, y0 - 2 * step - 14]]);
      d.line([[x0 - 14, y0 - i * step], [x0 + 2 * step + 14, y0 - i * step]]);
      d.text(x0 + i * step, y0 + 32, String(i), { kind: 'd-tiny', anchor: 'middle' });
      d.text(x0 - 24, y0 - i * step + 4, String(i), { kind: 'd-tiny', anchor: 'middle' });
    }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) d.dot(x0 + i * step, y0 - j * step, { r: 3 });
    for (const [i, j] of p.pts) d.dot(x0 + i * step, y0 - j * step, { r: 9, kind: p.kind });
    if (p.extra) d.dot(x0 + p.extra[0] * step, y0 - p.extra[1] * step, { r: 9, kind: 'red' });
    d.text(cx, 208, p.note, { kind: 'd-small', anchor: 'middle', lineGap: 17 });
  });
  return d.render('Five 3 by 3 grids. A row, a diagonal and a wrap-around triple are each lines. Four points at (0,0), (0,1), (1,0) and (1,1) form a cap set with no line. Adding the point (2,2) completes two lines: with (0,0) and (1,1), and with (0,1) and (1,0).');
}
