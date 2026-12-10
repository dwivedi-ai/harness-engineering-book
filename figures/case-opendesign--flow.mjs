import { Diagram } from '../build/lib/diagram.mjs';

// How OpenDesign builds a design workspace on a coding agent, following
// 03-case-studies/opendesign.md, "How it works" (steps 1-7) and the validator table.
export default function () {
  const d = new Diagram(900, 372);

  // Inputs supplied by the designer and by OpenDesign
  d.box('brief', { x: 0, y: 58, w: 150, h: 56, text: 'Designer', sub: 'brief + choice of worker', kind: 'warm', bold: true });
  d.box('skills', { x: 0, y: 156, w: 150, h: 64, text: 'Skills + DESIGN.md', sub: ['task instructions,', 'brand guidance'], kind: 'muted', bold: true });

  // The worker: the only part that generates
  d.region({ x: 180, y: 20, w: 184, h: 300, label: 'Worker' });
  d.box('worker', { x: 196, y: 92, w: 152, h: 84, text: 'Coding agent', sub: ['Claude Code, Codex, …', 'generates only'], kind: 'accent', bold: true });
  d.arrow('brief.right', 'worker.left:0.3', { route: 'hvh' });
  d.arrow('skills.right', 'worker.left:0.75', { route: 'hvh' });

  // Project files
  d.box('files', { x: 396, y: 92, w: 140, h: 84, text: 'Project files', sub: ['entry file', 'and other files'], bold: true });
  d.arrow('worker.right', 'files.left', { label: 'writes' });

  // The daemon: validation and finalization
  d.region({ x: 600, y: 20, w: 300, h: 340, label: 'Local daemon' });
  const vx = 620, vy = 50, vw = 262, vh = 178;
  d.box('val', { x: vx, y: vy, w: vw, h: vh });
  d.text(vx + 14, vy + 24, 'Deliverable validator', { kind: 'd-title', size: 13 });
  d.text(vx + 14, vy + 44, 'called by the finalizer', { kind: 'd-small' });
  d.text(vx + 14, vy + 74, 'Distinct results for:', { kind: 'd-label' });
  ['missing output', 'unreadable entry file', 'wrong artifact type', 'entry untouched by the run'].forEach((t, i) =>
    d.text(vx + 24, vy + 98 + i * 20, `× ${t}`, { kind: 'd-label red' }),
  );
  d.arrow('files.right', `val.left:${(134 - vy) / vh}`, { label: ['run', 'succeeds'] });

  d.box('syntax', { x: vx, y: 270, w: vw, h: 56, text: 'Syntax finalization', sub: 'details not described', bold: true });
  d.arrow('val.bottom', 'syntax.top', { label: 'eligible output', labelAnchor: 'start', labelDx: 8, labelDy: 4, kind: 'green' });
  d.text(vx, 348, 'it also connects the workspace to the worker', { kind: 'd-small' });

  // Back to the designer
  d.box('preview', { x: 396, y: 270, w: 140, h: 56, text: 'Preview, share,', sub: 'revise', bold: true });
  d.arrow('syntax.left', 'preview.right', {});
  d.arrow('preview.left', 'worker.bottom', { route: 'hv', kind: 'dashed', label: ['a change is a', 'second request'], labelPos: 0.72, labelAnchor: 'start', labelDx: 8, labelDy: 4 });

  return d.render(
    'OpenDesign flow. The designer gives a brief and chooses a worker; skills and DESIGN.md supply instructions and brand guidance. The chosen coding agent writes project files. After a successful run, the local daemon’s finalizer calls a validator with distinct results for missing output, an unreadable entry file, the wrong artifact type and an entry untouched by the run. Eligible output goes through syntax finalization, then to preview, share and revise; a change is a second request to the worker.',
  );
}
