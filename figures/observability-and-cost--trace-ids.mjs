import { Diagram } from '../build/lib/diagram.mjs';

// "The minimum trace" and its three practices in
// 02-building-harnesses/08-observability-and-cost.md. The IDs are illustrative.
export default function () {
  const d = new Diagram(900, 350);

  d.region({ x: 0, y: 0, w: 900, h: 146, label: 'Attempt a-2 of run r-3, task t-17, user scope u-5' });

  const chain = [
    ['model', 'Model call', ['m-7; was shown', 'obs o-31, o-32'], 'accent'],
    ['tool', 'Tool call', ['c-12, operation', 'key k-4'], ''],
    ['render', 'Render job', ['j-9, produces', 'candidate cand-2'], ''],
    ['grade', 'Grader run', ['g-2, grader', 'revision 14'], ''],
    ['out', 'Outcome', ['cand-2 rejected:', 'decoded blank frame'], 'red'],
  ];
  chain.forEach(([id, text, sub, kind], i) => {
    d.box(id, { x: 4 + i * 184, y: 42, w: 154, h: 80, text, sub, kind, bold: true });
    if (i) d.arrow(`${chain[i - 1][0]}.right`, `${id}.left`);
  });

  d.box('raw', { x: 165, y: 206, w: 200, h: 76, text: 'Restricted raw store', sub: ['full tool output, keyed', 'by c-12; read with a grant'], kind: 'green', bold: true });
  d.arrow('tool.bottom', 'raw.top', { label: 'full output', labelAnchor: 'start', labelDx: 8, labelDy: 4 });

  d.box('red', { x: 455, y: 206, w: 200, h: 76, text: 'Redacted view', sub: ['IDs, sizes, hashes,', 'outcome categories'], kind: 'muted', bold: true });
  d.arrow('raw.right', 'red.left', { label: 'redact' });

  d.box('eng', { x: 740, y: 206, w: 154, h: 76, text: 'Engineer', sub: ['reads the redacted', 'view, joins by ID'], kind: 'warm', bold: true });
  d.arrow('red.right', 'eng.left');

  d.arrow('eng.bottom', 'raw.bottom', { kind: 'dashed', via: [[817, 330], [265, 330]], label: 'with a grant: open the raw record for c-12', labelPos: 0.5, labelDy: -6 });

  return d.render('A minimum trace linked by stable IDs. Every record in attempt a-2 of run r-3 for task t-17 carries the same identity. A model call m-7 records which observations it was shown. A tool call c-12 carries operation key k-4. A render job j-9 produces candidate cand-2. Grader run g-2 records grader revision 14. The outcome records cand-2 as rejected with the category decoded blank frame. The tool call\'s full output goes to a restricted raw store keyed by c-12. A redacted view with IDs, sizes, hashes and outcome categories is what an engineer reads; with a grant, the engineer can open the raw record for c-12.');
}
