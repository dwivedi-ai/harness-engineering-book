import { Diagram } from '../build/lib/diagram.mjs';

// Timeline of the recovery experiment (experiments/recovery/probe.py): the first worker's run,
// the three kill points, the ambiguous interval, and what the fresh worker does after each.
export default function () {
  const d = new Diagram(900, 352);
  const top = 44, H = 78;

  // the ambiguous interval: from the end of the queue commit to the checkpoint save
  d.region({ x: 432, y: 30, w: 216, h: 148, label: 'Ambiguous interval', labelPos: 'bottom-center' });

  // lane labels
  d.text(0, top + 32, 'Worker 1', { kind: 'd-title' });
  d.text(0, top + 50, 'first process', { kind: 'd-small' });
  d.text(0, 262, 'Worker 2', { kind: 'd-title' });
  d.text(0, 280, ['fresh process,', 'same thread'], { kind: 'd-small', lineGap: 16 });

  // worker 1 timeline
  d.box('start', { x: 86, y: top, w: 146, h: H, text: 'Run starts', sub: ['checkpoint lists', 'enqueue as pending'] });
  d.box('commit', { x: 282, y: top, w: 150, h: H, text: 'Queue commits', sub: ['queue database:', 'request + job row'], kind: 'warm' });
  d.box('ret', { x: 482, y: top, w: 132, h: H, text: 'Node returns', sub: ['with the', 'job receipt'] });
  d.box('ckpt', { x: 648, y: top, w: 160, h: H, text: 'Checkpoint saved', sub: ['checkpoint database:', 'run complete'], kind: 'green' });
  d.arrow('start.right', 'commit.left');
  d.arrow('commit.right', 'ret.left');
  d.arrow('ret.right', 'ckpt.left');

  // kill points
  const kills = [['A', 257], ['B', 457], ['C', 848]];
  for (const [k, x] of kills) {
    d.arrow([x, 26], [x, 188], { kind: 'red dashed', head: false });
    d.badge(x, 16, k);
  }
  d.text(862, 112, ['exit', 'code', '73'], { kind: 'd-tiny', lineGap: 13 });

  // worker 2 outcomes
  const W = 186, BY = 222, BH = 100;
  d.box('ra', { x: 257 - W / 2 - 40, y: BY, w: W, h: BH, text: 'Resume after A', sub: ['node still pending,', 'so it runs once', '1 request, 1 job'], kind: 'green' });
  d.box('rb', { x: 457 - W / 2 + 30, y: BY, w: W + 10, h: BH, text: 'Resume after B', sub: ['node still pending,', 'so it runs again', 'unkeyed: 2 jobs', 'keyed: 1 job'], kind: 'red' });
  d.box('rc', { x: 900 - W - 8, y: BY, w: W, h: BH, text: 'Resume after C', sub: ['run already complete:', 'reads receipt, stops', '1 request, 1 job'], kind: 'green' });
  d.arrow([257, 188], 'ra.top', { route: 'vhv' });
  d.arrow([457, 188], 'rb.top', { route: 'vhv' });
  d.arrow([848, 188], 'rc.top', { route: 'vhv' });

  return d.render('Timeline of the first worker with three kill points; only a kill between the queue commit and the checkpoint save makes the fresh worker submit again.');
}
