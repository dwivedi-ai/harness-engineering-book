---
summary: >-
  When an agent fails, the first job is to find where it failed. When it succeeds, the next job is
  to know what that success cost. This chapter starts from an archived benchmark run that scored 0
  out of 50 because no structured tool call ever came back. From it, the chapter builds the minimum
  trace a harness should record, the process and outcome metrics worth tracking, and when to replay
  recorded inputs or rerun a task. It then covers cost: each extra model call and retry as spending,
  and cost claims judged against an equal-budget baseline. It ends with using a model upgrade to
  remove workarounds without weakening user guarantees.
---

When an agent fails, the first job is to find *where* it failed. When it succeeds, the next job is to know what that success cost. Both jobs depend on what the harness recorded while it ran.

In one archived run on Princeton's HAL leaderboard, a coding agent scored 0 out of 50. The agent was the DeepSeek R1 model inside the SWE-Agent [[g:scaffold]]. A dashboard of test outcomes would have sent an engineer to study the agent's repair reasoning: why were all 50 patches wrong? The trace shows that there were no patches to be wrong. The model never returned a structured tool call, so nothing ever reached the repository. The failure sat at the first boundary of the harness loop, and only a record that kept each boundary separate could show it.

This chapter turns that lesson into a design. It lists the minimum trace a harness should record to settle a dispute about what happened, and three practices that make the trace usable. It shows how to separate failures that look alike. It then sets out the process and outcome metrics worth tracking, including when to replay recorded inputs and when to rerun a task. The second half is about cost: treating each extra model call as a spending decision, bounding retries with one budget shared across layers, comparing costs against an equal-budget baseline, and reporting what a speedup does and does not measure. The chapter ends with how to use a model upgrade to remove workarounds, and with a product-level check that no score replaces.

Unless a measurement is cited, the recommendations here are design recommendations [[ev:design]]. The main evidence is this study's re-analysis of published HAL runs, which [[cht:evaluating-harnesses]] explains in full. This chapter summarizes the parts that bear on tracing and cost.

## Why the trace matters: one archived failure

HAL is an [[g:evaluation-harness]]: it sets up each task, runs an agent, grades the result and publishes the score and cost. One of its leaderboards uses SWE-bench Verified Mini, 50 real issues from the Django and Sphinx repositories, each graded by tests the agent never sees. Fifteen model labels on that leaderboard were run under two scaffolds, SWE-Agent and HAL Generalist. SWE-Agent scored higher for 14 of them. The exception was DeepSeek R1, which scored 0 of 50 under SWE-Agent and 3 of 50 under HAL Generalist. This study audited the archived trace of the 0-of-50 run [[ev:reanalysis]].

The grading record says only that the checker received 49 empty patches and hit one error, and that no task was graded to completion. The trace says much more. [[tab:r1-trace]] reads the archive through the groups of the minimum trace that the next section defines.

