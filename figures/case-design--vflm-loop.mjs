import { Diagram } from '../build/lib/diagram.mjs';

// VFLM's inference driver (03-case-studies/design.md, "The VFLM loop: draft, render, look, revise").
export default function () {
  const d = new Diagram(680, 330);

  d.box('in', { x: 0, y: 20, w: 150, h: 72, text: 'Inputs', sub: ['background image,', 'size, text strings'], kind: 'muted', bold: true });
  d.box('model', { x: 196, y: 20, w: 150, h: 72, text: 'VFLM', sub: 'writes SVG', kind: 'accent', bold: true });
  d.box('driver', { x: 470, y: 20, w: 210, h: 72, text: 'Driver renders draft', sub: ['saves SVG, composites', 'background, Chromium'], bold: true });

  d.arrow('in.right', 'model.left', {});
  d.arrow('model.right', 'driver.left', { label: ['render request', '(full candidate SVG)'], labelDy: -10 });
  // loop back: rendered image + previous action
  d.arrow('driver.bottom:0.5', 'model.bottom:0.75', { route: 'vhv', via: [[575, 136], [308, 136]] });
  d.text(442, 156, 'rendered image + previous action', { kind: 'd-label', anchor: 'middle' });

  // final path
  d.box('final', { x: 196, y: 214, w: 150, h: 72, text: 'Final answer', sub: ['SVG extracted', 'from last reply'], bold: true });
  d.box('deliv', { x: 470, y: 214, w: 210, h: 72, text: 'Separate render', sub: ['this is what is delivered'], bold: true });
  d.arrow('model.bottom:0.3', 'final.top:0.3', {});
  d.arrow('final.right', 'deliv.left', {});
  d.text(408, 306, 'can differ from the last draft the model saw', { kind: 'd-label red', anchor: 'middle' });
  d.text(0, 132, ['bounded: a 5th', 'intermediate tool', 'action raises an error'], { kind: 'd-small' });

  return d.render('VFLM loop: inputs go to the model, which sends full candidate SVGs to the driver to render and gets the image back; the final answer is extracted and rendered separately and can differ from the last inspected draft.');
}
