import path from 'node:path';
import { readJSON } from '../build/lib/chart.mjs';
import { Diagram } from '../build/lib/diagram.mjs';

// How far each credential-free ACP run got up a ladder of readiness evidence.
// The two markers are placed from the committed results
// experiments/closed-workers/agy.json and adapter.json.
export default function ({ repo }) {
  const dir = path.join(repo, 'experiments/closed-workers');
  const agy = readJSON(path.join(dir, 'agy.json'));
  const ada = readJSON(path.join(dir, 'adapter.json'));
  // highest step reached: 1 = handshake, 2 = session opened
  const reached = (w) => (w.new_session === 'session_id_returned' ? 2 : w.protocol === 1 ? 1 : 0);
  const ra = reached(agy), rc = reached(ada);

  const d = new Diagram(680, 310);
  const steps = [
    ['Process', 'starts'],
    ['Handshake:', 'capabilities'],
    ['Session', 'opened'],
    ['Signed in; a', 'turn completes'],
    ['Permission', 'requests routed'],
    ['Requested', 'effect verified'],
  ];
  const W = 106, H = 58, X = (i) => i * 114, Y = (i) => 200 - i * 38;
  steps.forEach((t, i) => {
    const kind = i <= Math.min(ra, rc) ? 'green' : i <= Math.max(ra, rc) ? '' : 'ghost';
    d.box(`s${i}`, { x: X(i), y: Y(i), w: W, h: H, text: t, size: 12, kind });
  });
  for (let i = 0; i < steps.length - 1; i++) {
    d.arrow(`s${i}.right:0.5`, `s${i + 1}.bottom:0.5`, { route: 'hv', kind: 'light' });
  }
  d.text(X(3) + 6, Y(5) + 14, 'not exercised in either ACP run', { kind: 'd-tiny' });

  // markers at the highest step each run reached
  d.badge(X(ra) + 2, Y(ra) + 2, 'A');
  d.badge(X(rc) + 2, Y(rc) + 2, 'C');

  // legend in the empty lower right
  d.badge(340, 214, 'A');
  d.text(358, 218, [
    `Antigravity ${agy.agent.version}, native ACP: the next`,
    `request, session/new, returned ${agy.new_session}`,
    `"${agy.error_message}"`,
  ], { kind: 'd-small', lineGap: 16 });
  d.badge(340, 278, 'C');
  d.text(358, 282, [
    `Claude Code via adapter ${ada.agent.version}: a session ID`,
    'with no credentials; no prompt was sent',
  ], { kind: 'd-small', lineGap: 16 });
  return d.render(`A staircase of six readiness steps: process starts, handshake with capabilities, session opened, signed in and a turn completes, permission requests routed, requested effect verified. Antigravity ${agy.agent.version} reached the handshake; its session/new returned ${agy.new_session}, ${agy.error_message}. Claude Code behind adapter ${ada.agent.version} reached an open session with no credentials; no prompt was sent. The top three steps were not exercised in either ACP run.`);
}
