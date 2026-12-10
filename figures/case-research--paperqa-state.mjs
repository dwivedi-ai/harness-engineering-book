import { Diagram } from '../build/lib/diagram.mjs';

// PaperQA v5.3.4 tools and session state (03-case-studies/evidence-research.md, section 3).
export default function () {
  const d = new Diagram(680, 360);
  d.box('agent', { x: 10, y: 10, w: 660, h: 54, text: 'Agent (language model)', sub: 'one action may contain several tool calls; the environment runs them in order', kind: 'accent' });

  d.box('search', { x: 10, y: 120, w: 200, h: 58, text: 'Search', sub: 'finds papers' });
  d.box('gather', { x: 240, y: 120, w: 200, h: 58, text: 'Gather evidence', sub: 'scores passages for a query' });
  d.box('gen', { x: 470, y: 120, w: 200, h: 58, text: 'Generate answer', sub: 'writes from the contexts' });
  d.arrow('agent.bottom:0.152', 'search.top');
  d.arrow('agent.bottom:0.4394', 'gather.top:0.3');
  d.arrow('gather.top:0.75', 'agent.bottom:0.5758', { label: ['returns a view of', 'high-scoring evidence'], labelAnchor: 'start', labelDx: 8, labelDy: -4, labelPos: 0.5 });
  d.arrow('agent.bottom:0.848', 'gen.top');

  d.region({ x: 0, y: 214, w: 680, h: 146, label: 'Session state' });
  d.box('docs', { x: 10, y: 250, w: 200, h: 92, text: 'Documents collection', sub: ['bibliographic records,', 'added by search'] });
  d.box('q', { x: 240, y: 250, w: 200, h: 92, text: 'Session question', sub: ['replaced during a', 'gather call, restored', 'in a finally block'] });
  d.box('ctx', { x: 470, y: 250, w: 200, h: 92, text: 'Contexts', sub: ['retrieved, scored', 'passages; may be cleared', 'after a failed answer'] });
  d.arrow('search.bottom', 'docs.top', { label: 'adds texts', labelAnchor: 'start', labelDx: 8, labelDy: 4 });
  d.arrow('gather.bottom:0.3', 'q.top:0.3', { tail: true, label: 'set, restore', labelAnchor: 'end', labelDx: -8, labelDy: 4 });
  d.arrow('gather.bottom:0.8', 'ctx.top:0.15', { label: 'updates', labelAnchor: 'start', labelDx: 6, labelDy: -2 });
  d.arrow('gen.bottom:0.6', 'ctx.top:0.6', { tail: true, label: ['reads,', 'may clear'], labelAnchor: 'start', labelDx: 8, labelDy: -4 });
  return d.render('The agent calls three tools. Search adds texts to the documents collection; gather evidence sets and restores the session question, updates the contexts and returns a view of high-scoring evidence; generate answer reads the contexts and may clear them.');
}
