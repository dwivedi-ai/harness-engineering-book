import { Diagram } from '../build/lib/diagram.mjs';

// Managed Agents: session, harness and environment as separate parts (builder account).
// Source: 03-case-studies/execution.md §3, steps 1-5.
export default function () {
  const d = new Diagram(900, 320);
  // session log with event ticks
  d.box('log', { x: 0, y: 30, w: 190, h: 150, text: '', kind: 'green' });
  d.text(16, 56, 'Session log', { kind: 'd-title' });
  d.text(16, 74, 'append-only events', { kind: 'd-small' });
  for (let i = 0; i < 6; i++) d.raw(`<rect class="d-box" x="16" y="${88 + i * 13}" width="${150 - (i % 3) * 22}" height="8" rx="2"/>`, 'label');

  d.box('harness', { x: 300, y: 30, w: 200, h: 70, text: 'Harness', sub: 'replaceable process', bold: true, kind: 'strong' });
  d.box('model', { x: 300, y: 170, w: 200, h: 60, text: 'Model', sub: 'sees a selected range of the log', kind: 'accent', bold: true, subSize: 11.5 });

  d.box('env', { x: 610, y: 14, w: 180, h: 60, text: 'Execution environment', sub: 'container, called as a tool', kind: 'muted', size: 13, subSize: 11.5 });
  d.box('env2', { x: 630, y: 106, w: 160, h: 44, text: 'Re-provisioned', sub: 'from a recipe', kind: 'ghost', size: 12.5, subSize: 11 });
  d.box('proxy', { x: 610, y: 170, w: 150, h: 60, text: 'Proxy', sub: 'credential vault', size: 13, subSize: 11.5 });
  d.box('tools', { x: 790, y: 170, w: 110, h: 60, text: 'Custom tools', kind: 'muted', size: 13 });

  d.arrow([300, 50], [190, 50], { label: 'append events', labelDy: -7 });
  d.arrow([190, 84], [300, 84], { label: 'read a range', labelDy: 17 });
  d.arrow('harness.bottom:0.35', 'model.top:0.35', { label: 'input', labelDx: -22, labelDy: 4 });
  d.arrow('model.top:0.65', 'harness.bottom:0.65', { label: 'proposal', labelDx: 32, labelDy: 4 });
  d.arrow('harness.right:0.3', 'env.left', { label: 'tool call', labelPos: 0.5 });
  d.arrow('harness.right:0.8', 'proxy.left', { via: [[556, 86], [556, 200]] });
  d.text(546, 150, 'custom', { kind: 'd-label', anchor: 'end' });
  d.text(546, 166, 'tool call', { kind: 'd-label', anchor: 'end' });
  d.arrow('env.bottom:0.6', 'env2.top:0.6', { kind: 'dashed light', label: 'if lost', labelDx: 30, labelDy: 4 });
  d.arrow('proxy.right', 'tools.left');

  // failure notes
  d.text(300, 266, 'Harness dies:', { kind: 'd-small', weight: 640 });
  d.text(300, 283, 'a replacement reopens the session.', { kind: 'd-small' });
  d.text(610, 266, 'Environment lost:', { kind: 'd-small', weight: 640 });
  d.text(610, 283, 'rebuilt from the recipe, but bytes written', { kind: 'd-small' });
  d.text(610, 300, 'only inside the old container are gone.', { kind: 'd-small' });
  d.text(0, 266, 'Durable record:', { kind: 'd-small', weight: 640 });
  d.text(0, 283, 'evidence of the conversation,', { kind: 'd-small' });
  d.text(0, 300, 'not of external effects.', { kind: 'd-small' });
  return d.render('Managed Agents: a durable session log, a replaceable harness, a model that sees part of the log, environments rebuilt from a recipe, and custom tools reached through a credential proxy.');
}
