import path from 'node:path';
import { readCSV, hstack } from '../build/lib/chart.mjs';

// Joined evidence for every submitted Agentless patch (experiments/coding).
export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/coding/selected_patch_evidence.csv'));
  const groups = [
    ['all matching observations true', 'All generated tests passed'],
    ['all matching observations false', 'All generated tests failed'],
    ['no candidate reproduction row for this instance', 'No generated test records'],
    ['empty submission', 'Empty submission'],
  ];
  const known = new Set(groups.map((g) => g[0]));
  for (const r of rows) if (!known.has(r.reproduction_evidence)) throw new Error(`unexpected category ${r.reproduction_evidence}`);
  const data = groups.map(([key, label]) => {
    const g = rows.filter((r) => r.reproduction_evidence === key);
    const resolved = g.filter((r) => r.benchmark_outcome === 'resolved').length;
    return { label, values: [resolved, g.length - resolved] };
  });
  const out = hstack({
    rows: data,
    series: [{ name: 'Resolved by the benchmark', cls: 's1' }, { name: 'Unresolved', cls: 's2' }],
    axisTitle: 'Submitted patches (300 tasks)',
  });
  return { ...out, source: 'Data: <code>experiments/coding/selected_patch_evidence.csv</code> (one row per task).' };
}
