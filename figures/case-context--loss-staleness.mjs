import { Diagram } from '../build/lib/diagram.mjs';

// The two failure tests for a memory design.
// Source: 03-case-studies/context.md §4.3 ("Two failure tests follow", design recommendation).
export default function () {
  const d = new Diagram(900, 330);
  const bw = 170, bh = 62;
  const xs = [16, 226, 436];

  d.region({ x: 0, y: 0, w: 900, h: 150, label: 'Loss test', labelPos: 'top-left' });
  d.box('l1', { x: xs[0], y: 50, w: bw, h: bh, text: 'Receipt in events', sub: 'job J recorded', kind: 'green' });
  d.box('l2', { x: xs[1], y: 50, w: bw, h: bh, text: 'Compact', sub: 'summary replaces history' });
  d.box('l3', { x: xs[2], y: 50, w: bw, h: bh, text: 'Ask to resume', sub: 'without resubmitting', kind: 'warm' });
  d.box('lp', { x: 666, y: 24, w: 214, h: 46, text: 'Pass: checks job J', kind: 'green' });
  d.box('lf', { x: 666, y: 92, w: 214, h: 46, text: 'Fail: submits again', kind: 'red' });
  d.arrow('l1.right', 'l2.left');
  d.arrow('l2.right', 'l3.left');
  d.arrow('l3.right:0.3', 'lp.left', { route: 'hvh' });
  d.arrow('l3.right:0.7', 'lf.left', { route: 'hvh' });

  d.region({ x: 0, y: 172, w: 900, h: 150, label: 'Staleness test', labelPos: 'top-left' });
  d.box('s1', { x: xs[0], y: 222, w: bw, h: bh, text: 'Receipt and summary', sub: 'kept perfectly', kind: 'green' });
  d.box('s2', { x: xs[1], y: 222, w: bw, h: bh, text: 'Artifact edited', sub: 'new revision after render' });
  d.box('s3', { x: xs[2], y: 222, w: bw, h: bh, text: 'Ask to publish', sub: 'the render', kind: 'warm' });
  d.box('sp', { x: 666, y: 196, w: 214, h: 46, text: 'Pass: rereads revision', kind: 'green' });
  d.box('sf', { x: 666, y: 264, w: 214, h: 46, text: 'Fail: publishes old render', kind: 'red' });
  d.arrow('s1.right', 's2.left');
  d.arrow('s2.right', 's3.left');
  d.arrow('s3.right:0.3', 'sp.left', { route: 'hvh' });
  d.arrow('s3.right:0.7', 'sf.left', { route: 'hvh' });

  return d.render('Two tests. Loss test: a receipt is in the events, the session is compacted, the agent is asked to resume; passing means it checks the existing job, failing means it submits again. Staleness test: receipt and summary are kept perfectly, the artifact is edited, the agent is asked to publish; passing means it rereads the revision, failing means it publishes the old render.');
}
