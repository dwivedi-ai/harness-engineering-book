import path from 'node:path';
import { readCSV, hstack } from '../build/lib/chart.mjs';

// Selected-patch evidence against the SWE-bench outcome, counted from the committed
// 300-row table experiments/coding/selected_patch_evidence.csv.
const GROUPS = [
  { key: 'all matching observations true', label: 'All matching records true', sub: 'generated check said pass' },
  { key: 'all matching observations false', label: 'All matching records false', sub: 'generated check said fail' },
  { key: 'no candidate reproduction row for this instance', label: 'No reproduction rows', sub: 'task absent from all 40 files' },
  { key: 'empty submission', label: 'Empty submission', sub: 'no patch submitted' },
];

export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/coding/selected_patch_evidence.csv'));
  const known = new Set(GROUPS.map((g) => g.key));
  for (const r of rows) {
    if (!known.has(r.reproduction_evidence)) throw new Error(`unexpected evidence group: ${r.reproduction_evidence}`);
  }
  const count = (key, outcome) => rows.filter((r) => r.reproduction_evidence === key && r.benchmark_outcome === outcome).length;
  const out = hstack({
    rows: GROUPS.map((g) => ({ label: g.label, sub: g.sub, values: [count(g.key, 'resolved'), count(g.key, 'unresolved')] })),
    series: [{ name: 'Resolved by the benchmark', cls: 's1' }, { name: 'Unresolved by the benchmark', cls: 's2' }],
    axisTitle: 'Submitted patches (300 SWE-bench Lite tasks)',
  });
  return { ...out, source: 'Data: <code>experiments/coding/selected_patch_evidence.csv</code> (one row per task).' };
}
