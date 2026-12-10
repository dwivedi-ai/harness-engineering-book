import path from 'node:path';
import { readCSV, dataTable } from '../build/lib/chart.mjs';
import { Diagram } from '../build/lib/diagram.mjs';

// Fixture geometry and sample positions are from experiments/temporal/README.md (Setup):
// 240 frames at 24 fps, cut at frame 120, dropouts at frames 117-122 and 151-156,
// broad samples 0,48,96,144,192,239 and cut-focused samples 0,118,119,120,121,239.
// Hit counts are read from experiments/temporal/observed.csv.
export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/temporal/observed.csv'));
  const by = Object.fromEntries(rows.map((r) => [r.fixture, r]));
  const N = 240, CUT = 120;
  const drops = [
    { from: 117, to: 122, key: 'at-cut', name: 'Dropout at the cut', sub: 'frames 117 to 122 (second clip)' },
    { from: 151, to: 156, key: 'mid-shot', name: 'Dropout inside the shot', sub: 'frames 151 to 156 (third clip)' },
  ];
  const policies = [
    { name: 'Broadly spaced', frames: [0, 48, 96, 144, 192, 239], col: 'sampled_even_hits' },
    { name: 'Cut-focused', frames: [0, 118, 119, 120, 121, 239], col: 'sampled_cut_hits' },
  ];

  const d = new Diagram(900, 330);
  const x0 = 190, x1 = 890;
  const fx = (f) => x0 + ((x1 - x0) * f) / N;
  const fw = (x1 - x0) / N;

  // the clip: two shots
  const yClip = 64, hClip = 30;
  d.raw(`<rect x="${fx(0)}" y="${yClip}" width="${fx(CUT) - fx(0) - 1}" height="${hClip}" rx="4" class="d-box muted"/>`, 'node');
  d.raw(`<rect x="${fx(CUT) + 1}" y="${yClip}" width="${fx(N) - fx(CUT) - 1}" height="${hClip}" rx="4" class="d-box muted"/>`, 'node');
  d.text(fx(60), yClip + 20, 'Shot 1', { kind: 'd-small', anchor: 'middle' });
  d.text(fx(200), yClip + 20, 'Shot 2', { kind: 'd-small', anchor: 'middle' });
  d.text(x0 - 12, yClip + 20, 'Test clip (240 frames)', { kind: 'd-small', anchor: 'end' });

  // dropout bands across the clip and both sample rows
  const bandTop = yClip - 6, bandBot = 262;
  for (const dr of drops) {
    const x = fx(dr.from), w = fw * (dr.to - dr.from + 1);
    d.raw(`<rect x="${x}" y="${bandTop}" width="${w}" height="${bandBot - bandTop}" rx="2" style="fill:var(--d-red-fill);stroke:var(--d-red);stroke-width:1"/>`, 'region');
  }
  // labels for the dropouts, above the clip
  d.text(fx(117) - 6, 22, drops[0].name, { kind: 'd-label red', anchor: 'end' });
  d.text(fx(117) - 6, 38, drops[0].sub, { kind: 'd-tiny', anchor: 'end' });
  d.text(fx(156) + 8, 22, drops[1].name, { kind: 'd-label red', anchor: 'start' });
  d.text(fx(156) + 8, 38, drops[1].sub, { kind: 'd-tiny', anchor: 'start' });

  // cut line
  d.line([[fx(CUT), yClip - 14], [fx(CUT), yClip + hClip + 10]], { kind: 'dashed strong' });


  // sample rows
  policies.forEach((p, i) => {
    const y = 150 + i * 62;
    d.line([[x0, y + 14], [x1, y + 14]], {});
    d.text(x0 - 12, y + 10, p.name, { kind: 'd-title', anchor: 'end' });
    const hitCut = by['at-cut'][p.col], hitMid = by['mid-shot'][p.col];
    d.text(x0 - 12, y + 28, `hits: ${hitCut} at cut, ${hitMid} inside`, { kind: 'd-tiny', anchor: 'end' });
    for (const f of p.frames) {
      const hit = drops.some((dr) => f >= dr.from && f <= dr.to);
      const color = hit ? 'var(--d-green)' : 'var(--d-accent)';
      d.raw(`<rect x="${fx(f) + fw / 2 - 1}" y="${y}" width="2" height="28" rx="1" style="fill:${color}"/>`);
    }
    if (+hitCut > 0) d.text(fx(122) + 10, y + 19, `${hitCut} hits`, { kind: 'd-label green' });
  });

  // frame axis
  const yAx = 290;
  d.line([[x0, yAx], [x1, yAx]], { kind: 'strong' });
  for (const f of [0, 48, 96, CUT, 144, 192, 239]) {
    d.line([[fx(f) + fw / 2, yAx], [fx(f) + fw / 2, yAx + 5]], { kind: 'strong' });
    d.text(fx(f) + fw / 2, yAx + 19, f === CUT ? '120 (cut)' : String(f), { kind: 'd-tiny', anchor: 'middle' });
  }
  d.text(x0 - 12, yAx + 4, 'Frame', { kind: 'd-tiny', anchor: 'end' });

  // legend
  d.raw(`<rect x="${x0}" y="314" width="2" height="12" style="fill:var(--d-accent)"/>`);
  d.text(x0 + 8, 324, 'sampled frame', { kind: 'd-tiny' });
  d.raw(`<rect x="${x0 + 104}" y="314" width="2" height="12" style="fill:var(--d-green)"/>`);
  d.text(x0 + 112, 324, 'sampled frame on a dropout (a hit)', { kind: 'd-tiny' });

  const svg = d.render('Timeline of the 240-frame test clip with two dropouts and two sampling policies. Broad samples miss both dropouts; cut-focused samples hit the dropout at the cut four times.');
  const table = dataTable(
    ['Fixture', 'Missing frames (full decode)', 'Hits, six broad samples', 'Hits, six cut-focused samples', 'One-per-second offsets exposing it'],
    rows.map((r) => [r.fixture, r.missing_frames, r.sampled_even_hits, r.sampled_cut_hits, `${r.one_per_second_phases_detecting} / ${r.possible_phases}`]),
    { numeric: [1, 2, 3] },
  );
  return { svg, table, source: 'Data: <code>experiments/temporal/observed.csv</code>; sample positions from the experiment README.' };
}
