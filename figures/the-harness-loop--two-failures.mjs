import { Diagram } from '../build/lib/diagram.mjs';

// Two failures on the four events (source: 01-foundations/02-the-harness-loop.md, "Failure at
// the first boundary (HAL)" and "Failure at the last boundary (VFLM)"; HAL counts from
// experiments/evaluation/r1_trace_summary.json).
export default function () {
  const d = new Diagram(680, 288);
  const X0 = 136, W = 124, G = 16;
  const col = (i) => X0 + i * (W + G);
  const heads = [
    ['Proposal', 'a usable action?'],
    ['Operation', 'the intended edit?'],
    ['Artifact', 'meets the need?'],
    ['Delivery', 'same as inspected?'],
  ];
  heads.forEach(([t, s], i) => {
    d.box(`h${i}`, { x: col(i), y: 0, w: W, h: 56, text: t, sub: s, bold: true });
    d.badge(col(i) + 14, 14, String(i + 1));
    if (i) d.arrow(`h${i - 1}.right`, `h${i}.left`, { gap: 1 });
  });

  const R1 = 84, R2 = 192, RH = 80;
  // row labels
  d.text(0, R1 + 30, 'HAL run', { kind: 'd-title' });
  d.text(0, R1 + 50, ['SWE-Agent with', 'DeepSeek R1, 0/50'], { kind: 'd-small' });
  d.text(0, R2 + 30, 'VFLM', { kind: 'd-title' });
  d.text(0, R2 + 50, ['text-over-image', 'layout system'], { kind: 'd-small' });

  // HAL: fails at event 1, never reaches the rest
  d.box('a0', { x: col(0), y: R1, w: W, h: RH, text: 'Failed', sub: ['0 tool calls in', '147 responses'], kind: 'red', bold: true });
  const never = [['no action', 'reached the repo'], ['no patch', 'was ever tested'], ['nothing to', 'compare']];
  never.forEach((s, i) => d.box(`a${i + 1}`, { x: col(i + 1), y: R1, w: W, h: RH, text: 'Not reached', sub: s, kind: 'ghost' }));

  // VFLM: the inspected draft can pass 1-3, delivery can fail
  const ok = [['model asks to', 'see a draft'], ['draft rendered', 'over the image'], ['the image it saw', 'can look right']];
  ok.forEach((s, i) => d.box(`b${i}`, { x: col(i), y: R2, w: W, h: RH, text: 'Can pass', sub: s, kind: 'green' }));
  d.box('b3', { x: col(3), y: R2, w: W, h: RH, text: 'Can fail', sub: ['final SVG may', 'differ from draft'], kind: 'red', bold: true });
  return d.render('Four events in order: proposal, operation, artifact, delivery. The HAL run failed at the proposal and never reached the others. VFLM can pass the first three for the inspected draft and fail at delivery.');
}
