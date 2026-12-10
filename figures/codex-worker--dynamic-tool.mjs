import { Diagram } from '../build/lib/diagram.mjs';

// App Server messages in the dynamic-tool scenario of experiments/codex-protocol/probe.py
// (lines 190-201) and observed.json ("dynamic_tool"). Incidental notifications omitted.
export default function () {
  const X = { c: 120, s: 510, m: 800 };
  const d = new Diagram(900, 700);
  const head = (id, x, text, sub, kind) => d.box(id, { x: x - 95, y: 0, w: 190, h: 50, text, sub, kind, bold: true });
  head('hc', X.c, 'Client', 'our probe', 'warm');
  head('hs', X.s, 'Codex App Server', 'stdio JSON-RPC');
  head('hm', X.m, 'Model fixture', '/v1/responses', 'accent');

  let y = 84;
  const msgs = [];
  // msg(from, to, mono line, sans line, opts)
  const msg = (from, to, mono, sans, { reply = false, kind = '', gapAfter } = {}) => {
    const two = !!sans;
    const top = y;
    const ay = y + (two ? 35 : 19);
    const x1 = X[from], x2 = X[to];
    const dir = x2 > x1 ? 1 : -1;
    d.arrow([x1 + dir * 4, ay], [x2 - dir * 4, ay], { kind: [reply ? 'dashed' : '', kind].join(' ').trim() });
    const lx = Math.min(x1, x2) + 14;
    d.text(lx, top + 10, mono, { kind: 'd-label d-mono' });
    if (two) d.text(lx, top + 25, sans, { kind: 'd-small' });
    msgs.push(ay);
    y = ay + (gapAfter ?? 14);
    return ay;
  };

  msg('c', 's', 'initialize', null);
  msg('s', 'c', 'result', null, { reply: true });
  msg('c', 's', 'initialized', null, { gapAfter: 22 });
  msg('c', 's', 'thread/start', 'cwd, sandbox, approvalPolicy, dynamicTools');
  msg('s', 'c', 'result: thread id', null, { reply: true });
  msg('c', 's', 'turn/start', 'threadId, input');
  msg('s', 'c', 'result: turn id', null, { reply: true, gapAfter: 22 });
  msg('s', 'm', 'POST /v1/responses', null);
  msg('m', 's', 'function_call fixture_lookup', 'arguments {"value":"test"}', { reply: true, gapAfter: 22 });
  const a1 = msg('s', 'c', 'item/tool/call  (a server request)', 'callId, tool, arguments, threadId, turnId, ...', { kind: 'warm' });
  const a2 = msg('c', 's', 'response on the same request id', 'contentItems: fixture-tool-output, success: true', { kind: 'warm', gapAfter: 22 });
  msg('s', 'm', 'POST /v1/responses', 'now including the tool output');
  msg('m', 's', 'message: fixture ACK', null, { reply: true, gapAfter: 22 });
  msg('s', 'c', 'item/agentMessage/delta, item/completed', null);
  const end = msg('s', 'c', 'turn/completed', 'status: completed', { kind: 'thick' });

  // lifelines (drawn under everything else)
  for (const k of ['c', 's', 'm']) d.line([[X[k], 50], [X[k], end + 24]], { kind: 'dashed' });
  // the turn waits on the client between the tool call and its reply
  d.raw(`<rect class="d-box warm" x="${X.s - 5}" y="${a1}" width="10" height="${a2 - a1}" rx="2"/>`, 'node');
  d.text(X.s + 14, (a1 + a2) / 2 + 4, ['turn waits for', 'the client'], { kind: 'd-small' });

  d.h = end + 30;
  return d.render('Sequence: initialize, thread/start with a dynamic tool, turn/start; the model requests fixture_lookup; App Server sends item/tool/call to the client; the client replies on the same request id; the result goes to the model; turn/completed with status completed.');
}
