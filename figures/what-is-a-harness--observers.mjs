import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(680, 292);
  d.box('patch', { x: 0, y: 100, w: 176, h: 92, text: ['Submitted patch'], sub: ['Skip drawing any axes', 'marked invisible'], kind: 'accent', bold: true });

  const obs = [
    ['gen', 12, 'Generated reproduction test', 'observes the figure’s list of axes', 'red', 'Fail', 'list still has 2 entries'],
    ['grader', 108, 'SWE-bench grader', 'runs held-out maintainer tests', 'green', 'Pass', 'resolved'],
    ['up', 204, 'Matplotlib upstream test', 'compares rendered PNG to reference', 'muted', 'Would pass', 'not run on this patch'],
  ];
  for (const [id, y, title, sub, kind, verdict, why] of obs) {
    d.box(id, { x: 232, y, w: 262, h: 76, text: title, sub, bold: true });
    d.box(`${id}-v`, { x: 534, y: y + 10, w: 146, h: 56, text: verdict, sub: why, kind, bold: true });
    d.arrow(`${id}.right`, `${id}-v.left`, { kind: 'light' });
  }
  d.arrow('patch.right:0.3', 'gen.left', { route: 'hvh' });
  d.arrow('patch.right', 'grader.left', {});
  d.arrow('patch.right:0.7', 'up.left', { route: 'hvh' });
  return d.render('One patch judged by three checks: the generated test fails it, the benchmark grader accepts it, and by the upstream test\u2019s standard it is correct.');
}
