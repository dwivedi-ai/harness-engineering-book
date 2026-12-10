import { Diagram } from '../build/lib/diagram.mjs';

// "Bound retries across layers" in 02-building-harnesses/08-observability-and-cost.md:
// three layers with three total attempts each give 27 calls. The shared budget of
// 6 attempts on the right is an illustrative number.
export default function () {
  const d = new Diagram(900, 400);
  const top = 70; // top of the tree area
  const span = 300; // height of the tree area

  d.region({ x: 0, y: 0, w: 560, h: 400, label: 'Each layer retries on its own' });
  d.text(178, 46, 'Scheduler', { kind: 'd-small', anchor: 'middle' });
  d.text(320, 46, 'Model client', { kind: 'd-small', anchor: 'middle' });
  d.text(444, 46, 'Tool SDK', { kind: 'd-small', anchor: 'middle' });

  const c0 = top + span / 2;
  d.box('req', { x: 16, y: c0 - 24, w: 86, h: 48, text: 'Request', sub: '1', bold: true, size: 13 });

  const sched = [0, 1, 2].map((i) => top + 50 + i * 100);
  sched.forEach((cy, i) => {
    d.box(`s${i}`, { x: 140, y: cy - 15, w: 76, h: 30, text: `try ${i + 1}`, size: 12, kind: 'muted' });
    d.line([[102, c0], [121, c0], [121, cy], [140, cy]]);
  });

  const client = [];
  sched.forEach((cy, i) => {
    [-33, 0, 33].forEach((dy, j) => {
      const y = cy + dy;
      client.push(y);
      d.box(`c${i}${j}`, { x: 286, y: y - 11, w: 68, h: 22, text: `try ${j + 1}`, size: 11, kind: 'muted' });
      d.line([[216, cy], [251, cy], [251, y], [286, y]]);
    });
  });

  client.forEach((cy) => {
    [-11, 0, 11].forEach((dy) => {
      const y = cy + dy;
      d.line([[354, cy], [396, cy], [396, y], [432, y]]);
      d.dot(440, y, { r: 4, kind: 'red' });
    });
  });

  d.text(462, c0 - 18, ['27 calls', 'to the tool', 'for one', 'request'], { kind: 'd-text', size: 14, weight: 640 });
  d.text(16, 388, '3 attempts x 3 attempts x 3 attempts = 27 calls', { kind: 'd-small' });

  d.region({ x: 590, y: 0, w: 310, h: 400, label: 'One shared budget' });
  const layers = ['Scheduler', 'Model client', 'Tool SDK'];
  layers.forEach((name, i) => {
    d.box(`l${i}`, { x: 606, y: 60 + i * 74, w: 120, h: 48, text: name, kind: 'muted', size: 13, bold: true });
  });
  d.box('budget', { x: 766, y: 96, w: 118, h: 124, text: 'Budget', sub: ['6 attempts and', 'one deadline,', 'shared by all', 'layers'], kind: 'green', bold: true });
  layers.forEach((_, i) => d.arrow(`l${i}.right`, `budget.left:${[0.2, 0.5, 0.8][i]}`, { route: 'hvh' }));
  d.box('total', { x: 606, y: 290, w: 278, h: 56, text: 'At most 6 calls to the tool', sub: 'whichever layer spends them', kind: 'green', bold: true });
  d.arrow('budget.bottom', 'total.top:0.786');
  d.text(606, 376, ['Plus backoff with jitter between attempts', 'and a bounded queue per costly resource.'], { kind: 'd-small' });

  return d.render('Retries multiply across layers. On the left, one request goes to a scheduler that tries 3 times; each try goes to a model client that tries 3 times; each of those goes to a tool SDK that tries 3 times, so one request can produce 27 calls to the tool. On the right, the scheduler, model client and tool SDK all draw from one shared budget of 6 attempts and one deadline, so the request makes at most 6 calls to the tool whichever layer spends them, with backoff and jitter between attempts and a bounded queue per costly resource.');
}
