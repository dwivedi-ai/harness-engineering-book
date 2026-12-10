import { hstack } from '../build/lib/chart.mjs';

// Share of sampled Copilot sessions, and of their tokens, by whether the session compacted.
// Values as reported by the CompactionBench authors (Microsoft Research, November 2026),
// quoted in 03-case-studies/context.md §4.4. The complements (92.2, 55.8) are 100 minus those.
export default function () {
  const out = hstack({
    rows: [
      { label: 'Share of sessions', values: [7.8, 92.2] },
      { label: 'Share of tokens', values: [44.2, 55.8] },
    ],
    series: [
      { name: 'Sessions that compacted', cls: 's1' },
      { name: 'Sessions that did not', cls: 's-muted', insideDark: true },
    ],
    max: 100,
    format: (v) => `${v}%`,
    showTotal: false,
  });
  // Drop the labels on the grey remainder: .c-inside-dark has no dark-mode color, so it is
  // unreadable on the dark-mode grey. The remainders are in the data table.
  out.svg = out.svg.replace(/<text class="c-inside-dark"[^>]*>[^<]*<\/text>/g, '');
  // Widen the view box slightly so the 100% axis label is not clipped at the right edge.
  out.svg = out.svg.replace(/^<svg viewBox="0 0 ([\d.]+) /, (m, w) => `<svg viewBox="0 0 ${Number(w) + 16} `);
  return { ...out, source: 'Data: CompactionBench (Microsoft Research, November 2026), as reported in <code>03-case-studies/context.md</code> §4.4' };
}
