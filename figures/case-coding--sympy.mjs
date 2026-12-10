import path from 'node:path';
import { readCSV, cellGrid, dataTable } from '../build/lib/chart.mjs';

// The 15 changed SymPy tasks from experiments/selection-outcomes, four arms each.
// Left block: the task's named issue tests (FAIL_TO_PASS), issue_tests.csv.
// Right block: all designated tests (FAIL_TO_PASS + PASS_TO_PASS, 90 s per arm), preservation.csv.
const ARMS = [
  ['base', 'Base'],
  ['gold', 'Gold'],
  ['regression', 'Regr. only'],
  ['full', 'Full'],
];

export default function ({ repo }) {
  const dir = path.join(repo, 'experiments/selection-outcomes');
  const issue = readCSV(path.join(dir, 'issue_tests.csv'));
  const pres = readCSV(path.join(dir, 'preservation.csv'));
  const get = (rows, inst, arm) => {
    const r = rows.find((x) => x.instance === inst && x.arm === arm);
    if (!r) throw new Error(`missing ${inst} ${arm}`);
    return r;
  };
  const ids = [...new Set(issue.map((r) => r.instance))];
  // order rows by the paired issue-test outcome: gains, then the loss, then failed on both
  const pair = (inst) => `${get(issue, inst, 'regression').outcome}>${get(issue, inst, 'full').outcome}`;
  const groups = [
    ['fail>pass', 'gain'],
    ['pass>fail', 'loss'],
    ['fail>fail', 'both fail'],
  ];
  const ordered = [];
  for (const [key, word] of groups) {
    for (const inst of ids.filter((i) => pair(i) === key)) ordered.push({ inst, word });
  }
  if (ordered.length !== ids.length) throw new Error('unexpected paired outcome');

  const states = {
    pass: { name: 'Pass', cls: 's1', short: 'pass' },
    fail: { name: 'Fail', cls: 's2', short: 'fail', inside: 'c-inside-dark' },
    none: { name: 'No result (timeout or ambiguous test name)', cls: 'empty', inside: 'c-label-2' },
  };
  const cell = (r, inst, colName) => {
    const short = inst.replace('sympy__sympy-', '');
    if (r.outcome === 'pass' || r.outcome === 'fail') {
      const failing = r.failing_tests ? `: ${r.failing_tests.split('|').join(', ')}` : '';
      return { state: r.outcome, tip: `${r.outcome}${failing} | ${short}, ${colName}, ${r.selected_tests} tests` };
    }
    const text = r.outcome === 'unmapped' ? 'unmapped' : 'timeout';
    return { state: 'none', text, tip: `${text}${r.unobserved_tests ? ` (${r.unobserved_tests})` : ''} | ${short}, ${colName}` };
  };

  const cols = [...ARMS.map(([, l]) => ({ label: l })), ...ARMS.map(([, l]) => ({ label: l }))];
  const rows = ordered.map(({ inst, word }) => ({ label: `${inst.replace('sympy__sympy-', '')} (${word})` }));
  const cells = ordered.map(({ inst }) => [
    ...ARMS.map(([a, l]) => cell(get(issue, inst, a), inst, `${l}, issue tests`)),
    ...ARMS.map(([a, l]) => cell(get(pres, inst, a), inst, `${l}, all designated tests`)),
  ]);

  const width = 680;
  const labelWidth = 128;
  const out = cellGrid({ rows, cols, cells, states, width, labelWidth, colHeaderH: 64, cellH: 30 });

  // group headers over the two blocks of four columns
  const cw = (width - labelWidth) / cols.length;
  const x0 = labelWidth;
  const headers = [
    ['Issue tests (23 named tests)', x0, x0 + 4 * cw],
    ['All designated tests, 90 s per arm', x0 + 4 * cw, x0 + 8 * cw],
  ];
  let extra = '';
  for (const [label, a, b] of headers) {
    extra += `<text class="c-label" x="${(a + b) / 2}" y="22" text-anchor="middle" style="font-weight:600">${label}</text>`;
    extra += `<line class="c-base" x1="${a + 6}" x2="${b - 6}" y1="31" y2="31"/>`;
  }
  const svg = out.svg.replace('</svg>', `${extra}</svg>`);

  return {
    svg,
    table: dataTable(
      ['Task (issue-test outcome)', ...ARMS.map(([, l]) => `Issue tests: ${l}`), ...ARMS.map(([, l]) => `All tests: ${l}`)],
      ordered.map(({ inst, word }, i) => [rows[i].label, ...cells[i].map((c) => c.text ?? c.state)]),
    ),
    source: 'Data: <code>experiments/selection-outcomes/issue_tests.csv</code> (first four columns of the table) and <code>preservation.csv</code> (last four).',
  };
}
