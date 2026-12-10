// The proposed (not run) forked test of whether a persistent task ledger helps recovery.
import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(900, 360);
  d.box('hist', { x: 0, y: 140, w: 150, h: 64, text: 'Shared history', sub: 'same for every arm', kind: 'muted', bold: true });
  d.box('ckpt', { x: 186, y: 118, w: 200, h: 108, text: 'Fork at a real checkpoint', sub: ['includes a stale observation,', 'a superseded user constraint', 'and an unconfirmed write'], kind: '', bold: true });
  d.arrow('hist.right', 'ckpt.left');

  const arms = [
    ['base', 'Baseline harness', 'no ledger', 'muted'],
    ['ledger', 'Candidate', 'persistent task ledger', 'accent'],
    ['ctrl', 'Control', 'conventional summary with the', 'ghost'],
  ];
  arms.forEach(([id, t, s, k], i) => {
    const sub = id === 'ctrl' ? [s, 'ledger’s token allowance'] : [s];
    d.box(id, { x: 438, y: 20 + i * 112, w: 220, h: 72, text: t, sub, kind: k, bold: true });
    d.arrow('ckpt.right', `${id}.left`, { route: 'hvh' });
  });
  d.region({ x: 680, y: 0, w: 220, h: 360, kind: 'outline', label: 'Each arm, twice' });
  d.text(696, 48, ['interrupted', 'and uninterrupted,', 'with equivalent', 'remaining budget'], { kind: 'd-small', lineGap: 17 });
  d.text(696, 146, 'Measure', { kind: 'd-title' });
  const measures = [['accepted work'], ['stale edits'], ['unnecessary repeated', 'tool calls'], ['time to the first valid', 'resumed action'], ['wrong declarations', 'of completion']];
  let y = 172;
  for (const lines of measures) {
    d.dot(701, y - 4, { r: 2.5 });
    d.text(710, y, lines, { kind: 'd-small', lineGap: 17 });
    y += lines.length * 17 + 7;
  }
  return d.render('Proposed test: one shared history up to a real checkpoint, then forks into baseline, ledger candidate and a summary control, each run interrupted and uninterrupted.');
}
