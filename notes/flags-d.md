# Flags from writer d

Chapters: `case-coding`.

## case-coding: replay counts 212 and 265 exist only as printed output

- **Files and lines:** `experiments/coding/README.md` lines 61–63 (the three-row table 212 / 265 / 300 of 300); `experiments/selection-outcomes/README.md`, "Setup" ("With and without the flag, the replay printed 212/300, 265/300 and 300/300"); `03-case-studies/coding.md` §4.3 (the same table).
- **Problem:** no committed file (CSV, JSON or `observed.*`) records the per-variant replay counts. They appear only as program output quoted in the README. Two of the three can be cross-checked against committed data: 300 agrees with `experiments/coding/selected_patch_evidence.csv` and `experiments/selection-outcomes/decisions.csv` (the full-selection digests match), and 265 agrees with the 35 rows of `decisions.csv` (300 − 35). The 212 (voting only) can be checked only by rerunning `replay_selection.py` on the 691 MiB release.
- **What I did:** used the README values. The chart module `figures/case-coding--replay.mjs` holds them as constants with a comment naming the README lines, and a `source-note` after the replay figure in the chapter says which numbers are corroborated and which are not.

## case-coding: evidence label for the replay and audit

- **Files and lines:** `03-case-studies/coding.md` §4.3 ("Our reproduction: replaying the ranker", "Our reproduction: what evidence the selected patch carried", "Our reproduction: which of the 35 changes helped?"); against `experiments/README.md` lines 47–57, which list `coding` under "Re-analyses of real external data" (line 51) and call `selection-outcomes` mixed (line 57).
- **Problem:** the source labels the Agentless replay, the evidence audit and the selection-outcomes follow-up "our reproduction", while the experiment index classifies the replay and audit as re-analyses of released data. The follow-up mixes re-analysis (bounds from published counts, historical join) with new runs (SymPy reference tests, generated-script runs).
- **What I did:** used `[[ev:reanalysis]]` for the replay, the evidence audit, the bounds and the historical join, and `[[ev:ours]]` for the SymPy reruns and generated-script runs. A `source-note` after the replay figure explains the choice. This matches writer a's flag for `the-harness-loop`.
