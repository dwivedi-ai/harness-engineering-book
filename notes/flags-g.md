# Flags from writer g

Chapters: `case-video`, `cross-domain`.

## case-video: the script audit has no committed output file

- **Files and lines:** `experiments/visual/README.md` (the Results table with the 0 of 1, 0 of 6 and 0 of 2 counts and the 402 and 373 dialogue entries); `experiments/visual/film_script_audit.py`; `03-case-studies/video.md` lines 99–113.
- **Problem:** the folder commits the audit script but no output file (no CSV or JSON of the counts). The counts can only be checked against the README's Results table, `experiments/README.md` and `video.md`. Those three agree with each other, but none of them is a data file.
- **What I did:** built `fig:audit` from constants that cite the README Results table, said so in the figure module, and added a `source-note` in "The audit in full" saying the counts come from the README because no output file is committed.

## case-video: evidence labels for the three video experiments

- **Files and lines:** `03-case-studies/video.md` lines 99, 122 and 135 (each heading ends "(*our reproduction*)"); against `experiments/README.md` lines 35–38 (temporal under "Demonstrations by construction") and lines 47–55 (media-judgment and visual under "Re-analyses of real external data"); also `experiments/temporal/README.md`.
- **Problem:** the case study labels all three "our reproduction", while the experiments index classifies the FilmAgent audit and the judge replay as re-analyses of released data and the frame sampler as a demonstration by construction. The book has separate labels for these. Same issue as writer a's flag for Chapters 2 and 4.
- **What I did:** used `[[ev:reanalysis]]` for the audit and the judge replay and `[[ev:demo]]` for the frame sampler, and added a `source-note` at the start of "What the evidence shows".

## cross-domain: two topology rows have no named source system

- **Files and lines:** `03-case-studies/cross-domain-lessons.md` lines 22–29 (the six-row topology table) and lines 31–35 ("Where each row comes from", which lists only bounded repair, program optimization, multi-app fulfillment and multi-session implementation).
- **Problem:** the source names no system or case study behind the "open-ended work in an existing repo or scene" row or the "story-driven multi-shot work" row.
- **What I did:** kept both rows as the source wrote them. In the "Read more" column of `tab:cross-topology` I pointed the story-driven row to `case-video` and the open-ended row to `case-coding`, `case-design` and `actions-and-tools`, as the closest cases in the book. A `source-note` after the table says these two pointers are the book's reading, not the source's.

## cross-domain: selection-outcomes is a mixed experiment

- **Files and lines:** `experiments/README.md` line 57 ("selection-outcomes is mixed. It re-analyzes released Agentless data and also runs new reference tests on 15 SymPy tasks"); `experiments/selection-outcomes/README.md` lines 79–110.
- **Problem:** one evidence label does not fit the whole experiment. This is not an error in the source, but a reader should know which numbers are new runs.
- **What I did:** labeled the SymPy test runs (the gold patch printing "Issue reproduced", exit code 0 in all eight runs) `[[ev:ours]]` and the bounds from published counts `[[ev:reanalysis]]`. No source-note, since the index already says this.
