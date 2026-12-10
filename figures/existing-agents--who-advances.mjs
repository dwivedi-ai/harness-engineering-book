import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(900, 372);

  // ---- left: direct API loop
  d.region({ x: 0, y: 0, w: 410, h: 372, label: 'Direct API loop' });
  d.box('m1', { x: 115, y: 40, w: 180, h: 54, text: 'Model API', sub: 'proposes a tool call', kind: 'accent', bold: true });
  d.box('a1', { x: 105, y: 168, w: 200, h: 60, text: 'Application', sub: 'runs the loop, decides', bold: true });
  d.box('t1', { x: 115, y: 296, w: 180, h: 54, text: 'Tool handlers', sub: 'owned by the application', kind: 'muted', bold: true });
  d.arrow([165, 168], [165, 94], { label: ['messages,', 'tool schemas'], labelAnchor: 'end', labelDx: -10, labelDy: 4 });
  d.arrow([245, 94], [245, 168], { label: ['tool call', '+ call ID'], labelAnchor: 'start', labelDx: 10, labelDy: 4 });
  d.arrow([165, 228], [165, 296], { label: 'run it', labelAnchor: 'end', labelDx: -10, labelDy: 4 });
  d.arrow([245, 296], [245, 228], { label: ['result,', 'receipt'], labelAnchor: 'start', labelDx: 10, labelDy: 4 });

  // ---- right: embedded worker
  d.region({ x: 440, y: 0, w: 460, h: 372, label: 'Embedded worker' });
  d.box('a2', { x: 560, y: 40, w: 220, h: 60, text: 'Application', sub: 'sees only what crosses', bold: true });
  d.region({ x: 456, y: 168, w: 434, h: 188, kind: 'outline', label: 'Worker process: its own loop', labelPos: 'bottom-left' });
  d.box('m2', { x: 470, y: 204, w: 112, h: 60, text: 'Model API', sub: 'proposes', kind: 'accent', bold: true });
  d.box('l2', { x: 620, y: 204, w: 130, h: 60, text: 'Worker loop', sub: 'picks next action', bold: true });
  d.box('c2', { x: 786, y: 204, w: 96, h: 60, text: ['Private', 'checkout'], sub: 'own tools act', kind: 'green', bold: true, size: 13, subSize: 11 });
  d.arrow([620, 222], [582, 222]);
  d.arrow([582, 246], [620, 246]);
  d.arrow([750, 222], [786, 222]);
  d.arrow([786, 246], [750, 246]);
  d.arrow([655, 100], [655, 204], { label: ['task,', 'decisions'], labelAnchor: 'end', labelDx: -10, labelDy: 4, labelPos: 0.3 });
  d.arrow([715, 204], [715, 100], { label: ['events,', 'requests'], labelAnchor: 'start', labelDx: 10, labelDy: 4, labelPos: 0.7 });
  d.text(670, 300, ['File reads, shell commands and model calls', 'stay inside the worker'], { kind: 'd-small', anchor: 'middle' });

  return d.render('Left: the application runs the loop over a model API and its own tool handlers. Right: the application hands a task to a worker that runs its own loop over the model and a private checkout.');
}
