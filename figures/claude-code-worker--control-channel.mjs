import { Diagram } from '../build/lib/diagram.mjs';

// Sequence of the Agent SDK's bidirectional control channel, as described in
// 04-building-on-existing-agents/claude-code.md ("From a batch command to a two-way session").
export default function () {
  const d = new Diagram(680, 450);
  const H = 150, C = 540; // lifeline x positions
  d.box('host', { x: H - 120, y: 0, w: 240, h: 54, text: 'Host application', sub: 'Agent SDK query layer', bold: true });
  d.box('cc', { x: C - 110, y: 0, w: 220, h: 54, text: 'Claude Code CLI', sub: 'subprocess started by the SDK', kind: 'accent', bold: true });
  d.line([[H, 54], [H, 450]], { kind: 'dashed' });
  d.line([[C, 54], [C, 450]], { kind: 'dashed' });
  d.text(345, 76, 'host to CLI on stdin, CLI to host on stdout', { kind: 'd-tiny', anchor: 'middle' });

  const msgs = [
    [104, 'r', 'control_request: initialize (request_id r1)'],
    [142, 'l', 'control_response: success (request_id r1)'],
    [180, 'r', 'user message: the prompt'],
    [218, 'l', 'streamed messages: assistant text, tool activity'],
    [256, 'l', 'control_request: can_use_tool (request_id r2)'],
    [352, 'r', 'control_response: allow or deny (request_id r2)'],
    [392, 'r', 'control_request: interrupt (optional)'],
    [432, 'l', 'result: end of the turn'],
  ];
  for (const [y, dir, label] of msgs) {
    const from = dir === 'r' ? [H, y] : [C, y];
    const to = dir === 'r' ? [C, y] : [H, y];
    const kind = label.includes('optional') ? 'dashed' : label.startsWith('control') ? 'accent' : '';
    d.arrow(from, to, { label, labelDy: -7, kind });
  }
  // the host keeps reading while a decision is pending
  d.box('wait', { x: H - 136, y: 278, w: 272, h: 46, text: 'UI or human decides', sub: 'the reader keeps servicing messages', kind: 'warm', size: 13, subSize: 11.5 });
  return d.render('Sequence: the host sends an initialize control request; the CLI answers; the host sends the prompt; the CLI streams messages and sends a can_use_tool control request; the host keeps reading while a person decides, then answers with the same request ID; the host may send an interrupt; the CLI ends with a result.');
}
