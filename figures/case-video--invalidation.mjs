import { Diagram } from '../build/lib/diagram.mjs';

// Replacing shot 3: rerender everything after it, or follow dependencies
// (03-case-studies/video.md, "Invalidate only dependents").
export default function () {
  const d = new Diagram(900, 300);
  const xs = Array.from({ length: 7 }, (_, k) => 190 + k * 101);
  const w = 90, h = 54;
  const yA = 34, yB = 172;

  const row = (y, prefix, states) => {
    states.forEach((st, k) => {
      const kind = st === 'kept' ? 'green' : st === 'replaced' ? 'accent' : 'red';
      d.box(`${prefix}${k + 1}`, { x: xs[k], y, w, h, text: `Shot ${k + 1}`, sub: st, kind, bold: true, size: 13 });
    });
  };

  // row A: everything after the change
  d.text(0, yA + 24, 'Rerender from shot 3', { kind: 'd-title' });
  d.text(0, yA + 42, 'everything after it', { kind: 'd-small' });
  row(yA, 'a', ['kept', 'kept', 'replaced', 'rerendered', 'rerendered', 'rerendered', 'rerendered']);
  d.text(xs[0], yA + h + 24, 'Four shots regenerated; approved takes of shots 5 and 6 can be lost.', { kind: 'd-small' });

  // row B: follow the dependency graph
  d.text(0, yB + 24, 'Invalidate by', { kind: 'd-title' });
  d.text(0, yB + 42, 'dependency', { kind: 'd-title' });
  row(yB, 'b', ['kept', 'kept', 'replaced', 'invalidated', 'kept', 'kept', 'invalidated']);

  // dependency edges from shot 3
  const x3 = xs[2] + w * 0.75;
  d.arrow([x3, yB], 'b7.top', { kind: 'red', via: [[x3, yB - 34], [xs[6] + w / 2, yB - 34]], label: 'flashback shows the same prop', labelPos: 0.55 });
  d.arrow([xs[2] + w * 0.5, yB], 'b4.top:0.4', { kind: 'red', via: [[xs[2] + w * 0.5, yB - 16], [xs[3] + w * 0.4, yB - 16]] });
  d.text(xs[3] + w * 0.4 + 6, yB - 6, 'end state', { kind: 'd-tiny' });

  // audio cue across the 3/4 cut
  const ax0 = xs[2] + w / 2, ax1 = xs[3] + w / 2;
  d.raw(`<rect x="${ax0}" y="${yB + h + 10}" width="${ax1 - ax0}" height="10" rx="3" style="fill:var(--d-red-fill);stroke:var(--d-red);stroke-width:1.5"/>`, 'node');
  d.text(ax1 + 8, yB + h + 19, 'audio cue across the 3/4 cut: invalidated', { kind: 'd-small' });
  d.text(xs[0], yB + h + 50, 'Redo only what used the change; shots 5 and 6 keep their approved takes.', { kind: 'd-small' });

  return d.render('Two rows of seven shots after shot 3 is replaced. Top row: shots 4 to 7 are all rerendered, and the approved takes of shots 5 and 6 can be lost. Bottom row: only shot 4, which starts from shot 3, the audio cue across the cut from 3 to 4, and the shot 7 flashback that shows the same prop are invalidated; shots 5 and 6 are kept.');
}
