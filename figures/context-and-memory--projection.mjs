import { Diagram } from '../build/lib/diagram.mjs';

// The five places a fact can live, and the projection that builds the model input
// (02-building-harnesses/03-context-and-memory.md, "Start with one debugging question").
export default function () {
  const d = new Diagram(680, 352);
  d.region({ x: 0, y: 0, w: 252, h: 318, label: 'Where a fact can live' });
  const stores = [
    ['db', 'Application database', 'grants, task status', 'green'],
    ['log', 'Session log', 'what was said and done', ''],
    ['art', 'Retrieved artifact', 'bytes at a revision', ''],
    ['sum', 'Generated summary', 'a model wrote it', 'muted'],
  ];
  stores.forEach(([id, t, s, k], i) => d.box(id, { x: 14, y: 34 + i * 70, w: 224, h: 56, text: t, sub: s, kind: k, size: 13.5 }));

  d.box('proj', { x: 300, y: 139, w: 150, h: 64, text: 'Projection', sub: 'select and format', bold: true });
  d.box('input', { x: 500, y: 139, w: 180, h: 64, text: 'Final model input', sub: 'the fifth place', kind: 'accent' });

  stores.forEach(([id]) => d.arrow(`${id}.right`, 'proj.left', { route: 'hvh' }));
  d.arrow('proj.right', 'input.left');

  d.text(590, 232, ['The model acts', 'only on this'], { kind: 'd-small', anchor: 'middle' });
  d.text(126, 344, 'An auditor can read all of these', { kind: 'd-small', anchor: 'middle' });

  return d.render('A fact can live in the application database, the session log, a retrieved artifact or a generated summary. A projection selects from them to build the final model input, which is the only place the model sees.');
}
