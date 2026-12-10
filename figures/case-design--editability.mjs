import { Diagram } from '../build/lib/diagram.mjs';

// Two identical previews, one editable title (experiments/visual/editability.md and
// editability_probe.py). The experiment commits no output file; the counts below are the README's
// results table: 1x, 19,200 pixels, 0 differ; 2x, 76,800 pixels, 6,903 differ; title nodes 1 / 0.
export default function () {
  const d = new Diagram(900, 392);

  const doc = (x, label, markup, verdict, verdictKind) => {
    d.region({ x, y: 0, w: 390, h: 240, label });
    d.box(`${label}-pv`, { x: x + 20, y: 34, w: 240, h: 80 });
    d.text(x + 32, 84, 'Winter Light', { kind: 'd-text', size: 28 });
    markup.forEach((m, i) => d.text(x + 20, 146 + i * 20, m, { kind: 'd-label d-mono' }));
    d.text(x + 20, 218, verdict, { kind: `d-label ${verdictKind}`, size: 12.5 });
  };

  doc(0, 'Native document', ['<rect fill="white"/>', '<text id="title">Winter Light</text>'], 'The title is text: it can be selected and edited.', 'green');
  doc(510, 'Flattened document', ['<image href="data:image/png;base64,...">', "(the native document's own 1x render)"], 'The title is pixels: there is nothing to edit.', 'red');
  d.text(276, 66, ['same look:', '240 x 80'], { kind: 'd-small' });
  d.text(786, 66, ['same look:', '240 x 80'], { kind: 'd-small' });
  d.arrow([390, 160], [510, 160], { label: ['render at 1x,', 'embed as PNG'], labelDy: -14 });

  d.region({ x: 0, y: 262, w: 900, h: 130, kind: 'outline', label: 'Checks applied to both documents' });
  d.box('c1', { x: 16, y: 292, w: 276, h: 84, text: 'Pixel compare at 1x', sub: ['0 of 19,200 pixels differ', 'cannot tell them apart'], kind: 'red', bold: true });
  d.box('c2', { x: 312, y: 292, w: 276, h: 84, text: 'Pixel compare at 2x', sub: ['6,903 of 76,800 pixels differ', 'different, but which is editable?'], kind: 'muted', bold: true });
  d.box('c3', { x: 608, y: 292, w: 276, h: 84, text: 'Query: text with ID title', sub: ['native 1, flattened 0', 'separates them at every scale'], kind: 'green', bold: true });

  return {
    svg: d.render('A native SVG title and a flattened copy look identical. A 1x pixel comparison finds 0 of 19,200 pixels different; at 2x, 6,903 of 76,800 differ; a query for the title element finds 1 in the native document and 0 in the flattened one.'),
    source: 'Data: results table in <code>experiments/visual/editability.md</code> (no output file is committed)',
  };
}
