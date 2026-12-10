import path from 'node:path';
import { readJSON, waffle } from '../build/lib/chart.mjs';

// The pairs GPT-4o alone would deliver but the agreement rule sends to review.
// Every consensus selection is also a GPT-4o selection, so the difference of the two
// strict_selection partitions is exactly the extra reviews.
// Data: experiments/media-judgment/observed.json.
export default function ({ repo }) {
  const sel = readJSON(path.join(repo, 'experiments/media-judgment/observed.json')).strict_selection;
  const g = sel.gpt4o, c = sel.consensus;
  const diff = (k) => g[k] - c[k];
  const groups = [
    { name: 'Intercepted: humans voted both bad', count: diff('human_both_bad'), cls: 's4' },
    { name: 'Intercepted: pick opposite the human winner', count: diff('opposed_human_winner'), cls: 's2' },
    { name: 'Delayed: pick matched the human winner', count: diff('matched_human_winner'), cls: 's1' },
    { name: 'Delayed: humans voted tie', count: diff('human_tie'), cls: 's3' },
  ];
  const total = groups.reduce((a, x) => a + x.count, 0);
  if (total !== g.selected - c.selected) throw new Error('media-judgment: extra reviews do not sum to the selection difference');
  const out = waffle({ groups, perRow: 30, cell: 14 });
  return { ...out, source: 'Data: <code>experiments/media-judgment/observed.json</code> (GPT-4o alone minus the agreement rule, per human-vote category)' };
}
