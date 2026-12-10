import { hgroup, dataTable } from '../build/lib/chart.mjs';

// Flagged dialogue entries in the released FilmAgent shooting scripts.
// The audit folder (experiments/visual/) has no committed output file, so these
// constants are copied from the Results table of experiments/visual/README.md
// (also in experiments/README.md and 03-case-studies/video.md, which agree).
const ARMS = [
  { name: 'Collaborative (402 dialogue entries)', cls: 's1', scripts: 15, scenes: 45, entries: 404, dialogue: 402, missing: 0, shared: 0, empty: 0 },
  { name: 'Solo staged (373 dialogue entries)', cls: 's2', scripts: 15, scenes: 45, entries: 375, dialogue: 373, missing: 1, shared: 6, empty: 2 },
];
const CHECKS = [
  { label: 'Speaker missing a position', key: 'missing' },
  { label: 'Shared position', key: 'shared' },
  { label: 'Empty actions', key: 'empty' },
];

export default function () {
  const chart = hgroup({
    rows: CHECKS.map((c) => ({ label: c.label, values: ARMS.map((a) => a[c.key]) })),
    series: ARMS.map((a) => ({ name: a.name, cls: a.cls })),
    max: 8,
    axisTitle: 'Flagged dialogue entries',
    barHeight: 16,
  });
  const table = dataTable(
    ['Released arm', 'Scripts', 'Scenes', 'All entries', 'Dialogue entries', 'Speaker missing a position', 'Shared position', 'Empty actions'],
    ARMS.map((a) => [a.name.replace(/ \(.*/, ''), a.scripts, a.scenes, a.entries, a.dialogue, a.missing, a.shared, a.empty]),
    { numeric: [1, 2, 3, 4, 5, 6, 7] },
  );
  return { svg: chart.svg, table, source: 'Data: Results table in <code>experiments/visual/README.md</code> (no committed output file; reproduce with <code>film_script_audit.py</code>)' };
}
