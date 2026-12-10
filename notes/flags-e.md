# Flags from writer e

Chapters: `case-execution`, `case-context`, `case-search-skills`.

## case-execution: evidence label for the recovery experiment

- **Files and lines:** `03-case-studies/execution.md` line 91 ("(our reproduction)"); `02-building-harnesses/04-execution-and-recovery.md` lines 39 and 166 ("*our reproduction*"); against `experiments/recovery/README.md` line 13 ("This is a **demonstration by construction**: a small deterministic fixture built to expose one failure window") and `experiments/README.md` line 35 onward, which lists `recovery` under "Demonstrations by construction".
- **Problem:** the two chapter sources label the crash experiment "our reproduction", while the experiment's own README and the experiments index classify it as a demonstration by construction. The book has separate labels for these (`[[ev:ours]]` and `[[ev:demo]]`), so the choice is visible to the reader.
- **What I did:** used `[[ev:demo]]` (controlled demonstration) throughout Chapter 14, because the fixture was built to show that a mechanism exists, and added a short `source-note` in the section "A crash can make a checkpointed graph submit twice". The owner chapter (`execution-and-recovery`) may want to make the same choice so the book is consistent.

## case-search-skills: evidence label for the certificate experiment

- **Files and lines:** `03-case-studies/search-and-skills.md` line 66 ("Checking a FunSearch result independently (our reproduction)"); against `experiments/README.md` lines 47–49, which list `certificate` under "Re-analyses of real external data".
- **Problem:** the case study labels the cap-set check "our reproduction", while the experiments index classifies it as a re-analysis of released data. The book has separate labels (`[[ev:ours]]` and `[[ev:reanalysis]]`).
- **What I did:** used `[[ev:reanalysis]]` throughout Chapter 16, because the check re-counts an artifact DeepMind released and does not rerun FunSearch, and added a `source-note` at the start of the section "Checking a FunSearch result independently".

## case-search-skills: cited open-questions entry does not exist

- **Files and lines:** `03-case-studies/search-and-skills.md` line 127 ("This experiment has not been run ([open questions](../research-notes/open-questions.md))"); `research-notes/open-questions.md`, whose six numbered questions and closing sections contain no entry about labeling skills or testing retrieval and execution separately.
- **Problem:** the case study cites a file for its proposed skill-labeling experiment, but that file does not describe the experiment.
- **What I did:** described the experiment from the case study alone, labeled it `[[ev:proposed]]`, and added a `source-note` after it in the section "An open experiment".
