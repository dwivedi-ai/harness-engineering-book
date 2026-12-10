# Flags from writer k

Chapters: `evaluating-harnesses`, `study-guide`.

## evaluating-harnesses: individual suite scores of the repeated SWE-Agent runs cannot be checked against the snapshot

- **Files and lines:** `experiments/evaluation/README.md` line 78 ("Individual suite scores | 54% to 68%, mean 61%"); against `experiments/evaluation/hal_swe_snapshot.csv` row "Claude Opus 4.1 (August 2025), SWE-Agent", which stores `suite_runs` 2, `accuracy_pct` 61.0 and per-task fractions 0, 0.5 or 1.
- **Problem:** the snapshot keeps only per-task fractions and the mean, so the two runs' separate scores cannot be recomputed from committed data. They are consistent with it (25 tasks at 1.0 and 11 at 0.5 give 61 passes over two runs, which equals 27 + 34), but which run passed which of the 11 split tasks is not recorded.
- **What I did:** reported 54% and 68% as the README gives them, and added a `source-note` after the repeat-runs figure in "Repeating one configuration".

## evaluating-harnesses: two descriptions of how OpenAI chose its 138 audited tasks

- **Files and lines:** `05-evaluation/evaluating-harnesses.md` line 117 ("chosen because o3 succeeded on them inconsistently across repeated runs"); `03-case-studies/coding.md` line 194 and `02-building-harnesses/05-verification-and-acceptance.md` line 85 ("chosen because o3 failed to solve them consistently"); `03-case-studies/coding.md` line 225 ("a subset selected for o3 failures").
- **Problem:** the descriptions imply different selection rules ("sometimes succeeded, sometimes failed" against "failed" or "always failed"). Writer c flagged the same pair from the verification side.
- **What I did:** used this chapter's own source wording and added a `source-note` after the two audit bullets in "Audit passing and failing results". I did not check the OpenAI page.

## evaluating-harnesses: "15 models" in the experiments index are 15 model labels covering 11 models

- **Files and lines:** `experiments/README.md` line 21 ("The harness gap spans −6 to +48 points across 15 models"); against `experiments/evaluation/README.md` line 15 ("15 pairs") and `experiments/evaluation/hal_swe_snapshot.csv` (15 labels; o4-mini, Claude Sonnet 4.5, Claude 3.7 Sonnet and Claude Opus 4.1 each appear at two reasoning settings, so 11 distinct models).
- **Problem:** "15 models" overstates the number of distinct models. The evaluation chapter source says "15 primary model/effort labels", which is correct.
- **What I did:** wrote "15 model labels" throughout, stated that they cover 11 distinct models, and added a short `source-note` in "The data". The `experiments` appendix may want the same wording.
