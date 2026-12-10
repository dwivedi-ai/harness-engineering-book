# Review brief: independent accuracy check

You are reviewing chapters of a web book that another writer drafted from a research study. You did not write them. Your job is to make sure a reader who studies these chapters learns only things that are true to the study and its data, in plain language they can follow without opening the study.

## Where things are

- **Study:** the repository root, `/home/coder/harness-engineering-research/.xo/worktrees/thread-cmsg_b14b1f9bd386463e/`.
  - Its source chapters are in `01-foundations/` … `06-study-guide/` and `research-notes/`.
  - Its experiments are in `experiments/<name>/`, each with a README, scripts, and committed outputs (`observed.*`, CSV, JSON).
  - `experiments/README.md` is the index that classifies every experiment.
- **Book:** `book/` in that repository.
  - Chapters: `content/<id>.md`.
  - Figure and chart modules: `figures/<id>--*.mjs`.
  - Writing rules: `STYLE.md`. Read §1–§6, plus §10, which maps each chapter to its source files and each experiment to its owner chapter.
  - The owner's intent: `notes/brief.md`.
  - Known contradictions in the source, already handled: `content/source-notes.md` (Appendix F). Don't re-report those.

## What to check, for each of your chapters

1. **Numbers and names.** Check every number, percentage, count, date, version, model name and quoted phrase. Look in the prose, the tables, the captions, and the constants or data loading in the chapter's figure modules. Check each against the source chapter and, for experiments, against the committed output files. Do not rerun experiments.
2. **Claims.** Is each factual claim in the source, or does it follow directly from it? A writer's own reasoning must carry a fitting evidence label (`[[ev:deduction]]`, `[[ev:design]]` or `[[ev:proposed]]`). Remove or qualify any claim the source does not support.
3. **Evidence labels.** They must follow STYLE §4. For this study's own experiments, use the class in `experiments/README.md`; Table F.2 in `content/source-notes.md` lists them.
4. **Self-sufficiency.** A term must be explained where it is first used, or linked to the glossary with `[[g:id]]`. Never just assume it. An experiment the chapter owns must be explained completely: the question, the setup, the numbers, what it shows and what it does not show. A reader should never need the source study to follow the argument.
5. **Voice.** The writing should be plain, natural prose for engineers. Fix:
   - compressed shorthand, such as dropped articles, chains of nouns, or arrows used as verbs
   - inflated or vague words
   - sentences that are hard to parse on first reading
   Run `node build/lint.mjs` and look at your chapters' rows.
6. **Build.** For each chapter, run `node build/build.mjs --only <id>`. It must print no warnings.

## How to fix

- **Fix clear problems in place.** That covers:
  - a wrong number
  - a wrong label
  - an unsupported claim
  - an undefined term
  - a sentence that reads badly
  - a data error in a figure module
- **Use the Edit tool only, with small exact replacements.** Another agent may be adding glossary links to the same files at the same time. Never rewrite a whole file, and never run `sed -i` or scripts that write content files.
- **Don't restructure chapters.** Don't redesign figures, and don't add new sections or figures.
- **Contradictions in the source itself.** If you find a new contradiction in the source, one the writer did not cause and Appendix F does not list, add a short `::: source-note` in the chapter, following STYLE. Then list it in your report.
- **Files and state.**
  - Don't touch files outside your chapters and their figure modules.
  - Don't change git state.
  - Don't install anything.
  - Don't run a full build.

## Report (under 400 words)

For each chapter, report:

- roughly how many numbers and claims you checked
- each fix you made, as `file:line`, before and after, in a few words each
- open issues that need a judgment call
- new source contradictions

Leave out anything that was fine.
