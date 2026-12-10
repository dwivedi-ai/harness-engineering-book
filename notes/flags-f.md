# Flags from writer f

Chapters: `case-design`, `case-opendesign`.

## case-design: Design2Code's reference HTML is shown in the GPT-4V code path, but the scores are for GPT-4o and Claude 3.5 Sonnet

- **Files and lines:** `03-case-studies/design.md` lines 124–129 (scores for GPT-4o and Claude 3.5 Sonnet) and line 133 (reference HTML in "the released GPT-4V revision path", `gpt4v.py` L166–196 at the November 1, 2024 revision); line 211 (question 3 states flatly that "Design2Code's self-revision condition included reference HTML").
- **Problem:** the privileged-input claim rests on the GPT-4V function in the released code. The source itself says it cannot establish which code version produced the published runs, and the reported numbers are for other models. Question 3 drops that qualification.
- **What I did:** kept the claim with its scope ("in the released GPT-4V code path"), added a `source-note` after the Design2Code table saying the link to the GPT-4o and Claude runs is not established, and reworded question 3 conditionally ("In the released code, Design2Code's GPT-4V self-revision path included reference HTML…").

## case-design: the editability pixel counts have no committed output file

- **Files and lines:** `experiments/visual/editability.md` lines 33–34 (19,200 / 0 and 76,800 / 6,903); `03-case-studies/design.md` line 153; `experiments/README.md` line 29. The directory holds only `editability.md`, `editability_probe.py`, `README.md` and `film_script_audit.py`.
- **Problem:** unlike `native-editing/observed.json`, there is no recorded probe output, so the counts can be checked only against the README text. The 2× count also depends on the renderer and font versions (librsvg 2.63.4, Cairo 1.18.6, Pango 1.58.2, the resolved font), so a rerun on another machine may give a different number. The 1× zero and the 1/0 title-node counts are the load-bearing results.
- **What I did:** quoted the numbers from `editability.md`, said in the chapter which result depends on the renderer, and added a `source-note` in the experiment section. I did not rerun the probe (the brief forbids it). Committing the probe's printed output next to the README would close this.

## case-opendesign: syntax finalization, eligibility and "untouched" are named but not described

- **Files and lines:** `03-case-studies/opendesign.md` lines 41–42 (finalizer calls the validator; "Eligible outputs go through syntax finalization"), line 56 ("The designated entry file was not changed in this run") and line 64.
- **Problem:** the source does not say what syntax finalization does, what makes an output eligible beyond passing the validator, or how the validator decides that the entry file was untouched by the run (for example, a content hash or a modification time). These matter for the chapter's main argument about freshness.
- **What I did:** described these steps by name only, added a `source-note` after the "How it works" steps, labelled "details not described" in the flow figure, and gave the general hash-versus-timestamp point as `[[ev:deduction]]`, explicitly not as OpenDesign's mechanism. Someone with access to the pinned source (`run-deliverable-validation.ts` L227–365) could fill this in.
