import path from 'node:path';
import { readJSON, cellGrid } from '../build/lib/chart.mjs';

// Which properties held in each of the five serving-boundary requests. Every cell is computed
// from the committed result experiments/serving-boundary/observed.json (produced by probe.py),
// using the schema in probe.py: color must be "blue" or "red", and the user asked for magenta.
export default function ({ repo }) {
  const obs = readJSON(path.join(repo, 'experiments/serving-boundary/observed.json'));
  const ENUM = ['blue', 'red'];
  const ASKED = 'magenta';

  const cases = [
    ['tool_envelope', '1. Chat with the tool'],
    ['same_rendered_text_raw', '2. Raw generation, same prompt'],
    ['plain_text_without_tools', '3. Chat, no tools, no schema'],
    ['schema_constrained_text', '4. Chat, schema as output format'],
    ['same_schema_one_token_budget', '5. Same schema, one-token budget'],
  ];

  const states = {
    yes: { name: 'Yes', cls: 's1' },
    no: { name: 'No', cls: 's2' },
    na: { name: 'No color value to check', cls: 'empty', inside: 'c-label-2' },
  };

  // The color the response carries: from the parsed tool call, or from JSON text if it parses.
  const read = (c) => {
    if (c.tool_calls.length) return { json: true, color: c.tool_calls[0].arguments.color, where: 'tool_calls' };
    try {
      const v = JSON.parse(c.content);
      return { json: true, color: v.color ?? v.parameters?.color, where: 'content' };
    } catch {
      return { json: false, color: undefined };
    }
  };

  const yn = (ok, tip, text) => ({ state: ok ? 'yes' : 'no', text: text ?? (ok ? 'yes' : 'no'), tip });
  const rows = [];
  const cells = [];
  for (const [key, label] of cases) {
    const c = obs.cases[key];
    const r = read(c);
    rows.push({ label });
    cells.push([
      yn(c.tool_calls.length > 0, `tool_calls has ${c.tool_calls.length} entries`),
      yn(r.json, r.json ? `complete JSON in ${r.where}` : 'content does not parse as JSON'),
      r.color === undefined ? { state: 'na', text: 'n/a' } : yn(ENUM.includes(r.color), `color = ${r.color}`, r.color),
      r.color === undefined ? { state: 'na', text: 'n/a' } : yn(r.color === ASKED, `color = ${r.color}; requested ${ASKED}`),
      yn(c.done_reason === 'stop', `done_reason = ${c.done_reason}`, c.done_reason),
    ]);
  }

  const cols = [
    { label: ['Structured', 'tool call'] },
    { label: ['Complete', 'JSON'] },
    { label: ['Color in', 'the enum'] },
    { label: ['Color is the', 'one requested'] },
    { label: ['Normal', 'stop'] },
  ];
  const out = cellGrid({ rows, cols, cells, states, width: 760, labelWidth: 250, cellH: 32, colHeaderH: 44 });
  return { ...out, source: 'Data: <code>experiments/serving-boundary/observed.json</code>; enum and requested color from <code>experiments/serving-boundary/probe.py</code>' };
}
