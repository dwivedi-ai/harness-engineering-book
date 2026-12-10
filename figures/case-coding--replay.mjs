import { hbar } from '../build/lib/chart.mjs';

// The replay counts exist only as printed output recorded in the README:
// experiments/coding/README.md lines 61-63 (212, 265, 300 of 300),
// repeated in experiments/selection-outcomes/README.md, "Setup" ("With and without the flag,
// the replay printed 212/300, 265/300 and 300/300"). No committed CSV holds them.
// 265 is consistent with experiments/selection-outcomes/decisions.csv (35 changed rows).
const TOTAL = 300;
const ROWS = [
  { label: 'Voting only', sub: 'majority vote over candidates', value: 212 },
  { label: 'Voting + regression results', sub: 'fewest regression failures first', value: 265 },
  { label: 'Voting + regression + reproduction', sub: 'then prefer a passing reproduction', value: 300 },
];

export default function () {
  const out = hbar({
    rows: ROWS.map((r) => ({ ...r, valueLabel: `${r.value}`, tip: `${r.value} of ${TOTAL} tasks identical | ${r.label}` })),
    max: TOTAL,
    axisTitle: 'Tasks (of 300) whose replayed choice is byte-identical to the released patch',
  });
  return { ...out, source: 'Data: <code>experiments/coding/README.md</code> (printed replay output); the 35 changed tasks are listed in <code>experiments/selection-outcomes/decisions.csv</code>.' };
}
