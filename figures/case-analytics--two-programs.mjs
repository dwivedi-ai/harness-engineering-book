import path from 'node:path';
import { readJSON, hgroup, pct } from '../build/lib/chart.mjs';

const frac = (s) => { const [a, b] = s.split('/').map(Number); return a / b; };

export default function ({ repo }) {
  const obs = readJSON(path.join(repo, 'experiments/analytical-work/observed.json'));
  const rows = [];
  for (const [key, name] of [['balanced', 'Balanced'], ['reweighted', 'Reweighted']]) {
    const f = obs[key];
    for (const ch of ['A', 'B']) {
      rows.push({
        label: `${name}, channel ${ch}`,
        values: [frac(f.exact_visitor_rates[ch]), f.observed.pooled.rates[ch], f.observed.mean.rates[ch]],
      });
    }
  }
  const g = hgroup({
    rows,
    series: [
      { name: 'Exact visitor-weighted rate', cls: 's-muted' },
      { name: 'Pooled counts', cls: 's1' },
      { name: 'Mean cohort rate', cls: 's2' },
    ],
    max: 1,
    format: (v) => pct(v),
    axisTitle: 'Conversion rate returned',
    labelWidth: 170,
  });
  return { ...g, source: 'Data: <code>experiments/analytical-work/observed.json</code> (rates saved by each program; exact rates from rational arithmetic in <code>probe.py</code>).' };
}
