import { hgroup } from '../build/lib/chart.mjs';

// Ahn et al., SayCan, §5 Table 2, as quoted in 03-case-studies/embodied-control.md lines 92-95.
const ROWS = [
  { label: 'Mock training kitchen', values: [84, 74] },
  { label: 'Real office kitchen', values: [81, 60] },
];

export default function () {
  const out = hgroup({
    rows: ROWS,
    series: [{ name: 'Plan success', cls: 's1' }, { name: 'Execution success', cls: 's2' }],
    max: 100,
    format: (v) => `${v}%`,
    axisTitle: 'Share of 101 instructions judged successful',
    barHeight: 18,
  });
  return { ...out, source: 'Data: Ahn et al. (2022), §5, Table 2, as reported in <code>03-case-studies/embodied-control.md</code>.' };
}
