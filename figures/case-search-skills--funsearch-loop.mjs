import { Diagram } from '../build/lib/diagram.mjs';

// The FunSearch loop as implemented in the February 2024 public code.
// Source: 03-case-studies/search-and-skills.md §3 (mermaid flowchart and steps 1-4) and §4.1.
export default function () {
  const d = new Diagram(900, 330);
  d.box('db', { x: 0, y: 120, w: 200, h: 76, text: 'Program database', sub: ['islands of programs,', 'grouped into clusters'], kind: 'green', bold: true });
  d.box('model', { x: 290, y: 20, w: 180, h: 64, text: 'Language model', sub: 'writes a new function body', kind: 'accent', bold: true });
  d.box('eval', { x: 540, y: 20, w: 200, h: 64, text: 'Evaluator', sub: 'insert into template, run', kind: 'strong', bold: true });
  d.box('user', { x: 780, y: 20, w: 120, h: 64, text: 'User', sub: ['template, scorer,', 'test inputs'], kind: 'warm' });
  d.box('gate', { x: 540, y: 140, w: 200, h: 56, text: 'Any usable score?', sub: 'on at least one input' });
  d.box('drop', { x: 540, y: 250, w: 200, h: 50, text: 'Discarded', kind: 'red' });

  d.arrow('db.top', 'model.left', { route: 'vh' });
  d.text(114, 72, ['Sample a prompt:', 'one island, a few', 'programs, low to high'], { kind: 'd-small', lineGap: 16 });
  d.arrow('model.right', 'eval.left', { label: 'code' });
  d.arrow('user.left', 'eval.right');
  d.arrow('eval.bottom', 'gate.top', { label: 'scores on inputs that ran', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  d.arrow('gate.left', 'db.right:0.6316', { label: 'yes: admit', labelDy: -8 });
  d.arrow('gate.bottom', 'drop.top', { label: 'no', labelAnchor: 'start', labelDx: 8, labelDy: 4 });

  d.text(0, 250, ['No critique of a failed candidate', 'ever reaches the model. Selection', 'is the only feedback.'], { kind: 'd-small', lineGap: 17 });
  return d.render('The FunSearch loop. A prompt sampled from the program database goes to the language model, which writes a new function body. The evaluator inserts it into the user-supplied template and runs it on the test inputs. If any input yields a usable score the program is admitted to the database, otherwise it is discarded. No critique reaches the model.');
}
