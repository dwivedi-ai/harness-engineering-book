import fs from 'node:fs';
import path from 'node:path';
import { hbar } from '../build/lib/chart.mjs';

// Cost per task and score on FrontierCode 1.1 Extended (data updated 7 Aug 2026), from
// Cognition's "Devin Fusion" post (29 Jun 2026), quoted in DEVIN_HARNESS_DEEP_RESEARCH.md
// section 5. Vendor-measured; no committed data file, so constants.
const ROWS = [
  { label: 'Fable 5 (xhigh), alone', value: 10.53, score: 64.9 },
  { label: 'Opus 5 (medium), alone', value: 3.51, score: 63.6 },
  { label: 'GPT-5.6 Sol (high), alone', value: 3.41, score: 58.7 },
  { label: 'Kimi K3, alone', value: 3.12, score: 58.2 },
  { label: 'Devin Fusion', value: 1.35, score: 63.1, cls: 's1' },
  { label: 'Grok 4.5 (high), alone', value: 1.09, score: 56.6 },
];

// The drawing is designed in vanGogh and converted to SVG (figures/case-devin--fusion-cost.vg.svg);
// this module keeps the numbers, so the reader still gets the "Show the data" table.
export default function ({ root }) {
  const out = hbar({
    rows: ROWS.map((r) => ({ label: r.label, sub: `score ${r.score}`, value: r.value, cls: r.cls || 's-muted', valueLabel: `$${r.value.toFixed(2)}` })),
    format: (v) => `$${v}`,
    axisTitle: 'Average cost per task (US dollars)',
    labelWidth: 200,
  });
  const vg = path.join(root, 'figures', 'case-devin--fusion-cost.vg.svg');
  if (fs.existsSync(vg)) out.svg = fs.readFileSync(vg, 'utf8');
  return { ...out, source: 'Data: Cognition, <em>Devin Fusion</em> (June 2026), FrontierCode 1.1 Extended chart, as quoted in <code>DEVIN_HARNESS_DEEP_RESEARCH.md</code> §5' };
}
