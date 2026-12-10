import path from 'node:path';
import { readCSV, hgroup } from '../build/lib/chart.mjs';

// Requests and jobs per cell of the recovery experiment, read from the committed output.
export default function ({ repo }) {
  const data = readCSV(path.join(repo, 'experiments/recovery/observed.csv'));
  const exitName = {
    'before-commit': 'Exit before submit',
    'after-commit': 'Exit after queue commit',
    'after-checkpoint': 'Exit after checkpoint',
  };
  const rows = [];
  for (const exit of ['before-commit', 'after-commit', 'after-checkpoint']) {
    for (const contract of ['unkeyed', 'keyed']) {
      const r = data.find((x) => x.queue_contract === contract && x.first_exit === exit);
      if (!r) throw new Error(`missing cell ${contract}/${exit}`);
      rows.push({ label: `${exitName[exit]}, ${contract}`, values: [Number(r.committed_requests), Number(r.queue_jobs)] });
    }
  }
  const out = hgroup({
    rows,
    series: [
      { name: 'Committed requests', cls: 's-muted' },
      { name: 'Jobs in the queue', cls: 's1' },
    ],
    max: 3,
    axisTitle: 'Count after both workers have run',
    labelWidth: 236,
  });
  return { ...out, source: 'Data: <code>experiments/recovery/observed.csv</code>' };
}
