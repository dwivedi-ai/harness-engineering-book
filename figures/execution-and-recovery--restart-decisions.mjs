import { Diagram } from '../build/lib/diagram.mjs';

// Decision flow for "What to do at restart" (02-building-harnesses/04-execution-and-recovery.md).
export default function () {
  const d = new Diagram(900, 470);
  const C2 = 196, C3 = 428, C4 = 658;
  const h = 56;

  d.box('start', { x: 0, y: 128, w: 160, h: 70, text: 'At restart', sub: ['read the effect', 'ledger'], kind: 'green', bold: true });

  // branch 1: draft only
  d.box('draft', { x: C2, y: 8, w: 196, h, text: 'Model draft only', sub: 'no durable intent saved' });
  d.box('draft-r', { x: C4, y: 8, w: 242, h, text: 'Re-evaluate', sub: ['against current user scope', 'and input revision'] });
  d.arrow('draft.right', 'draft-r.left', { label: 'never authorized', labelPos: 0.5 });

  // branch 2: pending intent
  d.box('pend', { x: C2, y: 162, w: 196, h, text: 'Pending intent I', sub: 'saved before dispatch' });
  d.box('found', { x: C3, y: 82, w: 196, h, text: 'Lookup finds job J', sub: 'matching and committed' });
  d.box('absent', { x: C3, y: 162, w: 196, h, text: 'Provider: absent', sub: 'an authoritative answer' });
  d.box('none', { x: C3, y: 242, w: 196, h, text: 'No lookup, no dedup', sub: 'only a timeout' });
  d.box('found-r', { x: C4, y: 82, w: 242, h, text: 'Reattach J', sub: 'then inspect its output', kind: 'green' });
  d.box('absent-r', { x: C4, y: 162, w: 242, h, text: 'Submit under the same ID', sub: 'within its guarantee', kind: 'green' });
  d.box('none-r', { x: C4, y: 242, w: 242, h, text: 'Keep it uncertain', sub: ['independent receipt or human', 'reconciliation before repeating'], kind: 'warm' });
  d.arrow('pend.right', 'found.left', { route: 'hvh' });
  d.arrow('pend.right', 'absent.left');
  d.arrow('pend.right', 'none.left', { route: 'hvh' });
  d.arrow('found.right', 'found-r.left');
  d.arrow('absent.right', 'absent-r.left');
  d.arrow('none.right', 'none-r.left');
  d.text(C3 + 98, 74, 'ask the provider about I', { kind: 'd-small', anchor: 'middle' });

  d.arrow('start.right:0.3', 'draft.left', { route: 'hvh' });
  d.arrow('start.right:0.7', 'pend.left', { route: 'hvh' });

  // also check
  d.region({ x: C2 - 16, y: 318, w: 900 - C2 + 16, h: 152, label: 'Before acting on any result, also check', kind: 'outline' });
  d.box('cancel', { x: C2, y: 344, w: 290, h: 52, text: 'User cancelled after acceptance', sub: 'remote work may continue', size: 13 });
  d.box('cancel-r', { x: C4 - 110, y: 344, w: 336, h: 52, text: 'Record it, fence publication', sub: 'request provider cancel, reconcile final status', size: 13 });
  d.box('rev', { x: C2, y: 408, w: 290, h: 52, text: 'Artifact revision changed', sub: 'since the receipt or the test', size: 13 });
  d.box('rev-r', { x: C4 - 110, y: 408, w: 336, h: 52, text: 'Rebase or rerun affected checks', sub: 'before delivery', size: 13 });
  d.arrow('cancel.right', 'cancel-r.left');
  d.arrow('rev.right', 'rev-r.left');

  return d.render('Restart decisions: re-evaluate an unsaved draft; resolve a pending intent by asking the provider; keep it uncertain when the provider cannot answer; check cancellation and revision changes before delivery.');
}
