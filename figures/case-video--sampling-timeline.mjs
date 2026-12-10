import path from 'node:path';
import { readCSV, dataTable } from '../build/lib/chart.mjs';
import { Diagram } from '../build/lib/diagram.mjs';

// Sample positions against the planted dropouts in experiments/temporal/.
// Geometry and the two six-frame schedules are from the experiment README (Setup) and
// probe.py: 240 frames at 24 fps, cut at frame 120, dropout A at frames 117-122 (second
// clip), dropout B at frames 151-156 (third clip). A one-per-second schedule with phase p
// samples range(p, 240, 24), as in probe.py. Hits are computed here and checked against
// experiments/temporal/observed.csv; the module throws if they disagree.
const N = 240, FPS = 24, CUT = 120;
const DROPS = [
  { key: 'at-cut', from: 117, to: 122, name: 'Dropout at the cut', sub: 'frames 117 to 122 (second clip)' },
  { key: 'mid-shot', from: 151, to: 156, name: 'Dropout inside the shot', sub: 'frames 151 to 156 (third clip)' },
];
const perSecond = (p) => Array.from({ length: Math.ceil((N - p) / FPS) }, (_, k) => p + k * FPS);
const POLICIES = [
  { name: 'Broadly spaced', frames: [0, 48, 96, 144, 192, 239], col: 'sampled_even_hits' },
  { name: 'Cut-focused', frames: [0, 118, 119, 120, 121, 239], col: 'sampled_cut_hits' },
  { name: 'One per second, phase 0', frames: perSecond(0) },
  { name: 'One per second, phase 9', frames: perSecond(9) },
];
const hits = (frames, dr) => frames.filter((f) => f >= dr.from && f <= dr.to).length;

export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/temporal/observed.csv'));
  const by = Object.fromEntries(rows.map((r) => [r.fixture, r]));
  // check the six-sample schedules and the phase counts against the committed results
  for (const p of POLICIES.filter((q) => q.col)) {
    for (const dr of DROPS) {
      if (hits(p.frames, dr) !== Number(by[dr.key][p.col])) throw new Error(`temporal: ${p.name} on ${dr.key} disagrees with observed.csv`);
    }
  }
  for (const dr of DROPS) {
    const phases = Array.from({ length: FPS }, (_, p) => p).filter((p) => hits(perSecond(p), dr) > 0).length;
    if (phases !== Number(by[dr.key].one_per_second_phases_detecting)) throw new Error(`temporal: phase count for ${dr.key} disagrees with observed.csv`);
  }

  const d = new Diagram(900, 372);
  const x0 = 214, x1 = 886;
  const fw = (x1 - x0) / N;
  const fx = (f) => x0 + fw * f;

  // the clip: two shots
  const yClip = 58, hClip = 26;
  d.raw(`<rect x="${fx(0)}" y="${yClip}" width="${fx(CUT) - fx(0) - 1}" height="${hClip}" rx="4" class="d-box muted"/>`, 'node');
  d.raw(`<rect x="${fx(CUT) + 1}" y="${yClip}" width="${fx(N) - fx(CUT) - 1}" height="${hClip}" rx="4" class="d-box muted"/>`, 'node');
  d.text(fx(60), yClip + 18, 'Shot 1', { kind: 'd-small', anchor: 'middle' });
  d.text(fx(200), yClip + 18, 'Shot 2', { kind: 'd-small', anchor: 'middle' });
  d.text(x0 - 12, yClip + 18, 'Clip (240 frames)', { kind: 'd-small', anchor: 'end' });

  // dropout bands through the clip and all sample rows
  const bandTop = yClip - 6, bandBot = 316;
  for (const dr of DROPS) {
    d.raw(`<rect x="${fx(dr.from)}" y="${bandTop}" width="${fw * (dr.to - dr.from + 1)}" height="${bandBot - bandTop}" rx="2" style="fill:var(--d-red-fill);stroke:var(--d-red);stroke-width:1"/>`, 'region');
  }
  d.text(fx(117) - 6, 18, DROPS[0].name, { kind: 'd-label red', anchor: 'end' });
  d.text(fx(117) - 6, 34, DROPS[0].sub, { kind: 'd-tiny', anchor: 'end' });
  d.text(fx(157) + 6, 18, DROPS[1].name, { kind: 'd-label red', anchor: 'start' });
  d.text(fx(157) + 6, 34, DROPS[1].sub, { kind: 'd-tiny', anchor: 'start' });
  d.line([[fx(CUT), yClip - 12], [fx(CUT), yClip + hClip + 8]], { kind: 'dashed strong' });

  // one row per sampling schedule
  POLICIES.forEach((p, i) => {
    const y = 112 + i * 52;
    d.line([[x0, y + 12], [x1, y + 12]], {});
    const hA = hits(p.frames, DROPS[0]), hB = hits(p.frames, DROPS[1]);
    p.hitA = hA; p.hitB = hB;
    d.text(x0 - 12, y + 9, p.name, { kind: 'd-title', anchor: 'end' });
    d.text(x0 - 12, y + 26, `hits: ${hA} at cut, ${hB} inside`, { kind: 'd-tiny', anchor: 'end' });
    for (const f of p.frames) {
      const hit = DROPS.some((dr) => f >= dr.from && f <= dr.to);
      const color = hit ? 'var(--d-green)' : 'var(--d-accent)';
      const top = hit ? y - 4 : y;
      d.raw(`<rect x="${fx(f) + fw / 2 - 1}" y="${top}" width="2" height="${hit ? 32 : 24}" rx="1" style="fill:${color}"/>`);
    }
  });

  // frame axis
  const yAx = 324;
  d.line([[x0, yAx], [x1, yAx]], { kind: 'strong' });
  for (const f of [0, 48, 96, CUT, 144, 192, 239]) {
    d.line([[fx(f) + fw / 2, yAx], [fx(f) + fw / 2, yAx + 5]], { kind: 'strong' });
    d.text(fx(f) + fw / 2, yAx + 18, f === CUT ? '120 (cut)' : String(f), { kind: 'd-tiny', anchor: 'middle' });
  }
  d.text(x0 - 12, yAx + 4, 'Frame', { kind: 'd-tiny', anchor: 'end' });

  // legend
  d.raw(`<rect x="${x0}" y="350" width="2" height="14" style="fill:var(--d-accent)"/>`);
  d.text(x0 + 8, 361, 'sampled frame', { kind: 'd-tiny' });
  d.raw(`<rect x="${x0 + 104}" y="350" width="2" height="14" style="fill:var(--d-green)"/>`);
  d.text(x0 + 112, 361, 'sampled frame on a dropout (a hit)', { kind: 'd-tiny' });

  const svg = d.render('A 240-frame clip with a cut at frame 120 and two six-frame dropouts, at frames 117 to 122 and 151 to 156. Four sampling schedules are drawn as tick marks. Broadly spaced samples miss both dropouts. Cut-focused samples hit the dropout at the cut four times and miss the other. One sample per second at phase 0 hits frame 120 only; at phase 9 it hits frame 153 only.');
  const table = dataTable(
    ['Sampling schedule', 'Frames sampled', 'Hits on dropout at cut (117-122)', 'Hits on dropout inside shot (151-156)'],
    POLICIES.map((p) => [p.name, p.frames.join(', '), p.hitA, p.hitB]),
    { numeric: [2, 3] },
  );
  return { svg, table, source: 'Data: sample positions from <code>experiments/temporal/README.md</code> and <code>probe.py</code>; hit counts checked against <code>experiments/temporal/observed.csv</code>' };
}
