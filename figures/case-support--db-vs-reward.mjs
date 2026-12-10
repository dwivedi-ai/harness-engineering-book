import path from 'node:path';
import { readCSV, readJSON, waffle } from '../build/lib/chart.mjs';

// GPT-4.1, manual policy, default condition: recorded db_check diagnostics (observed.csv)
// confirmed by the evaluator replay (replay.json).
export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/dual-control/observed.csv'));
  const r = rows.find((x) => x.agent.startsWith('gpt-4.1') && x.policy === 'telecom' && x.condition === 'default');
  const rep = readJSON(path.join(repo, 'experiments/dual-control/replay.json'));
  const trials = Number(r.trials);
  const passes = Number(r.passes);
  const sDiff = Number(r.success_db_differs);
  const fMatch = Number(r.failure_db_matches);
  const early = Number(rep.early_termination);
  if (Number(rep.replayed_passes) !== passes) throw new Error('replay and observed.csv disagree on passes');
  const groups = [
    { name: 'Success, database differs from reference', count: sDiff, cls: 's2' },
    { name: 'Success, database matches', count: passes - sDiff, cls: 's1' },
    { name: 'Failure, database matches and assertions pass', count: fMatch, cls: 's3' },
    { name: 'Failure, database differs', count: trials - passes - fMatch - early, cls: 's-muted' },
    { name: 'Ended at a limit, reward 0', count: early, cls: 's4' },
  ];
  const w = waffle({ groups, perRow: 38, cell: 14, gap: 3 });
  return {
    svg: w.svg,
    table: w.table,
    source: 'Data: <code>experiments/dual-control/observed.csv</code> (GPT-4.1, manual policy, default condition) and <code>replay.json</code>.',
  };
}
