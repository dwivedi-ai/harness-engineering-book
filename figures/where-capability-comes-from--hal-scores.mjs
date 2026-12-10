// Suite scores of the same 15 model labels under two scaffolds (HAL Generalist Agent and
// SWE-Agent) on the 50 SWE-bench Verified Mini tasks, sorted by the gap between them.
// Data: experiments/evaluation/hal_swe_snapshot.csv (accuracy_pct, suite_runs).
// The one label with two SWE-Agent runs (Claude Opus 4.1, non-High) shows the mean of the two.
import path from 'node:path';
import { readCSV, dumbbell, dataTable } from '../build/lib/chart.mjs';

const short = (m) => m.replace(/\s*\([^)]*\)\s*$/, '');
const signed = (v) => (v > 0 ? `+${v}` : v < 0 ? `-${Math.abs(v)}` : '0');

export default function ({ repo }) {
  const csv = readCSV(path.join(repo, 'experiments/evaluation/hal_swe_snapshot.csv'));
  const by = {};
  for (const r of csv) (by[r.model] ??= {})[r.scaffold] = r;

  const items = Object.entries(by).map(([model, p]) => {
    const s = p['SWE-Agent'];
    const g = p['HAL Generalist Agent'];
    const runs = Number(s.suite_runs);
    const a = Number(g.accuracy_pct);
    const b = Number(s.accuracy_pct);
    return { model, label: short(model) + (runs > 1 ? ' (2 runs)' : ''), a, b, gap: Math.round((b - a) * 10) / 10, runs };
  });
  items.sort((x, y) => y.gap - x.gap || y.b - x.b);

  const chart = dumbbell({
    rows: items.map((r) => ({ label: r.label, a: r.a, b: r.b })),
    aName: 'HAL Generalist',
    bName: 'SWE-Agent',
    aCls: 's2',
    bCls: 's1',
    max: 80,
    format: (v) => `${v}%`,
    axisTitle: 'Tasks passed (% of 50)',
    rowH: 28,
  });

  // The dumbbell prints the second value at the right end of each row. Print the gap
  // instead, since the gap is what this figure is about.
  let i = 0;
  const svg = chart.svg.replace(/(<text class="c-value-2"[^>]*>)[^<]*(<\/text>)/g, (m, open, close) => `${open}${signed(items[i++].gap)}${close}`);

  const table = dataTable(
    ['Model label', 'HAL Generalist', 'SWE-Agent', 'Gap (points)', 'SWE-Agent runs'],
    items.map((r) => [r.model, `${r.a}%`, `${r.b}%`, signed(r.gap), r.runs]),
    { numeric: [1, 2, 3, 4] },
  );
  return { svg, table, source: 'Data: <code>experiments/evaluation/hal_swe_snapshot.csv</code> (the two-run Claude Opus 4.1 label shows the mean of its two SWE-Agent runs)' };
}
