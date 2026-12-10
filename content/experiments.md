---
summary: >-
  The study ran seventeen small experiments, each asking one question about a harness decision
  that published sources could not settle. This appendix gives every experiment the same compact
  entry: the question, the setup, what was observed with the key numbers, what it shows and what
  it does not, its kind of evidence, the files in the repository, and how to run it again. Each
  entry also names the chapter that explains the experiment in full.
---

Most claims in this book rest on published code, papers and builder reports. Some questions could not be settled that way. A paper might report an aggregate gain without saying which decisions produced it, or a product might describe a review button without saying what it undoes. For those questions the study built small, reproducible experiments. Each one asks a single question about harness design, runs it against real software or released data, and keeps the exact output next to the script that produced it. Whenever a chapter cites [[ev:ours]], [[ev:reanalysis]] or [[ev:demo]], the evidence is one of the experiments listed here.

All experiments were run on 10 December 2026. They live in the repository's `experiments/` folder, one subfolder each, with one exception: the editability probe sits inside the `visual/` folder as its own file. Each experiment's README follows the same structure: question, setup, how to reproduce, results, and what the experiment shows and does not show. The entries below cover the same parts, but put the rerun instructions after the findings. They are compact on purpose. The chapter named at the end of each entry explains the experiment in full, with its context and, where numbers are compared, a chart.

## The experiments at a glance

[[tab:exp-index]] lists the seventeen experiments in the order the book explains them. The folder name links to the entry in this appendix.

