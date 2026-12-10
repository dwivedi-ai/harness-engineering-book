// What a schema check covers, what a through-stack fixture covers, and where the HAL
// DeepSeek R1 run broke. Numbers are read from experiments/evaluation/r1_trace_summary.json.
import path from 'node:path';
import { readJSON } from '../build/lib/chart.mjs';
import { Diagram } from '../build/lib/diagram.mjs';

export default function ({ repo }) {
  const j = readJSON(path.join(repo, 'experiments/evaluation/r1_trace_summary.json'));

  const d = new Diagram(900, 300);
  const W = 128, G = 26, H = 64;
  const x = (i) => i * (W + G);
  const layers = [
    ['client', 'Client', ['sends the request', 'and tool list'], ''],
    ['prov', 'Provider', 'serving route', ''],
    ['model', 'Model', 'writes a response', 'accent'],
    ['adapt', 'Adapter', 'finds the tool call', ''],
    ['disp', 'Dispatcher', 'runs the tool', ''],
    ['effect', 'Repository', 'a file changes', ''],
  ];
  layers.forEach(([id, t, s, k], i) => d.box(id, { x: x(i), y: 0, w: W, h: H, text: t, sub: s, kind: k, size: 13.5 }));
  for (let i = 0; i < layers.length - 1; i++) {
    const red = layers[i][0] === 'model';
    d.arrow(`${layers[i][0]}.right`, `${layers[i + 1][0]}.left`, { kind: red ? 'red' : '' });
  }

  // where the R1 run broke
  const gx = x(3) - G / 2;
  d.line([[gx, H / 2 + 8], [gx, 104]], { kind: 'dashed' });
  d.box('r1', { x: gx - 200, y: 104, w: 400, h: 64, kind: 'red', size: 13,
    text: 'HAL run, DeepSeek R1 under SWE-Agent',
    sub: [`${j.provider_responses_with_structured_tool_calls} structured tool calls in ${j.provider_calls} responses; ${j.requests_ending_in_missing_tool_call_correction} corrections;`,
      `${j.empty_patch} empty patches, ${j.graded_to_completion} graded to completion`] });

  // coverage brackets
  const bracket = (x0, x1, y, kind) => d.line([[x0, y - 8], [x0, y], [x1, y], [x1, y - 8]], { kind });
  const by1 = 202, by2 = 258;
  bracket(x(3), x(5) + W, by1, 'dashed');
  d.text(x(3), by1 + 22, 'A schema check or a replayed tool call covers only this part', { kind: 'd-small' });
  bracket(x(0), x(5) + W, by2, 'strong');
  d.text(x(0), by2 + 22, 'A through-stack fixture: one real request through every layer, then check that the file changed', { kind: 'd-small' });

  return d.render(`Six layers from client to repository. In the HAL DeepSeek R1 run, no structured tool call reached the adapter: ${j.provider_responses_with_structured_tool_calls} structured tool calls in ${j.provider_calls} responses. A schema check covers only the last three layers; a through-stack fixture covers all six.`);
}
