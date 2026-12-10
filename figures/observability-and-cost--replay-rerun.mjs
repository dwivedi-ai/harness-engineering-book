import { Diagram } from '../build/lib/diagram.mjs';

// "Replay or rerun?" in 02-building-harnesses/08-observability-and-cost.md.
// The coding steps are an illustrative example.
export default function () {
  const d = new Diagram(900, 316);
  const x0 = 150, w = 120, gap = 30, h = 62;
  const rows = [
    {
      y: 8, label: ['Recorded run', '(old policy)'], boxes: [
        ['Action 1', 'search for parse()', ''],
        ['Observation 1', '2 matches', 'muted'],
        ['Action 2', 'run the tests', ''],
        ['Observation 2', '3 tests fail', 'muted'],
        ['Action 3', 'edit line 40', ''],
      ],
    },
    {
      y: 106, label: ['Replay', '(new policy)'], boxes: [
        ['Action 1', 'same', ''],
        ['Observation 1', 'replayed', 'muted'],
        ["Action 2'", 'edit line 12', 'accent'],
        ['Observation 2', ['recorded for', 'action 2, not 2\''], 'red'],
        ['?', 'nothing recorded', 'ghost'],
      ],
    },
    {
      y: 204, label: ['Rerun', '(new policy)'], boxes: [
        ['Action 1', 'same', ''],
        ['Observation 1', 'live', 'muted'],
        ["Action 2'", 'edit line 12', 'accent'],
        ["Observation 2'", 'live: 1 test fails', 'green'],
        ["Action 3'", 'continues', ''],
      ],
    },
  ];
  rows.forEach((row, r) => {
    d.text(0, row.y + 28, row.label, { kind: 'd-text', size: 13 });
    row.boxes.forEach(([text, sub, kind], i) => {
      const id = `b${r}${i}`;
      d.box(id, { x: x0 + i * (w + gap), y: row.y, w, h, text, sub, kind, size: 13, bold: true });
      if (i) d.arrow(`b${r}${i - 1}.right`, `${id}.left`, { kind: r === 1 && i >= 3 ? 'red' : '' });
    });
  });
  d.text(x0, 292, ['Replay holds the world fixed, so it can test a parser or selector on recorded inputs.', 'Once an action differs, only a rerun can produce the next observation.'], { kind: 'd-small' });

  return d.render('Replay versus rerun. A recorded run searches for parse(), sees 2 matches, runs the tests, sees 3 failures and edits line 40. Replaying the recording under a new policy works until the new policy chooses a different second action, edit line 12. The recording only has the observation that followed the old action, and nothing after it. A rerun executes edit line 12 in the real environment, gets a live observation (1 test fails) and continues.');
}
