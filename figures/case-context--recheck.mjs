import { hgroup } from '../build/lib/chart.mjs';

// Strict accuracy with and without advice to rebuild state from source, one model/harness pair.
// Values as reported by the preprint "Remembering Is Not Being Right" (7 December 2026, §4),
// quoted in 03-case-studies/context.md §4.3 and 02-building-harnesses/03-context-and-memory.md.
// The study has no data file for these numbers, so they are constants here.
export default function () {
  const out = hgroup({
    rows: [
      { label: 'Without daily compaction', values: [42.4, 22.2] },
      { label: 'With daily compaction', values: [75.9, 84.8] },
    ],
    series: [
      { name: 'No advice', cls: 's-muted' },
      { name: 'Advice to rebuild from source', cls: 's1' },
    ],
    max: 100,
    barHeight: 18,
    format: (v) => `${v}%`,
    axisTitle: 'Strict accuracy',
  });
  return { ...out, source: 'Data: <em>Remembering Is Not Being Right</em> (preprint, 7 December 2026), as reported in <code>03-case-studies/context.md</code> §4.3' };
}
