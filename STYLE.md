# Writing guide for the book

This guide is for anyone (human or agent) writing a chapter of *Harness Engineering*. Read all of it before writing. Then read `content/what-is-a-harness.md`, which is the model chapter: match its voice, density and structure.

## 1. Who the reader is and what they want

The reader is a working software engineer. They know programming, Git, HTTP APIs, databases, tests and processes. They may never have built an agent. They want to **master building agent harnesses** by studying this book closely, the way one studies a good research paper or textbook.

So every chapter must be:

- **Self-sufficient.** A reader who opens this chapter cold must be able to follow it. When a system, benchmark or paper appears (SWE-bench, LangGraph, τ²-bench, FunSearch, ACP…), say in a sentence or two what it is and why it matters here. When a term from another chapter appears, either define it again briefly or link it with `[[g:term]]`. Never rely on "as everyone knows".
- **Complete.** Every fact, number, mechanism, caveat and example in the source material for this chapter must appear in the chapter, unless it is truly redundant. Do not summarize away detail. If the source explains a mechanism in three steps, the book explains it in at least three steps. Experiments that belong to the chapter are explained in full: the question, the setup, what was observed (with the numbers), and what it does and does not show.
- **Dense but not compressed.** No padding, no repetition for its own sake, no throat-clearing. But also no telegraphic shorthand. Write full sentences that connect to each other. Explain *why* each step follows. Density comes from content, not from squeezing words out.

## 2. Voice

Write the way a clear, careful senior engineer explains something to a respected colleague.

- Plain words. Short to medium sentences. One idea per sentence where possible.
- Natural flow: each paragraph should follow from the one before. Use simple connectives ("So", "But", "This means", "For example", "In other words") rather than headings to carry the argument.
- Active voice. "The harness checks the call" not "The call is checked".
- Concrete before abstract. Open a section with a specific case, then state the general point.
- Name things precisely and keep the name. If you call it the "acceptance check", do not switch to "final validation" two paragraphs later.
- "We" means the authors of this study (e.g., "we replayed the ranker"). Address the reader as "you" when giving guidance.

Do **not**:

- Use metaphors, poetic phrasing, dramatic openers or rhetorical flourishes ("At its heart…", "a delicate dance", "the beating heart of", "a tapestry", "navigate the landscape").
- Use filler or signposting ("In this section we will explore…", "It is worth noting that…", "Interestingly,", "Importantly,", "Let's dive in").
- Use stacked noun phrases or invented compressed terms ("evidence-freshness invalidation policy surface"). Unpack them into a sentence.
- Use em-dash chains or semicolon chains. One em-dash pair per paragraph at most; prefer commas, colons or a new sentence.
- Use marketing words (powerful, seamless, robust, cutting-edge, game-changing).
- Overuse bold. Bold a term only at its definition, or a short lead-in phrase in a list.
- Write bullet lists where a paragraph would explain better. Lists are for genuinely parallel items (steps, options, checklist items). Reasoning belongs in prose.

Spelling: American English (the source uses it). Numbers: digits for all measured quantities ("38 of 87 patches"), words for small counts in running prose ("three questions").

## 3. Faithfulness to the source

The source material is the study in this repository. Your chapter is a rewrite of specific source files (listed in your assignment), plus the experiments that belong to it.

- **Do not invent facts.** No new numbers, results, dates, versions, quotes, product behaviors or citations. Every empirical claim must come from the source files or the committed experiment results.
- **You may add explanation.** Background that any competent engineer would accept (what idempotency is, what a checkpoint is, how a two-phase commit works, what a benchmark is) is welcome when it makes the chapter self-sufficient. Keep it brief and clearly general, not a claim about a specific system.
- **Keep the evidence labels** (see §5). Every empirical claim carries one.
- **Check numbers against the data.** When a chapter quotes a number from an experiment, open the experiment's README and its `observed.*` file and confirm the number. If they disagree, see the next point.
- **Flag problems, do not paper over them.** When the source contradicts itself (two files give different numbers, versions, or claims), has a gap (a claim without a source, a number that cannot be checked, a referenced file that does not exist), or the README and data disagree:
  1. In the chapter, add a `::: source-note` callout at the relevant point that states plainly what disagrees with what, and which reading the chapter uses and why. Keep it short and factual.
  2. Append an entry to your flags file `notes/flags-<your-agent-name>.md` with: chapter id, the files and lines involved, what the problem is, and what you did. These are compiled into the book's "Notes on the source material" appendix.
  Do not flag matters of taste. Flag only things a careful reader would want to know.

## 4. Chapter structure

Every chapter is one Markdown file `content/<id>.md` with YAML front matter:

