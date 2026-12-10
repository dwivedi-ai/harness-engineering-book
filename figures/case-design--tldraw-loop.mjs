import { Diagram } from '../build/lib/diagram.mjs';

// The tldraw agent starter's loop as four boundaries (03-case-studies/design.md, "The tldraw loop").
export default function () {
  const d = new Diagram(680, 360);

  d.box('editor', { x: 0, y: 134, w: 196, h: 92, text: 'Editor scene', sub: ['native shape records:', 'ID, type, position, props'], bold: true });
  d.box('model', { x: 300, y: 10, w: 200, h: 64, text: 'Model', sub: 'proposes actions', kind: 'accent', bold: true });
  d.box('adapter', { x: 300, y: 282, w: 200, h: 64, text: 'Adapter', sub: 'builds native records', bold: true });

  // 1. editor -> model: the projection
  d.arrow('editor.top:0.3', 'model.left', { route: 'vh' });
  d.badge(84, 22, '1');
  d.text(100, 18, ['region image, shape list', 'with IDs, coarse map'], { kind: 'd-label' });

  // 2. model -> adapter: streamed actions
  d.arrow('model.bottom:0.7', 'adapter.top:0.7', {});
  d.badge(456, 178, '2');
  d.text(472, 174, ['streamed actions,', 'e.g. create or update', 'a shape'], { kind: 'd-label' });

  // 3. adapter -> editor: provisional diff, then committed native records
  d.arrow('adapter.left', 'editor.bottom:0.3', { route: 'hv' });
  d.badge(84, 268, '3');
  d.text(100, 264, ['provisional diff while', 'streaming, then records'], { kind: 'd-label' });

  // 4. editor -> next turn (back to the model)
  d.arrow('editor.right:0.5', 'model.bottom:0.2', { route: 'hv', kind: 'dashed' });
  d.badge(222, 204, '4');
  d.text(238, 200, ['errors, results, lints,', 'user actions: next turn'], { kind: 'd-label' });

  return d.render('The tldraw starter loop: the editor scene is projected to the model, the model streams actions to an adapter, the adapter writes provisional then native records, and errors and results feed the next turn.');
}
