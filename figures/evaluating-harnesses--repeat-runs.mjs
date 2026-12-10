// Two published SWE-Agent runs under the non-High Claude Opus 4.1 label, task by task.
// Data: experiments/evaluation/hal_swe_snapshot.csv. For a two-run row the task columns
// hold success fractions: 1.0 = passed in both runs, 0.5 = passed in one, 0.0 = neither.
import path from 'node:path';
import { readCSV, waffle } from '../build/lib/chart.mjs';

const META = ['model', 'scaffold', 'suite_runs', 'accuracy_pct', 'suite_cost_usd'];

export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/evaluation/hal_swe_snapshot.csv'));
  const tasks = Object.keys(rows[0]).filter((k) => !META.includes(k));
  const row = rows.find((r) => r.scaffold === 'SWE-Agent' && Number(r.suite_runs) === 2);
  const count = (v) => tasks.filter((t) => Number(row[t]) === v).length;
  const both = count(1), one = count(0.5), none = count(0);
  if (both + one + none !== tasks.length) throw new Error('unexpected fractions in the two-run row');
  const out = waffle({
    groups: [
      { name: 'Passed in both runs', count: both, cls: 's1' },
      { name: 'Passed in exactly one run', count: one, cls: 's2' },
      { name: 'Passed in neither run', count: none, cls: 's-muted' },
    ],
    perRow: 25,
    cell: 20,
    gap: 4,
    title: `${row.model.replace(/\s*\([^)]*\)\s*$/, '')}, SWE-Agent, two runs: one square per task`,
  });
  return { ...out, source: 'Data: <code>experiments/evaluation/hal_swe_snapshot.csv</code> (row: SWE-Agent, two suite runs)' };
}
