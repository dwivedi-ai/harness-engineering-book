import { Diagram } from '../build/lib/diagram.mjs';

// Loading versus resuming an ACP session, as read from the ACP session-setup specification
// in 04-building-on-existing-agents/antigravity.md ("Session loading has observable consequences").
export default function () {
  const d = new Diagram(680, 356);
  const panels = [
    { x: 0, label: 'Load: history is replayed', replay: true },
    { x: 350, label: 'Resume: no replay', replay: false },
  ];
  for (const p of panels) {
    d.region({ x: p.x, y: 0, w: 330, h: 356, label: p.label, kind: 'outline' });
    const bx = p.x + 24, bw = 282;
    d.text(bx, 46, 'what a reconnecting client receives, in order', { kind: 'd-tiny' });
    if (p.replay) {
      d.box(`u1${p.x}`, { x: bx, y: 58, w: bw, h: 34, text: 'replayed: an earlier user message', size: 12.5, kind: 'muted' });
      d.box(`u2${p.x}`, { x: bx, y: 100, w: bw, h: 34, text: 'replayed: an earlier tool update', size: 12.5, kind: 'muted' });
      d.box(`u3${p.x}`, { x: bx, y: 142, w: bw, h: 34, text: 'replayed: earlier assistant text', size: 12.5, kind: 'muted' });
    } else {
      d.box(`u0${p.x}`, { x: bx, y: 58, w: bw, h: 118, text: 'no historical updates', sub: 'history is not sent again', size: 12.5, kind: 'ghost' });
    }
    d.box(`n${p.x}`, { x: bx, y: 192, w: bw, h: 34, text: 'new: updates from the next turn', size: 12.5, kind: 'accent' });
  }
  // consequences
  d.box('lrisk', {
    x: 24, y: 246, w: 282, h: 92, kind: 'red', size: 12.5, subSize: 11.5,
    text: 'Risks if treated as new',
    sub: ['a UI that appends shows messages twice;', 'a runner that dispatches replayed', 'tool updates repeats effects'],
  });
  d.box('rnote', {
    x: 374, y: 246, w: 282, h: 92, kind: 'warm', size: 12.5, subSize: 11.5,
    text: 'What the client must supply',
    sub: ['any history it wants to show,', 'from its own stored records'],
  });
  return d.render('Two panels. Load: a reconnecting client receives replayed earlier user messages, tool updates and assistant text, then new updates from the next turn; treating the replayed items as new duplicates messages in a UI and can repeat effects in a job runner. Resume: no historical updates are sent, only new ones, so any history the client wants to show must come from its own stored records.');
}
