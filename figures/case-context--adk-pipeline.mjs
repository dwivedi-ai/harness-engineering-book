import { Diagram } from '../build/lib/diagram.mjs';

// Compaction and history projection in Google ADK v1.20.0.
// Source: 03-case-studies/context.md §3 (the four steps and the mermaid flowchart).
export default function () {
  const d = new Diagram(900, 350);
  d.box('session', { x: 0, y: 140, w: 150, h: 70, text: 'Session events', sub: 'every event kept', kind: 'green', bold: true });

  d.box('window', { x: 190, y: 20, w: 160, h: 64, text: 'Pick window', sub: 'new invocations + overlap' });
  d.box('fmt', { x: 380, y: 20, w: 160, h: 64, text: 'Formatter', sub: 'turns events into text', kind: 'strong', bold: true });
  d.box('sum', { x: 570, y: 20, w: 160, h: 64, text: 'Summarizer', sub: 'model call', kind: 'accent', bold: true });
  d.box('cev', { x: 760, y: 20, w: 140, h: 64, text: 'Summary event', sub: 'appended to session', kind: 'green' });

  d.box('proc', { x: 570, y: 145, w: 180, h: 60, text: 'Contents processor', sub: 'filter, substitute, pair' });
  d.box('model', { x: 570, y: 266, w: 180, h: 60, text: 'Next model call', sub: 'sees the projection', kind: 'accent', bold: true });
  d.box('auditor', { x: 0, y: 266, w: 150, h: 60, text: 'Auditor', sub: 'reads raw events', kind: 'warm' });

  d.arrow('session.top', 'window.left', { route: 'vh' });
  d.arrow('window.right', 'fmt.left');
  d.arrow('fmt.right', 'sum.left');
  d.arrow('sum.right', 'cev.left');
  d.arrow('session.right', 'proc.left', { label: 'events, filtered by branch and type', labelDy: -8 });
  d.arrow('cev.bottom', 'proc.right', { route: 'vh' });
  d.text(818, 122, ['replaces the', 'history it covers'], { kind: 'd-small', anchor: 'end' });
  d.arrow('proc.bottom', 'model.top');
  d.arrow('session.bottom', 'auditor.top');

  d.text(190, 104, 'Steps 1 to 3: build and store a summary', { kind: 'd-small' });
  d.text(648, 242, 'Step 4: build the model history', { kind: 'd-small', anchor: 'end' });
  d.text(180, 292, 'These two readers can see', { kind: 'd-small' });
  d.text(180, 310, 'different information.', { kind: 'd-small' });
  return d.render('ADK v1.20.0: session events feed a window picker, a formatter and a summarizer model, whose summary event is appended to the session. Separately, a contents processor builds the next model call from filtered events with summaries replacing the history they cover. An auditor reads the raw events directly.');
}
