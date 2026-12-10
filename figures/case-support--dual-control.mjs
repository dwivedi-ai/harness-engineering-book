import { Diagram } from '../build/lib/diagram.mjs';

// One round of a tau2-bench telecom conversation (03-case-studies/customer-support.md, section 3).
export default function () {
  const d = new Diagram(900, 400);
  d.region({ x: 0, y: 0, w: 380, h: 340, label: "Provider side: the agent's controls" });
  d.region({ x: 520, y: 0, w: 380, h: 340, label: "Customer side: the user's controls" });

  d.box('agent', { x: 50, y: 52, w: 280, h: 64, text: 'Service agent', sub: 'follows the written policy', kind: 'accent' });
  d.box('prov', { x: 50, y: 250, w: 280, h: 64, text: 'Provider state', sub: 'account, line, billing' });
  d.box('user', { x: 570, y: 52, w: 280, h: 64, text: 'Simulated user', sub: 'a language model playing the customer', kind: 'warm' });
  d.box('dev', { x: 570, y: 250, w: 280, h: 64, text: 'Device state', sub: 'airplane mode, data toggle, SIM' });

  // 1: tool call and its result
  d.arrow('agent.bottom:0.3', 'prov.top:0.3', { kind: 'accent' });
  d.arrow('prov.top:0.7', 'agent.bottom:0.7', {});
  d.badge(118, 183, '1');
  d.text(146, 187, 'tool call', { kind: 'd-label' });
  d.text(254, 187, 'tool result', { kind: 'd-label' });

  // 2: instruction in conversation
  d.arrow('agent.right:0.3', 'user.left:0.3', { kind: 'accent' });
  d.badge(392, 50, '2');
  d.text(408, 54, 'instruction', { kind: 'd-label' });

  // 3: device action
  d.arrow('user.bottom:0.3', 'dev.top:0.3', { kind: 'warm' });
  d.arrow('dev.top:0.7', 'user.bottom:0.7', {});
  d.badge(638, 183, '3');
  d.text(666, 187, 'device action', { kind: 'd-label' });
  d.text(774, 187, 'what the', { kind: 'd-label' });
  d.text(774, 202, 'phone shows', { kind: 'd-label' });

  // 4: synchronized consequences
  d.arrow('prov.right', 'dev.left', { tail: true });
  d.badge(392, 260, '4');
  d.text(408, 264, 'synchronized:', { kind: 'd-label' });
  d.text(392, 302, ['line active, roaming,', 'payment request'], { kind: 'd-tiny', lineGap: 14 });

  // 5: reported result
  d.arrow('user.left:0.75', 'agent.right:0.75', { kind: 'warm' });
  d.badge(392, 122, '5');
  d.text(408, 126, '"data works now"', { kind: 'd-label' });

  d.text(450, 368, "The agent sees the device only through the user's words and the fields the environment synchronizes.", { kind: 'd-label', anchor: 'middle' });
  return d.render('The service agent acts on provider state through tools and sends instructions to the simulated user, who acts on device state and reports back. A few consequences synchronize between provider and device state.');
}
