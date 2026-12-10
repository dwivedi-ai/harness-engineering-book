import { Diagram } from '../build/lib/diagram.mjs';

// Three kinds of experiment in experiments/README.md ("Kinds of evidence"), what each can and
// cannot establish, and which experiment folders belong to each kind.
export default function () {
  const d = new Diagram(900, 560);
  const X = [150, 400, 650];
  const W = 230;

  // row labels
  const rows = [
    [43, 'Kind'],
    [134, 'What goes in'],
    [215, 'What it can show'],
    [291, 'What it cannot show'],
    [358, 'Experiments'],
  ];
  for (const [y, t] of rows) d.text(0, y, t, { kind: 'd-title', size: 13 });

  const kinds = [
    {
      title: ['Demonstration', 'by construction'],
      label: 'Controlled demonstration',
      input: ['A small fixture we built', 'to expose one mechanism'],
      can: ['That a failure can happen,', 'and why'],
      cannot: ['How often it happens'],
      list: ['recovery', 'temporal', 'visual/editability'],
    },
    {
      title: ['Real software,', 'constructed inputs'],
      label: 'Our reproduction',
      input: ['Unmodified code or binaries;', 'scripts stand in for the', 'model or the user'],
      can: ['How the real component', 'behaves at a boundary'],
      cannot: ['How often real models or', 'users produce those inputs'],
      list: ['analytical-work', 'embodied', 'native-editing', 'closed-workers', 'codex-protocol', 'serving-boundary'],
    },
    {
      title: ['Re-analysis of', 'released data'],
      label: 'Our re-analysis',
      input: ['Runs, votes or annotations', 'others released, recounted,', 'replayed or joined'],
      can: ['What happened in real runs,', 'within the released sample'],
      cannot: ['Rates beyond the released', 'sample'],
      list: ['certificate', 'citation-support', 'coding', 'dual-control', 'evaluation', 'media-judgment', 'visual'],
    },
  ];

  kinds.forEach((k, i) => {
    const x = X[i];
    d.box(`h${i}`, { x, y: 0, w: W, h: 76, text: k.title, sub: `label: ${k.label}`, bold: true, kind: 'strong' });
    d.box(`in${i}`, { x, y: 96, w: W, h: 66, text: '', sub: k.input });
    d.box(`can${i}`, { x, y: 182, w: W, h: 56, text: '', sub: k.can, kind: 'green' });
    d.box(`no${i}`, { x, y: 258, w: W, h: 56, text: '', sub: k.cannot, kind: 'muted' });
    d.box(`ex${i}`, { x, y: 334, w: W, h: 132, text: '' });
    k.list.forEach((name, j) => d.text(x + 16, 358 + j * 16, name, { kind: 'd-small d-mono', size: 13 }));
  });

  // the mixed experiment
  d.box('mixed', {
    x: X[1], y: 486, w: X[2] + W - X[1], h: 66, kind: 'ghost',
    text: 'selection-outcomes is mixed',
    sub: ['It re-analyzes released Agentless data and also runs', 'new reference tests on 15 SymPy tasks'],
    bold: true,
  });
  return d.render('Three kinds of experiment: demonstrations by construction, real software with constructed inputs, and re-analyses of released data, with what each can and cannot show and the experiments in each.');
}
