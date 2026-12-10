import { Diagram } from '../build/lib/diagram.mjs';

// A general pattern drawn from 02-building-harnesses/06-authority-and-safety.md
// ("Credentials: give each worker only what it needs"): the Codex sandbox and
// host-run tools, and the Managed Agents vault behind a proxy.
export default function () {
  const d = new Diagram(900, 330);

  d.region({ x: 0, y: 14, w: 264, h: 306, label: 'Sandbox' });
  d.box('worker', { x: 20, y: 112, w: 224, h: 104, text: 'Worker', sub: ['the model and the commands', 'it runs, under the sandbox', 'and approval policy;', 'holds no long-lived key'], kind: 'accent', bold: true });

  d.box('host', { x: 340, y: 24, w: 236, h: 84, text: 'Host-run tool', sub: ['outside the sandbox, so the host', 'checks identity and scope itself'], bold: true });
  d.box('broker', { x: 340, y: 136, w: 236, h: 72, text: 'Broker', sub: ['checks each request, then calls', 'with its own credential'], kind: 'green', bold: true });
  d.box('vault', { x: 340, y: 252, w: 236, h: 62, text: 'Vault', sub: 'long-lived credentials', kind: 'muted', bold: true });

  d.box('svc', { x: 676, y: 96, w: 224, h: 110, text: 'External service', sub: ['acts on calls made with the', 'host\'s or the broker\'s', 'credential'], bold: true });

  d.arrow('worker.right:0.25', 'host.left', { route: 'hvh', label: 'tool call', labelPos: 0.5, labelDx: -32 });
  d.arrow('worker.right:0.577', 'broker.left', { label: 'scoped request', labelDy: -10 });
  d.arrow('vault.top', 'broker.bottom', { label: 'key stays outside', labelDx: 62 });
  d.arrow('host.right', 'svc.left:0.25', { route: 'hvh' });
  d.arrow('broker.right', 'svc.left:0.69');

  return d.render('Credential boundaries. A worker runs inside a sandbox under its sandbox and approval policy and holds no long-lived key. A tool run by the host is outside the sandbox, so the host checks identity and scope itself. A broker outside the sandbox takes scoped requests from the worker and calls the external service with a credential kept in a vault.');
}
