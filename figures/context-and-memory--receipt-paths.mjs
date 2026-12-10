import { Diagram } from '../build/lib/diagram.mjs';

// Design guidance from 02-building-harnesses/03-context-and-memory.md ("Design guidance"):
// project the fields needed to resume into typed state when a receipt arrives, keep the
// summary for orientation, and keep the original inspectable.
export default function () {
  const d = new Diagram(900, 330);

  d.box('rcpt', { x: 0, y: 104, w: 168, h: 76, text: 'Receipt arrives', sub: ['structured tool result:', 'job ID, status'], bold: true });

  d.box('typed', { x: 226, y: 8, w: 236, h: 64, text: 'Typed state', sub: ['job ID, status, revision,', 'reference to the event'], kind: 'green' });
  d.box('log', { x: 226, y: 212, w: 236, h: 64, text: 'Session log', sub: 'the full event, kept as it was' });
  d.box('comp', { x: 490, y: 212, w: 176, h: 64, text: 'Compaction', sub: ['formatter may drop', 'structured or late fields'], kind: 'red' });

  d.box('call', { x: 726, y: 8, w: 174, h: 268, text: 'Next model call', sub: ['typed status to resume,', 'summary to orient'], kind: 'accent', bold: true });

  d.arrow('rcpt.right:0.3', 'typed.left', { route: 'hvh' });
  d.arrow('rcpt.right:0.7', 'log.left', { route: 'hvh' });
  d.arrow('typed.right', 'call.left:0.1194', { label: 'projected when it arrives', labelPos: 0.45 });
  d.arrow('log.right', 'comp.left');
  d.arrow('comp.right', 'call.left:0.8806', { label: 'summary' });
  d.arrow('call.bottom', 'log.bottom', { kind: 'dashed', via: [[813, 310], [344, 310]] });
  d.text(578, 302, 'inspect the original when exact values matter', { kind: 'd-small', anchor: 'middle' });

  return d.render('When a receipt arrives, the fields needed to resume go into typed state that reaches the next model call directly. The full event stays in the session log; compaction may drop structured or late fields from the summary, so the model can also inspect the original.');
}
