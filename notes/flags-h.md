# Flags from writer h

Chapters: `case-embodied`, `case-support`, `case-research`, `case-analytics`.

## case-support: task-basis split and locked-SIM identity cannot be checked against committed outputs

- **Files and lines:** `03-case-studies/customer-support.md` line 52 ("94 of 114 tasks use environment assertions alone, and 20 also require actions") and line 69 ("Both were the same locked-SIM task"); against `experiments/dual-control/observed.csv`, `replay.json` and `README.md`.
- **Problem:** neither number nor the task identity appears in the experiment's committed outputs or README. `replay.json` records only aggregate agreements, early terminations and passes; `replay.py` asserts that every reward basis is either assertions alone or assertions plus actions, but does not write out the per-basis counts or the task IDs of the two failures with matching databases.
- **What I did:** reported both as the case study states them and added a `source-note` after the grading figure in Chapter 21 saying they cannot be checked against the committed outputs.

## case-support: "three step-limit terminations" is narrower than what the replay script records

- **Files and lines:** `03-case-studies/customer-support.md` line 62 and `experiments/dual-control/README.md` line 74 ("three step-limit terminations received zero"); against `experiments/dual-control/replay.py` line 25, which gives zero to `termination_reason` of either `max_steps` or `too_many_errors`, and `replay.json`, which records only `early_termination: 3`.
- **Problem:** the committed output does not say which of the two limits the three runs hit, so "step-limit" cannot be confirmed from the data.
- **What I did:** the chapter says the three runs "ended at a limit" (steps or errors) and explains the wording in the same `source-note`.
