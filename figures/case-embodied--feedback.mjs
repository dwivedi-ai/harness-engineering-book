import { hbar } from '../build/lib/chart.mjs';

// Huang et al., Inner Monologue, Table 2 (tabletop) and Table 3 (kitchen),
// as quoted in 03-case-studies/embodied-control.md lines 119-134.
const TABLETOP = [
  { label: 'Initial observation only', value: 20 },
  { label: 'Refreshed object feedback', value: 45 },
  { label: 'Success feedback', value: 40 },
  { label: 'Both', value: 90 },
];
const KITCHEN = [
  { label: 'SayCan', value: 30.8 },
  { label: '+ success feedback', value: 48.7 },
  { label: '+ success and object feedback', value: 60.4 },
];

export default function () {
  const fmt1 = (v) => `${Number.isInteger(v) ? v : v.toFixed(1)}%`;
  const lw = 230;
  const a = hbar({ rows: TABLETOP, max: 100, format: fmt1, labelWidth: lw, title: 'Physical tabletop with disturbances, two-task average' });
  const b = hbar({ rows: KITCHEN, max: 100, format: fmt1, labelWidth: lw, title: 'Kitchen ablation, 120 evaluations', axisTitle: 'Success rate' });
  return {
    svg: a.svg + '<div style="height:18px"></div>' + b.svg,
    table: a.table + b.table,
    source: 'Data: Huang et al. (2022), Tables 2 and 3, as reported in <code>03-case-studies/embodied-control.md</code>.',
  };
}
