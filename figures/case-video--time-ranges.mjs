import { Diagram } from '../build/lib/diagram.mjs';

// The four time ranges OpenTimelineIO 0.16.0 keeps for one clip, and why a dissolve
// needs handle frames (03-case-studies/video.md, "Keep time coordinates explicit").
// Schematic: positions are illustrative, not measured.
export default function () {
  const d = new Diagram(680, 322);
  const lx = 168;
  const bar = (x0, x1, y, kind, text, hh = 30) => {
    d.raw(`<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${hh}" rx="5" class="d-box ${kind}"/>`, 'node');
    if (text) d.text((x0 + x1) / 2, y + hh / 2 + 4.5, text, { kind: 'd-small', anchor: 'middle' });
  };
  const label = (y, title, sub) => {
    d.text(lx, y + 13, title, { kind: 'd-title', anchor: 'end' });
    d.text(lx, y + 29, sub, { kind: 'd-tiny', anchor: 'end' });
  };
  const hatch = (x0, x1, y, hh, kind) => {
    const col = kind === 'red' ? 'var(--d-red)' : 'var(--d-accent)';
    const fill = kind === 'red' ? 'var(--d-red-fill)' : 'none';
    d.raw(`<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${hh}" rx="5" style="fill:${fill};stroke:${col};stroke-width:1.5;stroke-dasharray:4 3"/>`, 'node');
  };

  // 1. available range of the take (source coordinates)
  label(14, '1. Available media', 'frames the take has');
  bar(190, 640, 14, 'muted', 'take A');

  // 2. requested trim, with handle frames after it
  label(68, '2. Requested trim', 'source range used');
  bar(190, 640, 68, 'ghost', '');
  bar(330, 530, 68, 'accent', 'trim');
  hatch(530, 572, 68, 30, 'accent');
  d.text(578, 87, 'handle', { kind: 'd-tiny' });

  // 3. position in the parent track (timeline coordinates)
  label(122, '3. Track position', 'where it sits in the edit');
  bar(190, 270, 122, 'muted', 'previous');
  bar(272, 472, 122, 'accent', 'this clip');
  bar(474, 660, 122, 'muted', 'next clip');

  // 4. visible range, including the dissolve into the next clip
  label(176, '4. Visible range', 'includes the transition');
  bar(474, 660, 176, 'muted', '');
  d.text(587, 195.5, 'next clip', { kind: 'd-small', anchor: 'middle' });
  bar(272, 514, 176, 'accent', '');
  d.text(372, 195.5, 'this clip', { kind: 'd-small', anchor: 'middle' });
  d.raw(`<rect x="472" y="176" width="42" height="30" rx="4" class="d-box warm"/>`, 'node');
  d.text(493, 224, '5-frame dissolve', { kind: 'd-tiny', anchor: 'middle' });
  d.text(493, 238, 'uses the handle', { kind: 'd-tiny', anchor: 'middle' });

  // 5. a take that exactly fills the slot has no handle
  label(256, 'Take B', 'exactly fills the slot');
  bar(330, 530, 256, 'muted', 'take B: all its frames');
  hatch(530, 572, 256, 30, 'red');
  d.text(580, 268, 'no frames', { kind: 'd-label red' });
  d.text(580, 282, 'to dissolve', { kind: 'd-label red' });

  return d.render('Four ranges for one clip. The take has a range of available media. The edit requests a trim inside it, leaving handle frames after the trim. The trimmed clip sits at a position in the track between a previous and a next clip. Its visible range extends into the next clip during a five-frame dissolve, which uses the handle frames. A second take that exactly fills the slot has no frames after the trim, so the dissolve has nothing to show.');
}
