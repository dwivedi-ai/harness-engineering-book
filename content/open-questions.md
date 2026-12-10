---
summary: >-
  Six experiments that could change an architectural decision but have not been run. Each starts
  from evidence already in the book, says why the question is still open, proposes a concrete
  test, and says how to read the result. The appendix ends with what follow-up studies settled,
  how confident the study is overall, and the one kind of evidence it most wants.
---

This appendix lists experiments that could change an architectural decision but have not been run. Each question starts from evidence already in the study, explains why it is still open, and proposes a concrete test. The chapter where the question arises is named at the start of each section, so you can read the question in its context. The last sections record which earlier questions now have partial answers, how confident the study is overall, and what evidence would help most.

The status is as of 10 December 2026. The replays, archive inspections and local mechanism tests that *were* run are described in [[cht:experiments]]. Every test proposed under the six questions below is an extension that has not been run. Each carries the label [[ev:proposed]], because it is not yet evidence.

::: source-note
The research note behind this appendix says that "priority reflects how much a result could change a design choice", but it gives no priority for any question. This appendix keeps the note's order and does not rank the questions.
:::

[[tab:open-questions]] lists the six questions with the chapters where they arise and the evidence each starts from.

::: table {#tab:open-questions wide}
**Six open questions.** The order follows the research note; it is not a ranking.

| # | Question | Arises in | Starts from |
| --- | --- | --- | --- |
| 1 | Which new observation would fix a wrong selection? | [[ch:case-coding]], [[ch:verification]] | The Agentless replay, where generated checks and the grader disagreed in both directions |
| 2 | Can a harness cheaply check stale facts at the point of use? | [[ch:case-context]], [[ch:context-and-memory]] | Published interventions on fixed event tapes, where the same advice helped or hurt depending on compaction |
| 3 | Which structural and perceptual signals predict acceptance after handoff? | [[ch:case-design]], [[ch:case-video]] | The editability probe and the FilmAgent script audit |
| 4 | What is the cheapest sufficient view of a changing sequence? | [[ch:case-video]] | The frame-sampling test, where one frame per second missed a six-frame dropout in 18 of 24 phases |
| 5 | Does a stronger agent need less orchestration, or a different oracle? | [[ch:parallel-work]] | The compiler project, the multi-agent scaling study and Anthropic's application experiments |
| 6 | What survives a provider timeout or a change of model? | [[ch:execution-and-recovery]], [[ch:case-execution]], [[ch:evaluating-harnesses]] | The recovery experiment and the DeepSeek R1 trace audit |
:::

## Which new observation would fix a wrong selection?

**Where it arises.** [[cht:case-coding]], and the discussion of candidate selection in [[cht:verification]].

**Why it is open.** In the Agentless replay, the selector reproduced the released outputs exactly. Yet the generated reproduction checks and the external grader disagreed in both directions. In one Matplotlib example, the generated check tested whether an object was in a collection, while the requirement concerned whether it was visibly rendered (see the [[ch:experiments#what-a-selected-patch-says-about-verification|`coding` entry]]). On a leaderboard, three explanations look alike:

- the correct candidate was never generated;
- it was generated but ranked poorly;
- the benchmark rejected an acceptable candidate.

**Proposed test** [[ev:proposed]].

1. Keep candidate generation fixed for a stratified subset of tasks, including cases with no generated observations.
2. Grade the whole candidate pool with independent, task-specific checks.
3. Sample ambiguous outcomes for maintainer review, blind to rank.
4. Compare the baseline ranking with a selector that adds one new observation, such as a render or a preserved counterexample.
5. Report best-in-pool success, selected success, abstentions, failed executions and incremental cost.
6. Audit the new check on deliberately plausible wrong artifacts.

**How to read the result.** A large gap between pool success and selected success favors spending on the verifier. A small gap, with failures that are independently valid, favors spending on localization or generation instead. If two verifiers disagree, review their specifications before training against either one.

## Can a harness cheaply check stale facts at the point of use?

**Where it arises.** [[cht:case-context]], which tests stored facts for loss and staleness, and [[cht:context-and-memory]].

**Why it is open.** Keeping every event makes reconstruction possible, but it shifts the cost of finding the authoritative evidence onto whoever makes the decision. Eagerly re-reading everything can instead use up the budget needed to finish the task. Published interventions on fixed event tapes (the December 2026 preprint *Remembering Is Not Being Right*, listed in [[cht:sources]]) found that the same advice could hurt or help depending on compaction. Production work adds concurrent human edits and external effects that fixed tapes lack.

**Proposed test** [[ev:proposed]].

1. Fork a known artifact state.
2. Vary the context policy (an ordinary summary, or a ledger linked to its sources) and the world condition (stable, or changed by an authorized outside edit).
3. At equal budgets, compare unconditional refresh, selective refresh at dependent actions, and no refresh.
4. Include real changes outside the proposed write set that still affect something downstream, such as a parent layout or a codec.
5. Measure stale writes, lost user edits, false conflict alarms, accepted work, read cost and latency.
6. Run once from the fork and, separately, from the start of the task.

**How to read the result.** A gain limited to the deliberately stale cases may justify conditional refresh while showing that eager verification costs too much.

## Which structural and perceptual signals predict acceptance after handoff?

**Where it arises.** [[cht:case-design]], with the editability probe, and [[cht:case-video]], with the FilmAgent script audit.

**Why it is open.** A title kept as native text and a flattened copy pass an exact screenshot comparison at one size (see the [[ch:experiments#two-identical-previews-one-editable-title|`visual/editability` entry]]). The archived FilmAgent files answer questions about who has a position in a scene; seeing the final film would answer different questions, about a viewer's experience (see the [[ch:experiments#audit-of-released-filmagent-shooting-scripts|`visual` entry]]). Existing visual studies often start from an accessible reference or an artificial target. A real brief can change as users see alternatives.

**Proposed test** [[ev:proposed]].

1. Collect edit tasks from consenting designers, with authentic intermediate files. Hold back whole project families and render presets for testing.
2. In a controlled subset, introduce known defects: missing structure, a wrong asset, clipping at a different size, and an edit that violates an explicit preference.
3. At equal cost, randomize four conditions: structural checks only, render checks only, both combined, and targeted clarification questions.
4. Have different reviewers score the initial appearance and the ability to perform a follow-on edit.
5. Track disagreements by requirement, and track review time.
6. Questions change what the user knows, and sometimes what they prefer. Record how that interaction changes the brief, and score the work against the version of the brief that applies.

**How to read the result.** Measure whether a cheaper structural rejection throws away candidates that users would have accepted.

## What is the cheapest sufficient view of a changing sequence?

**Where it arises.** [[cht:case-video]], in the frame-sampling experiment.

**Why it is open.** At one frame per second, a six-frame dropout in 24 fps video falls between observations in 18 of the 24 possible phases (see the [[ch:experiments#which-defects-can-a-frame-sampler-see|`temporal` entry]]). That calculation concerns visibility to a perfect detector. Identity, lip sync or causal continuity can require integrating over time, plus the soundtrack. The biggest unknown is which review schedule catches the defects viewers actually reject, at a given cost.

**Proposed test** [[ev:proposed]].

1. Build a corpus of pairs, labeled in time, that differ in one agreed defect. Include intentional discontinuities and matched clean controls.
2. Match a budget of decoded frames, audio seconds, judge calls and wall time across uniform sampling, sampling centered on cuts, and adaptive re-inspection.
3. Hold out editors and content families.
4. Measure recall by defect duration and type, false stops, error in locating the defect in time, agreement with humans, and gains after an authorized repair.
5. Do not let a time label used in final scoring guide the agent's sampling.

**How to read the result.** Evaluate a cheap full-frame detector followed by targeted, expensive review as one complete cascade, not as two separate tools.

## Does a stronger agent need less orchestration, or a different oracle?

**Where it arises.** [[cht:parallel-work]], which raises the same question.

**Why it is open.** Anthropic's compiler project improved parallelism by changing its diagnostic oracle. Kim et al.'s study of scaling agent systems found reversals by task family. Model upgrades in Anthropic's [application-building experiments](https://www.anthropic.com/research/harness-design-long-running-apps) changed the value of sprint boundaries. These are distinct interventions that an experiment framed as "more agents" can confound.

**Proposed test** [[ev:proposed]].

1. Cross three factors: model snapshot, diagnostic access, and one worker versus decomposed work.
2. Give a single worker an equal total budget, and parallel alternative candidates where the task permits.
3. Count the costs of integration, verification and context transfer.
4. Record when independent evidence first appears, overlapping edits, merged regressions and latency on the critical path.
5. Include a task with a shared mutable dependency.

**How to read the result.** If most of the gain appears with the better diagnostic even for one worker, effort belongs in localization and environment access. If distinct workers then add a further gain, check whether disjoint evidence or simply extra samples produced it.

## What survives a provider timeout or a change of model?

**Where it arises.** [[cht:execution-and-recovery]] and [[cht:case-execution]] for the timeout, and [[cht:evaluating-harnesses]] for the change of model.

**Why it is open.** The recovery experiment reconciled a stable operation key against a strongly consistent local provider (see the [[ch:experiments#what-a-synchronous-checkpoint-can-recover|`recovery` entry]]). Production services may keep keys only briefly, offer only eventually consistent lookup, have a race with cancellation, or have no authoritative endpoint for retrieving a result. Separately, a model switch can change the vocabulary of tool requests while effects are still pending, as in the DeepSeek R1 run that never produced a structured tool call (see the [[ch:experiments#reading-a-harness-comparison-one-task-at-a-time|`evaluation` entry]]). These are two independent compatibility problems.

**Proposed test** [[ev:proposed]].

1. Against an authorized test service, inject loss separately at four points: before acceptance, after acceptance, during delayed visibility, and after the key expires.
2. Include later legitimate identical requests, stale revisions, and two workers recovering at the same time.
3. Verify counts from an independent ledger kept by the service.
4. Measure duplicate effects, unresolved outcomes, time to reconciliation, wrongful suppression and manual interventions.
5. For a model migration, replay immutable old receipts into the new model's view, and test a harmless live action through the actual client.

**How to read the result.** A safe, explicit "unknown" outcome improves correctness but leaves work for a human. Measure that cost alongside the duplicates it prevents.

## What follow-up studies settled, and what they exposed

Some questions from earlier in the study now have partial answers.

- **Patch choice.** Old and new selections have now been tested on the changed SymPy subset. A single case switches outcomes between the generated example and the benchmark's issue tests. Still open: adjudication against the original task contract, and replay across the other projects. See the [[ch:experiments#which-agentless-selection-changes-actually-helped|`selection-outcomes` entry]] and [[cht:case-coding]].
- **Aesthetic and functional acceptance.** Stronger evidence now includes matched human and judge votes (the [[ch:experiments#can-two-video-judges-decide-when-to-deliver-a-take|`media-judgment` entry]]; [[cht:case-video]]). The missing study is a held-out panel of designers with subsequent edits, equal budgets, actual exports, and explicit ties or rejection.
- **Concurrent changes in a design editor.** In tldraw's agent starter, rejecting an agent's label change also undid a user's later move of the same card, because review restored the whole shape record (the [[ch:experiments#who-owns-a-shape-after-an-agent-edits-it|`native-editing` entry]]; [[cht:case-design]]). More generally, a review can apply a proposal after its visual context has changed. Compare file-wide invalidation, screen-level checks and dependency-specific tracking on realistic edit histories. Measure missed stale evidence, unnecessary rerenders, user wait, and changes to work that was already approved.
- **Worker portability.** Real native and ACP handshakes, deterministic turns with host tools, interruption and selected resumes across a process boundary have now been exercised ([[cht:existing-agents]]). Still open: authenticated Antigravity turns, consistent cost metering, long-lived hosted sessions, and fair comparisons that condition on the model. A comparison should separate protocol conformance from model quality and from commercial deployment constraints.
- **Product value.** For an agentic design product, the most valuable missing evidence is the time saved on *qualified* deliveries to real teams, and the cost of later edits. A preference for a generated screenshot cannot settle that.

## Confidence and limits of this edition

**High confidence at the inspected boundaries.** These observations are independently inspectable, and they establish particular results under specified inputs:

- the exact replay of Agentless's selection on its 300 released tasks
- the recorded HAL task outcomes and archived provider messages
- the two local queue contracts at each of the three crash points (six cells in all)
- the independent check of the FunSearch cap set
- the archived FilmAgent script counts
- the synthetic media and structure checks

::: source-note
The research note lists "the two local queue contracts at the six failure points". The recovery experiment has three crash points, each run against two queue contracts, which gives six cells, not six failure points. This appendix describes the experiment as it was run.
:::

**Conditional empirical evidence.** SWE-agent's interface ablations ([[ch:actions-and-tools]]), the VFLM refinement results ([[ch:case-design]]), comparisons of applications and agent teams ([[ch:parallel-work]]), virtual-office interventions and studies that calibrate graders ([[ch:evaluating-harnesses]]) all concern specific models, workloads, dates and budgets. The sources expose different fractions of each system. A change in model or environment can change the size or even the direction of an effect.

::: source-note
The research note lists "virtual-office interventions" among this conditional evidence, but no chapter, case study, experiment or entry in the annotated sources describes a virtual-office study. The book keeps the phrase as the note gives it and cannot say which work it refers to.
:::

**Deployment unknowns.** The study exercised local editor and rendering paths, used recorded human judgments from published datasets, and ran local open-weight inference. It did not run a continuous production workload, an authenticated evaluation of a commercial model, a physical robot, or a newly recruited human preference panel. Accounts of hosted performance and availability are attributed to their builders. Public artifacts cannot establish provider-side deduplication, complete security properties, the internals of learned models, whether production assets are suitably licensed, or what adoption costs an organization.

**Selection limits.** Open coding agents and software with inspectable state are overrepresented. Physical robotics, rich audio mixing, assistive interfaces, private operational incidents and safety-critical human oversight have different constraints. The proposed experiments that involve preference judgments, model calls and effects on real services need their own data and authorization. Broad generalization across those settings remains open.

## The evidence we most want

The most valuable next evidence would be a corpus of **paired disagreements** from real delivered work. For each disagreement, record:

- exactly which checked artifact the user received;
- which constraint failed;
- the smallest observation or intervention that would have changed the decision.

Logging only successful traces or final scalar scores would make these questions needlessly hard to answer.
