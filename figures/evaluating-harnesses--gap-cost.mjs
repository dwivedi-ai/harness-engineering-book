// Score gap (SWE-Agent minus HAL Generalist, percentage points) for all 15 paired model
// labels, colored by which scaffold had the higher displayed whole-suite cost.
// Data: experiments/evaluation/hal_swe_snapshot.csv (accuracy_pct, suite_cost_usd).
import path from 'node:path';
import { readCSV, diverging, legend, dataTable, fmt, textWidth } from '../build/lib/chart.mjs';

const short = (m) => m.replace(/\s*\([^)]*\)\s*$/, '');
const signed = (v) => (v > 0 ? `+${v}` : v < 0 ? `-${Math.abs(v)}` : '0');
const usd = (v) => `$${fmt(v, 2)}`;

export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/evaluation/hal_swe_snapshot.csv'));
  const by = {};
  for (const r of rows) (by[r.model] ??= {})[r.scaffold] = r;

  const items = Object.entries(by).map(([model, p]) => {
    const s = p['SWE-Agent'];
    const g = p['HAL Generalist Agent'];
    const runs = Number(s.suite_runs);
    return {
      model,
      label: short(model) + (runs > 1 ? ` (${runs} SWE runs)` : ''),
      diff: Math.round((Number(s.accuracy_pct) - Number(g.accuracy_pct)) * 10) / 10,
      sAcc: Number(s.accuracy_pct),
      gAcc: Number(g.accuracy_pct),
      sCost: Number(s.suite_cost_usd),
      gCost: Number(g.suite_cost_usd),
      runs,
    };
  });
  items.sort((a, b) => b.diff - a.diff || a.label.localeCompare(b.label));

  const more = { name: 'SWE-Agent had the higher displayed cost', cls: 's1' };
  const less = { name: 'SWE-Agent had the lower displayed cost', cls: 's2' };
  const chart = diverging({
    rows: items.map((r) => ({
      label: r.label,
      value: r.diff,
      valueLabel: signed(r.diff),
      cls: r.sCost > r.gCost ? more.cls : less.cls,
      tip: `${signed(r.diff)} points | ${r.label}: SWE-Agent ${r.sAcc}% at ${usd(r.sCost)}, HAL Generalist ${r.gAcc}% at ${usd(r.gCost)}`,
    })),
    min: -10,
    max: 50,
    step: 10,
    format: signed,
    axisTitle: 'SWE-Agent score minus HAL Generalist score (percentage points)',
    barHeight: 16,
    gap: 12,
  });

  // add a legend above the plot (diverging() has none of its own), one entry per row
  // so that it stays inside the 680-unit width
  const [, w, h, attrs, inner] = chart.svg.match(/^<svg viewBox="0 0 ([\d.]+) ([\d.]+)"([^>]*)>([\s\S]*)<\/svg>$/);
  const x0 = Math.min(240, Math.max(...items.map((r) => textWidth(r.label, 13))) + 16);
  const extra = 52;
  const leg = legend([more], x0, 14).svg + legend([less], x0, 36).svg;
  const svg = `<svg viewBox="0 0 ${w} ${Number(h) + extra}"${attrs}>${leg}<g transform="translate(0,${extra})">${inner}</g></svg>`;

  const table = dataTable(
    ['Model label', 'SWE-Agent score', 'Generalist score', 'Gap (points)', 'SWE-Agent cost', 'Generalist cost'],
    items.map((r) => [r.model + (r.runs > 1 ? ` (SWE-Agent: mean of ${r.runs} runs)` : ''), `${r.sAcc}%`, `${r.gAcc}%`, signed(r.diff), usd(r.sCost), usd(r.gCost)]),
    { numeric: [1, 2, 3, 4, 5] },
  );
  return { svg, table, source: 'Data: <code>experiments/evaluation/hal_swe_snapshot.csv</code>. Costs are HAL’s displayed whole-suite API cost estimates, without SWE-Agent cache discounts.' };
}
