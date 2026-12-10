import { Diagram } from '../build/lib/diagram.mjs';

// Three ways to connect a host to Codex (codex.md, "Three contracts for the same work";
// experiments/codex-protocol/README.md, Setup).
export default function () {
  const d = new Diagram(900, 336);
  const H = 62;
  const rows = [40, 146, 252];

  d.region({ x: 446, y: 8, w: 254, h: 322, label: 'Codex 0.175.0', kind: '' });

  // hosts
  d.box('h1', { x: 0, y: rows[0], w: 166, h: H, text: 'Batch job runner', sub: 'launches each job', kind: 'warm' });
  d.box('h2', { x: 0, y: rows[1], w: 166, h: H, text: 'Product backend', sub: 'answers callbacks', kind: 'warm' });
  d.box('h3', { x: 0, y: rows[2], w: 166, h: H, text: 'Editor', sub: 'ACP client', kind: 'warm' });

  // codex side
  d.box('exec', { x: 462, y: rows[0], w: 222, h: H, text: 'codex exec --json', sub: 'one process per job' });
  d.box('app1', { x: 462, y: rows[1], w: 222, h: H, text: 'codex app-server', sub: 'threads, turns, callbacks' });
  d.box('app2', { x: 462, y: rows[2], w: 222, h: H, text: 'codex app-server', sub: 'child of the adapter' });
  d.box('acp', { x: 226, y: rows[2], w: 146, h: H, text: 'ACP adapter', sub: 'codex-acp 2.13.0' });

  d.box('model', { x: 752, y: 120, w: 148, h: 112, text: 'Model endpoint', sub: ['/v1/responses', 'scripted fixture', 'on loopback'], kind: 'accent' });

  // row 1: launch and events
  d.arrow('h1.right:0.32', 'exec.left:0.32', { label: 'argv: cwd, policy, schema', labelDy: -7 });
  d.arrow('exec.left:0.72', 'h1.right:0.72', { label: 'JSONL events, exit status', labelDy: 17 });

  // row 2: two-way RPC
  d.arrow('h2.right:0.32', 'app1.left:0.32', { label: 'requests and replies', labelDy: -7 });
  d.arrow('app1.left:0.72', 'h2.right:0.72', { label: 'server requests, notifications', labelDy: 17 });

  // row 3: ACP then App Server protocol
  d.arrow('h3.right:0.32', 'acp.left:0.32', { label: 'ACP v1', labelDy: -7 });
  d.arrow('acp.left:0.72', 'h3.right:0.72', {});
  d.arrow('acp.right:0.32', 'app2.left:0.32', { label: 'App Server', labelDy: -7 });
  d.arrow('app2.left:0.72', 'acp.right:0.72', {});

  // all three call the model
  d.arrow('exec.right', 'model.left:0.2', { route: 'hvh', kind: 'light' });
  d.arrow('app1.right', 'model.left:0.5', { kind: 'light' });
  d.arrow('app2.right', 'model.left:0.8', { route: 'hvh', kind: 'light' });

  return d.render('A batch runner launches codex exec; a product backend holds a two-way App Server connection; an editor talks ACP to an adapter that runs App Server as a child process. All three Codex processes call the model endpoint.');
}
