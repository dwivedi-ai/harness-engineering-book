import { Diagram } from '../build/lib/diagram.mjs';

// Exposure, resolution and effect, from claude-code.md "Three permission decisions to trace
// separately". The left-hand notes name which scripted turn of the closed-workers experiment
// stopped at each point (experiments/closed-workers/messages.json).
export default function () {
  const d = new Diagram(680, 452);
  const X = 190, W = 290;
  d.box('prop', { x: X, y: 0, w: W, h: 52, text: 'Model proposes an operation', sub: 'a tool call with arguments', kind: 'accent', bold: true });
  d.box('exp', { x: X, y: 84, w: W, h: 56, text: '1. Exposure', sub: 'is the tool in the model-facing list?', bold: true });
  d.box('err', { x: 528, y: 88, w: 152, h: 48, text: 'Tool error', sub: 'tool unavailable', kind: 'red', bold: true });
  d.arrow('prop.bottom', 'exp.top');
  d.arrow('exp.right', 'err.left', { label: 'no' });

  d.region({ x: X - 16, y: 168, w: W + 32, h: 172, label: '2. Resolution' });
  d.box('rules', { x: X, y: 196, w: W, h: 52, text: 'Settings, permission mode, hooks', sub: 'can allow or deny at once', kind: 'muted', bold: true });
  d.box('host', { x: X, y: 274, w: W, h: 52, text: 'Host callback: can_use_tool', sub: 'only for requests that reach it', kind: 'warm', bold: true });
  d.box('deny', { x: 528, y: 276, w: 152, h: 48, text: 'Denied', sub: 'error back to the model', kind: 'red', bold: true });
  d.arrow('exp.bottom', 'rules.top', { label: 'yes', labelAnchor: 'start', labelDx: 8, labelDy: 4, labelPos: 0.25 });
  d.arrow('rules.bottom', 'host.top', { label: 'ask the host', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  d.arrow('host.right', 'deny.left', { label: 'deny' });
  d.arrow('rules.right', 'deny.top', { route: 'hv', label: 'deny', labelPos: 0.3 });

  d.box('eff', { x: X, y: 384, w: W, h: 60, text: '3. Effect', sub: 'what actually changed in the workspace', kind: 'green', bold: true });
  d.arrow('host.bottom', 'eff.top', { label: 'allow', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  d.arrow('rules.left', [X, 400], { via: [[X - 34, 222], [X - 34, 400]], label: '', });
  d.text(X - 42, 350, ['allow', 'without', 'asking'], { kind: 'd-tiny', anchor: 'end', lineGap: 14 });

  // where the three scripted turns went
  d.text(0, 108, ['Write turn:', 'not listed'], { kind: 'd-small' });
  d.text(0, 196, ['Read turn:', 'allowed, no', 'callback'], { kind: 'd-small' });
  d.text(0, 286, ['Bash turn:', 'asked, denied;', 'no file'], { kind: 'd-small' });
  return d.render('Three decisions for any operation: exposure in the tool list, resolution by settings, modes and hooks or by the host callback, and the effect in the workspace.');
}
