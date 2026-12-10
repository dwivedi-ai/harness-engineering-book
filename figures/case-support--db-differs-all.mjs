import path from 'node:path';
import { readCSV, hgroup, pct } from '../build/lib/chart.mjs';

// Share of successful trials whose final database differed from the reference, all 16 archives.
export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/dual-control/observed.csv'));
  const conds = [['default', 'Default'], ['op', 'Oracle plan'], ['no-user', 'Solo'], ['no-user-op', 'Solo with plan']];
  const series = [
    { name: 'GPT-4.1 manual', cls: 's1', agent: 'gpt-4.1', policy: 'telecom' },
    { name: 'GPT-4.1 workflow', cls: 's2', agent: 'gpt-4.1', policy: 'telecom-workflow' },
    { name: 'o4-mini manual', cls: 's3', agent: 'o4-mini', policy: 'telecom' },
    { name: 'o4-mini workflow', cls: 's4', agent: 'o4-mini', policy: 'telecom-workflow' },
  ];
  const out = conds.map(([c, label]) => {
    const values = series.map((s) => {
      const r = rows.find((x) => x.agent.startsWith(s.agent) && x.policy === s.policy && x.condition === c);
      return Number(r.success_db_differs) / Number(r.passes);
    });
    return { label, values };
  });
  const g = hgroup({
    rows: out,
    series: series.map(({ name, cls }) => ({ name, cls })),
    max: 1,
    format: (v) => pct(v),
    axisTitle: 'Share of successful trials with a database that differs from the reference',
    labelWidth: 130,
  });
  return {
    svg: g.svg,
    table: g.table,
    source: 'Data: <code>experiments/dual-control/observed.csv</code>, columns <code>success_db_differs</code> and <code>passes</code>.',
  };
}
