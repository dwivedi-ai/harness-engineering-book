import { Diagram } from '../build/lib/diagram.mjs';

// Where authorization sits, from 02-building-harnesses/06-authority-and-safety.md
// ("Where authorization belongs" and "A concrete starting point").
export default function () {
  const d = new Diagram(900, 330);

  // inputs to the check
  d.box('actor', { x: 300, y: 8, w: 100, h: 50, text: 'Actor', sub: 'who asked', kind: 'warm', size: 13 });
  d.box('target', { x: 410, y: 8, w: 100, h: 50, text: 'Target', sub: 'and its version', kind: 'warm', size: 13 });
  d.box('grant', { x: 520, y: 8, w: 100, h: 50, text: 'Grant', sub: 'as recorded', kind: 'warm', size: 13 });

  // main path
  d.box('model', { x: 0, y: 112, w: 110, h: 64, text: 'Model', sub: 'proposes a call', kind: 'accent', bold: true });
  d.box('schema', { x: 140, y: 104, w: 130, h: 80, text: 'Schema check', sub: ['is the call', 'well formed?'], bold: true });
  d.box('auth', { x: 300, y: 96, w: 320, h: 96, text: 'Authorization at dispatch', sub: ['may this actor cause this effect', 'on this object, at this version, now?'], kind: 'green', bold: true });
  d.box('exec', { x: 660, y: 112, w: 110, h: 64, text: 'Executor', sub: 'performs it' });
  d.box('effect', { x: 800, y: 112, w: 100, h: 64, text: 'Effect', sub: 'and receipt' });

  d.arrow('model.right', 'schema.left');
  d.arrow('schema.right', 'auth.left');
  d.arrow('auth.right', 'exec.left', { label: 'allow' });
  d.arrow('exec.right', 'effect.left');
  d.arrow('actor.bottom', 'auth.top:0.156');
  d.arrow('target.bottom', 'auth.top:0.5');
  d.arrow('grant.bottom', 'auth.top:0.844');

  // denial path
  d.box('deny', { x: 660, y: 236, w: 240, h: 66, text: 'Denied: stop', sub: ['another model step cannot change this;', 'only a new grant can'], kind: 'red', bold: true });
  d.arrow('auth.bottom:0.9', 'deny.left', { route: 'vh', label: 'deny', labelPos: 0.3, labelDx: 24 });

  // not inputs
  d.region({ x: 0, y: 222, w: 568, h: 98, label: 'Evidence and intent, not grants', kind: 'muted' });
  const items = [
    ['Prompt rule', '"never publish"'],
    ['Chat history', 'a conflicting request'],
    ['Tool receipt', 'work happened'],
    ['Model message', '"done, ready"'],
  ];
  items.forEach(([t, s], i) => {
    d.box(`n${i}`, { x: 12 + i * 138, y: 252, w: 128, h: 54, text: t, sub: s, kind: 'muted', size: 13 });
  });

  return d.render('Authorization at the operation boundary: the model proposes a call, a schema check confirms its shape, and an authorization check using the actor, the target and its version, and the current grant decides whether it runs. Prompt rules, chat history, tool receipts and the model saying it is done are not inputs to that check. A denied call stops; only a new grant changes the answer.');
}
