import path from 'node:path';
import { readCSV, diverging } from '../build/lib/chart.mjs';

// Workflow minus manual policy, per agent and condition, for successes and all-four tasks.
export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/dual-control/observed.csv'));
  const conds = [['default', 'default'], ['op', 'oracle plan'], ['no-user', 'solo'], ['no-user-op', 'solo with plan']];
  const agents = [['gpt-4.1', 'GPT-4.1'], ['o4-mini', 'o4-mini']];
  const get = (a, p, c) => rows.find((x) => x.agent.startsWith(a) && x.policy === p && x.condition === c);
  const sign = (v) => (v > 0 ? `+${v}` : `${v}`);
  const succ = [];
  const all4 = [];
  for (const [a, an] of agents) {
    for (const [c, cn] of conds) {
      const m = get(a, 'telecom', c);
      const w = get(a, 'telecom-workflow', c);
      const label = `${an}, ${cn}`;
      succ.push({ label, value: Number(w.passes) - Number(m.passes) });
      all4.push({ label, value: Number(w.all_four) - Number(m.all_four) });
    }
  }
  const lw = 190;
  const a = diverging({ rows: succ, min: -100, max: 100, step: 25, format: sign, labelWidth: lw, title: 'Change in successful trials (out of 456)' });
  const b = diverging({ rows: all4, min: -25, max: 25, step: 5, format: sign, labelWidth: lw, title: 'Change in tasks passing all four trials (out of 114)', axisTitle: 'Workflow policy minus manual policy' });
  return {
    svg: a.svg + '<div style="height:18px"></div>' + b.svg,
    table: a.table + b.table,
    source: 'Data: <code>experiments/dual-control/observed.csv</code>, columns <code>passes</code> and <code>all_four</code>.',
  };
}
