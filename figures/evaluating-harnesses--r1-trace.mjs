// The DeepSeek R1 / SWE-Agent run that scored 0 of 50, stage by stage.
// Numbers are read from experiments/evaluation/r1_trace_summary.json.
import path from 'node:path';
import { readJSON } from '../build/lib/chart.mjs';
import { Diagram } from '../build/lib/diagram.mjs';

export default function ({ repo }) {
  const j = readJSON(path.join(repo, 'experiments/evaluation/r1_trace_summary.json'));
  const [perTask, tasks] = Object.entries(j.provider_calls_per_task_histogram)[0];
  const tools = Object.keys(j.offered_tool_names)[0].split(',').join(', ');
  const fr = j.provider_finish_reasons;

  const d = new Diagram(680, 438);
  const X = 0, W = 330, H = 62, G = 32;
  const y = (i) => i * (H + G);
  d.box('sub', { x: X, y: y(0), w: W, h: H, text: 'Submitted to the evaluator', sub: `${j.submitted} task IDs`, bold: true });
  d.box('calls', { x: X, y: y(1), w: W, h: H, text: 'Provider calls', sub: `${j.provider_calls}: ${perTask} for each of ${tasks} tasks`, bold: true });
  d.box('tc', { x: X, y: y(2), w: W, h: H, text: 'Structured tool calls returned', sub: `${j.provider_responses_with_structured_tool_calls} of ${j.provider_calls} responses`, kind: 'red', bold: true });
  d.box('patch', { x: X, y: y(3), w: W, h: H, text: 'What reached the grader', sub: `${j.empty_patch} empty patches, ${j.grader_error} grader error`, bold: true });
  d.box('grade', { x: X, y: y(4), w: W, h: H, text: 'Graded to completion', sub: `${j.graded_to_completion} tasks, ${j.resolved} resolved`, bold: true });
  ['calls', 'tc', 'patch', 'grade'].forEach((id, i) => d.arrow(`${['sub', 'calls', 'tc', 'patch'][i]}.bottom`, `${id}.top`));

  const AX = 372, AW = 308;
  d.box('offer', { x: AX, y: y(1) + 4, w: AW, h: H - 8, text: 'Tools offered in every request', sub: tools, kind: 'muted', size: 13 });
  d.box('fix', { x: AX, y: y(2) - 11, w: AW, h: H + 22, text: `${j.requests_ending_in_missing_tool_call_correction} correction prompts`, sub: ['requests that ended with the adapter’s', 'correction for a missing tool call;', `finish reasons: ${fr.stop} stop, ${fr.length} length`], kind: 'muted', size: 13 });
  d.box('ids', { x: AX, y: y(3) - 5, w: AW, h: H + 10, text: 'Traced tasks match empty patches', sub: [`all ${j.logged_tasks_with_empty_patch} traced IDs are empty-patch IDs;`, 'the error task has no provider record'], kind: 'muted', size: 13 });
  d.box('dash', { x: AX, y: y(4) + 4, w: AW, h: H - 8, text: 'What the leaderboard shows', sub: `${j.resolved} of ${j.submitted} resolved (0%)`, kind: 'warm', size: 13 });
  d.arrow('calls.right', 'offer.left', { kind: 'light', head: false });
  d.arrow('tc.right', 'fix.left', { kind: 'light', head: false });
  d.arrow('patch.right', 'ids.left', { kind: 'light', head: false });
  d.arrow('grade.right', 'dash.left', { kind: 'light', head: false });
  return d.render(`DeepSeek R1 under SWE-Agent: ${j.submitted} tasks submitted, ${j.provider_calls} provider calls, no structured tool call, ${j.empty_patch} empty patches, none graded.`);
}
