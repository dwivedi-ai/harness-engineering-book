import { Diagram } from '../build/lib/diagram.mjs';

// The life of one citation (03-case-studies/evidence-research.md, sections 1 and 5).
export default function () {
  const d = new Diagram(900, 520);
  const X = [20, 243, 466, 689];
  const W = 190;
  d.text(20, 16, 'Question: which release first supported feature X?', { kind: 'd-label' });

  const stages = [
    ['1. Find', 'search and retrieve'],
    ['2. Preserve identity', 'through drafting, edits, merge'],
    ['3. Decide support', 'for the final sentence'],
    ['4. Render', 'show the citation'],
  ];
  stages.forEach(([t, s], i) => d.box(`s${i}`, { x: X[i], y: 30, w: W, h: 56, text: t, sub: s, bold: true }));
  for (let i = 0; i < 3; i++) d.arrow(`s${i}.right`, `s${i + 1}.left`);

  d.region({ x: 0, y: 106, w: 900, h: 126, label: 'In the example' });
  const ex = [
    ['Search', ['returns the current', 'reference page for X']],
    ['Draft, then edit', ['"available in v4" [3]', 'becomes "introduced', 'in v4", still [3]']],
    ['Check support', ['does the page show', 'first availability?']],
    ['Render', ['the reader sees a', 'working link [3]']],
  ];
  ex.forEach(([t, s], i) => d.box(`e${i}`, { x: X[i], y: 138, w: W, h: 80, text: t, sub: s, kind: 'muted', size: 13 }));

  d.region({ x: 0, y: 246, w: 900, h: 126, label: 'What can go wrong' });
  const bad = [
    ['Retrieval miss', ['the release notes are', 'never found; no later', 'check can recover them']],
    ['Identity lost', ['the edit changes the claim', 'but keeps the link; merged', 'sections reuse numbers']],
    ['Support not checked', ['link present, claim', 'unsupported (ELI5: 142', 'of 183 released answers)']],
    ['Rendered too early', ['markers fixed before', 'claims were matched', 'to evidence']],
  ];
  bad.forEach(([t, s], i) => d.box(`b${i}`, { x: X[i], y: 278, w: W, h: 80, text: t, sub: s, kind: 'red', size: 13 }));

  d.region({ x: 0, y: 386, w: 900, h: 126, label: 'What to store' });
  const keep = [
    ['Evidence record', ['excerpt, locator,', 'retrieval time, version']],
    ['Claim-to-evidence link', ['the draft span each', 'excerpt supports;', 'recheck after edits']],
    ['Support verdict', ['for the final wording,', 'separate from', '"has a link"']],
    ['Render last', ['from claims already', 'matched to evidence']],
  ];
  keep.forEach(([t, s], i) => d.box(`k${i}`, { x: X[i], y: 418, w: W, h: 80, text: t, sub: s, kind: 'green', size: 13 }));
  return d.render('A citation passes through four stages: find, preserve identity, decide support, render. For each stage the figure shows the database example, the failure that can occur, and what to store.');
}
