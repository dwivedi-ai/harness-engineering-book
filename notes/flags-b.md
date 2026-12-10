# Flags from writer b

Chapters: `actions-and-tools`, `context-and-memory`, `execution-and-recovery`, `worked-example`.

## execution-and-recovery: evidence label for the recovery experiment

- **Files and lines:** `02-building-harnesses/04-execution-and-recovery.md` lines 39 and 166 ("*our reproduction*" for the recovery experiment); against `experiments/recovery/README.md` line 13 ("This is a **demonstration by construction**") and `experiments/README.md` lines 35–39, which list `recovery` under "Demonstrations by construction".
- **Problem:** the source chapter labels the crash experiment "our reproduction", while the experiment's own README and the experiments index classify it as a demonstration by construction. The book has separate labels for these (`[[ev:ours]]` and `[[ev:demo]]`). The same source labels the native-editing experiment "our reproduction" (lines 111 and 167), which matches the index (`experiments/README.md` lines 41–43, "Real software, constructed inputs").
- **What I did:** used `[[ev:demo]]` for the recovery experiment in Chapters 7 and 12 and `[[ev:ours]]` for native-editing, and added a short `source-note` at the start of "The recovery experiment" in Chapter 7. This matches writer e's choice in `case-execution`.

## actions-and-tools: evidence labels for the editability check and the HAL trace inspection

- **Files and lines:** `02-building-harnesses/02-actions-and-tool-interfaces.md` lines 31 and 142 (editability check, "*our reproduction*") and lines 102 and 143 (HAL trace inspection, "*our reproduction*"); against `experiments/README.md` lines 35–39 (visual/editability under "Demonstrations by construction") and lines 47–53 (evaluation under "Re-analyses of real external data").
- **Problem:** the source gives both one label, while the experiments index puts them in two different classes, each with its own book label.
- **What I did:** used `[[ev:demo]]` for the editability check and `[[ev:reanalysis]]` for the HAL inspection, matching `case-design`, `evaluating-harnesses` and writers a and c, and added one `source-note` at the end of "Pixels can match while the artifact differs" in Chapter 5.

## context-and-memory: two undefined terms in the memory-propagation results

- **Files and lines:** `02-building-harnesses/03-context-and-memory.md` lines 56–57; `03-case-studies/context.md` lines 66–67.
- **Problem:** both files report "3 of 90 matched-sign comparisons" (the comparison without the memory edit) and "strict accuracy" without defining either term. A reader cannot tell what the 90 comparisons were, or whether 3 of 90 is comparable with 23 of 30, so the contrast cannot be checked from the study itself.
- **What I did:** quoted both exactly as the source states them, did not interpret the 3-of-90 figure as a rate or compare it with 23 of 30, and added a `source-note` after the findings in "Two failures: loss and staleness" pointing readers to the preprint (arXiv 2612.11030, §§2 and 4).
