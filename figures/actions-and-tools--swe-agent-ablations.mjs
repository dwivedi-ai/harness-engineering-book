import { dumbbell } from '../build/lib/chart.mjs';

// SWE-agent interface ablations, GPT-4 Turbo on the 300 SWE-bench Lite problems.
// Values are quoted in 02-building-harnesses/02-actions-and-tool-interfaces.md, lines 80-89
// (from the SWE-agent paper, Tables 2-3 and section 5.1). No committed data file exists for
// these published numbers, so they are constants here.
const PUBLISHED = 18.0; // full SWE-agent interface: 54 of 300 resolved
const ROWS = [
  { label: 'Search: step through matches', b: 12.0 },
  { label: 'Search: no specialized search', b: 15.7 },
  { label: 'File view: 30 lines', b: 14.3 },
  { label: 'File view: the entire file', b: 12.7 },
  { label: 'History: keep the full history', b: 15.0 },
  { label: 'Whole interface: shell only (33 of 300)', b: 11.0 },
];

export default function () {
  const fmt = (v) => `${v.toFixed(1)}%`;
  const out = dumbbell({
    rows: ROWS.map((r) => ({ label: r.label, a: PUBLISHED, b: r.b })),
    aName: 'Published configuration (18.0%)',
    bName: 'With this change',
    min: 0,
    max: 20,
    format: fmt,
    axisTitle: 'Share of the 300 SWE-bench Lite problems resolved',
    labelWidth: 250,
    rowH: 34,
  });
  // Axis ticks read better without the decimal; the values keep the paper's precision.
  out.svg = out.svg.replace(/(<text class="c-axis"[^>]*>)(\d+)\.0%</g, '$1$2%<');
  return { ...out, source: 'Data: SWE-agent paper (Yang et al., 2024), Tables 2–3 and §5.1, as quoted in <code>02-building-harnesses/02-actions-and-tool-interfaces.md</code>' };
}
