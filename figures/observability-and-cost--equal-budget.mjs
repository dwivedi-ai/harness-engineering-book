import { Diagram } from '../build/lib/diagram.mjs';

// "Compare at equal budgets" in 02-building-harnesses/08-observability-and-cost.md:
// a verifier that makes four drafts deserves a four-attempt baseline with the same
// feedback and an explicit selector.
export default function () {
  const d = new Diagram(900, 330);
  const x0 = 170, dw = 90, dg = 18, h = 60;
  const selX = 614; // drafts end at 584
  const outX = 756; // selector ends at 726

  const rows = [
    { y: 8, label: ['Candidate:', 'verifier loop'], kind: '', drafts: 4, sel: ['Verifier', 'picks one', 'green'] },
    { y: 112, label: ['Unfair baseline'], kind: 'red', drafts: 1, sel: null },
    { y: 216, label: ['Fair baseline'], kind: 'green', drafts: 4, sel: ['Explicit', 'selector', 'green'] },
  ];

  rows.forEach((row, r) => {
    d.text(0, row.y + (row.label.length > 1 ? 26 : 35), row.label, { kind: `d-text ${row.kind}`, size: 14, weight: 640 });
    for (let i = 0; i < 4; i++) {
      const id = `d${r}${i}`;
      const used = i < row.drafts;
      d.box(id, {
        x: x0 + i * (dw + dg), y: row.y, w: dw, h,
        text: used ? `Draft ${i + 1}` : 'not run',
        sub: used ? (i ? 'with feedback' : '') : '',
        kind: used ? 'accent' : 'ghost', size: 13, subSize: 11, bold: used,
      });
      if (i && used) d.arrow(`d${r}${i - 1}.right`, `${id}.left`);
    }
    d.box(`o${r}`, { x: outX, y: row.y, w: 140, h, text: 'One output', sub: 'graded the same way', size: 13, subSize: 11, bold: true });
    if (row.sel) {
      d.box(`s${r}`, { x: selX, y: row.y, w: 112, h, text: row.sel[0], sub: row.sel[1], kind: row.sel[2], size: 13, bold: true });
      d.arrow(`d${r}3.right`, `s${r}.left`);
      d.arrow(`s${r}.right`, `o${r}.left`);
    } else {
      d.box(`s${r}`, { x: selX, y: row.y, w: 112, h, text: 'no selector', kind: 'ghost', size: 13 });
      d.arrow(`d${r}0.bottom`, `o${r}.bottom`, { kind: 'red', via: [[x0 + dw / 2, row.y + h + 18], [outX + 70, row.y + h + 18]], label: '1 attempt compared with 4', labelPos: 0.5, labelDy: 14 });
    }
  });

  d.text(0, 316, 'Log for both arms: wall time, model and tool charges, cache hits, human minutes, side effects, and the CPU and memory ceilings.', { kind: 'd-small' });

  return d.render('Compare at equal budgets. The candidate is a verifier loop that makes four drafts, each after the first with feedback, and a verifier that picks one output. An unfair baseline makes one draft and outputs it, so it compares one attempt with four. A fair baseline makes four drafts with the same feedback and uses an explicit selector to pick one output. All outputs are graded the same way. Both arms log wall time, model and tool charges, cache hits, human minutes, side effects and the CPU and memory ceilings.');
}
