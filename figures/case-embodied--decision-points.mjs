import { Diagram } from '../build/lib/diagram.mjs';

// Three decision points (before the action, after it, at grading) and the evidence each uses.
export default function () {
  const d = new Diagram(900, 372);
  const cols = [
    {
      x: 0, region: 'Before the action', name: 'SayCan',
      ev: ['Language score', 'times affordance'], evSub: 'for every skill in a finite catalog', evKind: 'muted',
      dec: 'Choose the next skill', decSub: '"done" is one of the candidates',
      est: ['A ranking among', 'the available candidates'],
    },
    {
      x: 305, region: 'After the action', name: 'Inner Monologue',
      ev: ['Success detector', 'and object list'], evSub: 'observed after the skill ran', evKind: 'muted',
      dec: 'Retry, switch or finish', decSub: 'planner reads the feedback',
      est: ['Evidence about the latest', 'observation, with its own errors'],
    },
    {
      x: 610, region: 'At grading', name: 'CALVIN',
      ev: ['Privileged', 'simulator state'], evSub: 'at subtask start and each step', evKind: 'green',
      dec: 'Advance or stop', decSub: 'next instruction, or timeout at 360',
      est: ['One named condition', 'crossed its threshold in time'],
    },
  ];
  for (const c of cols) {
    const W = 290;
    d.region({ x: c.x, y: 0, w: W, h: 290, label: c.region });
    d.text(c.x + 16, 46, c.name, { kind: 'd-title' });
    const bx = c.x + 20, bw = 250;
    d.box(`${c.x}-ev`, { x: bx, y: 62, w: bw, h: 70, text: c.ev, sub: c.evSub, kind: c.evKind, size: 14, lineGap: 17 });
    d.box(`${c.x}-dec`, { x: bx, y: 160, w: bw, h: 52, text: c.dec, sub: c.decSub, bold: true });
    d.arrow(`${c.x}-ev.bottom`, `${c.x}-dec.top`);
    d.text(c.x + W / 2, 238, 'Establishes:', { kind: 'd-small', anchor: 'middle', weight: 600 });
    d.text(c.x + W / 2, 256, c.est, { kind: 'd-small', anchor: 'middle', lineGap: 16 });
  }
  // what none of them checks
  d.box('gap', { x: 0, y: 312, w: 900, h: 52, text: 'Not established by any of the three: the user’s request holds in the final scene', sub: 'that needs a separate acceptance check on a fresh observation of the end state', kind: 'ghost' });
  return d.render('Three decision points: SayCan ranks skills before acting, Inner Monologue observes after acting, CALVIN grades from simulator state. None checks the final scene against the request.');
}