::: table {#tab:r1-trace wide}
**The DeepSeek R1 run under SWE-Agent, read through the minimum trace.** What the archive records for each group, and what that tells an investigator. Counts are from the experiment's committed trace summary. [[ev:reanalysis]]

| Group | What the archive records | What it tells the investigator |
| --- | --- | --- |
| Identity | 50 submitted task IDs, inside a grading record with 500 instances and 450 unsubmitted IDs. The run is dated 21 April 2025. | The run's denominator is 50, not 500. |
| Configuration | Together AI as the provider, reached through an OpenAI-compatible client. A pinned SWE-agent configuration that requires function calls. A cost cap of 4 US dollars per task. | The model had to act through structured tool calls, not through commands written in its text. |
| Inputs and model calls | 147 provider requests: 3 for each of 49 tasks. Every request offered the same three tools: bash, a string-replacement editor and submit. No response contained a structured tool call. 98 requests ended with the adapter's correction for a missing tool call. 77 responses had finish reason `stop` and 70 had `length`. | The tools were offered every time, and no action ever came back. Many responses also hit the output length limit. |
| Effects | No candidate patch. No change reached the repository. | Nothing existed for the tests to judge. |
| Outcome | 49 empty patches, 1 error, 0 graded to completion, 0 resolved. The 49 traced task IDs are exactly the 49 empty-patch IDs. The task with the error has no provider record. | The trace explains the 49 empty patches. It cannot explain the one error. |
:::

Read in order, the rows locate the failure. Each traced task followed the same course: a request, a response with no tool call, a correction, a second response with no tool call, a second correction, a third response with no tool call, and then an empty patch. Two corrections for each of 49 tasks is the 98 observed [[ev:deduction]]. No repair was ever attempted, so nothing in this run measured repair reasoning. The 50 failures still count for anyone who chooses this configuration, but the failure lies in the [[g:action-protocol]], the agreement between model, provider and harness about what a tool call looks like. [[cht:the-harness-loop]] calls this a failure at the first boundary. The trace cannot say *why* the calls were missing. The model's weights, the provider's serving, the serialization of the request, the prompt format and the length limits all remain possible causes.

Three details of the archive anticipate the rest of this chapter.

- **Two layers logged the same calls.** The archive holds 294 logger records for model calls: 147 under the operation `litellm.completion` and 147 under `openai.chat.completions.create`. Counting only the provider-client operation gives 147 distinct calls. Without an ID that ties the two records of one call together, an analysis that counts log lines sees twice as many calls as were made [[ev:deduction]].
- **One failure has no trace.** The task that ended in a grading error has no provider record in the archive. Nothing links it to a model call, so its cause cannot be recovered from this trace.
- **A cheap process metric would have caught it early.** "Percent of requests reaching a real tool", one of the process metrics later in this chapter, was 0 of 147 in this run. A harness tracking it would have shown the problem after the first task's three requests, not after grading [[ev:deduction]]. [[ch:evaluating-harnesses#the-row-that-reversed-the-ordering]] proposes a related [[g:compatibility-test|compatibility test]]: before a costly benchmark, push one disposable task through the actual provider, client and dispatcher, and confirm that a structured tool call arrives and runs.

## The minimum trace

Record enough to settle a dispute about what happened. A dispute is any disagreement about a run that someone has to resolve with evidence. A user says the agent changed a file twice. A grader rejected a candidate that a reviewer thinks was fine. A score dropped after a deploy, and nobody knows whether the model, the tools or the grader changed. [[tab:minimum-trace]] lists the fields, in five groups.

::: table {#tab:minimum-trace wide}
**The minimum trace.** The groups and fields come from the source chapter. The third column gives an example of a dispute each group settles. [[ev:design]]

| Group | Fields | A dispute it settles |
| --- | --- | --- |
| Identity | Task, run, attempt, current user scope | Was this a second attempt at the same task, or a new task? Whose authority did the run act under? |
| Configuration | Model and provider, tool schema versions, effective budget | Did the score drop because the model, the tool definitions or the limits changed? |
| Inputs | Revisions of the input artifacts; identifiers of the observations actually sent to the model | Did the model see the current file, and the frames that contained the defect? |
| Effects | Candidate IDs, effect IDs | Was the render job submitted once or twice? Which candidates existed? |
| Outcome | Outcome category, grader revision, accepted artifact IDs, reason for termination | Was the output broken, or did the transfer fail? Which grader judged it? Was the delivered artifact the one that was checked? Did the run finish, run out of budget or get stopped? |
:::

Several fields need a word of explanation.

**Current user scope** records the authority the run acted under at that moment: which user, and which grant. [[cht:authority-and-safety]] binds every effectful operation to an actor and a grant. The trace has to record that binding, or no one can later show that an effect was authorized.

**Effective budget** is the limit actually in force, not the one written in a configuration file. Several layers impose limits: a cost cap per task, an output length limit per response, an attempt limit per layer, a deadline. In the R1 run, the archive records a cap of 4 US dollars per task, and 70 of the 147 responses ended because they reached the length limit. Whether that limit contributed to the missing tool calls is still open. It can be investigated at all only because the finish reason was recorded.

**Observations actually sent to the model** are not the same as the observations available. A harness chooses what to show the model, its [[g:projection]], and that choice often decides the outcome. [[cht:verification]] describes a video experiment in which six broadly spaced sample frames missed both of two six-frame dropouts of an on-screen marker, so the defective clips looked clean to that sampler [[ev:demo]]. If a judge approves a clip with a missing logo, the dispute is settled by the frame indices it was shown. Record them.

**Grader revision** matters because graders change. A score that moved when the grader was updated says nothing about the agent ([[ch:evaluating-harnesses#graders-change-too]]).

**Accepted artifact IDs** record what was actually delivered, which can differ from what was checked. [[cht:the-harness-loop]] describes VFLM, a research system that lays text over images. Its driver renders the model's final SVG separately from the drafts the model inspected, and nothing in its source requires the two to be the same [[ev:source]]. A trace that records both the IDs of the inspected candidates and the ID of the accepted artifact turns that gap into a simple comparison.

**Reason for termination** separates a run that finished from one that ran out of budget, hit a deadline, was stopped by the user or crashed. Each needs a different response, and a single "ended" status hides the difference.

[[fig:trace-ids]] shows how these records fit together for one attempt.

::: figure {#fig:trace-ids src="observability-and-cost--trace-ids" wide}
**A minimum trace linked by stable IDs (illustrative IDs).** Every record in the attempt carries the same identity. The model call records which observations it was shown, the tool call carries its operation key, the render job names its candidate, the grader run names its revision, and the outcome gives a specific category. Full tool output goes to a restricted store keyed by the call ID. Engineers work from a redacted view and open the raw record only with a grant.
:::

### Three practices that make the trace useful

**Correlate by stable IDs.** Link every path (model call, tool call, render job, grader run) by IDs that survive retries and restarts. "Survive" is the important word. If a retry mints a new ID, the trace shows two unrelated operations where there was one intent, and the question "did this run twice?" has no answer. [[ch:execution-and-recovery#operation-identity-and-idempotency]] explains how to mint an [[g:operation-key]] once, save it before submission, and reuse it on every retry. The trace should carry the same key. The R1 archive shows what weaker linking costs: two layers logged each model call, so counting log lines doubles the number of calls, and the one task with a grading error has no model record at all.

**Protect raw content separately.** Tool output often contains private data, and the same output is what an engineer needs when debugging. Keep sensitive raw tool output in a restricted store, and give diagnostics a redacted view ([[ch:authority-and-safety#keep-sensitive-output-separate-from-diagnostics]]). Stable IDs make the split workable. The redacted view keeps the call ID, sizes, hashes and outcome categories, so an engineer can find the failing call there and then, with a grant, open the matching raw record.

**Store enough, not everything.** Keep what you need to reproduce a dispatch or inspect an artifact: the input revisions, the IDs of the observations sent, the exact tool arguments, the candidate and its grader result. Do not keep every user input indefinitely. A trace kept "just in case" becomes another store of private data that someone has to secure.

### Distinguish failures that look alike

A single "failed" label hides different causes, and each cause needs a different response. For a failed render, distinguish the four classes in [[tab:render-failures]].

::: table {#tab:render-failures wide}
**Four render failures that one "failed" label would merge.** The four classes come from the source chapter. The evidence and responses illustrate them. [[ev:design]]

| Class | What distinguishes it | Right response | Wrong response if the classes are merged |
| --- | --- | --- | --- |
| A defect the model declared | The model's own message reports the problem | Check the claim against the artifact. The report is evidence, not a verdict. | Treat the self-report as a measurement, or ignore it |
| A transport failure | The job or the download failed: no file, or a truncated one | Retry within the shared budget, with the same operation key | Ask the model to fix an output that never arrived |
| A decoded blank frame (the output is broken) | The file decodes, but frames are blank where the timeline expects content | Reject the candidate and fix the render path. A plain retry may reproduce it. | Retry blindly, or accept it as intended |
| A legitimate blank frame (the content really is black) | The timeline or brief calls for black, as in a fade to black | Accept it | Reject a correct output as broken |
:::

The last two rows are the hardest pair. The pixels are the same, and only the intended content separates them. A blank-frame detector cannot tell them apart on its own. It needs the timeline as a second input, which is one more reason to record which inputs each check received.

For each checker, record which classes of inputs it did and did not observe. A check that never saw audio says nothing about audio. The video case study's approval checklist pairs decoding and counting the frames with a separate check of the required audio streams ([[ch:case-video]]). A trace that records which of those steps ran tells a reviewer what a "pass" covered. The same holds for sampling: the frame experiment above shows that a sampler's pass covers only the frames it was given.

## Metrics: process and outcome

Track both how the harness runs and what it delivers. Process metrics show where time and attempts go inside the loop. Outcome metrics show what the user received and what it cost. [[tab:metrics]] lists the metrics the source recommends, with an example of what each catches.

::: table {#tab:metrics wide}
**Process and outcome metrics.** The metrics come from the source chapter. The third column gives an example of what each catches. [[ev:design]]

| Metric | Kind | What it catches |
| --- | --- | --- |
| Percent of requests reaching a real tool | Process | An action-protocol failure. In the R1 run it was 0 of 147. |
| Time to first valid action | Process | Slow startup, or a model that writes several turns before it acts |
| Queue delay | Process | A costly resource, such as a renderer, that is saturated |
| Tool wait time, separate from model generation time | Process | A slow renderer that would otherwise look like a slow model |
| Cost per accepted task | Outcome | A configuration that is cheap per run but delivers little |
| Collateral changes | Outcome | Edits outside what the user asked for ([[g:collateral-change]]) |
| Duplicated effects | Outcome | The same job submitted twice after a crash and a retry |
| Review time and human corrections | Outcome | Results that pass the checks but cost people time to fix |
| Failures after delivery | Outcome | Defects that the checks missed |
:::

Process metrics are cheap and fast. They expose broken plumbing before any outcome is graded, as the R1 example showed. Outcome metrics are what the user pays for. The duplicated-effects metric, for example, counts the failure that the recovery experiment in [[ch:execution-and-recovery]] demonstrates. A crash between the render queue's commit and the workflow's checkpoint made a resumed LangGraph run submit the same job twice, and only a queue keyed by the operation kept it to one job [[ev:demo]].

### Cost per accepted task

The number to compare is spend per accepted task, not total spend. The HAL data show why. [[tab:cost-per-pass]] divides HAL's displayed whole-suite cost by the number of tasks each run passed, for four of the 15 model labels.

::: table {#tab:cost-per-pass}
**Total cost against cost per passing task, for four model labels.** HAL's displayed whole-suite cost estimates in US dollars, divided by the tasks passed out of 50, with one suite run per scaffold. "Passed" means passing the hidden tests, which is narrower than a user accepting the work. [[ev:reanalysis]]

| Model label | Scaffold | Passed | Suite cost | Cost per pass |
| --- | --- | ---: | ---: | ---: |
| o4-mini Low | SWE-Agent | 27 | 259.20 | 9.60 |
| o4-mini Low | HAL Generalist | 3 | 87.03 | 29.01 |
| Claude Sonnet 4.5 High | SWE-Agent | 36 | 463.90 | 12.89 |
| Claude Sonnet 4.5 High | HAL Generalist | 20 | 95.97 | 4.80 |
| o3 Medium | SWE-Agent | 23 | 483.43 | 21.02 |
| o3 Medium | HAL Generalist | 0 | 585.71 | none passed |
| DeepSeek R1 | SWE-Agent | 0 | 4.16 | none passed |
| DeepSeek R1 | HAL Generalist | 3 | 146.71 | 48.90 |
:::

Under o4-mini Low, SWE-Agent cost about three times as much in total and about a third as much per passing task. The DeepSeek R1 run under SWE-Agent is the cheapest run in the table, at 4.16 dollars, and it delivered nothing. Claude Sonnet 4.5 High shows the opposite limit. HAL Generalist is cheaper per pass there, but it passed 16 fewer tasks. Those 16 tasks still need doing, by a person or by another system, and cost per accepted task leaves them out. So read cost per accepted task next to the acceptance rate and the cost of the work left undone [[ev:deduction]].

These numbers carry the caveats that [[ch:evaluating-harnesses]] sets out. They are HAL's default estimates, and HAL reports that they omit SWE-Agent's cache discounts [[ev:builder]]. Infrastructure costs, operator time and whether the two scaffolds ran under comparable inference ceilings are unknown. Each side has a single run. They show that total cost and cost per pass can rank configurations differently. They do not show what either scaffold would cost in production.

### Stratify by workload

Report every metric for each workload, not only pooled. A deployment with 80% routine edits and 20% long migrations can reach a different decision from a suite that weights each task family equally, because the two weightings average the same per-family results in different proportions [[ev:deduction]]. A change that speeds up routine edits and slows migrations can look neutral on an equal-weight suite and still be a clear gain or a clear loss for a particular deployment. [[ch:evaluating-harnesses]] shows how to declare such weights before running the comparison.

### Replay or rerun?

After a change to the harness, you need to know whether it helped. There are two ways to reuse the past.

**Replay** feeds recorded inputs into the changed component and compares its output with the recorded output. It is the right test for a deterministic component downstream of the model, such as a parser, a selector or a redaction step. You could replay the 147 recorded responses from the R1 run through a new parser, for example, and learn at no model cost whether it would accept any of them as tool calls.

**Rerun** executes the task again. It is required whenever the change could alter what the model does. A different action leads to a different future, and a recording has no observation for an action that was never taken. [[fig:replay-rerun]] shows where replay breaks.

::: figure {#fig:replay-rerun src="observability-and-cost--replay-rerun" wide}
**Replay works until an action changes (illustrative steps).** Replay reuses recorded observations, which is valid while the new policy chooses the same actions as the old one. When the new policy chooses a different second action, the recorded observation belongs to the old action, and nothing was recorded after it. A rerun executes the new action and gets a live observation.
:::

So a change to the prompt, the tools offered, the model or the context the model sees is a change to the model's policy, and evaluating it needs a rerun. A change to how the harness parses, ranks or redacts the model's output can often be tested by replay first, which is faster and cheaper. A replayed [[g:trajectory]] can only test the decisions it already contains.

### What belongs in the release gate

A release gate is the set of checks a harness version must pass before it ships. Keep four kinds of case in it [[ev:design]]:

- **A frozen reference task.** A task with a pinned input and a known good result, kept unchanged across releases. If its result moves, something in the stack moved: the model, a tool, the environment or the grader.
- **An uncertainty case.** A task where the right behavior is to ask or stop, such as a request whose desired emphasis only the user can decide. It catches a harness that has learned to guess with confidence.
- **A failure-injected case.** A task with a deliberate fault: a malformed tool call, a denied permission, a crash between a provider's commit and the harness's record of it. It checks that the denial and recovery paths still work, which successful runs never exercise. [[ch:existing-agents]] lists conditions worth injecting.
- **A rotating [[g:holdout]].** Tasks drawn from task families the system was not tuned on, replaced over time, so that the gate keeps measuring transfer instead of fixes tuned to known tasks.

## Treat the next inference as a resource decision

Every extra model call costs money and time. Before making one, name the uncertainty it could resolve. Often a different observation or a question to the user resolves it better [[ev:design]].

::: table {#tab:next-inference wide}
**Three situations where another judge call is the wrong spend.** [[ev:design]]

| Situation | Spend on another judge call? | Better spend |
| --- | --- | --- |
| Both candidates fail the same layout test | Little value: a second judge sees the same low-resolution thumbnail | Render the affected object at delivery resolution |
| The ambiguity is about desired emphasis | No: the model cannot know the user's taste | Ask the user, ideally with a small set of concrete alternatives |
| A protected policy check failed | No: more inference cannot authorize the action | A new grant, or stop |
:::

In each row, the extra call would either receive the same evidence as the first or be asked something only a person or a policy can answer. [[ch:verification]] explains the general rule: a second critic given the same observation is missing the same information. It also works through the related question of whether a cheap check should run before an expensive one. A cheap check that costs `c` and passes a fraction `q` of candidates on to a full check that costs `r` saves money only when `c < (1 − q)·r`. That calculation leaves out the cost of falsely rejecting good candidates, which has to be measured separately.

### Bound retries across layers

Retries multiply. A request passes through several layers, and each may retry what lies beneath it. With three layers (a scheduler, a model client and a tool SDK) and three total attempts each, one original request can produce 3 × 3 × 3 = 27 calls. [[fig:retry-budget]] draws the tree.

::: figure {#fig:retry-budget src="observability-and-cost--retry-budget" wide}
**Independent retries multiply; a shared budget bounds them.** Left: each of three layers allows 3 attempts, so one request can reach the tool 27 times. Right: all layers draw from one budget and one deadline, so the total stays bounded whichever layer retries. The budget of 6 attempts is an illustrative number.
:::

Google's SRE book describes this pattern in its chapter on cascading failures ([Google SRE on cascading failures](https://sre.google/sre-book/addressing-cascading-failures/)). Three controls follow from it [[ev:design]]:

- **A shared deadline and attempt budget.** Carry them with the request, so every layer draws from the same budget.
- **Backoff with jitter for transient failures.** Wait longer after each failure, with some randomness, so that many clients do not retry in lockstep.
- **A bounded queue per costly resource.** A renderer gets a fixed number of outstanding requests, so retries cannot pile up behind it.

A silent renderer can be doing valid work. Treating its silence as failure triggers a resubmission, which is how duplicate jobs are made. Use job-level status or a heartbeat where the provider supports one. Also reserve a final part of the budget for inspecting the output, so that a run that spent its budget producing an artifact can still check it. [[ch:execution-and-recovery#bound-retries-across-layers]] covers the retry and de-duplication side of these controls.

For the trace, the budget belongs in the configuration group. Record the effective budget when the request starts. With each attempt, record the layer, the attempt number and what remained of the shared budget and deadline. Then the questions "why did this request make 27 calls?" and "why did it stop after 6?" have answers in the trace.

### Compare at equal budgets

A cost claim only means something against a fair baseline. Suppose a verifier loop makes four drafts and picks one. Comparing it with a single attempt mixes two effects: the verifier's judgment and three extra attempts. The fair baseline gets four attempts too, with the same feedback between them, and an explicit selector that picks one. [[fig:equal-budget]] shows the three arms.

::: figure {#fig:equal-budget src="observability-and-cost--equal-budget" wide}
**A fair baseline spends what the candidate spends.** The verifier loop makes four drafts and picks one. A one-attempt baseline compares four attempts with one, so any gain could come from the extra attempts. The fair baseline makes four drafts with the same feedback and picks one with an explicit selector. Only against that baseline does a difference measure the verifier.
:::

Log the full cost for both arms: wall time, model and tool charges, cache hits, human minutes and [[g:side-effect|side effects]]. Cache hits matter because cached calls are billed differently. The HAL costs above omit SWE-Agent's cache discounts, which is one reason they cannot be read as production prices.

Infrastructure is part of the budget too. Anthropic found a six-percentage-point swing across resource configurations in its Terminal-Bench 2.0 experiments ([infrastructure noise, 5 February 2026](https://www.anthropic.com/research/infrastructure-noise)) [[ev:measured]]. CPU and memory ceilings are therefore relevant controls. Record them, and hold them equal across the arms you compare.

### Report what a speedup does and does not measure

Anthropic's Managed Agents architecture removed container provisioning from the path to the first model call, for sessions that do not need a container right away. The team reports roughly 60% lower median time to first token and over 90% lower p95, the time within which 95% of sessions received their first token ([Managed Agents](https://www.anthropic.com/research/managed-agents)) [[ev:builder]]. These are deployment measurements of how quickly sessions start. The account gives no corresponding measurement of task accuracy, total latency or the reconstruction of unsaved files. [[cht:case-execution]] describes the architecture.

Label your own metrics with the same care. Name what was measured, for which population (here, sessions without an immediate container dependency), and what the measurement leaves out.

## Model upgrades: a chance to remove workarounds

Many harness features exist to compensate for a model's weaknesses: a mandatory planning step, periodic context resets, an extra check on a step the model used to get wrong. When the model improves, some of these stop paying for themselves while still costing time, tokens and complexity. A model upgrade is a chance to find out which [[ev:design]]:

1. **Re-run the smallest baseline and each suspect intervention at comparable budgets.** Start from the simplest harness that does the task, add each workaround on its own, and compare on the new model.
2. **Expect some heuristics to lose value.** The source chapter names a context-reset heuristic and a mandatory planner as examples. In Anthropic's [long-running application experiments](https://www.anthropic.com/research/harness-design-long-running-apps), the builders describe dropping explicit context resets when they moved to a different model, and later simplifying the boundaries between work sprints [[ev:builder]]. Both the models and the tasks changed in those reports, so they do not isolate the effect of any one aid.
3. **Keep the application's evidence, authority and recovery contracts independently testable.** Then simplifying the model-assistance layer does not weaken the user's guarantees. If authorization lives at the operation boundary ([[ch:authority-and-safety]]) and has its own tests, removing a planner cannot remove a permission check without a test failing. If the check lived only in the planner's prompt, removing the planner would remove the check without any signal.

::: source-note
The source chapter cites Anthropic's long-running application experiments for "a context-reset heuristic or mandatory planner". The other chapters of the study that cite the same report describe dropping explicit context resets and simplifying sprint boundaries, and none of them mentions a planner. This chapter attributes to the report only what the study states consistently, and keeps the planner as an example of the kind of aid to re-test.
:::

When you upgrade a worker or an [[g:adapter|adapter]] instead of the model, hold the model and the fixtures fixed where possible. Compare the native packet trace, the tools actually exposed to the model, the negotiated options, the usage and the verified artifact. A "compatible" interface does not guarantee that the product contract still holds. The study's probes show why these details need checking [[ev:ours]]. In Codex CLI 0.175.0, the same escalated command answered with the same advertised `cancel` decision ended the turn as `interrupted` through the native [[g:app-server|App Server]] and the prompt as `cancelled` through an [[g:acp|ACP]] adapter. In Claude Code 2.1.340, the tool list actually transmitted to the model decided what the model could call at all. [[cht:authority-and-safety]] summarizes both probes, and [[ch:existing-agents#what-to-measure-before-choosing-a-wrapper]] lists the comparisons to run before choosing a wrapper.

## A product-level signal: the next task

Model scores and terminal events cannot tell you whether the delivered result is usable. Before shipping, have someone outside the implementation team perform the *next* plausible task on the delivered result [[ev:design]]. For example: change the component token, revise the source-backed claim, switch the cohort weights, inspect the dropout named in the brief, or reopen the design export.

Record how much of that person's work survives and where the first correction is needed. This gives an acceptance signal at the level of the product, and it belongs among the outcome metrics, next to review time and failures after delivery. [[ch:verification#check-the-result-with-the-next-real-task]] explains the check with an example for each kind of work.

::: takeaways
- Find *where* a run failed before asking why. The HAL run that scored 0 of 50 never produced a structured tool call, so no patch was ever tested; only a trace that kept each boundary separate showed this.
- Record the minimum trace that can settle a dispute: identity, configuration with the effective budget, the inputs actually sent, effects, and an outcome with its category, grader revision, accepted artifact IDs and reason for termination. Link every record by IDs that survive retries and restarts.
- Keep sensitive raw output in a restricted store and diagnose from a redacted view joined by the same IDs. Store enough to reproduce a dispatch, not everything.
- Split failures that look alike, such as a transport error, a broken output and a legitimately blank one, and record what each checker could and could not observe.
- Track process metrics (requests reaching a real tool, time to first valid action) next to outcome metrics (cost per accepted task, duplicated effects, corrections), stratified by workload. Read cost per accepted task next to the acceptance rate.
- Replay tests deterministic components; any change to what the model might do needs a rerun.
- Before another model call, name the uncertainty it resolves. Bound retries with one shared budget, since 3 × 3 × 3 attempts is 27 calls, and compare costs at equal budgets, including infrastructure. Use each model upgrade to re-test workarounds, while keeping authority and recovery contracts independently testable.
:::

## Check your understanding

::: exercise
Your coding agent scores 0% on a suite. Which three fields in the minimum trace would you check first, and in what order?
---
First confirm the denominator from the identity group: how many tasks were actually submitted. Then check, in order: (1) the **outcome category and reason for termination**, to learn whether the grader saw failing patches, empty patches or errors; (2) the **effect and candidate IDs**, to learn whether any candidate artifact was produced at all; and (3) the **model-call records against the configuration**, that is, whether responses contained structured tool calls under the tool schema version and provider in use. The order moves from the end of the pipeline toward the start and stops at the first boundary that failed. In the HAL run, step 1 shows 49 empty patches and one error, step 2 shows no candidates, and step 3 shows 0 structured tool calls in 147 requests that all offered tools. The failure is in the action protocol, not in repair reasoning.
:::

::: exercise
Why does replaying recorded inputs fail to evaluate a change to the model's policy?
---
A recording contains the observations that followed the old policy's actions. As long as the new policy picks the same actions, replay can feed it the recorded observations. As soon as it picks a different action, the recording has no observation for that action, because the world never responded to it. The recorded observation belongs to a different action, and everything after it is missing. Only a rerun, which executes the new action in a real or faithfully simulated environment, can show what follows. Replay remains the right tool for deterministic components downstream of the model, such as a parser or a selector, because their inputs do not depend on the change.
:::

::: exercise
A teammate proposes adding a second visual judge to break ties between two thumbnails. What would you ask before agreeing?
---
Ask what uncertainty the second judge would resolve, and whether it would see anything the first judge did not. If both candidates fail the same layout test on a low-resolution thumbnail, a second judge sees the same thumbnail and adds cost without new evidence. Rendering the affected object at delivery resolution is a better spend. If the tie is about desired emphasis, no model can know the user's taste, so ask the user with a few concrete alternatives. If it would be a cheap check in front of an expensive one, ask whether `c < (1 − q)·r` holds and how often it would reject a good candidate. Finally, ask how the gain would be measured: against a baseline with an equal budget, with the cost per accepted result logged.
:::

::: exercise
A new model arrives. Which harness features would you suspect first, and how would you test whether to remove them?
---
Suspect the features that exist to compensate for the old model's weaknesses: context resets, a mandatory planning step, extra critique or repair passes, and checks added for a step the old model used to get wrong. Test them by re-running the smallest working baseline on the new model, then adding each suspect feature on its own, at comparable budgets and on held-out task families. Remove a feature only if it no longer pays for its cost. Throughout, keep the evidence, authority and recovery contracts under their own tests, so that removing a model-assistance feature cannot silently remove a user guarantee.
:::

::: exercise
Configuration A costs 87 dollars per suite run and passes 3 of 50 tasks. Configuration B costs 259 dollars and passes 27. Which is cheaper, and what else would you need to know before choosing?
---
B costs about 9.60 dollars per passing task and A about 29.01, so B is about three times cheaper per pass even though its total is about three times higher. (These are the o4-mini Low figures from HAL.) Before choosing, you would need the cost of the tasks each leaves undone (A leaves 47 for someone else), whether "passing the tests" matches what your users accept, the cost items the totals omit (cache discounts, infrastructure, operator time), how much the result moves between repeated runs, and whether your workload weights task families the way this suite does.
:::

::: exercise
A renderer often stays silent for a minute while it works. The scheduler, the model client and the render SDK each time out after 30 seconds and make up to three attempts. What can happen, and what would you change?
---
Each timeout looks like a failure, so each layer resubmits. One request can produce up to 27 render jobs, most of them duplicates of work that was going fine, and they compete for the same renderer and slow it further. Change four things. Give the request one shared deadline and attempt budget across all layers. Use job-level status or a heartbeat instead of treating silence as failure. Give each resubmission the same operation key, so the provider can de-duplicate it. Reserve part of the budget for inspecting the output. Record each attempt with its layer, attempt number and remaining budget, so the trace shows what happened.
:::

## Sources

- This study's re-analysis of the HAL runs: [[repo:experiments/evaluation/README.md|Experiment: reading a harness comparison one task at a time]]. [[cht:evaluating-harnesses]] explains it in full. The R1 counts were read from `r1_trace_summary.json` and the cost-per-pass figures computed from `hal_swe_snapshot.csv`.
- Google, [SRE book, addressing cascading failures](https://sre.google/sre-book/addressing-cascading-failures/).
- Anthropic, [infrastructure noise](https://www.anthropic.com/research/infrastructure-noise) (5 February 2026), on Terminal-Bench 2.0 resource configurations.
- Anthropic, [Managed Agents](https://www.anthropic.com/research/managed-agents) (8 April 2026), a builder report.
- Anthropic, [long-running application experiments](https://www.anthropic.com/research/harness-design-long-running-apps) (March 2026), a builder report.
- [[repo:experiments/recovery/README.md|Experiment: what a synchronous checkpoint can recover]] (the duplicated job), [[repo:experiments/temporal/README.md|Experiment: which defects can a frame sampler see?]], [[repo:experiments/closed-workers/README.md|Experiment: observing a closed-model worker without a live model]] and [[repo:experiments/codex-protocol/README.md|Experiment: a real Codex agent with a deterministic model endpoint]].
- Related chapters: [[cht:the-harness-loop]], [[cht:verification]], [[cht:authority-and-safety]], [[cht:execution-and-recovery]], [[cht:existing-agents]] and [[cht:case-video]].
