// Mechanical checks on chapters: structure, voice red flags, and size against the source.
// Usage: node build/lint.mjs [chapter-id ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.resolve(ROOT, '..');
const book = yaml.load(fs.readFileSync(path.join(ROOT, 'book.yml'), 'utf8'));
const SOURCES = {
  preface: ['README.md'], 'what-is-a-harness': ['01-foundations/01-what-is-a-harness.md'],
  'the-harness-loop': ['01-foundations/02-the-harness-loop.md'], 'where-capability-comes-from': ['01-foundations/03-where-capability-comes-from.md'],
  glossary: ['01-foundations/glossary.md'], 'design-method': ['02-building-harnesses/01-design-method.md'],
  'actions-and-tools': ['02-building-harnesses/02-actions-and-tool-interfaces.md'], 'context-and-memory': ['02-building-harnesses/03-context-and-memory.md'],
  'execution-and-recovery': ['02-building-harnesses/04-execution-and-recovery.md', 'experiments/recovery/README.md'],
  verification: ['02-building-harnesses/05-verification-and-acceptance.md'], 'authority-and-safety': ['02-building-harnesses/06-authority-and-safety.md'],
  'parallel-work': ['02-building-harnesses/07-parallel-work.md'], 'observability-and-cost': ['02-building-harnesses/08-observability-and-cost.md'],
  'worked-example': ['02-building-harnesses/09-worked-example.md'],
  'case-coding': ['03-case-studies/coding.md', 'experiments/coding/README.md', 'experiments/selection-outcomes/README.md'],
  'case-execution': ['03-case-studies/execution.md'], 'case-context': ['03-case-studies/context.md'],
  'case-search-skills': ['03-case-studies/search-and-skills.md', 'experiments/certificate/README.md'],
  'case-design': ['03-case-studies/design.md', 'experiments/native-editing/README.md', 'experiments/visual/editability.md'],
  'case-opendesign': ['03-case-studies/opendesign.md'],
  'case-video': ['03-case-studies/video.md', 'experiments/visual/README.md', 'experiments/temporal/README.md', 'experiments/media-judgment/README.md'],
  'case-embodied': ['03-case-studies/embodied-control.md', 'experiments/embodied/README.md'],
  'case-support': ['03-case-studies/customer-support.md', 'experiments/dual-control/README.md'],
  'case-research': ['03-case-studies/evidence-research.md', 'experiments/citation-support/README.md'],
  'case-analytics': ['03-case-studies/analytical-work.md', 'experiments/analytical-work/README.md'],
  'cross-domain': ['03-case-studies/cross-domain-lessons.md'],
  'existing-agents': ['04-building-on-existing-agents/README.md'],
  'claude-code-worker': ['04-building-on-existing-agents/claude-code.md', 'experiments/closed-workers/README.md'],
  'codex-worker': ['04-building-on-existing-agents/codex.md', 'experiments/codex-protocol/README.md'],
  'antigravity-worker': ['04-building-on-existing-agents/antigravity.md'],
  'github-action': ['04-building-on-existing-agents/github-action-case.md'],
  'open-weight-serving': ['04-building-on-existing-agents/open-weight-serving.md', 'experiments/serving-boundary/README.md'],
  'evaluating-harnesses': ['05-evaluation/evaluating-harnesses.md', 'experiments/evaluation/README.md'],
  'study-guide': ['06-study-guide/learning-path.md'],
  experiments: ['experiments/README.md'], method: ['research-notes/method.md'],
  'open-questions': ['research-notes/open-questions.md'], sources: ['research-notes/sources.md'],
};
const RED = [
  /\bat its (heart|core)\b/i, /\bdelve/i, /\btapestry\b/i, /\blandscape\b/i, /\bseamless/i, /\brobust(ly|ness)?\b/i,
  /\bpowerful\b/i, /\bcutting-edge\b/i, /\bgame-chang/i, /\binterestingly\b/i, /\bimportantly,/i, /\bit is worth noting\b/i,
  /\blet's\b/i, /\bdive (in|into)\b/i, /\bin this section,? we\b/i, /\bnavigat(e|ing) the\b/i, /\bunlock/i, /\bleverag/i,
  /\bcrucial(ly)?\b/i, /\bnuanced?\b/i, /\bholistic\b/i, /\bparadigm\b/i, /\bembark/i, /\brealm\b/i, /\bunderscore/i,
  /\bpivotal\b/i, /\bintricate/i, /\bmeticulous/i, /\bdelicate\b/i, /\bbeating heart\b/i, /\bfurthermore\b/i, /\bmoreover\b/i,
];
const words = (s) => (s.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
const appendix = new Set(['glossary', 'experiments', 'method', 'open-questions', 'sources', 'source-notes', 'preface', 'study-guide']);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : book.parts.flatMap((p) => p.chapters.map((c) => c.id));
const rows = [];
for (const id of ids) {
  const f = path.join(ROOT, 'content', `${id}.md`);
  if (!fs.existsSync(f)) continue;
  const text = fs.readFileSync(f, 'utf8');
  const body = text.replace(/^---[\s\S]*?---/, '');
  const prose = body.replace(/```[\s\S]*?```/g, '').replace(/^\|.*$/gm, '');
  const w = words(prose.replace(/\[\[[^\]]*\]\]/g, 'x'));
  const src = (SOURCES[id] || []).reduce((n, s) => n + (fs.existsSync(path.join(REPO, s)) ? words(fs.readFileSync(path.join(REPO, s), 'utf8')) : 0), 0);
  const issues = [];
  if (!/^---\s*\nsummary:/m.test(text)) issues.push('no summary front matter');
  if (/^# /m.test(body.replace(/```[\s\S]*?```/g, ''))) issues.push('has # title');
  if (!appendix.has(id)) {
    if (!/::: takeaways/.test(body)) issues.push('no takeaways');
    const ex = (body.match(/::: exercise/g) || []).length;
    if (ex < 3) issues.push(`${ex} exercises`);
    if (!/^## Sources/m.test(body)) issues.push('no Sources');
  }
  const ev = (body.match(/\[\[ev:/g) || []).length;
  for (const re of RED) { const m = prose.match(new RegExp(re.source, 'gi')); if (m) issues.push(`"${m[0]}"×${m.length}`); }
  const paras = prose.split(/\n\s*\n/);
  const dashy = paras.filter((p) => (p.match(/—/g) || []).length > 2).length;
  if (dashy) issues.push(`${dashy} paras with >2 em-dashes`);
  const semis = paras.filter((p) => (p.match(/;/g) || []).length > 2).length;
  if (semis) issues.push(`${semis} paras with >2 semicolons`);
  const arrows = (prose.match(/[→⇒←]/g) || []).length;
  if (arrows) issues.push(`${arrows} arrow glyphs`);
  const figs = (body.match(/::: figure/g) || []).length;
  rows.push({ id, words: w, src, ratio: src ? (w / src).toFixed(2) : '', ev, figs, issues: issues.join('; ') });
}
console.table(rows);
// figure modules: glyph check
for (const f of fs.readdirSync(path.join(ROOT, 'figures'))) {
  const s = fs.readFileSync(path.join(ROOT, 'figures', f), 'utf8');
  const bad = s.match(/[→⇒←τ✓✗]/g);
  if (bad) console.log(`figure ${f}: non-Latin glyphs ${[...new Set(bad)].join(' ')}`);
}
