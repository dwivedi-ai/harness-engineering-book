import { Diagram } from '../build/lib/diagram.mjs';

// One escalated command, three responses. experiments/codex-protocol/probe.py lines 44-48,
// 213-238, 263-279; observed.json "approval", "native_advertised_cancel", "acp.permission".
export default function () {
  const d = new Diagram(900, 392);
  // a box whose lines can mix monospace (m) and sans (s) text
  const tbox = (id, x, y, w, h, lines, kind = '') => {
    d.box(id, { x, y, w, h, kind });
    const lh = 16;
    let ty = y + h / 2 - ((lines.length - 1) * lh) / 2 + 4;
    for (const [style, t] of lines) {
      const k = style === 'm' ? 'd-label d-mono' : style === 'b' ? 'd-text bold' : 'd-small';
      d.text(x + w / 2, ty, t, { kind: k, anchor: 'middle', size: style === 'b' ? 13.5 : undefined });
      ty += lh;
    }
  };

  // the request
  tbox('model', 0, 132, 170, 128, [
    ['b', 'Model fixture asks'], ['m', 'exec_command'], ['m', 'touch fixture-denied'], ['s', 'with escalated'], ['s', 'sandbox permissions'],
  ], 'accent');

  // what each client saw
  tbox('nat', 208, 40, 268, 178, [
    ['b', 'Native App Server request'], ['m', 'item/commandExecution/'], ['m', 'requestApproval'], ['s', 'availableDecisions:'],
    ['m', 'accept'], ['m', 'acceptWithExecpolicyAmendment'], ['m', 'cancel'],
  ]);
  tbox('acp', 208, 250, 268, 136, [
    ['b', 'ACP request (adapter 2.13.0)'], ['m', 'session/request_permission'], ['s', 'option ids:'], ['m', 'allow_once'], ['m', 'accept_execpolicy_amendment'], ['m', 'cancel'],
  ]);

  // decisions sent by the client
  tbox('d1', 510, 30, 150, 64, [['m', 'cancel'], ['s', 'advertised']], 'warm');
  tbox('d2', 510, 136, 150, 64, [['m', 'decline'], ['s', 'not advertised']], 'warm ghost');
  tbox('d3', 510, 286, 150, 64, [['m', 'option cancel'], ['s', 'kind reject_once']], 'warm');

  // outcomes
  tbox('o1', 696, 30, 204, 64, [['s', 'turn: interrupted'], ['s', 'marker file absent']]);
  tbox('o2', 696, 128, 204, 80, [['s', 'binary accepted it'], ['s', 'item: declined'], ['s', 'turn: completed'], ['s', 'marker file absent']]);
  tbox('o3', 696, 286, 204, 64, [['s', 'stop reason: cancelled'], ['s', 'marker file absent']]);

  d.arrow('model.right:0.35', 'nat.left:0.6', { route: 'hvh' });
  d.arrow('model.right:0.7', 'acp.left:0.5', { route: 'hvh' });
  d.arrow('nat.right:0.3', 'd1.left', { route: 'hvh', kind: 'warm' });
  d.arrow('nat.right:0.7', 'd2.left', { route: 'hvh', kind: 'warm dashed' });
  d.arrow('acp.right:0.5', 'd3.left', { route: 'hvh', kind: 'warm' });
  d.arrow('d1.right', 'o1.left');
  d.arrow('d2.right', 'o2.left');
  d.arrow('d3.right', 'o3.left');

  d.text(208, 22, 'Read-only sandbox, on-request approval', { kind: 'd-small' });
  return d.render('The model fixture requests touch fixture-denied with escalated permissions. Native: cancel (advertised) gives an interrupted turn; decline (not advertised) is accepted, the item ends declined and the turn completes. ACP: the option cancel of kind reject_once gives stop reason cancelled. The marker file is absent in all three.');
}
