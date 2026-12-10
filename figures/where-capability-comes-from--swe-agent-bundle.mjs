// SWE-agent with GPT-4 Turbo on the same 300 SWE-bench Lite problems: shell-only agent versus
// the full SWE-agent interface. These numbers exist only in the paper (Tables 2-3 and §5.1)
// and in the study text, so they are constants here.
// Source: 01-foundations/03-where-capability-comes-from.md lines 29-32
// (also 02-building-harnesses/02-actions-and-tool-interfaces.md lines 80-81).
import { hbar, dataTable } from '../build/lib/chart.mjs';

const N = 300;
const ROWS = [
  { label: 'Shell only', resolved: 33, cost: 1.46, cls: 's-muted' },
  { label: 'Full SWE-agent interface', resolved: 54, cost: 1.67, cls: 's1' },
];

export default function () {
  const rows = ROWS.map((r) => ({
    label: r.label,
    sub: `${r.resolved} of ${N}, mean cost $${r.cost.toFixed(2)}`,
    value: (100 * r.resolved) / N,
    valueLabel: `${Math.round((100 * r.resolved) / N)}%`,
    cls: r.cls,
  }));
  const chart = hbar({
    rows,
    max: 20,
    format: (v) => `${v}%`,
    axisTitle: 'Problems resolved (% of 300, GPT-4 Turbo)',
    barHeight: 22,
    gap: 18,
  });
  const table = dataTable(
    ['Interface', 'Resolved', 'Share of 300', 'Reported mean cost per problem'],
    ROWS.map((r) => [r.label, r.resolved, `${Math.round((100 * r.resolved) / N)}%`, `$${r.cost.toFixed(2)}`]),
    { numeric: [1, 2, 3] },
  );
  return { svg: chart.svg, table, source: 'Data: SWE-agent paper (Yang et al., 2024), Tables 2–3 and §5.1, as quoted in <code>01-foundations/03-where-capability-comes-from.md</code>' };
}
