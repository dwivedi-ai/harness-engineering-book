import path from 'node:path';
import { readJSON, cellGrid } from '../build/lib/chart.mjs';

// Observed outcomes of the three scripted turns, read from the committed result
// experiments/closed-workers/messages.json (produced by messages_fixture.py).
export default function ({ repo }) {
  const r = readJSON(path.join(repo, 'experiments/closed-workers/messages.json'));
  const cases = r.scripted_calls; // ["Read", "Write", "Bash"]
  const letter = { Read: 'A', Write: 'B', Bash: 'C' };
  const states = {
    yes: { name: 'Happened', cls: 's1' },
    err: { name: 'Tool error returned', cls: 's2', inside: 'c-inside' },
    na: { name: 'Not applicable', cls: 's-muted', inside: 'c-label' },
    no: { name: 'Did not happen', cls: 'empty', inside: 'c-label-2' },
  };
  const rows = cases.map((c) => ({ label: `${c} (proposal ${letter[c]})` }));
  const cells = cases.map((c, i) => {
    const listed = (r.advertised_tools[c] || []).includes(c);
    const asked = r.permission_decisions.filter((p) => p.tool === c);
    const seen = r.result_seen_by_provider[c];
    const res = r.cli_results[i];
    let seenCell;
    if (seen === true) seenCell = { state: 'yes', text: 'file marker' };
    else if (seen && seen.tool_error && seen.host_denial_visible) seenCell = { state: 'err', text: 'host denial' };
    else if (seen && seen.tool_error) seenCell = { state: 'err', text: 'no such tool' };
    else seenCell = { state: 'no', text: 'nothing' };
    return [
      listed ? { state: 'yes', text: 'listed' } : { state: 'no', text: 'empty list' },
      asked.length ? { state: 'yes', text: `asked; ${asked[0].decision}` } : { state: 'no', text: 'none' },
      seenCell,
      c === 'Read' ? { state: 'na', text: 'n/a' } : r.created_file ? { state: 'yes', text: 'created' } : { state: 'no', text: 'no file' },
      res[1] === 'success' && res[2] === false ? { state: 'yes', text: 'success' } : { state: 'err', text: String(res[1]) },
    ];
  });
  const cols = [
    { label: ['Tool in the', 'transmitted list'] },
    { label: ['Host permission', 'callback'] },
    { label: ['Next model request', 'carried'] },
    { label: ['proposed.txt', 'created'] },
    { label: ['Terminal', 'result'] },
  ];
  const out = cellGrid({ rows, cols, cells, states, cellH: 38, colHeaderH: 44 });
  return { ...out, source: 'Data: <code>experiments/closed-workers/messages.json</code>' };
}
