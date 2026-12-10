# Flags from writer a

Chapters: `the-harness-loop`, `where-capability-comes-from`, `design-method`, `glossary`.

## the-harness-loop: evidence label for the Agentless replay and the HAL trace audit

- **Files and lines:** `01-foundations/02-the-harness-loop.md` line 105 ("*our reproduction*" for the Agentless replay); `02-building-harnesses/01-design-method.md` lines 143–144 (HAL trace inspection and Agentless replay listed as "our reproduction"); `02-building-harnesses/02-actions-and-tool-interfaces.md` lines 102 and 143 (HAL trace inspection, "our reproduction"); against `experiments/README.md` lines 47–53, which list `coding` and `evaluation` under "Re-analyses of real external data".
- **Problem:** the chapter sources label both analyses "our reproduction", while the experiments index classifies them as re-analyses of released data. The book has separate labels for these (`[[ev:ours]]` and `[[ev:reanalysis]]`).
- **What I did:** used `[[ev:reanalysis]]` for both in Chapters 2 and 4, matching `case-coding` and `evaluating-harnesses`, and added a short `source-note` at the end of the section "A preview: what a pass can and cannot tell you" in Chapter 2.

## design-method: the operation key is named but not in the example record

- **Files and lines:** `02-building-harnesses/01-design-method.md` lines 67–80 (the example YAML record) and lines 82–85 ("Three terms in this record recur throughout this part", including "An **operation key** belongs to this one user intent"); `02-building-harnesses/09-worked-example.md` line 60 (the `intent` field: "The operation key belongs to this intent through retries").
- **Problem:** the source says the three terms appear "in this record", but the record has a revision (`r17`) and allowed effects and no operation-key field. Only the worked example says how the key relates to the record.
- **What I did:** kept the three terms. Added a `source-note` after them in Chapter 4 ("Define the work and the proof together") saying the chapter reads `intent: title-edit-218` as the identity the operation key is tied to, following the worked example.

## design-method: evidence labels for the four cited experiments

- **Files and lines:** `02-building-harnesses/01-design-method.md` lines 143–146 (HAL trace inspection, Agentless replay, recovery experiment and decoded-frame test, each "(our reproduction)"); against `experiments/README.md`, which lists `coding` and `evaluation` as re-analyses and `recovery` and `temporal` as demonstrations by construction (also `experiments/recovery/README.md` line 13 and `experiments/temporal/README.md` line 11).
- **Problem:** same mismatch as above, extended to the two demonstrations.
- **What I did:** used `[[ev:reanalysis]]` for the HAL trace and the Agentless replay and `[[ev:demo]]` for the recovery and decoded-frame experiments, and added a `source-note` at the end of "What the cited experiments show" in Chapter 4.
