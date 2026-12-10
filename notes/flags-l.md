# Flags from writer l

Chapters: `experiments`, `method`, `open-questions`, `sources` (appendices B to E).

## sources, experiments: two Codex CLI versions

- **Files and lines:** `03-case-studies/coding.md` lines 22, 70 and 247 (Codex CLI 0.91.0, source commit `3684bc6`); `research-notes/sources.md` line 25 (the same commit, dated "25 Jan 2026 source snapshot", no version named); `research-notes/sources.md` line 142 and `experiments/codex-protocol/README.md` (Codex CLI 0.175.0, source `e238de1`, inspected 10 Dec 2026).
- **Problem:** not a contradiction, but the case studies describe the turn loop of 0.91.0 while the experiment observed 0.175.0, about eleven months later. The research note's entry for the session loop does not say which version it is.
- **What I did:** named 0.91.0 in the `sources` entry for the session loop, with a `source-note` saying the two describe different releases; added a matching `source-note` to the `codex-protocol` entry in `experiments`. (`codex-worker` already scopes itself to 0.175.0.)

## preface (not mine): "eleven real systems"

- **Files and lines:** `README.md` line 21 ("Eleven real systems"); `03-case-studies/README.md` index (lines 21–33); `book/book.yml` description ("case studies across eleven domains").
- **Problem:** the index has eleven case chapters plus a cross-domain chapter, but those chapters examine more than twenty named systems (for example Agentless, SWE-agent tools and Codex in one case; tldraw, VFLM, Design2Code and Sketch2Code in another). "Eleven" counts cases, not systems. Design and OpenDesign are two cases in one domain.
- **What I did:** nothing in my appendices depends on the count. Whoever writes the preface or front page should say "eleven case studies".

## method: names of the evidence types

- **Files and lines:** `research-notes/method.md` lines 76–87.
- **Problem:** the note lists six evidence types and calls the first "code observation". The book uses twelve labels ("source inspection", and separate labels for reproduction, re-analysis and demonstration, plus specification, documentation and firsthand reports).
- **What I did:** kept the book's labels, added a table mapping the six types to the twelve labels, and a short `source-note`.

## open-questions: priorities promised but not given

- **Files and lines:** `research-notes/open-questions.md` line 3 ("Priority reflects how much a result could change a design choice").
- **Problem:** no question is given a priority.
- **What I did:** kept the source order, said in a `source-note` and in the table caption that the order is not a ranking.

## open-questions: "six failure points" in the recovery experiment

- **Files and lines:** `research-notes/open-questions.md` line 112; against `experiments/recovery/README.md` and `observed.csv`.
- **Problem:** the experiment has three crash points, each run against two queue contracts (six cells), not six failure points.
- **What I did:** wrote "the two local queue contracts at each of the three crash points (six cells in all)" and added a `source-note`.

## experiments: numbers with no committed output file

- **Files and lines:** `experiments/certificate/README.md` (512 rows, 130,816 pairs, 0 and 57 violating); `experiments/visual/README.md` (404/402 and 375/373 entries, 1/6/2 findings); `experiments/visual/editability.md` (19,200/0 and 76,800/6,903 pixels); `experiments/coding/README.md` line 61 onward and `experiments/selection-outcomes/README.md` line 22 (replay counts 212, 265 and 300 of 300).
- **Problem:** these experiments print their results but commit no output file, so these numbers could only be checked against the README text. All other key numbers in the appendix were checked against the committed CSV or JSON files.
- **What I did:** said in the `certificate`, `visual` and `visual/editability` entries that the numbers come from the README.

## experiments: "15 models" in the evaluation row

- **Files and lines:** `experiments/README.md` line 21; against `experiments/evaluation/hal_swe_snapshot.csv`.
- **Problem:** the snapshot has 15 model labels covering 11 distinct models (several models appear with two reasoning settings).
- **What I did:** wrote "15 labels (11 distinct models)".

## experiments: ACP permission option name

- **Files and lines:** `experiments/codex-protocol/README.md` line 48 ("Selected the `reject_once` option advertised as `cancel`"); against `experiments/codex-protocol/observed.json` lines 128–141 (offered `allow_once`, `accept_execpolicy_amendment`, `cancel`; sent `cancel`).
- **Problem:** the recorded file has no `reject_once`; only the option IDs are stored, so the README's option kind cannot be checked. Minor.
- **What I did:** wrote "choosing the option advertised as `cancel`".

## sources: Data Formulator has no date

- **Files and lines:** `research-notes/sources.md` line 177.
- **Problem:** the only entry with neither a date nor a revision.
- **What I did:** gave the revision date pinned by the experiment (15 August 2026, commit `5477f0e`, from `experiments/analytical-work/README.md`) and said that the research note gives none.
