# Flags from writer c

Chapters: `verification`, `authority-and-safety`, `parallel-work`, `observability-and-cost`.

## verification: evidence labels for the three observationally equivalent pairs

- **Files and lines:** `02-building-harnesses/05-verification-and-acceptance.md` line 30 ("Our experiments include three such pairs (*our reproduction*)") and lines 32–34; against `experiments/README.md` lines 35–39 (temporal and visual/editability listed under "Demonstrations by construction") and lines 47–49 (certificate listed under "Re-analyses of real external data"); `experiments/visual/editability.md` and `experiments/temporal/README.md`.
- **Problem:** the source gives all three pairs one label, "our reproduction". The experiments index puts two of them in a different class (demonstrations by construction) and the third in another (re-analysis of released data). The book has a separate label for each class.
- **What I did:** used `[[ev:demo]]` for the editability and temporal pairs and `[[ev:reanalysis]]` for the cap-set certificate check, and added a `source-note` after the three pairs in "How to test a check". The owner chapters (`case-design`, `case-video`, `case-search-skills`) may want the same labels so the book is consistent.

## verification: two descriptions of how OpenAI chose its 138 audited issues

- **Files and lines:** `02-building-harnesses/05-verification-and-acceptance.md` line 85 and `03-case-studies/coding.md` line 194 ("chosen **because o3 failed to solve them consistently**"); `05-evaluation/evaluating-harnesses.md` line 117 ("chosen because o3 succeeded on them inconsistently across repeated runs").
- **Problem:** "failed to solve them consistently" can be read as "always failed", while the evaluation chapter says o3 sometimes succeeded and sometimes failed. The two readings describe different selections.
- **What I did:** wrote "chosen because o3 did not solve them reliably across repeated runs", which matches the more precise wording, and added a `source-note` after the two audit bullets in "Tests and maintainers disagree in both directions". I did not check the OpenAI page itself.

## verification: citation for the next-task check does not support it

- **Files and lines:** `02-building-harnesses/05-verification-and-acceptance.md` line 127 (cites `06-study-guide/learning-path.md`); `06-study-guide/learning-path.md` (no mention of the next-task check, of human work that survives, or of the first correction); `02-building-harnesses/08-observability-and-cost.md` lines 102–110 (the same recommendation, uncited).
- **Problem:** the cited file does not contain the recommendation, so the claim has no source beyond the study's own advice.
- **What I did:** labeled the recommendation `[[ev:design]]` and added a short `source-note` at the end of "Check the result with the next real task".
- **Same issue in `observability-and-cost`:** the next-task check is also labeled `[[ev:design]]` there, with a cross-reference to the verification section and no second source-note.

## observability-and-cost: "mandatory planner" is not supported elsewhere in the study

- **Files and lines:** `02-building-harnesses/08-observability-and-cost.md` line 95 ("A context-reset heuristic or mandatory planner can lose its value on a stronger model", citing the long-running application experiments); against `02-building-harnesses/03-context-and-memory.md` line 117, `03-case-studies/context.md` line 88 and `02-building-harnesses/07-parallel-work.md` line 98, which cite the same report as describing dropping explicit context resets for a different model and later simplifying sprint boundaries. No file in the study mentions a planner in connection with that report.
- **Problem:** the planner example may not come from the cited report. I did not check the report itself.
- **What I did:** attributed to the report only the context-reset and sprint-boundary changes (`[[ev:builder]]`), kept "a mandatory planning step" as a generic example of an aid to re-test, and added a `source-note` in "Model upgrades: a chance to remove workarounds".