```markdown
---
summary: >-
  Two or three sentences that tell the reader what the chapter establishes. This appears
  under the title in larger type, like an abstract. State results, not intentions.
---
```

Do not write a `#` title; the build adds it. Then:

1. **Opening** (no heading): two to four paragraphs. Start with a concrete case or the problem, then say what the chapter will establish and how it connects to the previous chapters.
2. **Body sections** with `##` headings, `###` for subsections. Headings are plain, specific phrases ("Where run state lives", not "State: A Deep Dive"). No numbering in headings; the case-study template's "1. The question" numbering is dropped.
3. **Key takeaways**: a `::: takeaways` callout with 4–7 bullet points. Each is a full sentence that could stand alone.
4. **Check your understanding**: a `## Check your understanding` section with 3–6 `::: exercise` blocks. Each has the question, then a line with `---`, then a worked answer of one to three paragraphs. Keep the source's questions and add answers derived only from the chapter. Add a question if an important idea has none.
5. **Sources**: a `## Sources` section listing the primary sources the chapter relies on, as a bullet list of links with a few words on what each is (e.g. "SWE-agent paper (Yang et al., 2024), Tables 2–3 and §5.1"). Include links to the repository experiments with `[[repo:experiments/x/README.md|Experiment: title]]`.

Case-study chapters follow this order of body sections: the question; background (what the system is); how it works (the loop, with a diagram); what the evidence shows; lessons for harness builders; limits of the evidence.

Length: whatever completeness requires. Most chapters land between 3,000 and 6,000 words. A chapter much shorter than its source material has probably lost content.

## 5. Markup reference

Standard Markdown (CommonMark + tables + footnotes `[^1]`). Inline HTML is allowed but rarely needed. Typographic quotes are automatic.

**Evidence labels** — place right after the claim or at the start of the paragraph that reports it:

| Markup | Shows | Use for |
| --- | --- | --- |
| `[[ev:measured]]` | Measured by the authors | Numbers from a paper's own experiments |
| `[[ev:builder]]` | Builder report | A company's account of its own system |
| `[[ev:ours]]` | Our reproduction | Something this study ran itself |
| `[[ev:reanalysis]]` | Our re-analysis | This study re-counted or replayed released data |
| `[[ev:demo]]` | Controlled demonstration | A fixture built to expose one mechanism |
| `[[ev:source]]` | Source inspection | Read from code at a pinned revision |
| `[[ev:spec]]` | Specification | What a published spec says |
| `[[ev:docs]]` | Documentation | Vendor documentation |
| `[[ev:firsthand]]` | Firsthand accounts | User reports |
| `[[ev:design]]` | Design recommendation | The study's advice |
| `[[ev:deduction]]` | Engineering deduction | Reasoned, not measured |
| `[[ev:proposed]]` | Proposed, not run | A proposed experiment |

**Cross-references** — never hard-code "Chapter 7" or file names:

- `[[ch:verification]]` → "Chapter 8" (linked). `[[cht:verification]]` → "Chapter 8, *Verification and acceptance*". `[[ch:verification|the verification chapter]]` → custom text. `[[ch:verification#the-end-to-end-argument]]` → links to a section (anchor = heading text lowercased, spaces to hyphens, punctuation removed).
- `[[fig:harness-loop]]` → "Figure 2.1". `[[tab:four-events]]` → "Table 2.1".
- `[[g:projection]]` → the word "projection" linked to the glossary with a hover definition. `[[g:projection|model view]]` for custom text. Use on the first mention of a glossary term in a chapter when the term was defined elsewhere. Glossary ids are listed in §11. The glossary is written in parallel with the chapters, so "unknown glossary term" warnings are expected until it exists; use only ids from §11.
- `[[repo:experiments/coding/README.md|the replay experiment]]` → link to a file in the repository.

Chapter ids are in `book.yml`.

**Callouts**:

```markdown
::: note Optional title
Text.
:::

::: source-note
What disagrees with what, and which reading this chapter uses.
:::

::: example Optional title
A worked example set apart from the argument.
:::

::: definition Term
A formal definition worth setting apart (use sparingly; most definitions belong in running prose).
:::

::: takeaways
- ...
:::

::: exercise
Question text.

---

Worked answer.
:::
```

**Numbered tables** (use for any table the text refers to, or any table that carries results):

```markdown
::: table {#tab:four-events}
**Four events to tell apart.** Caption text: what the table shows and how to read it.

| # | Event | Example question |
| --- | --- | --- |
| 1 | ... | ... |
:::
```

Add `wide` inside the braces (`{#tab:x wide}`) for tables with many columns. Small inline tables without captions are fine for simple lookups.

