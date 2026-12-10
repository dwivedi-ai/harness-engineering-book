import { Diagram } from '../build/lib/diagram.mjs';

// Resume in a fresh App Server process, then interrupt a held turn.
// experiments/codex-protocol/probe.py lines 202-212; observed.json "native_resume",
// "interrupted_terminal_status".
export default function () {
  const X = { c: 92, s: 380, m: 600 };
  const d = new Diagram(680, 600);
  const head = (id, x, text, sub, kind, w = 170) => d.box(id, { x: x - w / 2, y: 0, w, h: 50, text, sub, kind, bold: true });
  head('hc', X.c, 'Client', 'our probe', 'warm', 164);
  head('hs', X.s, 'Codex App Server', 'a fresh process');
  head('hm', X.m, 'Model fixture', 'loopback', 'accent', 150);

  let y = 80;
  const msg = (from, to, mono, sans, { reply = false, kind = '', gapAfter } = {}) => {
    const two = !!sans;
    const top = y;
    const ay = y + (two ? 35 : 19);
    const x1 = X[from], x2 = X[to];
    const dir = x2 > x1 ? 1 : -1;
    d.arrow([x1 + dir * 4, ay], [x2 - dir * 4, ay], { kind: [reply ? 'dashed' : '', kind].join(' ').trim() });
    const lx = Math.min(x1, x2) + 12;
    d.text(lx, top + 10, mono, { kind: 'd-label d-mono' });
    if (two) d.text(lx, top + 25, sans, { kind: 'd-small' });
    y = ay + (gapAfter ?? 14);
    return ay;
  };

  msg('c', 's', 'initialize, initialized', null, { gapAfter: 20 });
  msg('c', 's', 'thread/resume', 'threadId from the earlier run');
  msg('s', 'c', 'result', 'same thread id, 1 earlier turn', { reply: true, gapAfter: 20 });
  msg('c', 's', 'turn/start', 'threadId, input');
  msg('s', 'c', 'result: turn id', null, { reply: true, gapAfter: 20 });
  const p = msg('s', 'm', 'POST /v1/responses', null);
  const h = msg('m', 's', 'response.created', null, { reply: true, gapAfter: 26 });
  const i1 = msg('c', 's', 'turn/interrupt', 'threadId, turnId', { kind: 'warm' });
  const i2 = msg('s', 'c', 'result', 'acknowledgement: request accepted', { reply: true, kind: 'warm', gapAfter: 20 });
  const end = msg('s', 'c', 'turn/completed', 'terminal state: status interrupted', { kind: 'thick' });

  for (const k of ['c', 's', 'm']) d.line([[X[k], 50], [X[k], end + 24]], { kind: 'dashed' });
  // the fixture holds the stream open
  d.raw(`<rect class="d-box accent" x="${X.m - 5}" y="${h}" width="10" height="${end - h}" rx="2"/>`, 'node');
  d.text(X.m + 12, h + 22, ['holds the', 'response', 'open'], { kind: 'd-small' });
  d.h = end + 30;
  return d.render('Sequence: a fresh App Server resumes the thread and returns the earlier turn; a new turn starts and the fixture holds the model response; the client sends turn/interrupt with thread and turn ids; the reply acknowledges the request; turn/completed arrives with status interrupted.');
}
