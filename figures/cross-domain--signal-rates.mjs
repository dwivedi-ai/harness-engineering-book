import path from 'node:path';
import { readCSV, readJSON, hbar, dataTable, pct } from '../build/lib/chart.mjs';

// How often work that passed a cheap success signal failed the stronger check, in three
// domains with committed per-item data. Populations, units and stronger checks differ,
// so the bars are not comparable with one another; each is a share within its own row.
//   coding:   experiments/coding/selected_patch_evidence.csv (owned by case-coding)
//   research: experiments/citation-support/observed.csv, rule citation_present (case-research)
//   video:    experiments/media-judgment/observed.json, strict_selection (case-video)
export default function ({ repo }) {
  const coding = readCSV(path.join(repo, 'experiments/coding/selected_patch_evidence.csv'))
    .filter((r) => r.reproduction_evidence === 'all matching observations true');
  const codingBad = coding.filter((r) => r.benchmark_outcome === 'unresolved').length;

  const cites = readCSV(path.join(repo, 'experiments/citation-support/observed.csv'));
  const cite = (ds) => {
    const r = cites.find((x) => x.dataset === ds && x.rule === 'citation_present');
    return { passed: Number(r.both_pass) + Number(r.gate_only), bad: Number(r.gate_only) };
  };
  const asqa = cite('asqa'), eli5 = cite('eli5');

  const sel = readJSON(path.join(repo, 'experiments/media-judgment/observed.json')).strict_selection;

  const items = [
    { label: 'Coding: reproduction passed', unit: 'selected patches', what: 'unresolved by the benchmark', bad: codingBad, passed: coding.length },
    { label: 'ASQA: every sentence cited', unit: 'answers', what: 'with a sentence humans judged unsupported', bad: asqa.bad, passed: asqa.passed },
    { label: 'ELI5: every sentence cited', unit: 'answers', what: 'with a sentence humans judged unsupported', bad: eli5.bad, passed: eli5.passed },
    { label: 'Video: GPT-4o picked a take', unit: 'delivered pairs', what: 'that humans voted both bad', bad: sel.gpt4o.human_both_bad, passed: sel.gpt4o.selected },
    { label: 'Video: both judges agreed', unit: 'delivered pairs', what: 'that humans voted both bad', bad: sel.consensus.human_both_bad, passed: sel.consensus.selected },
  ];
  const chart = hbar({
    rows: items.map((x) => ({ label: x.label, sub: `${x.bad} of ${x.passed} ${x.unit}`, value: x.bad / x.passed, valueLabel: pct(x.bad / x.passed, 0) })),
    max: 1,
    format: (v) => pct(v, 0),
    axisTitle: 'Share of items that passed the signal but failed the stronger check',
    labelWidth: 236,
  });
  const table = dataTable(
    ['Signal', 'Passed the signal', 'Failed the stronger check', 'Share', 'Stronger check'],
    items.map((x) => [x.label, `${x.passed} ${x.unit}`, x.bad, pct(x.bad / x.passed, 1), x.what]),
    { numeric: [2, 3] },
  );
  return {
    svg: chart.svg,
    table,
    source: 'Data: <code>experiments/coding/selected_patch_evidence.csv</code>, <code>experiments/citation-support/observed.csv</code>, <code>experiments/media-judgment/observed.json</code>',
  };
}
