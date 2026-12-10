import { Diagram } from '../build/lib/diagram.mjs';

// Finalizer decisions in the December 2026 source (claude-code-action d305b0f):
// run.ts L582-L595 (guard) and post-buffered-inline-comments.ts L48-L149 (classifier and posting).
export default function () {
  const d = new Diagram(900, 664);
  const spineX = 40, spineW = 260, mid = spineX + spineW / 2;

  d.box('end', { x: spineX, y: 16, w: spineW, h: 50, text: 'Session ends', sub: 'success or failure', kind: 'muted' });
  d.box('guard', { x: spineX, y: 100, w: spineW, h: 86, text: 'Finalizer guard', sub: ['a session was attempted,', 'classification is enabled,', 'a GitHub credential exists'] });
  d.box('elig', { x: spineX, y: 220, w: spineW, h: 62, text: 'Eligible candidates', sub: ['buffered entries, minus', 'those marked false'] });
  d.box('key', { x: spineX, y: 316, w: spineW, h: 56, text: ['API key in the', "action's inputs?"], bold: true });

  d.box('cls', { x: 400, y: 316, w: 240, h: 56, text: 'Classifier (Haiku)', sub: 'comment bodies only, no diff', kind: 'accent' });
  d.box('skip', { x: 720, y: 316, w: 164, h: 56, text: 'Not posted', sub: 'classified as a test call', kind: 'muted' });

  d.box('post', { x: spineX, y: 476, w: 844, h: 56, text: 'Post to GitHub, one call per comment', sub: 'every eligible comment, or only those classified as real feedback' });

  d.box('ok', { x: spineX, y: 582, w: 250, h: 62, text: 'Post accepted', sub: 'comment is public', kind: 'green' });
  d.box('rej', { x: 320, y: 582, w: 280, h: 62, text: 'Post rejected', sub: ['returns false;', 'logged posted count drops'], kind: 'red' });
  d.box('exc', { x: 630, y: 582, w: 254, h: 62, text: 'Exception escapes the finalizer', sub: 'action marked failed', kind: 'red' });

  d.arrow('end.bottom', 'guard.top');
  d.arrow('guard.bottom', 'elig.top', { label: 'all three hold', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  d.arrow('elig.bottom', 'key.top');
  d.arrow('key.right', 'cls.left', { label: 'yes' });
  d.arrow('cls.right', 'skip.left', { label: 'test call' });

  const cx1 = 448, cx2 = 592;
  d.arrow([mid, 372], [mid, 476], { label: 'no', labelAnchor: 'start', labelDx: 8, labelPos: 0.25, labelDy: 4 });
  d.text(mid + 8, 434, 'December workflow:', { kind: 'd-label warm' });
  d.text(mid + 8, 449, 'no key input (our deduction)', { kind: 'd-label warm' });
  d.arrow([cx1, 372], [cx1, 476], { label: ['service failure or', 'malformed output'], labelAnchor: 'end', labelDx: -8, labelPos: 0.3, labelDy: 4 });
  d.arrow([cx2, 372], [cx2, 476], { label: 'real feedback', labelAnchor: 'start', labelDx: 8, labelPos: 0.5, labelDy: 4, kind: 'green' });

  for (const b of ['ok', 'rej', 'exc']) {
    const n = d.nodes[b];
    d.arrow([n.x + n.w / 2, 532], [n.x + n.w / 2, 582]);
  }

  return d.render('Decision flow of the finalizer in the December 2026 source. After the session ends, whatever its outcome, the finalizer runs if a session was attempted, classification is enabled and a GitHub credential exists. It takes buffered entries not marked false. Without an API key in the action inputs, it posts every eligible comment. With a key, a Haiku classifier judges comment bodies only: test calls are not posted, real feedback is posted, and a service failure or malformed output posts every eligible comment. Each post is accepted or rejected; a rejected post lowers the logged count, and an exception that escapes the finalizer marks the action failed.');
}
