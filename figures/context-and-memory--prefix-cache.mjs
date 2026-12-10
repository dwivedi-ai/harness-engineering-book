import { Diagram } from '../build/lib/diagram.mjs';

// Schematic of prompt-prefix caching under two history policies
// (02-building-harnesses/03-context-and-memory.md, "Long sessions cost compute as well as accuracy").
// Event numbers are illustrative.
export default function () {
  const d = new Diagram(680, 346);
  const X = 112, H = 36;
  const seg = (id, x, y, w, text, kind) => d.box(id, { x, y, w, h: H, text, kind, size: 13, r: 6 });
  const label = (y, t) => d.text(0, y + 23, t, { kind: 'd-small' });

  d.text(0, 14, 'Stable prefix: history is only appended', { kind: 'd-label' });
  label(28, 'Request k');
  seg('a1', X, 28, 150, 'Instructions, tools', '');
  seg('a2', X + 158, 28, 290, 'Events 1 to 40', '');
  seg('a3', X + 456, 28, 112, 'Event 41', '');
  label(76, 'Request k+1');
  seg('b1', X, 76, 150, 'Instructions, tools', 'green');
  seg('b2', X + 158, 76, 290, 'Events 1 to 41', 'green');
  seg('b3', X + 456, 76, 112, 'Event 42', '');

  d.text(0, 152, 'Compaction rewrites the prefix', { kind: 'd-label' });
  label(166, 'Request k');
  seg('c1', X, 166, 150, 'Instructions, tools', '');
  seg('c2', X + 158, 166, 290, 'Events 1 to 40', '');
  seg('c3', X + 456, 166, 112, 'Event 41', '');
  d.box('summ', { x: X + 158, y: 216, w: 290, h: 30, text: 'Summary call: the next request waits', kind: 'warm', size: 12.5, r: 6 });
  label(264, 'Request k+1');
  seg('d1', X, 264, 150, 'Instructions, tools', 'green');
  seg('d2', X + 158, 264, 200, 'Summary of 1 to 41', '');
  seg('d3', X + 366, 264, 112, 'Event 42', '');

  // legend
  d.box('lg', { x: X, y: 322, w: 16, h: 16, kind: 'green', r: 3 });
  d.text(X + 24, 335, 'reused from the prompt cache', { kind: 'd-small' });
  d.box('lw', { x: X + 250, y: 322, w: 16, h: 16, r: 3 });
  d.text(X + 274, 335, 'processed again', { kind: 'd-small' });

  return d.render('Two history policies. With a stable prefix, request k+1 reuses everything request k sent. When compaction rewrites the prefix, only the instructions and tools are reused, and the next request waits for a summary call.');
}
