import { Diagram } from '../build/lib/diagram.mjs';

// One turn in Codex CLI 0.91.0 (03-case-studies/coding.md, "One turn in Codex CLI").
export default function () {
  const d = new Diagram(900, 408);

  d.box('user', { x: 0, y: 40, w: 110, h: 70, text: 'User', sub: ['messages,', 'interruptions'], kind: 'warm', bold: true });
  d.box('prep', { x: 150, y: 34, w: 220, h: 82, text: 'Prepare inference', sub: ['drain pending input, copy history,', 'derive the view, build tool specs'], bold: true });
  d.box('model', { x: 426, y: 40, w: 140, h: 70, text: 'Model', sub: ['streams text and', 'tool requests'], kind: 'accent', bold: true });
  d.box('disp', { x: 620, y: 34, w: 280, h: 82, text: 'Dispatch completed items', sub: ['results in request order; shared lock for', 'parallel-safe tools, exclusive for others'], bold: true });

  d.box('med', { x: 620, y: 184, w: 280, h: 82, text: 'Mediate effects', sub: ['approval, initial sandbox, denial policy;', 'MCP tools: enforced by their servers'], bold: true });
  d.box('cont', { x: 346, y: 184, w: 234, h: 82, text: 'Continue or yield', sub: ['process IDs and partial output;', 'more inference, or end the turn'], bold: true });
  d.box('comp', { x: 60, y: 184, w: 246, h: 82, text: 'Compact (when needed)', sub: ['replace history, keep undo snapshots,', 'persist a compacted rollout item'], kind: 'ghost', bold: true });

  d.box('result', { x: 346, y: 326, w: 234, h: 70, text: 'Turn result', sub: ['for the user; acceptance', 'criteria come from outside'], kind: 'warm', bold: true });
  d.box('world', { x: 620, y: 326, w: 280, h: 70, text: 'Working tree, processes', sub: ['and MCP servers, each with', 'its own trust domain'], kind: 'muted', bold: true });

  d.arrow('user.right', 'prep.left', { label: 'input' });
  d.arrow('prep.right', 'model.left', { label: 'request' });
  d.arrow('model.right', 'disp.left', { label: 'items' });
  d.arrow('disp.bottom', 'med.top');
  d.arrow('med.left', 'cont.right');
  d.arrow('cont.left', 'comp.right');
  d.arrow([252, 184], [252, 116], { label: 'next inference', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  d.arrow('cont.bottom', 'result.top', { label: 'turn ends', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  d.arrow('med.bottom', 'world.top', { label: 'permitted effects', labelAnchor: 'start', labelDx: 8, labelDy: 4 });

  // step numbers as in the text
  d.badge(162, 34, '1');
  d.badge(632, 34, '2');
  d.badge(632, 184, '3');
  d.badge(358, 184, '4');
  d.badge(72, 184, '5');

  return d.render('One Codex CLI turn: user input, prepare inference, model, dispatch tool calls, mediate effects, continue or yield, optional compaction, then another inference or a turn result for the user.');
}
