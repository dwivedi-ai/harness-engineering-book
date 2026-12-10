import { Diagram } from '../build/lib/diagram.mjs';

// The "Winter Light" brief and the record written from it (source:
// 02-building-harnesses/01-design-method.md lines 55-86; the record is illustrative).
export default function () {
  const d = new Diagram(900, 330);

  d.box('brief', {
    x: 0, y: 70, w: 210, h: 170, kind: 'warm', text: "The user's brief", bold: true,
    sub: ['"Shorten the opening title', 'to Winter Light, keep it', 'editable, and give me a', 'preview with the original', 'timing and audio."'],
  });

  d.region({ x: 262, y: 0, w: 368, h: 330, label: 'Record owned by the application' });
  d.text(280, 44, 'intent title-edit-218, actor editing-user', { kind: 'd-small' });
  const fx = 280, fw = 332, fh = 56;
  d.box('target', { x: fx, y: 58, w: fw, h: fh, text: 'Target', sub: 'sequence S, object title-4, base revision r17', bold: true });
  d.box('effects', { x: fx, y: 124, w: fw, h: fh, text: 'Allowed effects', sub: 'create a candidate, render a private preview', bold: true, kind: 'green' });
  d.box('reqs', { x: fx, y: 190, w: fw, h: fh, text: 'Hard requirements, each with a check', sub: 'exact copy, editable text node, pacing and sound vs r17', bold: true });
  d.box('obs', { x: fx, y: 256, w: fw, h: fh, text: 'Baseline observations', sub: 'object tree and an export of r17 (preview-91)', bold: true, kind: 'muted' });
  d.arrow('brief.right', [262, 155]);

  d.text(690, 44, 'Kept outside the record', { kind: 'd-title' });
  d.box('pub', { x: 690, y: 66, w: 210, h: 84, kind: 'ghost', text: 'Publishing externally', sub: ['not an allowed effect;', 'needs its own', 'authorization decision'] });
  d.box('judge', { x: 690, y: 174, w: 210, h: 98, kind: 'ghost', text: '"Still feels centered"', sub: ['a judgment: reviewed on', 'side-by-side renders,', 'recorded with reviewer', 'and scope'] });
  return d.render('The brief on the left becomes an application-owned record in the middle with four parts: the target (sequence S, object title-4, base revision r17), the allowed effects (create a candidate, render a private preview), hard requirements each with a check (exact copy, editable text node, pacing and sound compared with r17) and baseline observations of r17. On the right, two things stay outside the record: publishing externally, which needs its own authorization, and the judgment "still feels centered", which a person reviews and which is recorded with the reviewer and scope.');
}
