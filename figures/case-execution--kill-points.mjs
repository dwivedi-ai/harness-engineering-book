import { Diagram } from '../build/lib/diagram.mjs';

// Timeline of the recovery fixture and its three kill points.
// Source: experiments/recovery/README.md and probe.py; outcomes from observed.csv.
export default function () {
  const d = new Diagram(900, 350);
  const L = [['Worker process', 76], ['Render queue DB', 152], ['Checkpoint DB', 228]];
  const X0 = 150, X1 = 890;
  d.region({ x: 318, y: 32, w: 334, h: 222, label: 'Ambiguous interval', labelPos: 'top-left' });
  for (const [t, y] of L) {
    d.text(0, y + 4, t, { kind: 'd-text', size: 13, weight: 600 });
    d.line([[X0, y], [X1, y]]);
  }
  const ev = (x, y, label, dy = -12, kind = '') => { d.dot(x, y, { r: 5, kind }); d.text(x, y + dy, label, { kind: 'd-small', anchor: 'middle' }); };
  ev(176, 76, 'node starts');
  ev(590, 76, 'node returns receipt', 22);
  ev(340, 152, 'queue commits job J', -12, 'accent');
  ev(176, 228, 'input saved', 22, 'green');
  ev(640, 228, 'done + receipt saved', 22, 'green');
  // kill points
  for (const [x, n] of [[236, '1'], [480, '2'], [770, '3']]) {
    d.raw(`<path class="d-arrow red" d="M${x},30 L${x},252" style="stroke-dasharray:5 4"/>`, 'edge');
    d.badge(x, 18, n);
  }
  d.text(788, 22, 'kill points', { kind: 'd-small' });
  d.arrow([X0, 266], [X1, 266], { kind: 'light' });
  d.text(X1, 258, 'time', { kind: 'd-tiny', anchor: 'end' });
  // outcomes
  d.box('o1', { x: 136, y: 280, w: 200, h: 64, text: 'Resume reruns node', sub: ['1 request, 1 job', '(both queues)'], kind: 'green', size: 13, subSize: 11.5 });
  d.box('o2', { x: 380, y: 280, w: 200, h: 64, text: 'Resume reruns node', sub: ['2 requests: unkeyed 2 jobs,', 'keyed 1 job'], kind: 'red', size: 13, subSize: 11.5 });
  d.box('o3', { x: 660, y: 280, w: 220, h: 64, text: 'Resume finds finished run', sub: ['does nothing: 1 request,', '1 job (both queues)'], kind: 'green', size: 13, subSize: 11.5 });
  return d.render('Timeline of the recovery fixture: worker, queue and checkpoint lanes, with kill points before the queue commit, between commit and checkpoint, and after the checkpoint, and the resulting job counts.');
}
