import { Diagram } from '../build/lib/diagram.mjs';

// The second-request scenario from 03-case-studies/opendesign.md, "The 'untouched entry'
// check matters on the second request": yesterday's page still opens, so an existence
// check passes, while a check tied to this run flags the untouched entry.
export default function () {
  const d = new Diagram(680, 300);

  // What happened, top to bottom
  d.box('d1', { x: 0, y: 12, w: 220, h: 64, text: 'Day 1', sub: ['the worker writes the entry page;', 'it opens'], bold: true });
  d.box('d2', { x: 0, y: 112, w: 220, h: 64, text: 'Day 2: a change is asked for', sub: ['the worker edits an unrelated file'], bold: true, kind: 'warm' });
  d.box('now', { x: 0, y: 212, w: 220, h: 72, text: 'Entry page after day 2', sub: ['unchanged since day 1,', 'still opens'], bold: true, kind: 'muted' });
  d.arrow('d1.bottom', 'd2.top', {});
  d.arrow('d2.bottom', 'now.top', {});

  // Two checks on the day-2 result
  d.text(266, 116, 'Two checks after day 2’s run', { kind: 'd-small' });
  d.box('cA', { x: 266, y: 130, w: 196, h: 58, text: 'Does a readable', sub: 'page exist?', bold: true });
  d.box('cB', { x: 266, y: 226, w: 196, h: 58, text: 'Was the entry touched', sub: 'by this run?', bold: true });
  d.arrow('now.right:0.2', 'cA.left', { route: 'hvh' });
  d.arrow('now.right:0.75', 'cB.left', { route: 'hvh' });

  d.box('rA', { x: 496, y: 130, w: 184, h: 58, text: 'Passes', sub: 'yesterday’s page counts', bold: true, kind: 'red' });
  d.box('rB', { x: 496, y: 226, w: 184, h: 58, text: 'Flagged', sub: 'entry untouched by the run', bold: true, kind: 'green' });
  d.arrow('cA.right', 'rA.left', { label: 'yes', kind: 'red' });
  d.arrow('cB.right', 'rB.left', { label: 'no', kind: 'green' });

  return d.render(
    'On day 1 the worker writes the entry page. On day 2 a change is requested and the worker edits an unrelated file, so the entry page is unchanged but still opens. A check for a readable page passes, wrongly; a check that the entry was touched by this run flags the mistake.',
  );
}
