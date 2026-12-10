import { Diagram } from '../build/lib/diagram.mjs';

// The two options for "The hard case" in 02-building-harnesses/06-authority-and-safety.md,
// applied to the Winter Light grant (allowed_effects: create_candidate, render_private_preview)
// and the brief from question 3 of that chapter.
export default function () {
  const d = new Diagram(900, 300);

  d.box('brief', { x: 0, y: 84, w: 176, h: 128, text: 'Client brief', sub: ['untrusted content:', 'the caption wording, and', '"also email the preview', 'to the whole team"'], kind: 'muted', bold: true });

  d.box('extract', { x: 230, y: 22, w: 180, h: 80, text: 'Typed extraction', sub: ['caption: a string,', 'nothing else'], bold: true });
  d.box('field', { x: 460, y: 22, w: 180, h: 80, text: 'Caption of title-4', sub: ['create_candidate is', 'already granted'], kind: 'green', bold: true });
  d.box('preview', { x: 716, y: 22, w: 184, h: 80, text: 'Private preview', sub: ['render_private_preview', 'is already granted'], bold: true });

  d.box('newfx', { x: 230, y: 196, w: 180, h: 80, text: 'New effect requested', sub: ['email the team: not in', 'allowed_effects'], kind: 'red', bold: true });
  d.box('ask', { x: 460, y: 196, w: 180, h: 80, text: 'Ask the user', sub: ['one specific decision:', 'send it, or not?'], kind: 'warm', bold: true });
  d.box('send', { x: 716, y: 196, w: 184, h: 80, text: 'Send email', sub: ['only after an', 'explicit grant'], kind: 'ghost', bold: true });

  d.arrow('brief.right:0.25', 'extract.left', { route: 'hvh' });
  d.arrow('extract.right', 'field.left');
  d.arrow('field.right', 'preview.left');
  d.arrow('brief.right:0.75', 'newfx.left', { route: 'hvh' });
  d.arrow('newfx.right', 'ask.left');
  d.arrow('ask.right', 'send.left', { kind: 'dashed', label: 'if granted', labelDy: -8 });

  d.text(450, 150, 'The brief fills a value. It never chooses the operation, the target or the recipients.', { kind: 'd-small', anchor: 'middle' });

  return d.render('Using untrusted content without giving it authority. The client brief supplies caption text, which a typed extraction turns into a string for the caption of title-4 under the existing grant, followed by a private preview. The same brief asks to email the team, which is not in the grant, so the request goes to the user, and the email is sent only after an explicit grant.');
}
