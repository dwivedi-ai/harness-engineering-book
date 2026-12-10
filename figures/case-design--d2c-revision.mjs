import { dumbbell, fmt } from '../build/lib/chart.mjs';

// Design2Code block-match scores, text augmentation -> self-revision.
// No committed data file exists; values are from 03-case-studies/design.md lines 124-129
// (Si et al., NAACL 2025, Tables 1 and 3, as reported by the study).
export default function () {
  const rows = [
    { label: 'GPT-4o, 484 reference pages', a: 92.4, b: 92.7 },
    { label: 'GPT-4o, 80 hard pages', a: 67.7, b: 72.1 },
    { label: 'Claude 3.5 Sonnet, 80 hard pages', a: 75.1, b: 71.9 },
  ];
  const out = dumbbell({
    rows,
    aName: 'Text augmentation',
    bName: 'Self-revision',
    min: 40,
    max: 100,
    format: (v) => (Number.isInteger(v) ? String(v) : fmt(v, 1)),
    axisTitle: 'Block-match score',
    rowH: 40,
    labels: 'both',
  });
  return {
    ...out,
    source: 'Data: Si et al., Design2Code (NAACL 2025), Tables 1 and 3, as reported in <code>03-case-studies/design.md</code>. GPT-4o direct generation, not shown: 93.0 (484 pages), 56.6 (80 hard pages).',
  };
}
