import { Diagram } from '../build/lib/diagram.mjs';

// The two requests the closed-workers probe (experiments/closed-workers/fixture.py) sent to
// agy 1.5.17 started as `agy acp --stdio`, and what came back (agy.json).
export default function () {
  const d = new Diagram(680, 392);
  const P = 150, A = 530; // lifeline x positions
  d.box('probe', { x: P - 120, y: 0, w: 240, h: 54, text: 'Probe client', sub: 'fixture.py, no credentials', kind: 'warm', bold: true });
  d.box('agy', { x: A - 120, y: 0, w: 240, h: 54, text: 'agy 1.5.17', sub: 'started as acp --stdio', kind: 'accent', bold: true });
  d.line([[P, 54], [P, 276]], { kind: 'dashed' });
  d.line([[A, 54], [A, 276]], { kind: 'dashed' });
  d.text(340, 76, 'one JSON-RPC message per line on stdin and stdout', { kind: 'd-tiny', anchor: 'middle' });

  d.arrow([P, 108], [A, 108], { label: 'initialize (id 1): protocol version 1, no client capabilities', kind: 'accent' });
  d.arrow([A, 150], [P, 150], { label: 'result (id 1): version 1, capabilities, agent info', kind: 'accent' });
  d.text(340, 170, 'four authentication methods listed', { kind: 'd-small', anchor: 'middle' });
  d.arrow([P, 212], [A, 212], { label: 'session/new (id 2): cwd /work, no MCP servers', kind: 'accent' });
  d.arrow([A, 254], [P, 254], { label: 'error (id 2): -32000 Authentication required', kind: 'red' });

  d.box('stop', {
    x: 60, y: 290, w: 560, h: 62, kind: 'ghost', size: 13, subSize: 12,
    text: 'Not reached in this run',
    sub: 'sign-in, a prompt turn, streamed updates, a permission request, any effect',
  });
  d.text(340, 378, 'the probe then terminated the process', { kind: 'd-tiny', anchor: 'middle' });
  return d.render('Sequence between the probe client and agy 1.5.17: initialize with protocol version 1 and no client capabilities; the agent answers with version 1, its capabilities, agent information and four authentication methods; session/new with the /work directory and no MCP servers; the agent answers with error -32000, Authentication required. Sign-in, prompt turns, streamed updates, permission requests and effects were not reached.');
}
