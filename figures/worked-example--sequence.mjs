import { Diagram } from '../build/lib/diagram.mjs';

// The title edit followed through the harness, message by message
// (02-building-harnesses/09-worked-example.md, steps 0 to 6). The design is illustrative.
export default function () {
  const W = 900;
  const lanes = {
    user: 186, app: 314, harness: 442, model: 570, editor: 698, renderer: 826,
  };
  const heads = [
    ['user', 'User', 'warm'],
    ['app', 'Application', 'green'],
    ['harness', 'Harness', ''],
    ['model', 'Model', 'accent'],
    ['editor', 'Editor', ''],
    ['renderer', 'Renderer', ''],
  ];

  // Rows are built first so the height is known.
  const rows = [];
  const step = (n, name) => rows.push({ t: 'step', n, name });
  const msg = (from, to, label, kind = '') => rows.push({ t: 'msg', from, to, label, kind });
  const note = (from, to, lines, kind = '') => rows.push({ t: 'note', from, to, lines, kind });

  step('0', 'Resolve, record');
  msg('user', 'harness', 'title text, editable, timing, audio');
  msg('harness', 'editor', 'read objects at r17');
  msg('editor', 'harness', 'title-4, layout, fonts, audio', 'dashed');
  msg('harness', 'app', 'save intent');
  step('1', 'Edit candidate');
  msg('harness', 'model', 'view at r17');
  msg('model', 'harness', 'proposed edit', 'dashed');
  msg('harness', 'editor', 'write on a branch, expect r17');
  msg('editor', 'harness', 'applied; reads and writes recorded', 'dashed');
  step('2', 'Cheap checks');
  msg('harness', 'editor', 'reopen saved candidate, check it');
  msg('editor', 'harness', 'text, ranges, audio ref: pass', 'dashed');
  step('3', 'Render (effect)');
  msg('harness', 'app', 'save op ID, inputs');
  msg('harness', 'renderer', 'submit render: op ID, preset, versions');
  msg('renderer', 'harness', 'timeout: no reply', 'red dashed');
  msg('harness', 'renderer', 'look up op ID');
  msg('renderer', 'harness', 'job exists; preview ready', 'dashed');
  step('4', 'Verify preview');
  note('harness', 'renderer', ['decode preview: ranges, audio vs baseline, title at delivery size;', 'test editability in the native document; store against digests'], 'green');
  step('5', 'Base moved?');
  msg('editor', 'harness', 'document is now at r18', 'dashed');
  note('harness', 'renderer', ['compare r18 changes with the read and write sets;', 'reapply or recompute, then verify again'], 'warm');
  msg('harness', 'editor', 'conditional commit, expect r18');
  step('6', 'Deliver');
  msg('harness', 'user', 'editable title, preview, evidence');
  note('user', 'harness', ['open judgment: still feels centered?', 'publishing is not an allowed effect'], '');

  const top = 56;
  const heights = { step: 28, msg: 30, note: 56 };
  let y = top;
  const placed = rows.map((r) => { const p = { ...r, y }; y += heights[r.t]; return p; });
  const H = y + 8;

  const d = new Diagram(W, H);
  heads.forEach(([id, t, k]) => d.box(id, { x: lanes[id] - 58, y: 0, w: 116, h: 40, text: t, kind: k, bold: true, size: 13.5 }));
  Object.values(lanes).forEach((x) => d.line([[x, 40], [x, H - 4]], { kind: 'dashed' }));

  for (const r of placed) {
    if (r.t === 'step') {
      d.line([[0, r.y + 4], [W, r.y + 4]], { kind: '' });
      d.badge(10, r.y + 18, r.n);
      d.text(26, r.y + 22, r.name, { kind: 'd-label' });
    } else if (r.t === 'msg') {
      const a = lanes[r.from], b = lanes[r.to];
      const yy = r.y + 22;
      const dir = b > a ? 1 : -1;
      d.arrow([a, yy], [b - dir * 2, yy], { kind: r.kind, label: r.label, labelDy: -6 });
    } else {
      const x1 = Math.min(lanes[r.from], lanes[r.to]) - 50;
      const x2 = Math.max(lanes[r.from], lanes[r.to]) + 56;
      d.box(`n${r.y}`, { x: x1, y: r.y + 6, w: x2 - x1, h: 44, text: r.lines[0], sub: r.lines[1], kind: r.kind, size: 12.5, subSize: 12.5 });
    }
  }

  return d.render('Sequence of the title edit: the request is resolved and the intent saved; the model proposes an edit written on a branch of r17; cheap checks pass; the render is submitted under an operation ID, times out, and is found by lookup; the preview is verified; the base moves to r18 and is reconciled with a conditional commit; the editable title, preview and evidence are delivered, with the centering judgment left open.');
}
