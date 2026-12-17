import fs from 'node:fs';
import path from 'node:path';
import { hstack } from '../build/lib/chart.mjs';

// Lead and sidekick cost per run on FrontierCode 1.1, from Cognition's "Making Fable
// Cheaper Than Opus" (13 Jul 2026), quoted in DEVIN_HARNESS_DEEP_RESEARCH.md section 5-6.
// Solo runs have no sidekick cost. Vendor-measured; constants.
// The drawing is designed in vanGogh and converted to SVG (figures/case-devin--delegation.vg.svg);
// this module keeps the numbers, so the reader still gets the "Show the data" table.
export default function ({ root }) {
  const out = hstack({
    rows: [
      { label: 'Fable 5 (low), alone', sub: 'score 60.8', values: [4.03, 0] },
      { label: 'Fable 5 (low) + sidekick', sub: 'score 60.7', values: [1.28, 0.58] },
      { label: 'Opus 4.8 (medium), alone', sub: 'score 55.4', values: [3.06, 0] },
      { label: 'Opus 4.8 (medium) + sidekick', sub: 'score 54.6', values: [1.73, 0.31] },
    ],
    series: [
      { name: 'Lead (frontier model)', cls: 's1' },
      { name: 'Sidekick', cls: 's2' },
    ],
    format: (v) => `$${v.toFixed(2)}`,
    axisTitle: 'Cost per run (US dollars)',
    labelWidth: 220,
  });
  const vg = path.join(root, 'figures', 'case-devin--delegation.vg.svg');
  if (fs.existsSync(vg)) out.svg = fs.readFileSync(vg, 'utf8');
  return { ...out, source: 'Data: Cognition, <em>Making Fable Cheaper Than Opus</em> (July 2026), as quoted in <code>DEVIN_HARNESS_DEEP_RESEARCH.md</code> §5' };
}
