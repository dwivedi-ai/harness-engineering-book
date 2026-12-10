import path from 'node:path';
import { readCSV, cellGrid, dataTable } from '../build/lib/chart.mjs';

// What each sampling policy caught, per fixture.
// Data: experiments/temporal/observed.csv (one row per fixture).
export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/temporal/observed.csv'));
  const by = Object.fromEntries(rows.map((r) => [r.fixture, r]));
  const fixtures = [
    { key: 'clean', label: ['Clean clip', '(control)'] },
    { key: 'at-cut', label: ['Dropout around', 'the cut'] },
    { key: 'mid-shot', label: ['Dropout inside', 'the shot'] },
  ];
  const states = {
    caught: { name: 'Caught', cls: 's1', inside: 'c-inside' },
    phase: { name: 'Caught only in some phases', cls: 's2', inside: 'c-inside-dark' },
    missed: { name: 'Missed', cls: 's-muted', inside: 'c-label' },
    clean: { name: 'No false alarm', cls: 'empty', inside: 'c-label-2' },
  };
  const hitCell = (fx, col) => {
    const n = Number(by[fx][col]);
    if (fx === 'clean') return { state: 'clean', text: n === 0 ? 'no alarm' : `${n} alarms` };
    return { state: n > 0 ? 'caught' : 'missed', text: `${n} ${n === 1 ? 'hit' : 'hits'}` };
  };
  const phaseCell = (fx) => {
    const n = Number(by[fx].one_per_second_phases_detecting), of = Number(by[fx].possible_phases);
    if (fx === 'clean') return { state: 'clean', text: n === 0 ? 'no alarm' : `${n} of ${of}` };
    return { state: n === of ? 'caught' : n > 0 ? 'phase' : 'missed', text: `${n} of ${of} phases` };
  };
  const policies = [
    { label: 'Six broadly spaced samples', cell: (fx) => hitCell(fx, 'sampled_even_hits') },
    { label: 'Six cut-focused samples', cell: (fx) => hitCell(fx, 'sampled_cut_hits') },
    { label: 'One per second, any phase', cell: phaseCell },
  ];
  const chart = cellGrid({
    rows: policies.map((p) => ({ label: p.label })),
    cols: fixtures.map((f) => ({ label: f.label })),
    cells: policies.map((p) => fixtures.map((f) => p.cell(f.key))),
    states,
    cellH: 40,
  });
  const table = dataTable(
    ['Fixture', 'Missing frames (full decode)', 'Hits, six broad samples', 'Hits, six cut-focused samples', 'One-per-second phases that catch it'],
    rows.map((r) => [r.fixture, r.missing_frames, r.sampled_even_hits, r.sampled_cut_hits, `${r.one_per_second_phases_detecting} of ${r.possible_phases}`]),
    { numeric: [1, 2, 3] },
  );
  return { svg: chart.svg, table, source: 'Data: <code>experiments/temporal/observed.csv</code>' };
}
