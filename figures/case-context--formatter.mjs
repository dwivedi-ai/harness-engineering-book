import { Diagram } from '../build/lib/diagram.mjs';

// Schematic: what reaches the summarizer from three kinds of event in two ADK versions.
// Source: 03-case-studies/context.md §4.1 (v1.20.0 formatter keeps author plus nonempty text)
// and §4.2 (10 December 2026 formatter: tool calls and responses as strings, first 2,000
// characters of an overlong payload plus a truncation marker). The event contents are invented.
export default function () {
  const d = new Diagram(900, 330);
  const cols = [0, 320, 640];
  const w = 260;
  const rows = [56, 150, 244];
  const h = 64;

  d.text(cols[0], 22, 'In the session', { kind: 'd-label' });
  d.text(cols[1], 22, 'Formatter output, v1.20.0', { kind: 'd-label' });
  d.text(cols[2], 22, 'Formatter output, December 2026', { kind: 'd-label' });
  d.line([[300, 40], [300, 320]], { kind: 'dashed' });

  d.box('s1', { x: cols[0], y: rows[0], w, h, text: 'User message (text)', sub: 'Render the title card.', kind: 'muted' });
  d.box('s2', { x: cols[0], y: rows[1], w, h, text: 'Short tool response', sub: 'structured only: job_id J-4812', kind: 'muted' });
  d.box('s3', { x: cols[0], y: rows[2], w, h, text: 'Long tool response', sub: '5,000-character log, job ID last', kind: 'muted' });

  d.box('a1', { x: cols[1], y: rows[0], w, h, text: 'Kept', sub: 'author + text', kind: 'green' });
  d.box('a2', { x: cols[1], y: rows[1], w, h, text: 'Dropped', sub: 'no text part, receipt lost', kind: 'red', bold: true });
  d.box('a3', { x: cols[1], y: rows[2], w, h, text: 'Dropped', sub: 'no text part, receipt lost', kind: 'red', bold: true });

  d.box('b1', { x: cols[2], y: rows[0], w, h, text: 'Kept', sub: 'author + text', kind: 'green' });
  d.box('b2', { x: cols[2], y: rows[1], w, h, text: 'Kept as a string', sub: 'tool name + job_id J-4812', kind: 'green' });
  d.box('b3', { x: cols[2], y: rows[2], w, h, text: 'First 2,000 characters', sub: '+ truncation marker; job ID cut off', kind: 'red', bold: true });

  return d.render('Schematic comparison. A user text message is kept by both formatters. A short structured tool response is dropped by the v1.20.0 formatter but kept as a string in December 2026. A long tool log with the job ID on its last line is dropped by v1.20.0 and truncated to its first 2,000 characters in December 2026, which cuts off the job ID.');
}