::: table {#tab:exp-index wide}
**The seventeen experiments.** The question in brief, the kind of evidence, and the chapter that explains each one in full. Entries below follow the same order.

| Folder | Question in brief | Evidence | Explained in full in |
| --- | --- | --- | --- |
| [`recovery`](#what-a-synchronous-checkpoint-can-recover) | Does a durable checkpoint prevent duplicate external jobs after a crash? | [[ev:demo]] | [[cht:execution-and-recovery]] |
| [`coding`](#what-a-selected-patch-says-about-verification) | Can Agentless's selection be replayed, and what does a passing generated test say about correctness? | [[ev:reanalysis]] | [[cht:case-coding]] |
| [`selection-outcomes`](#which-agentless-selection-changes-actually-helped) | Which of Agentless's 35 changed selections helped? | [[ev:reanalysis]] and [[ev:ours]] | [[cht:case-coding]] |
| [`certificate`](#independent-check-of-a-released-search-result) | Can an independent checker verify a released search result? | [[ev:reanalysis]] | [[cht:case-search-skills]] |
| [`native-editing`](#who-owns-a-shape-after-an-agent-edits-it) | When a user rejects an agent's edit, what gets undone? | [[ev:ours]] | [[cht:case-design]] |
| [`visual/editability`](#two-identical-previews-one-editable-title) | Can a pixel check tell editable text from flattened text? | [[ev:demo]] | [[cht:case-design]] |
| [`visual`](#audit-of-released-filmagent-shooting-scripts) | Which staging errors can be found in a script before rendering? | [[ev:reanalysis]] | [[cht:case-video]] |
| [`temporal`](#which-defects-can-a-frame-sampler-see) | Which short defects can frame sampling miss? | [[ev:demo]] | [[cht:case-video]] |
| [`media-judgment`](#can-two-video-judges-decide-when-to-deliver-a-take) | Does requiring two video judges to agree reduce bad deliveries? | [[ev:reanalysis]] | [[cht:case-video]] |
| [`embodied`](#what-an-affordance-and-a-success-predicate-actually-measure) | What do affordance scores and success predicates react to? | [[ev:ours]] | [[cht:case-embodied]] |
| [`dual-control`](#replaying-a-two-party-support-evaluator) | Does a policy format help consistently, and what does the evaluator check? | [[ev:reanalysis]] | [[cht:case-support]] |
| [`citation-support`](#what-would-an-answer-level-citation-gate-release) | How often does a citation-based release gate agree with human support ratings? | [[ev:reanalysis]] | [[cht:case-research]] |
| [`analytical-work`](#two-valid-charts-two-different-winners) | Does a chart action check that a program answers the question asked? | [[ev:ours]] | [[cht:case-analytics]] |
| [`closed-workers`](#observing-a-closed-model-worker-without-a-live-model) | What do closed coding agents report and enforce with no live model? | [[ev:ours]] | [[cht:claude-code-worker]] |
| [`codex-protocol`](#a-real-codex-agent-with-a-deterministic-model-endpoint) | What crosses the boundary between Codex and a harness built on it? | [[ev:ours]] | [[cht:codex-worker]] |
| [`serving-boundary`](#one-model-three-interfaces-to-a-color-lookup) | Does the serving interface change what a harness can observe and enforce? | [[ev:ours]] | [[cht:open-weight-serving]] |
| [`evaluation`](#reading-a-harness-comparison-one-task-at-a-time) | What does a per-task, cost-aware comparison of two scaffolds reveal? | [[ev:reanalysis]] | [[cht:evaluating-harnesses]] |
:::

## Three kinds of evidence

The experiments are not all the same kind of evidence, and a result should be read with its kind in mind. [[fig:exp-evidence-kinds]] sorts them into three groups.

::: figure {#fig:exp-evidence-kinds src="experiments--evidence-kinds" wide}
**Three kinds of experiment, and what each can establish.** A demonstration shows that a failure can happen and why. Real software fed constructed inputs shows how a component behaves at a boundary. A re-analysis describes real runs within the released sample. None of the three measures how often something happens in deployment.
:::

**Demonstrations by construction** [[ev:demo]]. The study built a small fixture designed to expose one mechanism. The result shows that a failure *can* happen and why. It says nothing about how often it happens.

- `recovery`: a planted crash in the window between a queue commit and a checkpoint.
- `temporal`: synthetic clips with planted dropouts at chosen frames.
- `visual/editability`: a hand-built SVG and its [[g:flattening|flattened]] copy.

**Real software with constructed inputs** [[ev:ours]]. The study ran unmodified upstream code, or real binaries, and fed it scripted inputs in place of a model or a user. These experiments show how the real component behaves at a boundary. They do not show how often a real model or user would produce those inputs.

- `analytical-work`, `embodied` and `native-editing` use authored programs, synthetic observations or scripted event streams.
- `closed-workers` and `codex-protocol` run real agent binaries against a deterministic local model endpoint.
- `serving-boundary` runs real local inference, but with one model, one prompt and one server release.

**Re-analyses of real external data** [[ev:reanalysis]]. The study re-counted, replayed or joined data that others released. These experiments describe real runs, within the limits of the released sample.

- `certificate`: DeepMind's released [[g:cap-set|cap set]].
- `citation-support`: ALCE's human annotations.
- `coding`: the Agentless v1.5.0 release and its SWE-bench submission.
- `dual-control`: τ²-bench's released trajectories, replayed through the released evaluators.
- `evaluation`: the HAL leaderboard and one published trace archive.
- `media-judgment`: GenAI Arena votes and published judge outputs.
- `visual`: released FilmAgent shooting scripts.

`selection-outcomes` is mixed. It re-analyzes released Agentless data and also runs new reference tests on 15 SymPy tasks.

## How the experiments were run

These notes apply to every experiment. Each entry below adds what that experiment needs beyond Python and Git. "Network" there means downloads during the run.

**Run from the experiment's folder.** Every command block assumes the current directory is the experiment's own folder. Output usually goes to a temporary directory and is compared with the committed record using `diff`.

**Pinned inputs.** Downloaded inputs are pinned by commit, release tag or SHA-256. Where a README says so, the script checks the digest before using the input. Examples are `dual-control/inputs.sha256`, the digest table in the `coding` README and the adapter tarball check in the `codex-protocol` README. Live web pages, such as the HAL leaderboard, can change; the `evaluation` README records the hash of the HTML the study used.

**Python versions.** Versions are stated per experiment and range from 3.8.20 (the SymPy test environment) to 3.15. Experiments that need third-party packages pin them in the install command or in a `requirements.txt`, usually inside a `uv` virtual environment.

**Running Python in isolated mode.** Downloaded files are untrusted data. Isolated mode (`python -I`) stops Python from importing modules from the current directory or from `PYTHONPATH`. The commands in each README are kept exactly as recorded, without `-I`. Adding `-I` should work for most scripts, with two known exceptions:

- `dual-control/replay.py` needs `PYTHONPATH` to find the τ²-bench source, which `-I` ignores.
- `selection-outcomes/generated_cases.py` imports its sibling `check_sympy.py`, which `-I` prevents.

Keep downloaded inputs in their own temporary directories, as the commands already do, and pass paths as arguments.

**No paid model calls.** No experiment calls a hosted model or needs an API key. The closest is `serving-boundary`, which runs a small local model.

**Expected variation.** Results that depend on fonts, renderers, hardware or event scheduling may differ slightly. Each README says which values are invariant and which may vary. Examples are the 2× pixel count in `visual/editability`, the incidental event counts in `codex-protocol` and the generated tokens in `serving-boundary`.

::: table {#tab:exp-tools}
**External tools by experiment.** Everything else needs only Python and Git, plus network access where the entry says so.

| Tool | Experiments |
| --- | --- |
| FFmpeg | `temporal`, `visual/editability` |
| `rsvg-convert` (librsvg) | `visual/editability` |
| Bubblewrap (unprivileged user namespaces, Linux) | `closed-workers`, `selection-outcomes` |
| Agent CLIs: Claude Code 2.1.340 and Antigravity 1.5.17 | `closed-workers` |
| Codex CLI 0.175.0 | `codex-protocol` |
| Node and npm | `closed-workers` (adapter, Node 22.23.1), `codex-protocol`, `native-editing` (Node 22) |
| Chrome | `native-editing` |
| Ollama 0.32.1 with `llama3.2:1b` | `serving-boundary` |
| uv | `analytical-work`, `embodied`, `media-judgment` (optional rebuild), `recovery`, `selection-outcomes` |
:::

## What a synchronous checkpoint can recover

`recovery` · Execution: LangGraph with a SQLite job queue · [[ev:demo]]

**Question.** Does a durable checkpoint prevent duplicate external jobs when a worker crashes partway through a step?

**Setup.** A LangGraph 1.0.5 graph has one node that submits a render job to a queue kept in a second SQLite database. The graph writes its checkpoint with LangGraph's synchronous durability setting, and the checkpoint and the queue commit in separate transactions. A worker process exits abruptly through `os._exit`, which skips the node's exception handling, at one of three points: before the queue commits, after the queue commits but before the checkpoint is written, and after the checkpoint. That first worker exits with code 73. A fresh worker process then reopens the same LangGraph thread (the run's saved identity) and resumes it. Each crash point runs against two queue contracts. The unkeyed queue inserts every submission. The keyed queue coalesces submissions that carry the same intent and returns the original receipt. Each cell starts from a new pair of databases. A request is counted when the queue commits it; a job is a row that survives both workers.

**Observed.** Only the crash between the two commits produces a second request, and only the keyed queue turns it back into one job ([[tab:exp-recovery]]). The numbers match `observed.csv`.

::: table {#tab:exp-recovery}
**Requests and jobs after a planted crash.** Each cell is requests / surviving jobs.

| Crash point | Unkeyed queue | Keyed queue |
| --- | ---: | ---: |
| Before the queue commits | 1 / 1 | 1 / 1 |
| After the queue commits, before the checkpoint | 2 / 2 | 2 / 1 |
| After the checkpoint | 1 / 1 | 1 / 1 |
:::

**What it shows.** A durable checkpoint preserves the inputs needed to retry, but the world may already contain the result. The window between "queue committed" and "checkpoint written" is where duplicates come from. A provider that accepts a durable operation identity (an idempotency key) can join the two histories. If the provider offers neither deduplication nor an authoritative lookup, the two possible worlds may look the same from local state, and recording "outcome uncertain" becomes a meaningful product behavior.

**What it does not show.** How often crashes happen, how SQLite behaves under power loss, or how consistent a remote provider is. One fixture per deterministic cell tests semantics only. A real export service would also bind its key to the account and the request parameters, reject mismatched reuse and document how long keys are kept, as AWS describes for idempotent APIs.

**How to rerun it.** Needs Python 3.12, uv, and network access (or cached packages) for the install. No model or renderer is needed. The parent process asserts every expected exit code, request count and job count. The recorded run used CPython 3.12.13 and the package versions in `requirements.txt`.

```sh
uv venv --python 3.12 /tmp/harness-recovery-env
uv pip install --python /tmp/harness-recovery-env/bin/python -r requirements.txt
/tmp/harness-recovery-env/bin/python probe.py > replay.csv
diff -u observed.csv replay.csv
```

**Files.** [[repo:experiments/recovery/README.md|README]], [[repo:experiments/recovery/probe.py|probe.py]], [[repo:experiments/recovery/observed.csv|observed.csv]], [[repo:experiments/recovery/requirements.txt|requirements.txt]].

Explained in full in [[cht:execution-and-recovery]].

## What a selected patch says about verification

`coding` · Coding: Agentless on SWE-bench Lite · [[ev:reanalysis]]

**Question.** Agentless generates several candidate patches per issue, then a ranker picks one using majority voting, regression-test results and results from generated [[g:reproduction-test|reproduction tests]]. Two questions follow. Can the published selection be recovered from the released inputs, so that the evidence behind each choice can be studied? And how often does a passing generated reproduction test accompany a patch the benchmark marks unresolved?

**Setup.** SWE-bench Lite is a benchmark of 300 real GitHub issues; a patch counts as resolved when the benchmark's held-out tests pass. The data are the authors' full Agentless v1.5.0 release on SWE-bench Lite (archive of 29 October 2024) and the independent benchmark submission of 30 October 2024 (SWE-bench experiments commit `7639de4`). The replay script reads candidates 0 to 9 from each of the release's four repair sample groups, with their normalized patches and cached regression and reproduction observations. It projects each record down to the fields the upstream ranker reads, then invokes the unmodified release command-line tool three times, enabling more evidence each time, and compares the decoded patch strings task by task. The audit script reads all 40 candidate reproduction-result files, matches each submitted patch to the exact recorded patch text, and joins the official grader's list of 96 resolved tasks.

**Observed.** With voting only, 212 of 300 selections were byte-for-byte identical to the released ones. Adding regression results gave 265 of 300, and adding reproduction results gave all 300. The archive's submitted file and the SWE-bench submission were also identical as whole files. Adding reproduction results changed the selected patch on 35 tasks. That counts changed decisions, not wins; the paper separately reports an increase from 81 to 96 benchmark successes (§5.2.3). Only 210 tasks appeared in any reproduction-result file. [[tab:exp-coding]] joins the reproduction evidence for each submitted patch with the benchmark outcome.

::: table {#tab:exp-coding}
**Reproduction evidence for the 300 submitted patches, against the benchmark outcome.** Checked against `selected_patch_evidence.csv`.

| Released reproduction records for the submitted patch | Resolved | Unresolved | Total |
| --- | ---: | ---: | ---: |
| All exact matches true | 49 | 38 | 87 |
| All exact matches false | 26 | 97 | 123 |
| Nonempty submission, no reproduction rows for the task | 21 | 65 | 86 |
| Empty submission | 0 | 4 | 4 |
| Total | 96 | 204 | 300 |
:::

A "false" label is ambiguous. The ranker maps absent reproduction rows to false, and the program that produces the observations assigns false when a log is missing. Two Matplotlib cases show disagreement in opposite directions. In `matplotlib-23314` the generated test expected the figure's list of axes to shrink after hiding one 3D axes, while the submitted patch skips drawing the hidden axes; the benchmark accepted the patch and the generated label was false. In `matplotlib-18869` the generated test checked a `version_info` tuple that the patch added; its observations were true, but the benchmark marked it unresolved. The upstream change exposes `__version_info__` instead, and its tests cover more version formats. The cached observations do not show which assertion decided the benchmark's verdict.

**What it shows.** The published selection is fully determined by the released inputs. A generated reproduction "pass" is weak delivery evidence: 38 of 87 all-true patches were unresolved, and 86 nonempty submissions had no reproduction rows at all. A harness should record what property a test observed, which version it ran against and its execution status [[ev:design]]. A generated test can help choose the next candidate even when it is not strong enough to authorize delivery.

**What it does not show.** Whether the 35 changed decisions helped or hurt, since no alternative patch was graded here (the next entry takes this up). It also gives no unbiased relation between generated tests and correctness, because patches were selected partly by these tests and the benchmark is itself an imperfect outcome measure.

**How to rerun it.** Needs Git, curl, Python 3.10 or later, network access and room for a 691 MiB download. The recorded run used Python 3.15.2. The README's command block clones Agentless at `v1.5.0`, downloads the release archive and the pinned submission's predictions and results, prints their SHA-256 digests for comparison with the recorded ones, runs `replay_selection.py` and `audit_selection.py`, and compares the output with `selected_patch_evidence.csv`. The two Python programs run offline with the standard library; they do not run generated code or contact model services.

**Files.** [[repo:experiments/coding/README.md|README]], [[repo:experiments/coding/replay_selection.py|replay_selection.py]], [[repo:experiments/coding/audit_selection.py|audit_selection.py]], [[repo:experiments/coding/selected_patch_evidence.csv|selected_patch_evidence.csv]].

Explained in full in [[cht:case-coding]]. [[cht:what-is-a-harness]] retells the `matplotlib-23314` case.

## Which Agentless selection changes actually helped?

`selection-outcomes` · Coding: Agentless on SymPy · [[ev:reanalysis]] and [[ev:ours]]

**Question.** Enabling generated reproduction results changed 35 of Agentless's 300 selections. Did those changes help or hurt, and what does "helped" mean when different tests disagree? For harness design this asks whether a generated test is a reliable signal for choosing between candidates.

**Setup.** The experiment takes four approaches. It bounds the possible outcomes using only published counts, assuming that the paper's regression-only ablation used the released candidates and that identical patches received identical grades. It runs the reference tests for all 15 changed SymPy tasks (chosen before looking at any result) in four arms: base (no fix), gold repair (the benchmark's reference fix), regression-only selection and full selection. It looks closely at one apparent loss and one gain. And it searches 84 historical SWE-bench Lite submissions for the same patches. SymPy was the largest single project among the changed tasks. The SymPy runner uses Bubblewrap, a Linux sandboxing tool, to give each run its own user, mount and network namespaces, with a read-only source tree and Python environment, and runs `pytest --noconftest`. It does not reproduce the official Docker images. The replay's export of the full selection has the same SHA-256 as the historical submission.

**Observed.** The official submission solved 96 tasks: 16 with changed selections and 80 with unchanged ones; 19 changed tasks stayed unresolved. Under the two assumptions, the paper's 81 regression-only successes imply that exactly one of the 35 regression-only patches passed. Where that one success sits decides the whole paired table ([[tab:exp-selection]]).

::: table {#tab:exp-selection}
**The two paired tables the published counts allow.** Checked against `decisions.csv`.

| Where the one old success went | Fail to pass | Pass to fail | Pass to pass | Fail to fail |
| --- | ---: | ---: | ---: | ---: |
| New selection also passed | 15 | 0 | 1 | 19 |
| New selection failed | 16 | 1 | 0 | 18 |
:::

On the 15 SymPy tasks, across 23 named tests, the regression-only selection failed 14 tasks and passed one; the full selection passed eight and failed seven, matching the archived grade on all 15. Eight tasks went from fail to pass (15011, 18189, 20154, 20442, 21055, 21614, 23117, 24909), one went from pass to fail (17655) and six failed on both (11400, 12236, 13177, 13437, 14317, 20049). These results fit the second row of the bound table. Claiming that row for the original grading would also require assuming that the official grader would pass the 17655 regression-only patch, as the local runner did.

- **Two cases with preservation tests.** On 17655 the regression-only patch passed 11 of 11 tests, including nine preservation tests, and the replacement failed both [[g:issue-test|issue tests]]. On 24909 the regression-only patch failed one of three tests and the replacement passed all three. In both cases the generated reproduction flag switched from false to true, so the same change in the generated observation carried opposite evidence.
- **Preservation on all 15**, with a 90-second deadline per arm. Eleven tasks gave complete results, covering 322 test functions: seven fail to pass, one pass to fail, three fail on both. Four were excluded: 12236 (an ambiguous test name), 13177 (the regression-only arm timed out), 13437 (base and gold timed out) and 18189 (base timed out).
- **Exit codes.** All eight runs of the generated scripts exited with status zero, including those printing "Issue reproduced". For 17655 only the full selection printed "Issue resolved", and even the [[g:gold-patch|gold patch]] printed "Issue reproduced". For 24909 both gold and full printed "Issue resolved".
- **Historical join.** Across 84 × 35 potential pairs there were 2,846 nonempty predictions, 15 exact matches and seven matched tasks. All 15 matches were outside their submission's resolved list.

**What it shows.** Published aggregate counts alone narrow the 35 changed decisions to two possible paired tables, and local tests fit the one with 16 fixes and one regression. A generated reproduction flag flipping to true can mean a real fix (24909) or a patch that satisfies a different contract from the benchmark's (17655), so the flag needs to say which property it observed. Generated scripts can return process success on both sides of a contrast, so record the observed output, not just the exit code [[ev:design]].

**What it does not show.** The original grading, since the local runner is not the official Docker setup. The local runner agreed with the archived grade on all 15 submitted patches, which limits some environmental concerns, but it cannot rule out different behavior on the alternatives that were never submitted. The other 20 changed task pairs, which no experiment ran. Equivalent patches with different formatting, which the exact-string join misses on purpose. Independent trials: the same patch appearing across submissions is not a random replication.

**How to rerun it.** Needs the inputs from the `coding` experiment, Linux with unprivileged Bubblewrap, uv, a Python 3.8.20 environment for SymPy, Python 3.12 or later for the orchestration, and network access. The README's command block exports the ranker inputs with `replay_selection.py --export-dir`, prepares the tasks with `prepare.py` (using DuckDB 2.0.1), builds the SymPy environment with pinned pytest 6.2.5 and its dependencies, runs `check_sympy.py` three times (issue tests, the two-case preservation check and the full preservation run), then `generated_cases.py`, `archive_join.py` and `decisions.py`. The 60-arm issue check took about four minutes with two workers and a 120-second deadline; the two-case check about 56 seconds; the full preservation run about 15 minutes 26 seconds.

**Files.** [[repo:experiments/selection-outcomes/README.md|README]], [[repo:experiments/selection-outcomes/decisions.csv|decisions.csv]], [[repo:experiments/selection-outcomes/issue_tests.csv|issue_tests.csv]], [[repo:experiments/selection-outcomes/two_case_preservation.csv|two_case_preservation.csv]], [[repo:experiments/selection-outcomes/preservation.csv|preservation.csv]], [[repo:experiments/selection-outcomes/generated_cases.csv|generated_cases.csv]], [[repo:experiments/selection-outcomes/archive_coverage.csv|archive_coverage.csv]], [[repo:experiments/selection-outcomes/archive_matches.csv|archive_matches.csv]], and the scripts that produce them.

Explained in full in [[cht:case-coding]].

## Independent check of a released search result

`certificate` · Search: the FunSearch cap set · [[ev:reanalysis]]

**Question.** FunSearch released a 512-point cap set in eight dimensions. Can that result be verified by a checker that shares nothing with the system that produced it: not the model, the search history, any generated heuristic or the original evaluator?

**Setup.** The space is eight-dimensional vectors over the integers modulo 3. Any two distinct points `a` and `b` determine a unique third point on their line, `(-a-b) mod 3` coordinate by coordinate. A cap set contains no full line. The checker fetches one commit-pinned data file and checks its SHA-256, validates the dimensions, checks that all rows are unique, then enumerates every unordered pair and tests whether the third point is also in the set. As a [[g:negative-control|negative control]], it replaces the last point with the third point on the line through the first two, so that only the line test can tell the two inputs apart.

**Observed.** The released set has 512 unique rows; all 130,816 pairs were checked and none violated the cap property. The altered control gave 57 violating pairs. The count is of pairs, and each complete line contributes three. These numbers come from the README's recorded output; the experiment commits no separate output file.

**What it shows.** The released file is a valid 512-point cap set in dimension 8, and the negative control confirms that the checker detects lines.

**What it does not show.** Four claims that are easy to confuse with [[g:validity|validity]]: optimality (which would need an upper bound), rediscovery (which would need the search to be run), search cost (a separate measurement), and generalization to other dimensions.

**How to rerun it.** Needs Python 3.10 or later and network access for one file. Run `python3 check.py` in the folder. To run offline, pass a local copy: `python3 check.py /path/to/n8_size512.txt`. The online and offline commands gave identical output.

**Files.** [[repo:experiments/certificate/README.md|README]], [[repo:experiments/certificate/check.py|check.py]].

Explained in full in [[cht:case-search-skills]].

## Who owns a shape after an agent edits it?

`native-editing` · Design: the tldraw agent starter · [[ev:ours]]

**Question.** When a user rejects an agent's edit on a shared canvas, what gets undone, and what happens to edits the user made in the meantime?

**Setup.** The tldraw agent starter of 9 December 2026 (commit `42c33a9`) runs against the tldraw 5.7.0 SDK of 2 December, in Chrome 158.0.8127.107 with Node v22.23.1. Each run starts in a fresh browser context. A card labeled Draft sits at x=10 and a second card at x=20. A local HTTP endpoint feeds deterministic server-sent events to the starter; unless noted, the first event completes a real label action that changes the card to Approved. A simulated user then changes a shape through the native editor API ("remote" means the SDK's remote-change ingress on the same client), the probe clicks the rendered Accept or Reject button, and the record and chat status are read separately. No model, collaboration server or credentials are involved.

**Observed.** Seven interleavings:

- Move the second card to x=90, reject the label: the target returns to Draft at x=10 and the second card stays at 90.
- Move the target to x=90 (locally or through remote ingress), reject: the target returns to Draft at x=10 and the move is lost.
- Delete the target through remote ingress, reject: the deleted card reappears as Draft at x=10.
- Rename the target to Human, accept: the label stays Human and the history says accepted, without checking the current label.
- Rename the target to Human, reject: the label becomes Draft.
- Reject, move the target to x=90, accept again: the original Approved record returns at x=10.
- Two streamed labels, Draft, then First, then Final, rejected as a group: the card is left at First, because the individual diffs are undone in their original order.

The mechanism has four steps. The label action makes a narrow property update. The action manager captures the resulting diff, which holds complete before and after records. Rejection swaps each pair and writes the destination record. The "before" value supplies history but is not checked as a precondition.

Stopping a stream has two outcomes. If the server closes the stream cleanly, an incomplete rectangle preview disappears and the incomplete action is removed. If the user cancels explicitly, the preview survives at x=50, no longer locked, and the action stays pending.

A narrower compensating guard of the study's own (restore only the label, and only if the target still exists with the recorded "after" value) kept a user's move (Draft at x=90), reported conflicts for a rename and a deletion, but reverted to Draft after a user changed it from Approved to Human and back to Approved. All states match `observed.json`; a second run with a fresh install gave byte-identical states.

**What it shows.** In this starter, reject restores whole records, not the property the agent edited. It loses later user moves and recreates deleted objects, and accept records a decision without checking current state. Group rejection needs a defined composition order. "Stop" has two meanings with different outcomes. The study draws five design recommendations from these schedules [[ev:design]]:

- Define the promise at the command boundary: a label rejection compensates the label operation, using its own base value and observed effect.
- Give deletion object identity and generation checks.
- Use a per-field edit-log generation or causal operation IDs to tell histories like "Approved, then Human, then Approved again" apart.
- Choose deliberately between a private overlay outside the shared document and a shared preview object.
- Keep a review record with the user's decision, what the editor changed and the revision observed afterward.

**What it does not show.** How often these interleavings happen, geometry rendering, networking fidelity or user intent. Browser crashes, reconnection or server-side commits. Distributed behavior, since a "remote" edit here is an already-delivered change at the receiving store. Nested rich-text operations, group transforms and delete-and-recreate cycles. tldraw's ordinary undo and its multiplayer protocol were not tested.

**How to rerun it.** Needs Git, Node 22, npm, Chrome and network access for the source and packages. The README's command block copies the probe and lock files to a temporary directory, sparse-checks-out `templates/agent` from tldraw at commit `42c33a9`, runs `npm ci --ignore-scripts`, and runs `node probe.mjs` with `CHROME_BIN` set, writing `observed.json`. The package lock pins the browser driver and SDK dependency tree; the host supplies Chrome.

**Files.** [[repo:experiments/native-editing/README.md|README]], [[repo:experiments/native-editing/probe.mjs|probe.mjs]], [[repo:experiments/native-editing/observed.json|observed.json]], [[repo:experiments/native-editing/package-lock.json|package-lock.json]].

Explained in full in [[cht:case-design]].

## Two identical previews, one editable title

`visual/editability` · Design: SVG documents · [[ev:demo]]

**Question.** A design agent returns a document, and the harness checks it by rendering a preview and comparing pixels. Can that check tell a document with real, editable text from one where the text was flattened into an image?

**Setup.** The probe builds an SVG with a native title (a text node with ID `title`). It renders that SVG to PNG and places the PNG into an otherwise empty SVG of the same size, so both sources are valid SVGs. Each source is rendered at two scales with librsvg, decoded to RGB with FFmpeg and compared pixel by pixel. Each source is also queried for the native text node. The document requests DejaVu Sans; on the recording machine the font matcher resolved it to Noto Sans.

**Observed.** At 1× (240 × 80, 19,200 pixels) no pixel differed in any channel. At 2× (480 × 160, 76,800 pixels) 6,903 pixels differed. At both scales the native file had one addressable title node and the flattened file had none. These numbers come from the README; the probe commits no separate output file.

**What it shows.** At 1×, even an exact pixel comparison could not tell which file kept native text. At 2× the image comparison told the files apart, but a difference alone does not certify editability. A cheap source-level query (does an identified native text element exist?) separates the two cases at every scale.

**What it does not show.** Full editability, which would need a real editor to open, edit, save and reopen the element. How often models flatten documents.

**How to rerun it.** Needs FFmpeg and `rsvg-convert`. Run `python3 editability_probe.py` in the `visual` folder. The recorded versions were librsvg 2.63.4, Cairo 1.18.6, Pango 1.58.2 and FFmpeg 9.0.2. The 2× count depends on fonts and renderer versions; the invariants are the same-size RGB equality and the structural distinction.

**Files.** [[repo:experiments/visual/editability.md|editability.md]], [[repo:experiments/visual/editability_probe.py|editability_probe.py]].

Explained in full in [[cht:case-design]].

## Audit of released FilmAgent shooting scripts

`visual` · Video: FilmAgent · [[ev:reanalysis]]

**Question.** FilmAgent writes shooting scripts that a renderer (Unity) later stages. Which staging inconsistencies can a harness catch from the script alone, before opening a renderer, and do the released collaborative and solo arms differ on them?

**Setup.** The data are the archived FilmAgent scripts in commit `16c1ce0` of 26 August 2026: all 15 numbered topics in each of the two arms that share the cleaned script format. Topic IDs can be paired by intended premise, because both drivers select from the same ordered list of ideas, but each arm generated its own dialogue and camera plan, and nothing in the drivers establishes matched random seeds for the archived runs. The unit is a dialogue entry, and three checks fire when the speaker is missing from the entry's position map, when two characters share a named position, or when the entry's action list is empty. Counts can overlap.

**Observed.** The full collaborative arm had 15 scripts, 45 scenes, 404 entries and 402 dialogue entries, with no findings on any check. The solo arm had 15 scripts, 45 scenes, 375 entries and 373 dialogue entries, with one speaker missing a position, six shared positions and two empty action lists. In solo topic 13, scene 2, entry 6, Jade speaks but the position list names only Max, Blaze and Sky, and the action list is empty. In solo topic 2, scene 3, entry 1, Alex and Lily both occupy Position 1. These numbers come from the README; the audit commits no separate output file.

**What it shows.** A valid file format can hide a missing link between a speaking role and a staged actor. Logging these relationships lets an editor decide whether an exception is intentional, such as off-screen narration or a shared mark; a null action can be a legitimate still beat.

**What it does not show.** Rendered quality: there were no new generations, renders, frame inspections or preference judgments. Cost, since calls and tokens per arm are unknown. The chain-of-thought arm, whose archive uses another schema. The original study's human action-accuracy metric, which assesses a different property.

**How to rerun it.** Needs Git, Python 3 and network access for the pinned repository. The script reads 30 script blobs at a fixed commit with `git show`.

```sh
git clone --filter=blob:none --no-checkout --depth=1 https://github.com/HITsz-TMG/FilmAgent.git /tmp/filmagent-audit
git -C /tmp/filmagent-audit fetch --depth=1 origin 16c1ce0b553e30eff90ff1274e8a8a63c1d548a3
python3 film_script_audit.py /tmp/filmagent-audit
```

**Files.** [[repo:experiments/visual/README.md|README]], [[repo:experiments/visual/film_script_audit.py|film_script_audit.py]].

Explained in full in [[cht:case-video]].

## Which defects can a frame sampler see?

`temporal` · Video: synthetic clips · [[ev:demo]]

**Question.** Video reviewers, human or model, often inspect a handful of sampled frames instead of every frame. Which short defects can a sampling policy miss entirely, and where should a harness place its samples?

**Setup.** Three ten-second clips at 24 frames per second are encoded with the lossless FFV1 codec into Matroska files and decoded back, and every policy runs on the decoded bytes. The scene changes (a cut) at frame 120. A four-pixel marker stands in for a required persistent graphic such as a logo. One clip is a clean control. One drops the marker for frames 117 to 122, around the cut, and one drops it for frames 151 to 156, inside the shot. The detector knows where the marker is, so detector error cannot explain a miss. Three policies sample the clips: six broadly spaced frames (0, 48, 96, 144, 192, 239), six cut-focused frames (0, 118, 119, 120, 121, 239), and one frame per second (every 24th frame) tried at all 24 possible offsets.

**Observed.** The counts in [[tab:exp-temporal]] are exact for these fixtures and match `observed.csv`.

::: table {#tab:exp-temporal}
**Hits on a six-frame marker dropout under three sampling policies.**

| Fixture | Missing frames | Broad samples hit | Cut-focused samples hit | 1 fps phases that expose it |
| --- | ---: | ---: | ---: | ---: |
| Clean | 0 | 0 | 0 | 0 / 24 |
| Dropout around the cut | 6 | 0 | 4 | 6 / 24 |
| Dropout inside the shot | 6 | 0 | 0 | 6 / 24 |
:::

**What it shows.** Broad sampling missed both defects. Cut-focused sampling caught the one near the cut and missed the one inside the shot. For a contiguous six-frame defect, sampling one frame in 24 at a uniformly random phase exposes it with probability 6/24, if the detector recognizes every affected frame; keeping the phase fixed across repeated reviews leaves the same blind interval every time. The design implication [[ev:design]]: frame-level tests for a known overlay are cheap enough to run on every frame, which leaves expensive semantic review for flagged intervals and the frames around cuts.

**What it does not show.** Real-world miss rates, which need a sample of real defects and reviewers. Defects that need motion or audio to identify. Anything about generation quality.

**How to rerun it.** Needs FFmpeg. Run `python3 probe.py` in the folder, redirect its output and compare it with `observed.csv`. The program creates the clips in a temporary directory, checks that decoding returns the original frame sequence and removes the files. The recorded run used FFmpeg 9.0.2 and CPython 3.15.2.

**Files.** [[repo:experiments/temporal/README.md|README]], [[repo:experiments/temporal/probe.py|probe.py]], [[repo:experiments/temporal/observed.csv|observed.csv]].

Explained in full in [[cht:case-video]].

## Can two video judges decide when to deliver a take?

`media-judgment` · Video: GenAI Arena · [[ev:reanalysis]]

**Question.** A video harness often generates two takes and must decide whether to deliver one, send them to human review or generate another. A common idea is to use a model as judge and to require two judges to agree before delivering automatically. Does agreement reduce bad deliveries?

**Setup.** The data are 1,069 pairs from GenAI Arena, where community voters compared two clips and answered left, right, tie or both bad. The judges are GPT-4o and Gemini 1.5 Pro, the two highest-scoring named judges in the authors' September 2024 results. The study combined the published judge outputs with the pinned human votes, checked every index, prompt and label against both, and reproduced the authors' scores without calling a model: 518 of 1,069 (48.46%) for GPT-4o and 494 (46.21%) for Gemini. The data hold 214 distinct prompts and 2,138 distinct media URLs. A judge "selects" when it names A or B, and the [[g:consensus-rule|consensus rule]] selects when both name the same side. Everything else goes to review. Two details of the published judge code affect the numbers. The runner's ordinary image-input path uses at most eight sampled frames per clip, because it reads its frame limit from a top-level field that defaults to eight while the published configuration puts 16 under a nested, misspelled key. And the GPT-4o wrapper uses the May 2024 model ID, while the Gemini model is chosen by a mutable "latest" name.

**Observed.** [[tab:exp-media]] shows each rule's selections, checked against `observed.json`.

::: table {#tab:exp-media}
**What each delivery rule selected, and how humans voted on those pairs.**

| Rule | Selected of 1,069 | Chose human winner | Chose opposite | Human tie | Human both bad |
| --- | ---: | ---: | ---: | ---: | ---: |
| GPT-4o | 944 (88.3%) | 482 | 143 | 121 | 198 (21.0%) |
| Gemini 1.5 Pro | 1,025 (95.9%) | 482 | 193 | 132 | 218 (21.3%) |
| Both choose the same side | 725 (67.8%) | 395 | 92 | 91 | 147 (20.3%) |
:::

Agreement cut the number of bad deliveries, not their rate. Relative to GPT-4o alone, requiring agreement sent 219 more pairs to review. Those reviews caught 51 both-bad pairs and 51 choices opposite a human winner, and delayed 87 choices that matched the human and 30 ties. The figure 395/487 (81.1%) looks like an accuracy, but it omits 238 rows where the rule selected although the human picked neither side. The difference in both-bad share (consensus minus GPT-4o) was −0.70 percentage points. A bootstrap with 10,000 replicates, resampling the 214 prompt groups, gave a 95% interval of −2.00 to +0.58 points for that difference and 16.29% to 24.46% for the consensus share alone.

Both judges favored position B. When the human picked A (325 pairs), GPT-4o agreed on 190 (58.5%) and Gemini on 157 (48.3%). When the human picked B (375 pairs), they agreed on 292 (77.9%) and 325 (86.7%). Each clip pair appears in only one order, so the data cannot say how many choices would flip if the same two clips swapped sides. On the 231 rows that humans called both bad, GPT-4o said so 21 times and Gemini 12 times.

**What it shows.** Comparing two takes and deciding whether to accept either are different tasks. A judge can pick the less objectionable take while the audience wants another attempt, and a second relative vote does little to supply the missing absolute quality bar. The README proposes an evaluation design that was not run [[ev:proposed]]. Collect three separate decisions: which take better expresses the brief, whether either clears the delivery bar, and which time interval supports a requested repair. Calibrate on known bad pairs. Randomly review some of the pairs the judges agreed on, because a reviewer who sees only disputed cases cannot estimate quality on the accepted ones. Replay each pair in both orders and count the flips.

**What it does not show.** Sampling variability beyond an exchangeable-prompt approximation. Human inter-rater reliability, since the release has one vote per pair. Anything new: there was no playback, recruitment or fresh model call.

**How to rerun it.** Needs only Python 3.10 or later for the base run. The optional rebuild downloads about 4.6 MB of pinned inputs, checks three digests and needs DuckDB 1.4.3 in a uv environment.

```sh
python3 judge_agreement.py > /tmp/media-judgment-result.json
diff -u observed.json /tmp/media-judgment-result.json
```

**Files.** [[repo:experiments/media-judgment/README.md|README]], [[repo:experiments/media-judgment/judge_agreement.py|judge_agreement.py]], [[repo:experiments/media-judgment/votes.csv|votes.csv]], [[repo:experiments/media-judgment/observed.json|observed.json]].

Explained in full in [[cht:case-video]].

## What an affordance and a success predicate actually measure

`embodied` · Embodied control: SayCan and CALVIN · [[ev:ours]]

**Question.** In embodied agents two harness components decide a lot. SayCan picks which skill to run with the help of an [[g:affordance-score|affordance score]], an estimate of whether a skill can succeed in the current state. CALVIN decides whether a task was done with a [[g:success-predicate|success predicate]]. What do these two components actually react to?

**Setup.** The probe runs the real upstream logic on constructed observations. For SayCan it runs the public tabletop notebook's affordance function, normalization and selection statements on three options, with input probabilities 0.80, 0.12 and 0.08. For CALVIN it imports the upstream task checker, loads the official task definitions and runs the original evaluator functions, with a trace adapter supplying observations, a dummy policy action and no-op replacements for the initial-state decoder and plan logging. Revisions are pinned: the notebook of 28 April 2026, the CALVIN evaluator of 8 September 2025 and its task checker of 29 April 2022.

**Observed.** All values match `observed.json`.

- With identical language scores, SayCan picks the red block when both blocks are detected, switches to green when the red block is absent, and picks `done()` when neither is detected.
- CALVIN scores 2/2 for "turn on the LED, then open the drawer" both when the LED stays on and when it is undone; the terminal LED state differs.
- An LED that is already on fails "turn on" after 360 steps, because the predicate looks for a change from off to on.
- A drawer moved to exactly 0.12 times out after 360 steps; one moved to 0.121 succeeds on step 1, because the predicate uses a strict comparison.

**What it shows.** SayCan's skill choice is driven by what the detector reports, not only by the language score. CALVIN checks each subtask's transition when it happens, not that earlier effects persist. A goal that is already satisfied can fail. Threshold predicates have sharp edges.

**What it does not show.** Anything about real performance. It measures grading semantics on constructed examples, with no learned policy, physics, detector or physical measurement.

**How to rerun it.** Needs uv, Python 3.12 and network access on the first run, which downloads four SHA-256-checked upstream files to a cache. The recorded run used CPython 3.12.13.

```sh
work=$(mktemp -d)
uv venv --python 3.12 "$work/venv"
uv pip install --python "$work/venv/bin/python" numpy==2.2.6 scipy==1.15.3 omegaconf==2.3.0 pyyaml==6.0.2 antlr4-python3-runtime==4.9.3
"$work/venv/bin/python" probe.py "$work/cache" > "$work/observed.json"
diff -u observed.json "$work/observed.json"
```

**Files.** [[repo:experiments/embodied/README.md|README]], [[repo:experiments/embodied/probe.py|probe.py]], [[repo:experiments/embodied/observed.json|observed.json]].

Explained in full in [[cht:case-embodied]].

## Replaying a two-party support evaluator

`dual-control` · Customer support: τ²-bench telecom · [[ev:reanalysis]]

**Question.** τ²-bench is a 2025 benchmark for conversational agents. In its telecom domain both the agent and a simulated user act on the system, a setup called [[g:dual-control]]. Does a policy format help consistently, and what does the released evaluator actually check?

**Setup.** The study took the 16 released result files for the telecom domain (two agents, two policy formats, four conditions), each with 114 tasks run four times, for 7,296 trials in total. The four conditions are the default dual-control setting, an oracle plan, solo, and solo with the plan. The oracle plan gives the agent extra task-specific guidance. In solo there is no user, and the agent gets extra controls and task information. It counted passes, and tasks passing all four trials, in each file. It then replayed one file (GPT-4.1, manual policy, default condition) through the released evaluator at release commit `37199f3`; the manual/default GPT archive records generation revision `f125e68`.

**Observed.** [[tab:exp-dual]] shows the counts, checked against `observed.csv`.

::: table {#tab:exp-dual}
**Successful trials out of 456 / tasks passing all four trials out of 114.**

| Agent and policy | Default | Oracle plan | Solo | Solo with plan |
| --- | ---: | ---: | ---: | ---: |
| GPT-4.1 manual | 156 / 22 | 332 / 67 | 235 / 37 | 329 / 65 |
| GPT-4.1 workflow | 236 / 39 | 258 / 45 | 312 / 60 | 341 / 64 |
| o4-mini manual | 192 / 30 | 439 / 101 | 307 / 69 | 451 / 109 |
| o4-mini workflow | 271 / 45 | 401 / 81 | 329 / 58 | 412 / 87 |
:::

For GPT-4.1, switching from the manual to the workflow policy added 80 successful trials by default and lost 74 with the oracle plan. In the replay, 453 of 456 trials reached the evaluators. The other three had ended early at a limit (steps or errors) and received zero reward. All 453 assertion vectors and database-equality decisions matched the recorded ones, and all 456 rewards matched. Yet 106 of the 156 recorded passes had a final database that differed from the reference execution, and two recorded failures had matching databases.

**What it shows.** A policy format can help in one condition and hurt in another within one agent and task set, so a format should not be adopted on a marginal average. The released rewards are reproducible from the released evaluators. A wholesale "final database equals reference" gate would change decisions in both directions; the real evaluator checks something narrower than full state equality.

**What it does not show.** Causal effects on individual turns, which task repetitions, simulator behavior and decoding variation prevent. New behavior: no new conversations were run and the original sampling was not reproduced.

**How to rerun it.** Needs network access for the 16 archives and the source, and a Python 3.13 virtual environment for the replay. The README's command block downloads each archive listed in `inputs.sha256` at the pinned revision, runs `analyze.py` against `observed.csv`, checks out the τ²-bench source, installs pinned packages and runs `replay.py` with `PYTHONPATH` pointing at the source.

**Files.** [[repo:experiments/dual-control/README.md|README]], [[repo:experiments/dual-control/analyze.py|analyze.py]], [[repo:experiments/dual-control/replay.py|replay.py]], [[repo:experiments/dual-control/inputs.sha256|inputs.sha256]], [[repo:experiments/dual-control/observed.csv|observed.csv]], [[repo:experiments/dual-control/replay.json|replay.json]].

Explained in full in [[cht:case-support]].

## What would an answer-level citation gate release?

`citation-support` · Evidence research: ALCE · [[ev:reanalysis]]

**Question.** A research product must decide whether to ship an entire answer. One simple rule is to release it if its citations look good. How often does such a rule agree with human ratings of whether the citations support the sentences?

**Setup.** ALCE is a citation benchmark (Gao et al., May 2023). It released sentence-level human annotations for four configurations on each of two datasets, ASQA and ELI5, each covering the same 100 questions: 800 answers to 200 questions and 2,604 annotated sentences (811 for ASQA, 1,793 for ELI5). The unit is the answer. Three rules decide release, and empty answers fail all three. The human reference releases an answer when every sentence received a support score of one. "Citations present" releases it when every sentence lists at least one citation. "Automatic support" releases it when every automatic sentence-recall indicator equals one.

**Observed.** [[tab:exp-citation]] shows the counts, checked against `observed.csv`.

::: table {#tab:exp-citation}
**What two release rules let through, against human support ratings.**

| Dataset and rule | Released | Released with an unsupported sentence | Held despite full support |
| --- | ---: | ---: | ---: |
| ASQA, citations present | 309 | 94 | 0 |
| ASQA, automatic support | 219 | 34 | 30 |
| ELI5, citations present | 183 | 142 | 0 |
| ELI5, automatic support | 41 | 18 | 18 |
:::

Humans rated 41 ELI5 answers and 215 ASQA answers fully supported. On ELI5 the automatic check cut [[g:false-release|false releases]] from 142 to 18, but held back 18 of the 41 supported answers; the two sets of 18 are different answers. In one example, an ELI5 answer has a citation on each of its four sentences, but its human recall mean is 0.5.

**What it shows.** "Every sentence has a citation" is a weak [[g:release-gate|release gate]]. The automatic check behaves very differently on the two datasets, so a release policy tuned on one task family needs calibration on another. ELI5 has more annotated sentences per answer, and an all-sentences gate gives longer answers more chances to fail.

**What it does not show.** Why the datasets differ (length, retrieval, writing style, model and judge cannot be separated). Whether an answer covers the question or its sources are trustworthy, since the annotations measure documentary support only. Population rates, since the four answers to one question are not independent.

**How to rerun it.** Needs network access for one annotation file. The script checks the file's SHA-256 and its alignment before counting, and uses only the standard library.

```bash
curl -fsSL https://raw.githubusercontent.com/princeton-nlp/ALCE/246c476a4edfc564266b7346b6e29ef4861ae937/human_eval/human_eval_citations_completed.json -o /tmp/alce-citations.json
python analyze.py /tmp/alce-citations.json | diff - observed.csv
```

**Files.** [[repo:experiments/citation-support/README.md|README]], [[repo:experiments/citation-support/analyze.py|analyze.py]], [[repo:experiments/citation-support/observed.csv|observed.csv]].

Explained in full in [[cht:case-research]].

## Two valid charts, two different winners

`analytical-work` · Analytical work: Data Formulator · [[ev:ours]]

**Question.** An analytics agent produces a chart by running a [[g:transformation|transformation]] program, and the harness decides whether to accept it. Does the accept step check that the program answers the question that was asked, or only that it ran and produced a well-shaped table? And when a later tool writes a report from the chart, can it see an exception hidden in the data?

**Setup.** The study drove the `visualize` action of Microsoft's Data Formulator 0.8.0b1 (commit `5477f0e`, 15 August 2026) with authored Python programs instead of model-written code. Each action went through the real pipeline: local execution, a Parquet table, signing and chart registration, and the normal event and textual observation. The question was what fraction of each channel's visitors converted across two cohorts. Two programs produce identical columns: one pools counts and divides, the other averages each cohort's rate. A second fixture has 60 cohorts, numbered 001 to 060, where only the last has a nonzero count.

**Observed.** All values match `observed.json`.

- On a balanced fixture (channel A 9/10 and 1/10, channel B 6/10 and 6/10) both programs report A 50% and B 60%.
- On a reweighted fixture (A 81/90 and 1/10) the pooled program reports A 82% (41/50) against B 60%, while the mean program still reports A 50% against B 60%. All four runs ended in a success result.
- Two controls were rejected: a missing y-field gave a recoverable error naming the available fields, and an empty table gave a recoverable zero-row error.
- For the 60-cohort chart, the result event held all 60 rows, the saved chart context held the first 50, the report skill's `inspect_chart` showed cohorts 001 to 005 and no images, and only a full-table query found cohort 060.

**What it shows.** The chart action admits any program that runs and yields a well-shaped, non-empty table; it does not check which population the program weighted. A balanced fixture cannot tell the two programs apart, so test fixtures should be built to separate plausible wrong answers from the right one. The report path's default views did not include the one nonzero cohort.

**What it does not show.** How often generated analyses make this mistake. Whether a model writing a report would follow the full-table reference, since no model was asked to write a conclusion.

**How to rerun it.** Needs network access for the source and packages, and uv. The README's command block fetches Data Formulator at commit `5477f0e`, creates a Python 3.12 environment, installs pinned packages (litellm 1.91.3, pandas 2.3.3, numpy 2.4.2, azure-identity 1.25.1, pyarrow 25.0.0, flask 3.1.3, duckdb 1.4.4, pyyaml 6.0.3), runs `probe.py` and compares the result with `observed.json`. No credentials are needed.

**Files.** [[repo:experiments/analytical-work/README.md|README]], [[repo:experiments/analytical-work/probe.py|probe.py]], [[repo:experiments/analytical-work/observed.json|observed.json]].

Explained in full in [[cht:case-analytics]].

## Observing a closed-model worker without a live model

`closed-workers` · Building on existing agents: Claude Code and Antigravity · [[ev:ours]]

**Question.** When a harness is built around a closed coding agent, two questions get mixed up if a live model is in the loop. Which control surface actually answers, and what does it report? And what does the worker do when its model asks for an operation that is unavailable or needs permission?

**Setup.** Three paths, with no paid key, saved session or live model. A control handshake sends one initialization request to Claude Code 2.1.340 and to Antigravity 1.5.17, plus a session request for Antigravity. A scripted model runs real Claude Code through three local turns, with a deterministic HTTP fixture speaking the streaming Messages protocol in place of the hosted model. An adapter for the Agent Client Protocol (ACP), a common protocol between an editor and a coding agent, sits in front of the same Claude Code binary (adapter version 0.116.0, source `3c7a142`). Bubblewrap gives each run an empty workspace, an isolated home and a loopback-only network. Outcomes are judged by effects: for Read, whether a scratch-file marker appears in the next model request; for Bash, the permission decision, the error returned to the endpoint and the absence of a marker.

**Observed.**

- Claude Code answered its native stream-control initialization with a successful response that included capabilities and permission-mode fields.
- Antigravity negotiated ACP protocol v1 and advertised capabilities, but its credential-free new-session request returned error −32000, "Authentication required".
- With the scripted model, Read returned the marker; an unavailable Write returned "No such tool available"; a Bash write asked the host for permission, the denial reached the model endpoint and no file was created. Each turn ended in a success result.
- Through the adapter, `session/new` returned a session ID with no real provider key, and no prompt was sent.
- Separately, six unmodified adapter test files (180 tests) passed under Node 22.23.1 and Vitest 5.1.2.

**What it shows.** Both workers answer their native control surfaces without a model and report capabilities that can be checked before work starts. Claude Code enforces tool availability and host permission itself. "Session opened" is too weak as a common readiness gate: one route returned a session ID without a working key while the other returned an authentication error at the same step.

**What it does not show.** How often a hosted model would make a malformed choice: the fixture scripted the Write call on purpose. Deployment authentication, billing, real model selection quality, or Antigravity's actions after login.

**How to rerun it.** Needs Linux, Bubblewrap with working user namespaces, a merged `/usr` layout with `/usr/lib64`, Python 3.10 or later, and the two CLIs at the versions above; Node and npm for the adapter part. Version changes can alter capability lists and tool names.

```bash
evidence=$(mktemp -d)
python run.py claude > "$evidence/claude.json"
python run.py agy > "$evidence/agy.json"
python run.py claude-fixture > "$evidence/messages.json"
cp verify.py "$evidence/"
python "$evidence/verify.py"
```

The README adds a second block that clones the adapter at `3c7a142`, installs it with lifecycle scripts disabled, runs the six test files and runs `python run.py claude-acp` against it.

**Files.** [[repo:experiments/closed-workers/README.md|README]], [[repo:experiments/closed-workers/run.py|run.py]], [[repo:experiments/closed-workers/verify.py|verify.py]], [[repo:experiments/closed-workers/claude.json|claude.json]], [[repo:experiments/closed-workers/agy.json|agy.json]], [[repo:experiments/closed-workers/messages.json|messages.json]], [[repo:experiments/closed-workers/adapter.json|adapter.json]].

Explained in full in [[cht:claude-code-worker]]. [[cht:antigravity-worker]] uses the Antigravity part.

## A real Codex agent with a deterministic model endpoint

`codex-protocol` · Building on existing agents: Codex · [[ev:ours]]

**Question.** If a harness is built on Codex, which parts of the agent loop does Codex own, and what crosses the boundary? Who executes commands, how are the harness's own tools called back, does a session survive a process exit, can a turn be interrupted, and what happens when a permission request is declined?

**Setup.** The probe drives Codex through three integration contracts: the batch command-line interface (CLI), Codex's native two-way protocol called [[g:app-server|App Server]], and an ACP adapter. The versions were Linux Codex CLI 0.175.0, the adapter `@agentclientprotocol/codex-acp` 2.13.0, Node 22.23.1 and Python 3.15. A local HTTP Responses endpoint replaces the hosted model and supplies predetermined messages or tool calls in the shapes of the upstream test server (Codex source commit `e238de1`). The real clients do tool dispatch, command execution, permission handling, session persistence, interruption and event translation. The probe uses a clean environment, separate home directories, a temporary Git repository and a loopback endpoint, and answers every request for elevated shell access negatively. These controls make the fixture repeatable; they do not isolate the machine's network.

**Observed.** Eight scenarios, recorded in `observed.json`; the run sent 15 requests to the fixture's `/v1/responses` endpoint.

- **CLI job.** Codex ran `cat fixture-input` itself and sent the file contents back to the model; the caller supplied no execution callback.
- **CLI resume.** Two `codex exec --json` processes with the same state directory emitted the same durable thread ID.
- **Native callback.** A [[g:dynamic-tool|dynamic tool]] registered with a JSON Schema was called back with `item/tool/call`, and its returned value reached the model.
- **Native recovery and interrupt.** A fresh process resumed the thread, and an interrupt ended the active turn with status `interrupted`.
- **Advertised cancel.** Choosing `cancel` on a command approval interrupted the turn; the file was not created.
- **Unadvertised decline.** The request offered `accept`, `acceptWithExecpolicyAmendment` and `cancel`. Sending `decline` anyway was accepted: the command ended `declined`, the turn `completed`, and the file was not created.
- **ACP lifecycle.** A prompt completed with `end_turn`, a second adapter process replayed the session, and a native App Server could read the ACP session ID as a thread ID.
- **ACP permission.** Choosing the option advertised as `cancel` ended the prompt `cancelled`, with no file.

In the CLI streams, `item.completed` arrived before `turn.started`.

**What it shows.** Codex owns command execution; the harness supplies decisions and custom tools, not a shell. Thread IDs are durable across process exits, and ACP sessions map onto native threads. Interrupts and cancellations are observable as turn statuses with no file effect. Decline and cancel produce different outcomes, and the binary accepted a decision the request had not advertised, so a client should choose only from the advertised decisions. Events should be dispatched by type, keeping job-level observations separate from per-turn items.

**What it does not show.** Model behavior, subscription entitlements, remote hosting, token billing or sandbox portability. A crash during a tool commit, distributed writers, credential refresh, schema migration or ACP v2.

::: source-note
This experiment ran Codex CLI 0.175.0. The case study of coding agents ([[ch:case-coding]]) and [[ch:what-is-a-harness]] describe Codex's internal turn loop from the 0.91.0 source. The two are not in conflict, but they describe different releases: observed protocol behavior here is as of 0.175.0, and the turn-loop description is as of 0.91.0.
:::

**How to rerun it.** Needs Linux, Git, a compatible Node release, the real Codex 0.175.0 binary and network access for the adapter tarball. Counts and ordering of incidental events can vary with scheduling.

```sh
probe_dir="$PWD"
scratch=$(mktemp -d)
curl -fsSL https://registry.npmjs.org/@agentclientprotocol/codex-acp/-/codex-acp-2.13.0.tgz -o "$scratch/adapter.tgz"
echo "e5a78d89c049708e8d38aa121e4dbdaf30f12e8caa0ab85c65cc31c1adab6d98  $scratch/adapter.tgz" | sha256sum -c -
tar -xzf "$scratch/adapter.tgz" -C "$scratch"
python "$probe_dir/probe.py" --codex "$(command -v codex)" --adapter "$scratch/package/dist/index.js"
```

Omitting `--adapter` exercises only the CLI and the native App Server.

**Files.** [[repo:experiments/codex-protocol/README.md|README]], [[repo:experiments/codex-protocol/probe.py|probe.py]], [[repo:experiments/codex-protocol/observed.json|observed.json]].

Explained in full in [[cht:codex-worker]].

## One model, three interfaces to a color lookup

`serving-boundary` · Open-weight serving: Ollama · [[ev:ours]]

**Question.** With open weights, the harness talks to a serving layer, not to the model directly. The same weights can be reached through a tool-calling chat API, raw text generation or schema-constrained text output. Does the interface change what the harness can observe and enforce, even with the weights fixed?

**Setup.** A local Ollama 0.32.1 daemon serves Llama 3.2 1B (Q8_0). The request names magenta, but the only lookup tool, `lookup_swatch`, accepts red or blue; no tool implementation runs. The probe captures the prompt the daemon renders for the tool-enabled chat and feeds that exact string into raw generation. It records hashes of the model manifest, the template and the rendered prompts.

**Observed.** All values match `observed.json`.

- Chat with the tool definition returned a structured call to `lookup_swatch` with color magenta and a normal stop, although magenta violates the declared enum (170 input and 23 output tokens).
- Raw generation on the rendered tool prompt returned the same tool name and magenta as plain JSON text, with the same 170 and 23 tokens.
- Plain chat without tools or a constraint returned prose and hit the 80-token limit (38 input tokens).
- Chat with the color schema as the output format returned valid JSON, `{"color": "red"}`, with a normal stop (38 input, 10 output tokens). Red fits the schema but not the request.
- The same schema with a one-token budget returned an opening brace and a newline, with stop reason `length`.
- The tool-enabled prompt rendered to 894 bytes; the same messages without tools rendered to 245 bytes.

**What it shows.** A structured tool call from this server is not validated against the declared schema, so the harness must check arguments itself. The tool path and raw generation produced the same text; what differs is what the serving layer does with it. [[g:constrained-decoding|Constrained decoding]] guarantees the shape, not the meaning. Constraints do not survive truncation.

**What it does not show.** Frequency, or anything about model capability. It tests one local model, one prompt and one server release.

**How to rerun it.** Needs Python 3 and a running Ollama 0.32.1 daemon on port 11434 with `llama3.2:1b` (`ollama pull llama3.2:1b`). The probe checks the model's manifest digest and exits if the tag now points to different contents. Different hardware or backend builds can change the generated tokens despite the fixed seed and temperature.

```sh
python3 probe.py > /tmp/serving-boundary-observed.json
```

**Files.** [[repo:experiments/serving-boundary/README.md|README]], [[repo:experiments/serving-boundary/probe.py|probe.py]], [[repo:experiments/serving-boundary/observed.json|observed.json]].

Explained in full in [[cht:open-weight-serving]].

## Reading a harness comparison one task at a time

`evaluation` · Evaluation: HAL on SWE-bench Verified Mini · [[ev:reanalysis]]

**Question.** Leaderboards compare harnesses by one aggregate score. What is learned by joining the same task IDs across two harnesses, reading cost alongside score, and auditing the one run that reversed the usual ordering? Is "harness A beats harness B" a stable, task-level fact?

**Setup.** This is a secondary analysis of existing runs; no model was called and no task rerun. HAL is Princeton's evaluation infrastructure and leaderboard for agents; it records costs and grades. SWE-bench Verified Mini is a 50-issue subset of the SWE-bench Verified coding benchmark, where an agent must produce a patch that fixes a real repository issue. SWE-Agent, a coding-specific harness, and the HAL Generalist Agent are two harnesses run on that leaderboard. The study's snapshot includes every model label present for both: 15 labels (11 distinct models, some with more than one reasoning setting) on the same 50 tasks, 25 from Django and 25 from Sphinx. Each label has one suite run per harness, except where noted. The DeepSeek R1 row reversed the usual ordering, so the study audited that SWE-Agent run's trace archive.

**Observed.** Values match `hal_swe_snapshot.csv` and `r1_trace_summary.json`. [[tab:exp-evaluation]] shows four labels.

::: table {#tab:exp-evaluation}
**Per-task outcomes for four of the 15 labels.** Tasks solved by both harnesses, by SWE-Agent only, by the generalist only and by neither, with each harness's cost.

| Label | Both | SWE-Agent only | Generalist only | Neither | Cost (SWE-Agent / Generalist) |
| --- | ---: | ---: | ---: | ---: | --- |
| o4-mini Low | 2 | 25 | 1 | 22 | $259.20 / $87.03 |
| Claude Opus 4.1 High | 22 | 5 | 1 | 22 | $1,599.90 / $399.93 |
| o3 Medium | 0 | 23 | 0 | 27 | $483.43 / $585.71 |
| DeepSeek R1 | 0 | 0 | 3 | 47 | $4.16 / $146.71 |
:::

The harness gap, SWE-Agent minus generalist, ranged from −6 to +48 percentage points across the 15 labels: +48 for o4-mini Low at higher reported cost, +46 for o3 Medium at lower reported cost. The prices are HAL's default whole-suite estimates. SWE-Agent has two published runs under the non-High Opus 4.1 label: 25 tasks passed in both, 11 in one and 14 in neither, so 36 of 50 (72%) succeeded at least once and 25 of 50 (50%) twice; the individual suite scores were 54% to 68%, mean 61%. The R1 run (dated 21 April 2025, routed through Together AI with a $4 per-instance cap) submitted 50 tasks. Its 294 logger records reduce to 147 provider calls, three for each of 49 tasks, with 77 ending in `stop` and 70 in `length`. Every request offered bash, an editor and submission; no response contained a structured tool call, and 98 requests ended with the adapter's correction for a missing tool call. The grading record shows 49 empty patches, one error and nothing graded to completion, so no repair was ever tested.

**What it shows.** The harness gap depends strongly on the model. Score and cost do not move together: the same harness can be better and more expensive with one model and better and cheaper with another. Two runs of one label disagreed on 11 of 50 tasks, so single-run, per-task differences of that size need caution. The R1 failure happened at the [[g:action-protocol|action protocol]]; calling those 50 failures a measure of repair reasoning would erase the mechanism the trace reveals, though they still count as failures for a user choosing that configuration.

**What it does not show.** Why the structured calls were missing (weights, provider serving, serialization, prompt format and length limits cannot be separated). Whether the repeatability gap comes from sampling, service drift, runtime changes or task ambiguity. A common spending limit or a price per future task. Conclusions about all of software engineering or about other rows' traces.

**How to rerun it.** The base run needs only Python 3.10 or later: run `python3 hal_matrix.py`. Refreshing from the live leaderboard can give a different table because the page changes; the study's input HTML had SHA-256 `c01f3a71…`. The trace audit downloads a 6.7 MB official archive and needs the `cryptography` package, then runs `hal_trace.py` and compares its output with `r1_trace_summary.json`.

**Files.** [[repo:experiments/evaluation/README.md|README]], [[repo:experiments/evaluation/hal_matrix.py|hal_matrix.py]], [[repo:experiments/evaluation/hal_trace.py|hal_trace.py]], [[repo:experiments/evaluation/hal_swe_snapshot.csv|hal_swe_snapshot.csv]], [[repo:experiments/evaluation/r1_trace_summary.json|r1_trace_summary.json]].

Explained in full in [[cht:evaluating-harnesses]].
