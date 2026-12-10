import { Diagram } from '../build/lib/diagram.mjs';

// Three observationally equivalent pairs from the study's experiments.
// Numbers: experiments/visual/editability.md (Results table, 1x row),
// experiments/temporal/observed.csv (mid-shot row: 6 missing frames, 0 broad hits),
// experiments/certificate/README.md (Results block: 0 vs 57 violating pairs).
export default function () {
  const d = new Diagram(900, 372);
  const L = { x: 0, w: 260 }, P = { x: 310, w: 280 }, R = { x: 640, w: 260 };
  d.text(L.x + L.w / 2, 18, 'Cannot separate them', { kind: 'd-region-label', anchor: 'middle' });
  d.text(P.x + P.w / 2, 18, 'The pair', { kind: 'd-region-label', anchor: 'middle' });
  d.text(R.x + R.w / 2, 18, 'Can separate them', { kind: 'd-region-label', anchor: 'middle' });

  const rows = [
    {
      pair: ['Editable title', ['native text node with ID title', 'vs. a PNG of it inside an SVG']],
      blind: ['Pixel comparison, 240 x 80', ['19,200 of 19,200 pixels equal', 'same verdict for both files']],
      sep: ['Structural query', ['is there a text node with ID title?', 'native: 1, flattened: 0']],
    },
    {
      pair: ['Persistent logo in a video', ['clean clip vs. logo missing', 'for frames 151 to 156']],
      blind: ['Six broadly spaced frames', ['0 hits on the dropout', 'both clips look clean']],
      sep: ['Marker test on every frame', ['finds all 6 missing frames']],
    },
    {
      pair: ['512-point cap set', ['the released set vs. one with', 'its last point replaced']],
      blind: ['Count and format check', ['512 distinct, well-formed', 'points in both sets']],
      sep: ['Line test on all 130,816 pairs', ['violating pairs:', 'released 0, altered 57']],
    },
  ];
  rows.forEach((r, i) => {
    const y = 34 + i * 112;
    const h = 92;
    d.box(`p${i}`, { x: P.x, y, w: P.w, h, text: r.pair[0], sub: r.pair[1], kind: 'accent', bold: true });
    d.box(`b${i}`, { x: L.x, y, w: L.w, h, text: r.blind[0], sub: r.blind[1], kind: 'red' });
    d.box(`s${i}`, { x: R.x, y, w: R.w, h, text: r.sep[0], sub: r.sep[1], kind: 'green' });
    d.arrow(`p${i}.left`, `b${i}.right`, { kind: 'light' });
    d.arrow(`p${i}.right`, `s${i}.left`, { kind: 'light' });
  });
  return d.render('Three pairs of inputs. For each, one check gives both the same observation and a different check separates them.');
}
