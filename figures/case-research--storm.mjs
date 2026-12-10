import { Diagram } from '../build/lib/diagram.mjs';

// STORM pipeline and the assembly pass (03-case-studies/evidence-research.md, section 3).
export default function () {
  const d = new Diagram(900, 430);
  const X = [0, 185, 370, 555, 740];
  const steps = [
    ['Conversations', ['simulated writer asks,', 'search-grounded expert', 'answers'], ''],
    ['Saved research', ['conversations and a', 'URL-to-source map'], ''],
    ['Outline', ['sections query the', 'collected snippets'], ''],
    ['Section drafts', ['possibly concurrent;', 'local reference', 'numbers'], ''],
    ['Assembly', ['unifies citations,', 'saves URL mappings'], 'accent'],
  ];
  steps.forEach(([t, s, k], i) => d.box(`p${i}`, { x: X[i], y: 10, w: 160, h: 84, text: t, sub: s, kind: k, size: 13, bold: true }));
  for (let i = 0; i < 4; i++) d.arrow(`p${i}.right`, `p${i + 1}.left`);
  d.text(0, 118, ['Citation markers are stripped from the question writer\'s context;', 'the source information is kept in the map for later attribution.'], { kind: 'd-tiny', lineGap: 15 });

  d.region({ x: 0, y: 160, w: 900, h: 270, label: 'Why assembly matters (illustrative example)' });
  d.box('A', { x: 20, y: 200, w: 200, h: 84, text: 'Section A', sub: '[1] S, [2] T', size: 13, bold: true });
  d.box('B', { x: 20, y: 314, w: 200, h: 96, text: 'Section B', sub: ['[1] U, [2] V,', '[3] W, [4] S'], size: 13, bold: true });
  d.box('naive', { x: 320, y: 200, w: 560, h: 84, text: 'Concatenate without assembly', sub: ["Section A's list is read as the article's list: B's [1] now points to S,", 'but B meant U. The text still reads fluently.'], kind: 'red', size: 13 });
  d.box('asm', { x: 320, y: 314, w: 560, h: 96, text: 'Assembly pass', sub: ['One list for the article: [1] S, [2] T, [3] U, [4] V, [5] W.', "B's [1] becomes [3] and B's [4] becomes [1]; A is unchanged."], kind: 'green', size: 13 });
  d.line([[220, 242], [266, 242]]);
  d.line([[220, 362], [266, 362]]);
  d.line([[266, 242], [266, 362]]);
  d.arrow([266, 242], 'naive.left');
  d.arrow([266, 362], 'asm.left');
  return d.render('STORM researches through simulated conversations, saves them with a URL-to-source map, outlines, drafts sections with local reference numbers and assembles them. Concatenating sections without assembly makes citations point to the wrong sources; the assembly pass renumbers them into one list.');
}
