import { Diagram } from '../build/lib/diagram.mjs';

// The caption example (source: 01-foundations/03-where-capability-comes-from.md lines 20-23):
// without stable IDs the model searches, guesses and estimates; with a stable shape ID the
// request is one direct edit on a named object.
export default function () {
  const d = new Diagram(680, 214);
  const X0 = 160, W = 110, G = 20, H = 62;
  const R1 = 22, R2 = 136;
  const col = (i) => X0 + i * (W + G);

  d.text(0, R1 + 26, 'Without stable IDs', { kind: 'd-title' });
  d.text(0, R1 + 46, ['the model must find', 'the target itself'], { kind: 'd-small' });
  const steps = [
    { text: 'Search', sub: 'the canvas' },
    { text: 'Guess', sub: ['which shape is', 'the caption'] },
    { text: 'Estimate', sub: 'coordinates' },
    { text: 'Move it', sub: 'by coordinates' },
  ];
  steps.forEach((s, i) => {
    d.box(`s${i}`, { x: col(i), y: R1, w: W, h: H, text: s.text, sub: s.sub, });
    if (i) d.arrow(`s${i - 1}.right`, `s${i}.left`, { gap: 1 });
  });

  d.text(0, R2 + 26, 'With a stable shape ID', { kind: 'd-title' });
  d.text(0, R2 + 46, ['the harness names', 'the target'], { kind: 'd-small' });
  d.box('one', { x: X0, y: R2, w: 2 * W + G, h: H, text: 'One direct edit', sub: 'on the shape whose ID is the caption', bold: true });
  d.text(X0 + 2 * W + G + 16, R2 + 26, ['The same model and the same request.', 'The guessing steps are gone.'], { kind: 'd-small' });
  return d.render('Two ways to carry out "move the caption obscured by the large image". Without stable IDs the model searches the canvas, guesses which shape is the caption, estimates coordinates and moves by them; the guess and the estimate are the steps where it can go wrong. With a stable shape ID the same request is one direct edit on the named caption shape.');
}
