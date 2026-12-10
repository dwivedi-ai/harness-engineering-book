// Paired per-task outcomes for SWE-Agent and HAL Generalist Agent on the same 50
// SWE-bench Verified Mini tasks, one published suite run per side.
// Data: experiments/evaluation/hal_swe_snapshot.csv (task columns hold success fractions).
// The one label with two SWE-Agent runs (Claude Opus 4.1, non-High) is left out, as in
// the experiment README; it appears in the repeatability figure instead.
import path from 'node:path';
import { readCSV, hstack, legend, dataTable, textWidth } from '../build/lib/chart.mjs';

// The library legend is one row and would run past the right edge with four long
// names, so draw it here in two rows, aligned with the start of the plot.
function withLegend(svg, legendRows, x) {
  const [, w, h, attrs, inner] = svg.match(/^<svg viewBox="0 0 ([\d.]+) ([\d.]+)"([^>]*)>([\s\S]*)<\/svg>$/);
  const extra = legendRows.length * 22 + 8;
  const leg = legendRows.map((ser, i) => legend(ser, x, 14 + i * 22).svg).join('');
  return `<svg viewBox="0 0 ${w} ${Number(h) + extra}"${attrs}>${leg}<g transform="translate(0,${extra})">${inner}</g></svg>`;
}

const META = ['model', 'scaffold', 'suite_runs', 'accuracy_pct', 'suite_cost_usd'];
const short = (m) => m.replace(/\s*\([^)]*\)\s*$/, '');

export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/evaluation/hal_swe_snapshot.csv'));
  const tasks = Object.keys(rows[0]).filter((k) => !META.includes(k));
  const by = {};
  for (const r of rows) (by[r.model] ??= {})[r.scaffold] = r;

  const out = [];
  for (const [model, p] of Object.entries(by)) {
    const s = p['SWE-Agent'];
    const g = p['HAL Generalist Agent'];
    if (Number(s.suite_runs) !== 1 || Number(g.suite_runs) !== 1) continue;
    let both = 0, sweOnly = 0, genOnly = 0, neither = 0;
    for (const t of tasks) {
      const a = Number(s[t]) === 1, b = Number(g[t]) === 1;
      if (a && b) both++;
      else if (a) sweOnly++;
      else if (b) genOnly++;
      else neither++;
    }
    out.push({ model, sweOnly, genOnly, both, neither, sAcc: Number(s.accuracy_pct), gAcc: Number(g.accuracy_pct) });
  }
  out.sort((a, b) => b.sAcc - b.gAcc - (a.sAcc - a.gAcc) || b.sweOnly - a.sweOnly);

  const series = [
    { name: 'Passed only with SWE-Agent', cls: 's1' },
    { name: 'Passed only with HAL Generalist', cls: 's2' },
    { name: 'Passed with both', cls: 's3', insideDark: true },
    { name: 'Passed with neither', cls: 's-muted', insideDark: true },
  ];
  const chart = hstack({
    rows: out.map((r) => ({ label: short(r.model), values: [r.sweOnly, r.genOnly, r.both, r.neither] })),
    series,
    showTotal: false,
    max: 50,
    axisTitle: 'Tasks (of 50)',
    barHeight: 20,
    gap: 12,
    legendPos: 'none',
  });
  const labels = out.map((r) => short(r.model));
  const x0 = Math.min(240, Math.max(...labels.map((l) => textWidth(l, 13))) + 16);
  const svg = withLegend(chart.svg, [series.slice(0, 2), series.slice(2)], x0);
  const table = dataTable(
    ['Model label', 'SWE-Agent only', 'Generalist only', 'Both', 'Neither', 'SWE-Agent score', 'Generalist score'],
    out.map((r) => [r.model, r.sweOnly, r.genOnly, r.both, r.neither, `${r.sAcc}%`, `${r.gAcc}%`]),
    { numeric: [1, 2, 3, 4, 5, 6] },
  );
  return { svg, table, source: 'Data: <code>experiments/evaluation/hal_swe_snapshot.csv</code> (one published suite run per scaffold; the two-run Claude Opus 4.1 label is excluded)' };
}
