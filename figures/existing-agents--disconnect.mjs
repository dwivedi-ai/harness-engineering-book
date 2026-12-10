import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(680, 346);
  d.box('lost', { x: 0, y: 10, w: 200, h: 60, text: 'Connection lost', sub: 'says nothing about the work', kind: 'red', bold: true });
  d.box('inspect', { x: 280, y: 10, w: 400, h: 60, text: 'Inspect the durable job record', sub: 'and the authoritative artifact or external service', bold: true });
  d.arrow('lost.right', 'inspect.left');

  const W = 212, xs = [0, 234, 468];
  const cond = [
    ['No outstanding effects', ''],
    ['Pending effect', 'recipient supports lookup'],
    ['No idempotent operation', 'and no authoritative read-back'],
  ];
  const act = [
    ['Resume', ['reconnect to the session, or', 'rebuild context and resume', 'at a verified boundary'], 'green'],
    ['Reconcile', ['ask the recipient about the', 'operation by its ID, then', 'continue from its answer'], 'green'],
    ['Keep the uncertainty', ['do not resubmit a', 'consequential change', 'automatically'], ''],
  ];
  xs.forEach((x, i) => {
    d.box(`c${i}`, { x, y: 130, w: W, h: 60, text: cond[i][0], sub: cond[i][1], kind: 'muted', bold: true, size: 13.5 });
    d.box(`a${i}`, { x, y: 236, w: W, h: 96, text: act[i][0], sub: act[i][1], kind: act[i][2], bold: true });
    d.arrow(`c${i}.bottom`, `a${i}.top`);
    d.arrow('inspect.bottom', `c${i}.top`, { route: 'vhv' });
  });
  return d.render('Decision flow after a disconnect: inspect the job record and artifact, then resume, reconcile by operation ID, or keep the outcome uncertain.');
}
