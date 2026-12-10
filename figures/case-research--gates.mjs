import path from 'node:path';
import { readCSV, hstack } from '../build/lib/chart.mjs';

// Two whole-answer release gates against ALCE human support judgments.
export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/citation-support/observed.csv'));
  const DS = { asqa: 'ASQA', eli5: 'ELI5' };
  const RULE = { citation_present: 'citations present', automatic_support: 'automatic support' };
  const out = rows.map((r) => ({
    label: `${DS[r.dataset]}, ${RULE[r.rule]}`,
    values: [Number(r.both_pass), Number(r.gate_only), Number(r.human_only), Number(r.both_fail)],
  }));
  const series = [
    { name: 'Released, supported', cls: 's1' },
    { name: 'Released, unsupported (false release)', cls: 's2' },
    { name: 'Held, supported', cls: 's3' },
    { name: 'Held, unsupported', cls: 's-muted', insideDark: true },
  ];
  const h = hstack({ rows: out, series, width: 900, max: 400, axisTitle: 'Answers (400 per dataset)', labelWidth: 200, showTotal: false });
  return {
    svg: h.svg,
    table: h.table,
    source: 'Data: <code>experiments/citation-support/observed.csv</code> (columns <code>both_pass</code>, <code>gate_only</code>, <code>human_only</code>, <code>both_fail</code>), computed from ALCE\'s released human annotations.',
  };
}