**Figures** (diagrams and charts):

```markdown
::: figure {#fig:harness-loop src="harness-loop" wide}
**The harness loop.** One or two sentences that tell the reader what to look at and what it shows.
:::
```

`src` names a module `figures/<src>.mjs` (or a static `figures/<src>.svg`). Name figure files with the chapter id as a prefix: `figures/the-harness-loop--loop.mjs`. The caption starts with a bold title sentence.

## 6. Diagrams

Use diagrams wherever structure is easier to see than to read: loops, layers, sequences of messages between components, timelines of a crash and recovery, architectures, data flow, before/after states. A typical chapter has two to five figures. Do not add decorative figures.

Write diagrams as JS modules with the helper in `build/lib/diagram.mjs`. Read that file's header for the API. Pattern:

```js
import { Diagram } from '../build/lib/diagram.mjs';
export default function () {
  const d = new Diagram(680, 240);                 // viewBox; 680 = text column, 900 = wide figure
  d.box('model', { x: 20, y: 90, w: 150, h: 56, text: 'Model', sub: 'proposes an action', kind: 'accent' });
  d.box('harness', { x: 260, y: 90, w: 160, h: 56, text: 'Harness', sub: 'validates, dispatches' });
  d.arrow('model.right', 'harness.left', { label: 'tool call' });
  return d.render('Model sends a tool call to the harness');   // aria label
}
```

Rules:

- Use the box kinds for meaning, consistently across the book: `accent` (blue) = the model or the thing in focus; `warm` = the user, human or external authority; `green` = a check or verifier that passes, or durable/authoritative state; `red` = a failure, a crash, a wrong result; `muted` = context or background components; `ghost` = optional or hypothetical.
- Keep text short inside boxes (a title and at most two sub-lines). Text does not wrap automatically: size boxes to fit (≈7.5px per character at 14px, ≈6.5px at 12px).
- Leave at least 20px between boxes. Arrows must not cross text.
- Everything must be legible at 680px wide: no text smaller than 11px.
- Inside SVG text use plain Latin characters only. The book loads only the Latin subset of DM Sans, so arrows (→ ⇒), Greek letters (τ) and other symbols render through a fallback font, and in the build machine's screenshots they appear as empty boxes. Write "to", "then" or draw an arrow instead. The same applies to prose: prefer words to arrow glyphs.
- **Always render and look.** After building, screenshot the figure (`node build/shot.mjs <chapter-id> --fig <anchor>`; the anchor is the figure id with `:` replaced by `-`, e.g. `fig-harness-loop`) and view the PNG. Fix overlaps, clipped text and crowded arrows. Check dark mode too (`--dark`).

### Diagrams designed in vanGogh

The owner prefers book diagrams designed in vanGogh, the local design tool (its API runs at `http://127.0.0.1:7410`). The style brief that makes a vanGogh design match this book is in `notes/vangogh-figure-brief.md`: the palette above, DM Sans, box kinds, and arrow and label rules. Prepend it to each figure's own brief. vanGogh exports only PNG, JPG and PDF, so convert the design's layer tree to SVG instead: save `GET /api/files/<id>/document` as JSON and run `node build/vg-to-svg.mjs design.json figures/<chapter>--<name>.svg --label "<aria label>"`. The converter maps the palette's hex colours to the theme variables, so the figure follows light and dark mode, and it warns about any colour outside the palette. Save the result as a static `figures/<src>.svg`. For a chart, keep the `.mjs` module so the reader still gets the data table, and have it read the converted SVG (see `figures/case-devin--fusion-cost.mjs`). Check the vanGogh PNG and the built page in both themes.

## 7. Charts

