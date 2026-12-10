import path from 'node:path';
import { readJSON, hstack, hbar, dataTable, fmt, pct } from '../build/lib/chart.mjs';

// Delivery outcomes for three selection rules on 1,069 GenAI Arena video pairs.
// Data: experiments/media-judgment/observed.json, key strict_selection
// (recomputed by judge_agreement.py from votes.csv).
const RULES = [
  { key: 'gpt4o', label: 'GPT-4o alone' },
  { key: 'gemini', label: 'Gemini 1.5 Pro alone' },
  { key: 'consensus', label: 'Both judges agree' },
];

export default function ({ repo }) {
  const obs = readJSON(path.join(repo, 'experiments/media-judgment/observed.json'));
  const sel = obs.strict_selection;
  const data = RULES.map((r) => {
    const s = sel[r.key];
    const parts = s.matched_human_winner + s.opposed_human_winner + s.human_tie + s.human_both_bad;
    if (parts !== s.selected) throw new Error(`media-judgment: ${r.key} partition does not sum to selected`);
    return { ...r, ...s, review: s.all_rows - s.selected, bad: s.human_both_bad / s.selected };
  });

  const counts = hstack({
    title: "Each rule's deliveries, split by human vote, and pairs sent to review",
    rows: data.map((r) => ({ label: r.label, values: [r.matched_human_winner, r.opposed_human_winner, r.human_tie, r.human_both_bad, r.review] })),
    series: [
      { name: 'Matched human', cls: 's1' },
      { name: 'Opposite', cls: 's2' },
      { name: 'Human tie', cls: 's3', insideDark: true },
      { name: 'Human both bad', cls: 's4', insideDark: true },
      { name: 'Review', cls: 's-muted', insideDark: true },
    ],
    max: data[0].all_rows,
    showTotal: false,
    axisTitle: 'Video pairs',
  });
  const share = hbar({
    title: 'Share of delivered pairs that humans voted both bad',
    rows: data.map((r) => ({ label: r.label, sub: `${fmt(r.human_both_bad)} of ${fmt(r.selected)} delivered`, value: r.bad, valueLabel: pct(r.bad, 1) })),
    cls: 's4',
    max: 0.25,
    format: (v) => pct(v, 0),
    axisTitle: 'Bad deliveries as a share of deliveries',
  });

  const [lo, hi] = obs.consensus_bad_fraction_pct_interval;
  const [dlo, dhi] = obs.delta_bad_fraction_consensus_minus_gpt_pp_interval;
  const table = dataTable(
    ['Selection rule', 'Delivered automatically', 'Picked the human winner', 'Picked the other clip', 'Human voted tie', 'Human voted both bad', 'Sent to review', 'Both bad / delivered'],
    data.map((r) => [r.label, fmt(r.selected), r.matched_human_winner, r.opposed_human_winner, r.human_tie, r.human_both_bad, r.review, pct(r.bad, 1)]),
    { numeric: [1, 2, 3, 4, 5, 6, 7] },
  ) + `<p>95% prompt-clustered bootstrap intervals: both-bad share under the agreement rule ${lo}% to ${hi}%; difference from GPT-4o alone ${dlo} to +${dhi} percentage points.</p>`;
  return {
    // the gray review segment needs theme-aware text, not the fixed dark inside label
    svg: counts.svg.replace(/(class="bar s-muted"[^>]*\/>)<text class="c-inside-dark"/g, '$1<text class="c-label"') + share.svg,
    table,
    source: 'Data: <code>experiments/media-judgment/observed.json</code> (<code>strict_selection</code> and the two interval arrays)',
  };
}
