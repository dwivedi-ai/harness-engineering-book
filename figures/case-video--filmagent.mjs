import { Diagram } from '../build/lib/diagram.mjs';

// FilmAgent's five stages at commit 16c1ce0 (03-case-studies/video.md,
// "FilmAgent: from dialogue to a camera take"). Stages 1-4 are Python, inspected;
// stage 5 is a separately distributed Unity project, documented but not rerun.
export default function () {
  const d = new Diagram(900, 262);
  d.region({ x: 0, y: 0, w: 690, h: 262, label: 'Python stages (inspected source)' });
  d.region({ x: 710, y: 0, w: 190, h: 262, label: 'Unity (not rerun)' });

  const stages = [
    { t: '1. Staged world', s: ['profiles, outline,', 'positions and actions'], note: 'Records', ns: ['one JSON file', 'per stage'], nk: 'muted' },
    { t: '2. Script review', s: ['unknown actions force', 'another revision'], note: 'Catch', ns: ['out of iterations:', 'the latest script is', 'written anyway'], nk: 'red' },
    { t: '3. Camera choice', s: ['two proposals, then', 'review and one choice'], note: 'Limit', ns: ['chosen in text, with', 'no view of the render'], nk: 'muted' },
    { t: '4. Name cleanup', s: ['model words mapped', 'to engine asset IDs'], note: 'Risk', ns: ['near spelling: wrong', 'gesture; dropped', 'action: lost beat'], nk: 'red' },
    { t: '5. Unity playback', s: ['script, profiles and', 'per-line TTS audio'], note: 'Timing', ns: ['each line lasts as', 'long as its audio'], nk: 'muted' },
  ];
  const xs = [12, 184, 356, 528, 722];
  const ws = [150, 150, 150, 150, 166];
  stages.forEach((st, i) => {
    d.box(`s${i}`, { x: xs[i], y: 34, w: ws[i], h: 66, text: st.t, sub: st.s, kind: i === 4 ? 'warm' : 'accent', bold: true });
    d.box(`n${i}`, { x: xs[i], y: 128, w: ws[i], h: 84, text: st.note, sub: st.ns, kind: st.nk, size: 13, bold: true });
    d.line([[xs[i] + ws[i] / 2, 100], [xs[i] + ws[i] / 2, 128]], { kind: 'dashed' });
  });
  for (let i = 0; i < 4; i++) d.arrow(`s${i}.right`, `s${i + 1}.left`);

  d.text(12, 240, 'Each stage leaves a JSON file. The verified path ends at the shooting script.', { kind: 'd-small' });
  d.text(722, 240, 'operator starts playback', { kind: 'd-small' });

  return d.render('FilmAgent in five stages: staged world, script review, camera choice and name cleanup in Python, then Unity playback. Below each stage, what it records or risks: one JSON file per stage; at the iteration limit the latest script is written anyway; cameras chosen in text with no view of the render; near spellings and dropped actions; each line lasting as long as its audio.');
}