Make a chart when a chapter reports numbers that are easier to compare visually: counts across conditions, paired outcomes, before/after, distributions. The data must come from the committed results in `experiments/*/observed.*` (or other committed CSV/JSON in that experiment's folder), read at build time, never retyped by hand when a file exists. If a number exists only in the README (or a paper), you may put it in a chart module as a constant, with a comment naming the source line.

Use `build/lib/chart.mjs`. Available forms: `hbar` (one series, horizontal bars), `hstack` (stacked horizontal bars, counts or percent), `hgroup` (grouped bars), `diverging` (bars around zero), `dumbbell` (before → after), `waffle` (one square per unit, for counts out of a whole), `cellGrid` (categorical grid, e.g. caught/missed), `columns`. Each returns `{ svg, table }`; return that object (optionally with `source: 'Data: experiments/x/observed.csv'`) from your module so the reader gets a "Show the data" table.

```js
import path from 'node:path';
import { readCSV, hstack } from '../build/lib/chart.mjs';
export default function ({ repo }) {
  const rows = readCSV(path.join(repo, 'experiments/x/observed.csv'));
  const out = hstack({ rows: [...], series: [{ name: 'Resolved', cls: 's1' }, { name: 'Unresolved', cls: 's2' }] });
  return { ...out, source: 'Data: <code>experiments/x/observed.csv</code>' };
}
```

Chart rules (from the book's data-visualization guide):

- Pick the form by the job: magnitude → bars; part of a whole → stacked bar or waffle; change per item → dumbbell; sign → diverging.
- Colors: series classes `s1`…`s8` in that fixed order (blue, orange, aqua, yellow, magenta, green, violet, red). `s-muted` for context. Never cycle or invent colors. For one series use `s1`. To emphasize one item, color it `s1` and the rest `s-muted`.
- A legend whenever there are two or more series. Label values selectively (bar ends), never every point.
- One axis only. No dual axes. No pies or donuts.
- Every chart has a caption that states what the reader should conclude, and the data table.
- Render and look at it (same screenshot command). Check that labels fit and nothing overlaps, in light and dark.

## 8. Build and check

```
cd book
node build/build.mjs --only <chapter-id>     # build one chapter (fast)
node build/shot.mjs <chapter-id> --full      # whole-page screenshot -> .shots/
node build/shot.mjs <chapter-id> --fig fig-x # one figure
node build/shot.mjs <chapter-id> --y '#some-heading'   # one screen, scrolled to an anchor
node build/shot.mjs <chapter-id> --fig fig-x --dark    # dark mode
node build/shot.mjs <chapter-id> --fig fig-x --width 390   # phone width
```

Several writers build at the same time, so always build with `--only <your-chapter-id>`; never run the full build. A full-page screenshot of a long chapter is too tall to read when downscaled, so look at figures one by one and at a few screens with `--y`.

The build prints warnings for unknown references, missing figures and unknown anchors. A finished chapter builds with no warnings of its own. References to chapters not yet written are fine.

Do not edit `build/`, `assets/`, `book.yml` or other people's chapters. If you need a build feature, say so in your final report.

## 9. Final self-check before you hand in

1. Did every fact, number and caveat from the source files make it in? Compare section by section.
2. Is every number checked against the experiment data, and does every empirical claim carry an evidence label?
3. Could an engineer who has read nothing else follow this chapter?
4. Read three random paragraphs aloud in your head. Do they sound like a person explaining, with no metaphors, filler or compressed phrasing?
5. Do the figures render cleanly in light and dark mode?
6. Are contradictions and gaps flagged in the chapter and in your flags file?

## 10. Source files and chapter ids

The source study links between its own files with relative Markdown links. In the book, replace each such link with a cross-reference to the chapter id below (`[[ch:id]]` or `[[cht:id]]`), and links to experiments with `[[repo:experiments/<name>/README.md|...]]` or `[[ch:experiments#<anchor>]]`.

| Source file | Book chapter id |
| --- | --- |
| `README.md` | `preface` |
| `01-foundations/01-what-is-a-harness.md` | `what-is-a-harness` |
| `01-foundations/02-the-harness-loop.md` | `the-harness-loop` |
| `01-foundations/03-where-capability-comes-from.md` | `where-capability-comes-from` |
| `01-foundations/glossary.md` | `glossary` |
| `02-building-harnesses/01-design-method.md` | `design-method` |
| `02-building-harnesses/02-actions-and-tool-interfaces.md` | `actions-and-tools` |
| `02-building-harnesses/03-context-and-memory.md` | `context-and-memory` |
| `02-building-harnesses/04-execution-and-recovery.md` | `execution-and-recovery` |
| `02-building-harnesses/05-verification-and-acceptance.md` | `verification` |
| `02-building-harnesses/06-authority-and-safety.md` | `authority-and-safety` |
| `02-building-harnesses/07-parallel-work.md` | `parallel-work` |
| `02-building-harnesses/08-observability-and-cost.md` | `observability-and-cost` |
| `02-building-harnesses/09-worked-example.md` | `worked-example` |
| `03-case-studies/README.md` | (case-study index; used by the preface and `cross-domain`) |
| `03-case-studies/coding.md` | `case-coding` |
| `03-case-studies/execution.md` | `case-execution` |
| `03-case-studies/context.md` | `case-context` |
| `03-case-studies/search-and-skills.md` | `case-search-skills` |
| `03-case-studies/design.md` | `case-design` |
| `03-case-studies/opendesign.md` | `case-opendesign` |
| `03-case-studies/video.md` | `case-video` |
| `03-case-studies/embodied-control.md` | `case-embodied` |
| `03-case-studies/customer-support.md` | `case-support` |
| `03-case-studies/evidence-research.md` | `case-research` |
| `03-case-studies/analytical-work.md` | `case-analytics` |
| `03-case-studies/cross-domain-lessons.md` | `cross-domain` |
| `04-building-on-existing-agents/README.md` | `existing-agents` |
| `04-building-on-existing-agents/claude-code.md` | `claude-code-worker` |
| `04-building-on-existing-agents/codex.md` | `codex-worker` |
| `04-building-on-existing-agents/antigravity.md` | `antigravity-worker` |
| `04-building-on-existing-agents/github-action-case.md` | `github-action` |
| `04-building-on-existing-agents/open-weight-serving.md` | `open-weight-serving` |
| `05-evaluation/evaluating-harnesses.md` | `evaluating-harnesses` |
| `06-study-guide/learning-path.md` | `study-guide` |
| `experiments/README.md` and every `experiments/*/README.md` | `experiments` (appendix) |
| `research-notes/method.md` | `method` (appendix) |
| `research-notes/open-questions.md` | `open-questions` (appendix) |
| `research-notes/sources.md` | `sources` (appendix) |
| (compiled from `notes/flags-*.md`) | `source-notes` (appendix) |

**Which chapter explains each experiment in full.** One chapter owns each experiment and explains it completely: question, setup, what was observed with the numbers, a chart where numbers are compared, what it shows and what it does not. Every other chapter that uses the experiment summarizes the relevant result in a paragraph, with its evidence label, and points to the owner with `[[ch:<owner-id>]]`. The `experiments` appendix gives every experiment a compact, uniform entry.

| Experiment folder | Owner chapter |
| --- | --- |
| `experiments/coding` | `case-coding` (Chapter 1 retells one case from it) |
| `experiments/selection-outcomes` | `case-coding` |
| `experiments/evaluation` (HAL) | `evaluating-harnesses` |
| `experiments/recovery` | `execution-and-recovery` |
| `experiments/certificate` | `case-search-skills` |
| `experiments/native-editing` | `case-design` |
| `experiments/visual/editability.md` | `case-design` |
| `experiments/visual` (FilmAgent script audit) | `case-video` |
| `experiments/temporal` | `case-video` |
| `experiments/media-judgment` | `case-video` |
| `experiments/embodied` | `case-embodied` |
| `experiments/dual-control` | `case-support` |
| `experiments/citation-support` | `case-research` |
| `experiments/analytical-work` | `case-analytics` |
| `experiments/closed-workers` | `claude-code-worker` (and `antigravity-worker` for its part) |
| `experiments/codex-protocol` | `codex-worker` |
| `experiments/serving-boundary` | `open-weight-serving` |

## 11. Glossary ids

The glossary page (`content/glossary.md`) has one `### Term` heading per entry. A term's id is its heading text lowercased with punctuation removed and spaces turned into hyphens. Short aliases also work: the term without its parenthetical, the parenthetical alone, and each part of a term written with "/" or ",". So `[[g:projection]]`, `[[g:model-view]]`, `[[g:idempotency]]`, `[[g:operation-key]]`, `[[g:verifier]]` and `[[g:aci]]` all resolve.

Terms (with their main id or the most useful alias):

- System and layers: `agent-harness`, `agent-computer-interface` (alias `aci`), `agentic-application`, `control-topology`, `evaluation-harness`, `execution-environment`, `model`, `orchestrator`, `runtime`, `scaffold`.
- Loop: `addressability`, `observation`, `observationally-equivalent-pair`, `projection` (alias `model-view`), `tool-contract`, `trajectory` (alias `rollout`), `typed-outcome`.
- Context and memory: `compaction`, `durable-state`, `invalidation` (alias `freshness`), `skill-library`.
- Execution and recovery: `checkpoint`, `effect-ledger`, `idempotency`, `operation-key`, `indeterminate-outcome`, `receipt`, `reconciliation`.
- Verification and acceptance: `admission`, `candidate-selection`, `certificate`, `collateral-change`, `delivery` (alias `acceptance`), `end-to-end-argument`, `evaluation-cascade`, `path-constraint`, `verifier`, `grader`, `oracle`, `diagnostic-oracle`.
- Authority and coordination: `dual-control`, `operation-boundary`, `read-set` (alias `write-set`).
- Measurement: `holdout` (alias `family-holdout`), `paired-comparison`, `passk` (pass@k / pass^k), `time-horizon`.

If your chapter introduces an important term that is not on this list, use plain bold at its definition and name the term in your final report so it can be added to the glossary.
