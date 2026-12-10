import { Diagram } from '../build/lib/diagram.mjs';

// Setup of the scripted-model path of experiments/closed-workers (run.py, messages_fixture.py).
export default function () {
  const d = new Diagram(900, 372);
  d.region({ x: 0, y: 0, w: 900, h: 372, label: 'Bubblewrap namespace: loopback-only network, isolated home, empty /work' });
  d.box('drv', { x: 16, y: 64, w: 190, h: 104, text: 'Test driver', sub: ['plays the host;', 'sends one prompt per turn;', 'denies every', 'can_use_tool request'], kind: 'warm', bold: true });
  d.box('cc', { x: 355, y: 64, w: 190, h: 104, text: 'Claude Code 2.1.340', sub: ['real binary: parser,', 'tool dispatcher,', 'permission transport'], kind: 'accent', bold: true });
  d.box('ep', { x: 694, y: 64, w: 190, h: 104, text: 'Scripted endpoint', sub: ['plays the model at', '127.0.0.1 /v1/messages;', 'records what arrives'], kind: 'muted', bold: true });
  d.box('work', { x: 355, y: 256, w: 190, h: 86, text: '/work', sub: ['ledger.txt holds', 'a marker string;', 'proposed.txt absent'], kind: 'green', bold: true });

  d.arrow([206, 92], [355, 92], { label: ['prompt, permission', 'answers (stdin)'], labelDy: -10 });
  d.arrow([355, 140], [206, 140], { label: ['events, can_use_tool,', 'result (stdout)'], labelDy: 20 });
  d.arrow([545, 92], [694, 92], { label: ['request: tool list,', 'tool results'], labelDy: -10 });
  d.arrow([694, 140], [545, 140], { label: ['stream: scripted', 'tool_use or text'], labelDy: 20 });
  d.arrow('cc.bottom', 'work.top', { label: 'real tool execution', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  d.arrow([111, 168], 'work.left', { route: 'vh', kind: 'dashed', label: 'checks proposed.txt after all turns', labelPos: 0.62, labelDy: -8 });
  d.text(789, 230, ['dummy key local-fixture-only', 'is accepted only here'], { kind: 'd-small', anchor: 'middle' });
  d.text(789, 290, ['driver and endpoint run in', 'one Python process', '(messages_fixture.py)'], { kind: 'd-tiny', anchor: 'middle', lineGap: 15 });
  return d.render('Inside an isolated namespace, a Python test driver plays the host over stdin and stdout, a local HTTP server plays the model, and the real Claude Code binary runs between them, acting on an empty /work directory.');
}
