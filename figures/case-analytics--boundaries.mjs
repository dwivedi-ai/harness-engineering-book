import { Diagram } from '../build/lib/diagram.mjs';

// Boundaries a request crosses in Data Formulator 0.8.0b1 (03-case-studies/analytical-work.md, section 3).
export default function () {
  const d = new Diagram(900, 530);
  const X = 40, W = 280, H = 50;
  const Y = [10, 100, 190, 280, 370, 460];
  d.box('an', { x: X, y: Y[0], w: W, h: H, text: 'Analyst', sub: 'picks a chart, asks a follow-up', kind: 'warm' });
  d.box('loop', { x: X, y: Y[1], w: W, h: H, text: 'Decision loop: AnalystAgent', sub: 'a language model chooses actions', kind: 'accent' });
  d.box('wk', { x: X, y: Y[2], w: W, h: H, text: 'Execution worker', sub: 'runs Python; requires a DataFrame' });
  d.box('chk', { x: X, y: Y[3], w: W, h: H, text: 'Chart action checks', sub: 'fields exist; output not empty', bold: true });
  d.box('reg', { x: X, y: Y[4], w: W, h: H, text: 'Registered chart', sub: 'full table in Parquet; code signed' });
  d.box('later', { x: X, y: Y[5], w: W, h: H, text: 'Later actions and report writer', sub: 'refer to the chart by its ID', kind: 'muted' });
  const ids = ['an', 'loop', 'wk', 'chk', 'reg', 'later'];
  for (let i = 0; i < 5; i++) d.arrow(`${ids[i]}.bottom`, `${ids[i + 1]}.top`);
  const lab = (i, lines) => d.text(X + W / 2 + 16, Y[i] + H + 18, lines, { kind: 'd-label', lineGap: 14 });
  lab(0, ['prompt + serialized charts: ID, type, encodings, table reference, code, up to 50 rows']);
  lab(1, ['Python code + the name of its output variable']);
  lab(2, ['the output DataFrame']);
  lab(3, ['if both checks pass: table saved, code signed, chart registered']);
  lab(4, ['preview, code and table reference: 50 rows saved as chart context,', '5 shown by the report inspection; the full table only by query']);

  d.box('err', { x: 620, y: Y[3], w: 260, h: H, text: 'Recoverable error', sub: 'missing field, or empty output', kind: 'red' });
  d.arrow('chk.right', 'err.left', { label: 'a check fails', labelDy: -7 });
  d.arrow('err.top', 'loop.right', { via: [[750, Y[1] + H / 2]], label: ['shown to the loop;', 'uses a turn'], labelPos: 0.13, labelAnchor: 'end', labelDx: -10, labelDy: 0 });
  return d.render('A request goes from the analyst to the AnalystAgent decision loop, then as Python to the execution worker, through the chart action checks, to a registered chart that later actions and the report writer refer to. A failed check returns a recoverable error to the loop.');
}
