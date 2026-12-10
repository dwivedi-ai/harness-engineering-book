import { Diagram } from '../build/lib/diagram.mjs';

// Where each system keeps continuity between shots
// (03-case-studies/video.md, "Background", systems table and the paragraph after it).
export default function () {
  const W = 900, H = 400;
  const d = new Diagram(W, H);
  const colW = 280, gapX = 30;
  const cols = [
    {
      key: 'fa', title: 'FilmAgent',
      boxes: [
        { text: 'Asset catalog', sub: ['locations, characters,', 'positions, animations, cameras'], kind: 'green' },
        { text: 'Shooting script', sub: ['speaker, positions, actions', 'and camera for each line'], kind: 'accent' },
        { text: 'Unity playback', sub: ['plays the script with', 'the cataloged assets'], kind: '' },
      ],
      arrows: ['script selects from it', 'staged in the engine'],
      gain: 'Gain: identity cannot drift',
      cost: 'Cost: only cataloged actions exist',
    },
    {
      key: 'vd', title: 'VideoDirectorGPT',
      boxes: [
        { text: 'GPT-4 video planner', sub: ['scenes, consistency groups,', 'boxes for 8 frames per scene'], kind: 'accent' },
        { text: 'Layout2Vid generator', sub: ['trained to accept layouts and', 'shared entity representations'], kind: 'accent' },
        { text: 'Generated video', sub: ['one clip per scene'], kind: '' },
      ],
      arrows: ['layouts, shared conditioning', 'renders'],
      gain: 'Gain: steers geometry and identity',
      cost: 'Cost: states no complete world',
    },
    {
      key: 'mv', title: 'MVAgent',
      boxes: [
        { text: 'Rendered shot N', sub: ['from a frozen reference-', 'to-video generator'], kind: '' },
        { text: 'End-state record', sub: ['observer notes how', 'the clip actually ended'], kind: 'green' },
        { text: 'References for shot N+1', sub: ['action and spatial references', 'from the transition agent'], kind: 'accent' },
      ],
      arrows: ['observer', 'transition agent'],
      gain: 'Gain: later shots respond to results',
      cost: 'Cost: an early error carries forward',
    },
  ];

  cols.forEach((c, i) => {
    const x = i * (colW + gapX);
    d.region({ x, y: 0, w: colW, h: H, label: c.title });
    const bx = x + 20, bw = colW - 40, bh = 62;
    const ys = [40, 146, 252];
    c.boxes.forEach((b, k) => {
      d.box(`${c.key}${k}`, { x: bx, y: ys[k], w: bw, h: bh, text: b.text, sub: b.sub, kind: b.kind, bold: true });
    });
    c.arrows.forEach((label, k) => {
      d.arrow(`${c.key}${k}.bottom:0.2`, `${c.key}${k + 1}.top:0.2`, { label, labelAnchor: 'start', labelDx: 8, labelDy: 4 });
    });
    d.text(bx, 346, c.gain, { kind: 'd-small' });
    d.text(bx, 368, c.cost, { kind: 'd-small' });
  });


  return d.render('Three columns. FilmAgent: an asset catalog, a shooting script that selects from it, and Unity playback. VideoDirectorGPT: a GPT-4 planner passes layouts and shared conditioning to Layout2Vid, which renders the video. MVAgent: a rendered shot is observed, its end state recorded, and references for the next shot are built from that record.');
}
