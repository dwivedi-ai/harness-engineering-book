---
summary: >-
  Every place where the study behind this book disagrees with itself, makes a claim its committed
  data cannot confirm, or leaves a term or step unexplained. Each note says what the study says,
  what the files show, what the book does about it, and whether any conclusion depends on it.
---

This appendix collects the problems found in the source study while the book was being written. Each chapter already marks its own problems with a short *source note* at the point where they matter. This appendix puts them all in one place, so that you can see their combined effect on the evidence and so that whoever maintains the study knows what to fix.

None of these problems overturns a main conclusion of the book. Most are about wording, labels, or numbers that are quoted from a README without a committed output file to check them against. A few narrow a claim, and the notes below say which. Where the book had to choose between two readings, it chose the one that the committed data supports, or the narrower one when the data cannot decide.

The study was not rerun for this book. "The data" below means the files committed in the repository: the `observed.*` outputs, CSV and JSON files, and the probe scripts that produced them.

## How to read a note

Each note has the same parts.

- **The study says**: the claim as the source states it, with the file and line.
- **The files show**: what the committed data or another source file says instead.
- **In this book**: what the chapters do about it, with links to the source notes in place.
- **Effect**: whether any conclusion depends on it.

[[tab:source-notes-summary]] lists every note with its effect, so you can skip the ones that do not matter to you.

