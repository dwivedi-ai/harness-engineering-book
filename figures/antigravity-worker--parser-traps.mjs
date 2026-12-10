import { Diagram } from '../build/lib/diagram.mjs';

// The two parser traps of Antigravity's continuous headless mode, as described in
// 04-building-on-existing-agents/antigravity.md ("Batch and conversational headless operation").
export default function () {
  const d = new Diagram(680, 286);
  const h = 42;
  const col = { t1: [180, 114], r1: [300, 84], t2: [390, 114], r2: [510, 84], ex: [600, 78] };
  const cx = (k) => col[k][0] + col[k][1] / 2;

  // Row 0: what one long-lived process emits
  d.text(0, 22, ['One worker process,', 'stream-json in and out'], { kind: 'd-small', lineGap: 15 });
  d.box('t1', { x: col.t1[0], y: 4, w: col.t1[1], h, text: 'turn 1 events', size: 12.5, kind: 'muted' });
  d.box('r1', { x: col.r1[0], y: 4, w: col.r1[1], h, text: 'result 1', size: 12.5, kind: 'accent' });
  d.box('t2', { x: col.t2[0], y: 4, w: col.t2[1], h, text: 'turn 2 events', size: 12.5, kind: 'muted' });
  d.box('r2', { x: col.r2[0], y: 4, w: col.r2[1], h, text: 'result 2', size: 12.5, kind: 'accent' });
  d.box('ex', { x: col.ex[0], y: 4, w: col.ex[1], h, text: 'exit', sub: 'much later', size: 12.5, subSize: 11 });

  const rows = [
    { y: 82, label: ['Waits only for', 'process exit'] },
    { y: 152, label: ['Treats a result as the', 'end of the process'] },
    { y: 222, label: ['Completes each turn', 'on its own result'] },
  ];
  for (const r of rows) d.text(0, r.y + 17, r.label, { kind: 'd-small', lineGap: 15 });
  // dashed guides from each result and the exit, drawn only in the gaps between boxes
  const gaps = [[50, rows[0].y - 4], [rows[0].y + h + 4, rows[1].y - 4], [rows[1].y + h + 4, rows[2].y - 4]];
  for (const k of ['r1', 'r2']) for (const [a, b] of gaps) d.line([[cx(k), a], [cx(k), b]], { kind: 'dashed' });
  d.line([[cx('ex'), 50], [cx('ex'), rows[0].y - 4]], { kind: 'dashed' });

  // Row 1: waits for exit
  d.box('a1', { x: col.r1[0], y: rows[0].y, w: col.r1[1], h, text: 'nothing yet', size: 12, kind: 'ghost' });
  d.box('a2', { x: col.r2[0], y: rows[0].y, w: col.r2[1], h, text: 'nothing yet', size: 12, kind: 'ghost' });
  d.box('a3', { x: col.ex[0], y: rows[0].y, w: col.ex[1], h, text: 'both, late', size: 12, kind: 'red' });

  // Row 2: closes after the first result
  d.box('b1', { x: col.r1[0], y: rows[1].y, w: col.r1[1], h, text: 'turn 1 done', size: 12, kind: 'green' });
  d.box('b2', { x: col.t2[0], y: rows[1].y, w: col.r2[0] + col.r2[1] - col.t2[0], h, text: 'worker closed: turn 2 never runs', size: 12, kind: 'red' });

  // Row 3: per-turn parsing
  d.box('c1', { x: col.r1[0], y: rows[2].y, w: col.r1[1], h, text: 'turn 1 done', size: 12, kind: 'green' });
  d.box('c2', { x: col.r2[0], y: rows[2].y, w: col.r2[1], h, text: 'turn 2 done', size: 12, kind: 'green' });

  return d.render('Timeline of one continuous headless worker that emits turn 1 events, result 1, turn 2 events, result 2, and exits much later. A parser that waits only for process exit reports nothing until the exit, then both turns late. A parser that treats a result as the end of the process completes turn 1 and closes the worker, so turn 2 never runs. A parser that completes each turn on its own result reports turn 1 and turn 2 as soon as each result arrives.');
}
