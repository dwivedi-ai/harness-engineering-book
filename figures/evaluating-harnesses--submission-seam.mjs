// HAL Generalist's SWE-bench Mini adapter (October 2025 source): the agent edits files,
// but the patch that is graded is extracted from its final response text.
import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(680, 320);
  d.box('agent', { x: 0, y: 130, w: 130, h: 64, text: 'HAL Generalist', sub: 'agent', kind: 'accent', bold: true });

  d.box('tree', { x: 200, y: 20, w: 210, h: 60, text: 'Edited working tree', sub: 'files the agent changed', kind: 'muted' });
  d.box('resp', { x: 200, y: 140, w: 210, h: 60, text: 'Final response text', sub: 'the adapter asks for the patch here' });
  d.box('extract', { x: 456, y: 134, w: 224, h: 72, text: 'Extractor picks', sub: ['marked-up diff, else another', 'code block, else raw text'] });
  d.box('grader', { x: 456, y: 254, w: 224, h: 60, text: 'SWE-bench grader', sub: 'tests the extracted patch', kind: 'green', bold: true });

  d.arrow('agent.top', 'tree.left', { route: 'vh', label: 'edits', labelPos: 0.8 });
  d.arrow('agent.right:0.625', 'resp.left', { label: 'writes' });
  d.arrow('resp.right', 'extract.left');
  d.arrow('extract.bottom', 'grader.top', { label: 'submitted patch', labelDx: 58, labelDy: 4 });

  // the proposed diagnostic (not part of HAL)
  d.box('diag', { x: 456, y: 14, w: 224, h: 72, text: 'Proposed check', sub: ['apply the submitted patch to a', 'fresh base; compare with the', 'edited tree before grading'], kind: 'ghost', size: 13, subSize: 11.5 });
  d.arrow('tree.right', 'diag.left', { kind: 'dashed' });
  d.arrow('extract.top', 'diag.bottom', { kind: 'dashed' });
  d.text(200, 114, 'These two copies can differ', { kind: 'd-small' });
  return d.render('The agent edits a working tree and writes a final response; only the patch extracted from the response reaches the grader. A proposed check compares the two.');
}