::: table {#tab:source-notes-summary .wide}
**All source notes at a glance.** "Wording" means the claim stands once it is stated precisely. "Unchecked" means a number is quoted from prose and cannot be checked against a committed file. "Narrows a claim" means the book states a weaker claim than the source.

| Note | Chapters | Kind | Effect |
| --- | --- | --- | --- |
| Evidence labels differ from the experiment index | 2, 4, 5, 7, 8, 13, 14, 16, 19 | Label | Changes how much weight a result carries, not what it says |
| Replay counts exist only as printed output | 13 | Unchecked | One of three counts cannot be checked |
| Certificate, audit and pixel counts have no output file | 8, 16, 17, 19 | Unchecked | Key numbers rest on README text |
| Adapter test count has no log | 26 | Unchecked | None |
| Separate scores of two repeated runs | 31 | Unchecked | None; consistent with the data |
| Task-basis split and the locked-SIM task | 21 | Unchecked | None |
| Whether the enum reached the model | 30 | Weak check | The serving lesson stands either way |
| "15 models" are 15 labels for 11 models | 3, 31, B | Wording | None |
| Two descriptions of OpenAI's 138 audited tasks | 8, 13, 31 | Contradiction | Changes how the audit can be read |
| The Write arm was not "unavailable" by design | 26 | Contradiction | The observation stands; its cause is unknown |
| "Three step-limit terminations" | 21 | Wording | None |
| "Six failure points" in the recovery experiment | D | Wording | None |
| The `reject_once` option | B | Unchecked | None |
| "Eleven real systems" | Preface | Wording | None |
| Two Codex versions, eleven months apart | 1, 5, 6, 7, 10, 13, 27, B, E | Scope | Internals described from 0.91.0 may have changed |
| Two names for the ACP adapter | 26, 28 | Naming | None |
| The serving request was paraphrased | 30 | Wording | Explains why the model's reply names the tool |
| The call ID cannot be checked | 30 | Unchecked | Claim dropped |
| "3 posted out of 4" | 29 | Illustration | None; labeled as an example |
| An unexplained `error` item | 27 | Unexplained | Unknown |
| The operation key is not in the example record | 4 | Gap | None |
| OpenDesign's finalization step | 18 | Gap | Weakens the freshness argument for this system |
| "3 of 90" and "strict accuracy" | 6, 15 | Gap | The contrast cannot be checked from the study |
| Design2Code's reference HTML | 17 | Narrows a claim | Privileged input is shown in code, not in the scored runs |
| Two topology rows have no named source | 24 | Gap | Book's pointers, not the source's |
| Six evidence types versus twelve labels | C | Naming | None |
| Open questions have no priorities | D | Gap | Order is not a ranking |
| "Virtual-office interventions" | D | Citation | None; the phrase is kept as given |
| A cited open question does not exist | 16 | Citation | Experiment described from the case study alone |
| A cited study-guide passage does not exist | 8 | Citation | Recommendation is the study's design advice |
| The "mandatory planner" example | 11 | Citation | Only the context-reset change is attributed to the report |
| Data Formulator has no date | E | Gap | Date taken from the experiment |
:::

## Evidence labels

### The chapters and the experiment index label the same work differently

**The study says.** Many chapter sources mark this study's own experiments "*our reproduction*". This happens in `01-foundations/02-the-harness-loop.md` (line 105), `02-building-harnesses/01-design-method.md` (lines 143 to 146), `02-actions-and-tool-interfaces.md` (lines 31, 102, 142 and 143), `04-execution-and-recovery.md` (lines 39 and 166), `05-verification-and-acceptance.md` (line 30), `03-case-studies/coding.md` (§4.3), `execution.md` (line 91), `search-and-skills.md` (line 66) and `video.md` (lines 99, 122 and 135).

**The files show.** The experiment index, `experiments/README.md`, sorts the experiments into three classes, and several experiment READMEs say the same about themselves. The recovery README (line 13), for example, calls its fixture "a demonstration by construction". [[tab:source-notes-labels]] shows the result.

::: table {#tab:source-notes-labels}
**How the book labels each experiment that the chapter sources call "our reproduction".** The class comes from `experiments/README.md`; the book uses the label for that class.

| Experiment | Class in the experiment index | Label in this book |
| --- | --- | --- |
| `coding` (Agentless replay and evidence audit) | Re-analysis of real external data | Re-analysis |
| `evaluation` (HAL snapshot and R1 trace) | Re-analysis of real external data | Re-analysis |
| `certificate` (FunSearch cap set) | Re-analysis of real external data | Re-analysis |
| `media-judgment` (video judge replay) | Re-analysis of real external data | Re-analysis |
| `visual` (FilmAgent script audit) | Re-analysis of real external data | Re-analysis |
| `recovery` (crash and duplicate jobs) | Demonstration by construction | Demonstration |
| `temporal` (frame sampler) | Demonstration by construction | Demonstration |
| `visual/editability` (pixels versus scene) | Demonstration by construction | Demonstration |
| `native-editing` (tldraw starter) | Real software, constructed inputs | Our reproduction |
| `selection-outcomes` | Mixed | Re-analysis for the bounds and the historical join; our reproduction for the SymPy test runs |
:::

**In this book.** The chapters use the index's class, because the class says what kind of evidence it is. A demonstration by construction shows that a mechanism *can* fail. It does not show how often it fails in practice. A re-analysis recounts released data and does not rerun the original system. Source notes mark the choice in [[ch:the-harness-loop#a-preview-what-a-pass-can-and-cannot-tell-you]], [[ch:design-method#what-the-cited-experiments-show]], [[ch:actions-and-tools#pixels-can-match-while-the-artifact-differs]], [[ch:execution-and-recovery#the-recovery-experiment]], [[ch:verification#how-to-test-a-check]], [[ch:case-coding#replaying-the-agentless-ranker]], [[ch:case-execution#a-crash-can-make-a-checkpointed-graph-submit-twice]], [[ch:case-search-skills#checking-a-funsearch-result-independently]] and [[ch:case-video#what-the-evidence-shows]]. [[ch:method#how-the-evidence-labels-map-to-the-book]] explains the labels.

**Effect.** No result changes. What changes is how far it generalizes. The recovery experiment, for instance, proves that an unkeyed queue *can* submit a job twice after a crash; it says nothing about how often real crashes land in that window.

## Numbers that cannot be checked against a committed file

Most numbers in the book were checked against the experiments' committed output files. The numbers in this section appear only in prose: in a README, a chapter, or printed program output quoted in a README. They are probably correct, and several are consistent with other data, but a reader cannot confirm them without rerunning the experiment.

### The Agentless replay counts

**The study says.** `experiments/coding/README.md` (lines 61 to 63) and `experiments/selection-outcomes/README.md` ("Setup") report that the replay of Agentless's selection printed 212 of 300, 265 of 300 and 300 of 300 matches for its three variants.

**The files show.** No CSV or JSON records these counts. Two can be cross-checked. The 300 agrees with the selection digests in `selected_patch_evidence.csv` and `decisions.csv`, and the 265 agrees with the 35 changed rows of `decisions.csv` (300 minus 35). The 212 for voting alone can be checked only by rerunning `replay_selection.py` on the 691 MiB release.

**In this book.** The chart in [[ch:case-coding#replaying-the-agentless-ranker]] uses the README values and its source note says which are corroborated.

**Effect.** Small. The chapter's argument rests on the 35 changed selections, which are in committed data.

### Certificate, script-audit and pixel counts

**The study says.** Three experiments print their results but commit no output:

- **Certificate:** `experiments/certificate/README.md` gives 512 rows, 130,816 checked pairs, 0 violating pairs in the released file and 57 in a deliberately altered copy (the negative control).
- **Script audit:** `experiments/visual/README.md` gives the FilmAgent audit counts: 404 entries (402 of them dialogue) in the full pipeline's scripts and 375 (373 dialogue) in the solo pipeline's, and three kinds of finding (a speaker with no position, a shared position, an empty action list) that occur 0, 0 and 0 times in the full pipeline and 1, 6 and 2 times in the solo one.
- **Pixels:** `experiments/visual/editability.md` (lines 33 and 34) gives 19,200 matching pixels with 0 differing at 1×, and 76,800 with 6,903 differing at 2×.

**The files show.** The directories hold the scripts and the READMEs, but no recorded output. The pixel count at 2× also depends on the renderer and font versions (librsvg 2.63.4, Cairo 1.18.6, Pango 1.58.2), so a rerun on another machine may differ.

**In this book.** [[ch:case-search-skills]], [[ch:case-design#results]] and [[ch:case-video#our-audit-of-filmagents-released-scripts]] quote the README numbers and say where they come from. For the pixel test, the chapter rests its argument on the 1× result, which does not depend on the renderer: zero differing pixels, while the native candidate has one addressable title node and the flattened one has none.

**Effect.** Moderate for the certificate check, because "0 violations among 130,816 pairs" is the result. It is a deterministic count over a released artifact, so anyone can rerun it in seconds. Committing the printed output next to each README would close all three gaps.

### The adapter's test count

**The study says.** `experiments/closed-workers/README.md` (line 69): "All 180 tests passed under Node 22.23.1 and Vitest 5.1.2."

**The files show.** No test log is committed.

**In this book.** [[ch:claude-code-worker#measured-at-the-adapter-boundary]] reports it as stated, with a source note. **Effect:** none; no conclusion depends on the count.

### The separate scores of two repeated runs

**The study says.** `experiments/evaluation/README.md` (line 78) gives the two SWE-Agent runs of Claude Opus 4.1 as "54% to 68%, mean 61%".

**The files show.** `hal_swe_snapshot.csv` stores only per-task fractions (0, 0.5 or 1) and the 61% mean. The README's numbers are consistent with it: 25 tasks at 1.0 and 11 at 0.5 give 61 passes over two runs, which equals 27 plus 34. Which run passed which of the 11 split tasks is not recorded.

**In this book.** [[ch:evaluating-harnesses#repeating-one-configuration]] reports the README figures with a source note. **Effect:** none.

### The task-basis split in the support benchmark

**The study says.** `03-case-studies/customer-support.md` says that 94 of 114 tasks use environment assertions alone and 20 also require actions (line 52), and that both failures with matching databases "were the same locked-SIM task" (line 69).

**The files show.** Neither the split nor the task identity appears in `experiments/dual-control/observed.csv`, `replay.json` or the README. `replay.py` checks that every task has one of the two bases but does not write the counts or the failing task IDs.

**In this book.** [[ch:case-support#how-a-run-is-graded]] reports both as the case study states them, with a source note. **Effect:** none on the chapter's main result, which comes from the 16-file grid in `observed.csv`.

### Whether the tool's enum reached the model

**The study says.** The serving-boundary experiment captures the prompt that the server rendered from the tool declaration, and its probe asserts that the prompt contains the tool name, the requested color and the enum value `red` (`experiments/serving-boundary/probe.py`, line 52).

**The files show.** The check is a substring test, `"red" in prompt`. The word "required", which a serialized JSON schema normally contains, also passes it. The rendered prompt itself is not committed; `observed.json` keeps only its SHA-256 hash and its length (894 bytes). So the committed evidence does not show whether the enum values reached the model's input.

**In this book.** The render stage in [[ch:open-weight-serving#how-a-tool-call-gets-its-structure]] explains why the check proves less than it seems, and the stage figure says only that the declaration was rendered into text. **Effect:** the chapter's lesson does not depend on it. Whether or not the model saw the enum, the server returned a parsed call whose argument violated the schema, and only a check in the harness would have caught it. Committing the rendered prompt, or checking for `"blue"` and `"red"` as quoted strings, would settle the question.

## Statements that disagree with the data or with each other

### "15 models"

**The study says.** `experiments/README.md` (line 21): "The harness gap spans −6 to +48 points across 15 models."

**The files show.** `hal_swe_snapshot.csv` has 15 model *labels*. Four models (o4-mini, Claude Sonnet 4.5, Claude 3.7 Sonnet and Claude Opus 4.1) appear at two reasoning settings each, so there are 11 distinct models. The evaluation chapter source says "15 primary model/effort labels", which is correct.

**In this book.** Every chapter writes "15 model labels" and says they cover 11 models ([[ch:where-capability-comes-from]], [[ch:evaluating-harnesses#the-data]], [[ch:experiments]]). **Effect:** none on the result; the spread of the gap is the same either way.

### How OpenAI chose its 138 audited tasks

**The study says.** Two descriptions:

- `05-evaluation/evaluating-harnesses.md` (line 117): the tasks were "chosen because o3 succeeded on them inconsistently across repeated runs".
- `03-case-studies/coding.md` (line 194) and `02-building-harnesses/05-verification-and-acceptance.md` (line 85): they were chosen "because o3 failed to solve them consistently". `coding.md` (line 225) also calls them "a subset selected for o3 failures".

**The files show.** These describe different selections. "Succeeded inconsistently" means o3 sometimes passed and sometimes failed. "Selected for failures" can be read as "o3 always failed". The study does not quote OpenAI's own wording, and the book did not check the OpenAI page.

**In this book.** [[ch:verification#tests-and-maintainers-disagree-in-both-directions]] writes "chosen because o3 did not solve them reliably across repeated runs", which fits both readings. [[ch:evaluating-harnesses#audit-passing-and-failing-results]] uses its own source's wording. Both carry a source note.

**Effect.** It matters for how the audit generalizes. Either way the 138 tasks are not a random sample of the benchmark, so the 59.4% of them found to have material problems should not be read as the benchmark's overall flaw rate. The chapters call the 138 a deliberately difficult subset for this reason.

### The Write arm in the Claude Code experiment

**The study says.** `experiments/closed-workers/README.md` (line 81): "The test server deliberately proposes an unavailable Write in one arm."

**The files show.** `messages_fixture.py` (line 63) launched that turn with `--tools Write`, which asks Claude Code to enable the tool. The recorded `messages.json` shows that the tool list Claude Code sent to the endpoint was empty anyway (`"Write": []`). So the empty list is an observation, not a setup choice. No file explains why the requested tool was not transmitted. The same fixture's docstring says it scripts "two" tool proposals; the code and the results have three.

**In this book.** [[ch:claude-code-worker#setup]] describes the launch exactly, reports the empty list as observed, and follows the code (three turns). **Effect:** the observed behavior is the same either way. What is missing is the cause.

### "Three step-limit terminations"

**The study says.** `03-case-studies/customer-support.md` (line 62) and `experiments/dual-control/README.md` (line 74): "three step-limit terminations received zero".

**The files show.** `replay.py` (line 25) gives zero to runs whose termination reason is either `max_steps` or `too_many_errors`. `replay.json` records only `early_termination: 3`, without saying which limit each run hit.

**In this book.** [[ch:case-support#how-a-run-is-graded]] says the three runs "ended at a limit (steps or errors)". **Effect:** none.

### "Six failure points"

**The study says.** `research-notes/open-questions.md` (line 112) mentions "the two local queue contracts at the six failure points".

**The files show.** The recovery experiment has three crash points, each run against two queue contracts: six cells, not six failure points.

**In this book.** [[ch:open-questions#confidence-and-limits-of-this-edition]] writes "the two local queue contracts at each of the three crash points (six cells in all)". **Effect:** none.

### The `reject_once` option

**The study says.** `experiments/codex-protocol/README.md` (line 48): the client "selected the `reject_once` option advertised as `cancel`".

**The files show.** `observed.json` (lines 128 to 141) stores only option IDs: `allow_once`, `accept_execpolicy_amendment` and `cancel` were offered, and `cancel` was sent. There is no `reject_once` in the record, so the option's kind cannot be checked.

**In this book.** [[ch:experiments]] writes "choosing the option advertised as `cancel`". **Effect:** none.

### "Eleven real systems"

**The study says.** The repository README (line 21): "Eleven real systems".

**The files show.** The case-study index has eleven case chapters, which examine more than twenty named systems. The coding case alone covers Agentless, SWE-agent's tools and Codex; the design case covers tldraw, VFLM, Design2Code and Sketch2Code. "Eleven" counts case studies, not systems.

**In this book.** The [[ch:preface]] and the book's description say "eleven case studies". **Effect:** none.

## Scope and naming

### Two Codex versions, eleven months apart

**The study says.** The coding case study and several building-harnesses chapters describe Codex internals from the source at commit `3684bc6`, which is Codex CLI 0.91.0 (January 2026). The codex-protocol experiment and the Codex chapter source describe the 0.175.0 binary at commit `e238de1` (December 2026). The research note `sources.md` (line 25) dates the first snapshot but does not name its version.

**The files show.** This is not a contradiction, but several chapters that rely on 0.91.0 do not name the version, so a reader can take a 0.91.0 internal for a property of the version that was run. The study did not re-check the 0.91.0 internals against 0.175.0.

**In this book.** [[ch:codex-worker#setup]] says that it describes 0.175.0 and lists the chapters that rely on 0.91.0. [[ch:experiments#a-real-codex-agent-with-a-deterministic-model-endpoint]] and [[ch:sources#coding-context-and-execution]] name both versions.

**Effect.** Treat any description of Codex's turn loop, context handling or tool routing that cites `3684bc6` as true of January 2026. The design lessons drawn from it do not depend on the version, but the specific mechanism may have changed.

### Two names for the ACP adapter

**The study says.** The README and the Claude Code chapter source link to the `zed-industries/claude-agent-acp` repository at a pinned commit.

**The files show.** The built adapter reports itself in `adapter.json` as `@agentclientprotocol/claude-agent-acp`, version 0.116.0. Both refer to the same pinned commit, but a reader searching for the package by the repository name may not find it.

**In this book.** [[ch:claude-code-worker#measured-at-the-adapter-boundary]] gives both names. The comparison figure in [[ch:antigravity-worker]] uses the shared part, `claude-agent-acp`. **Effect:** none.

### The serving request was paraphrased

**The study says.** `04-building-on-existing-agents/open-weight-serving.md` (line 18) describes the request as "use the swatch lookup for magenta".

**The files show.** `experiments/serving-boundary/probe.py` (line 16) sends "Use lookup_swatch to look up the color named magenta." The real instruction names the tool. That is why the model's prose reply in the no-tools request mentions `lookup_swatch`.

**In this book.** [[ch:open-weight-serving#setup]] quotes the probe's exact instruction. **Effect:** it explains one observation that would otherwise look like the model inventing a tool name.

### The call ID cannot be checked

**The study says.** The same chapter's stage table (line 35): "a recognized name, parsed arguments, an assigned call ID and a normal stop can all coexist with an out-of-schema argument."

**The files show.** The probe's `summarize` function (lines 30 to 38) keeps only each call's name and arguments, and the README (line 14) says call IDs were stripped. The committed result has no call ID.

**In this book.** [[ch:open-weight-serving#what-the-probe-checks-and-records]] drops the call ID from the lesson and lists it under the limits of the evidence. **Effect:** the lesson stands without it: a parsed, well-formed call can still carry an out-of-schema argument.

### "Deferred publisher logged 3 posted out of 4"

**The study says.** The delivery table in `04-building-on-existing-agents/github-action-case.md` (line 73) includes this row as if it were a log line.

**The files show.** No run, log or experiment in the study produced this count.

**In this book.** [[ch:github-action#what-counts-as-delivery]] words it as an example ("logged, for example, 3 posted out of 4"). **Effect:** none; the row illustrates a partial result, and the chapter now says so.

## Steps and terms the study names but does not explain

### An unexplained `error` item in the Codex command job

The codex-protocol experiment's recorded command job (`observed.json`, lines 21 to 26) begins with an item of type `error`, ahead of the two command executions and the agent message. The probe keeps only item types (`probe.py`, lines 188 and 189), so the data cannot say what the error was. Neither the README nor the Codex chapter mentions it. The job still completed and returned the file contents to the model. [[ch:codex-worker#batch-control-through-the-cli]] reports the item types as recorded and draws no conclusion from them.

### The operation key and the example record

`02-building-harnesses/01-design-method.md` (lines 82 to 85) says that three terms, including the **operation key**, "recur" in the example record shown just before. The record (lines 67 to 80) has a revision (`r17`) and allowed effects, but no operation-key field. Only the worked example (`09-worked-example.md`, line 60) says how the key relates to the record. [[ch:design-method#define-the-work-and-the-proof-together]] reads the record's `intent: title-edit-218` as the identity the key is tied to, following the worked example.

### OpenDesign's finalization and "untouched" check

`03-case-studies/opendesign.md` (lines 41 to 42, 56 and 64) says that "eligible outputs go through syntax finalization" and that "the designated entry file was not changed in this run". It does not say what syntax finalization does, what makes an output eligible beyond passing the validator, or how the validator decides the entry file was untouched (a content hash and a modification time would give different guarantees). These details matter to the chapter's argument about freshness. [[ch:case-opendesign#how-it-works]] names the steps without describing them and gives the hash-versus-timestamp point as the book's own deduction, not as OpenDesign's mechanism. The pinned source file `run-deliverable-validation.ts` (lines 227 to 365) would settle it.

### "3 of 90 matched-sign comparisons" and "strict accuracy"

`02-building-harnesses/03-context-and-memory.md` (lines 56 and 57) and `03-case-studies/context.md` (lines 66 and 67) report these two results from a memory-propagation preprint without defining either term. A reader cannot tell what the 90 comparisons were, or whether 3 of 90 can be set against the 23 of 30 reported next to it. [[ch:context-and-memory#two-failures-loss-and-staleness]] quotes both exactly, does not compare them, and points to the preprint (arXiv 2612.11030, sections 2 and 4).

### Design2Code's reference HTML

`03-case-studies/design.md` reports Design2Code's revision scores for GPT-4o and Claude 3.5 Sonnet (lines 124 to 129). It then shows that the self-revision prompt included the reference HTML, citing the released GPT-4V code path (`gpt4v.py`, lines 166 to 196, line 133). The source itself says it cannot establish which code version produced the published runs. Its question 3 (line 211) later drops that qualification and states flatly that the self-revision condition included reference HTML. [[ch:case-design#design2code-revision-can-make-the-result-worse]] keeps the claim with its scope: privileged input is shown in the released GPT-4V code, and its link to the scored GPT-4o and Claude runs is not established. Question 3 is reworded to match.

### Two rows of the topology table

`03-case-studies/cross-domain-lessons.md` (lines 22 to 35) lists six control topologies and names the systems behind four of them. The rows for "open-ended work in an existing repo or scene" and "story-driven multi-shot work" have no named source. [[ch:cross-domain#match-control-topology-to-the-task]] keeps both rows and points them to the closest cases in the book (video for the story-driven row; coding, design and the actions chapter for the open-ended row). Its source note says these pointers are the book's reading, not the source's.

### Six evidence types and twelve labels

`research-notes/method.md` (lines 76 to 87) lists six evidence types and calls the first "code observation". The book uses twelve labels, which split the study's types more finely: reproduction, re-analysis and demonstration are separate, and specifications, documentation and firsthand reports have their own labels. [[ch:method#how-the-evidence-labels-map-to-the-book]] maps one onto the other.

### The open questions have no priorities

`research-notes/open-questions.md` (line 3) says that "priority reflects how much a result could change a design choice", but no question is given a priority. [[ch:open-questions]] keeps the source's order and says that the order is not a ranking.

## Citations that do not support the claim

### A cited open question that does not exist

`03-case-studies/search-and-skills.md` (line 127) cites `research-notes/open-questions.md` for a proposed experiment on labeling skills and testing retrieval separately from execution. The open-questions file has no such entry. [[ch:case-search-skills#an-open-experiment]] describes the experiment from the case study alone and labels it proposed.

### A cited study-guide passage that does not exist

`02-building-harnesses/05-verification-and-acceptance.md` (line 127) cites `06-study-guide/learning-path.md` for the recommendation to check a result with the next real task. The study guide does not discuss it. The same recommendation appears, uncited, in `08-observability-and-cost.md` (lines 102 to 110). [[ch:verification#check-the-result-with-the-next-real-task]] labels it as design advice.

### A "mandatory planner" the cited report may not describe

`02-building-harnesses/08-observability-and-cost.md` (line 95) says that "a context-reset heuristic or mandatory planner can lose its value on a stronger model", citing Anthropic's report on long-running application experiments. Three other files cite the same report: `03-context-and-memory.md` (line 117), `03-case-studies/context.md` (line 88) and `07-parallel-work.md` (line 98). They describe it as dropping explicit context resets for a different model and later simplifying sprint boundaries. No file in the study connects a planner to that report, and the book did not check the report itself. [[ch:observability-and-cost#model-upgrades-a-chance-to-remove-workarounds]] attributes only the context-reset and sprint-boundary changes to the report, and keeps "a mandatory planning step" as a general example of an aid worth re-testing after a model upgrade.

### "Virtual-office interventions"

`research-notes/open-questions.md` (line 117) lists "virtual-office interventions" among the evidence whose results depend on conditions. No chapter, case study, experiment or entry in the annotated sources describes a virtual-office study, so the book cannot say which work the phrase refers to. [[ch:open-questions#confidence-and-limits-of-this-edition]] keeps the phrase as the note gives it, with a source note.

### Data Formulator has no date

`research-notes/sources.md` (line 177) gives Data Formulator neither a date nor a revision; it is the only such entry. [[ch:sources]] gives the revision that the analytical-work experiment pinned (commit `5477f0e`, 15 August 2026) and says that the research note gives none.

## What would close these gaps

Most of these notes could be closed with small changes to the study's repository. In order of how much they would strengthen the evidence:

1. **Commit the printed output** of the certificate check, the FilmAgent script audit, the editability probe and the Agentless replay, next to each README. These are the only key numbers in the book that rest on prose.
2. **Name the Codex version** in every chapter that cites commit `3684bc6`, and re-check the turn-loop description against 0.175.0.
3. **Record the missing fields**: the termination reason of each early-stopped support run, the per-basis task counts and the failing task IDs, the detail of the Codex `error` item, the per-run scores of the repeated SWE-Agent runs, and the rendered prompt of the serving probe.
4. **Fix the labels and wording** in the chapter sources so they match the experiment index: "our reproduction" against "demonstration" and "re-analysis", "15 model labels", "eleven case studies", "three crash points", and the description of OpenAI's selection, checked against OpenAI's own page.
5. **Fix the citations**: the missing open question, the study-guide citation, the "mandatory planner" example, the "virtual-office interventions" reference, the Data Formulator date, and a source for the two unsourced topology rows.
6. **Explain the named steps**: OpenDesign's finalization and untouched check, the two terms from the memory preprint, and the operation key's place in the example record.
