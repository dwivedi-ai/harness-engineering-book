import { Diagram } from '../build/lib/diagram.mjs';

// The film example from 02-building-harnesses/07-parallel-work.md ("A small example first").
export default function () {
  const d = new Diagram(900, 320);

  d.region({ x: 0, y: 0, w: 280, h: 204, label: 'Workspace A' });
  d.box('wa', { x: 20, y: 36, w: 240, h: 56, text: 'Worker A', sub: 'owns the opening shot', kind: 'accent', bold: true });
  d.box('sa', { x: 20, y: 130, w: 240, h: 56, text: 'Opening shot', sub: 'in write set A' });

  d.region({ x: 620, y: 0, w: 280, h: 204, label: 'Workspace B' });
  d.box('wb', { x: 640, y: 36, w: 240, h: 56, text: 'Worker B', sub: 'owns the ending', kind: 'accent', bold: true });
  d.box('sb', { x: 640, y: 130, w: 240, h: 56, text: 'Ending', sub: 'in write set B' });

  d.box('ref', { x: 340, y: 121, w: 220, h: 74, text: 'Character reference', sub: ['shared and mutable;', 'read by both workers'], kind: 'muted', bold: true });

  d.arrow('wa.bottom', 'sa.top', { label: 'writes', labelDx: 28, labelDy: 4 });
  d.arrow('wb.bottom', 'sb.top', { label: 'writes', labelDx: 28, labelDy: 4 });
  d.arrow('ref.left', 'sa.right', { kind: 'light', label: 'read' });
  d.arrow('ref.right', 'sb.left', { kind: 'light', label: 'read' });
  d.arrow('wa.right', 'ref.top', { route: 'hv', kind: 'red', label: 'A changes the costume', labelPos: 0.42 });

  d.box('merge', { x: 150, y: 244, w: 280, h: 62, text: 'File merge', sub: 'no conflict: file writes are disjoint', kind: 'green', bold: true });
  d.box('sem', { x: 470, y: 244, w: 280, h: 62, text: 'Ending against the new costume', sub: "mismatch: B's read set changed", kind: 'red', bold: true });

  return d.render('Two workers edit different shots of a film in separate workspaces, so their write sets do not overlap and a file merge reports no conflict. Both read the same character reference. Worker A changes the costume, so worker B\'s ending no longer matches.');
}
