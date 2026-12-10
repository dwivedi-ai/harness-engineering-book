import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(900, 474);

  // ---- product side
  d.region({ x: 0, y: 0, w: 320, h: 474, label: 'Product (application)' });
  d.box('job', { x: 16, y: 30, w: 288, h: 56, text: 'Job record', sub: 'job, tenant, user, base revision', kind: 'green', bold: true });
  d.box('sess', { x: 16, y: 102, w: 288, h: 74, text: 'Session client', sub: 'links the job to session and turn', bold: true });
  d.box('tool', { x: 16, y: 206, w: 288, h: 92, text: 'Host tool: stage_design_patch', sub: ['checks the base revision,', 'returns candidate and receipt'], bold: true });
  d.box('auth', { x: 16, y: 318, w: 288, h: 56, text: 'Customer identity and authority', sub: 'who may publish', kind: 'warm', bold: true });
  d.box('doc', { x: 16, y: 394, w: 288, h: 64, text: 'Authoritative document', sub: 'render, verify, accept, publish', kind: 'green', bold: true });

  // ---- worker side
  d.region({ x: 560, y: 0, w: 340, h: 474, label: 'Embedded worker' });
  d.box('rules', { x: 576, y: 30, w: 308, h: 56, text: 'Settings, modes, hooks', sub: 'decide many requests before the host', kind: 'muted', bold: true });
  d.box('loop', { x: 576, y: 102, w: 308, h: 196, text: 'Worker loop', sub: 'chooses the next action', bold: true });
  d.box('model', { x: 576, y: 326, w: 140, h: 56, text: 'Model API', sub: 'proposes', kind: 'accent', bold: true });
  d.box('own', { x: 744, y: 326, w: 140, h: 56, text: 'Own tools', sub: 'read, shell, edit', kind: 'muted', bold: true });
  d.box('ck', { x: 744, y: 404, w: 140, h: 54, text: 'Private checkout', sub: 'where they act', kind: 'green', bold: true, size: 13 });
  d.arrow('rules.bottom', 'loop.top', { kind: 'light' });
  d.arrow([630, 298], [630, 326]);
  d.arrow([662, 326], [662, 298]);
  d.arrow([814, 298], [814, 326]);
  d.arrow('own.bottom', 'ck.top');
  d.text(646, 420, ['model calls and', 'tool use never', 'cross the boundary'], { kind: 'd-small', anchor: 'middle' });

  // ---- what crosses
  d.text(440, 94, 'Session: ACP, SDK or native', { kind: 'd-region-label', anchor: 'middle' });
  d.arrow([304, 126], [576, 126], { label: 'prompt, permission answer, interrupt', labelDy: -7 });
  d.arrow([576, 154], [304, 154], { label: 'updates, permission requests', labelDy: 18 });
  d.text(440, 214, 'Host tools: MCP or dynamic', { kind: 'd-region-label', anchor: 'middle' });
  d.arrow([576, 244], [304, 244], { label: 'tool call with arguments', labelDy: -7 });
  d.arrow([304, 272], [576, 272], { label: 'candidate ref, receipt', labelDy: 18 });
  d.text(440, 352, ['A permission callback governs', 'only the requests that reach it.', 'One MCP tool does not mediate', 'the worker’s other tools.'], { kind: 'd-small', anchor: 'middle' });

  return d.render('The product owns the job, session client, host tool, customer authority and authoritative document. The worker owns its loop, rules, model calls and own tools. Only session traffic and host-tool calls cross between them.');
}
