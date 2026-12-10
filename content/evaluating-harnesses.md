---
summary: >-
  How much a harness helps depends on the model using it, the environment, the budget and the grader,
  so the only meaningful measurement is a paired, task-level difference under stated conditions. This
  chapter shows how to match an experiment to the decision you need to make, how to set it up with
  holdouts, pinned versions, matched budgets and repeated runs, how to check what the grader actually
  saw, and how to report reliability with pass@k and pass^k. Its main evidence is our re-analysis of
  Princeton's HAL leaderboard. There, the gap between two scaffolds on the same 50 tasks ranged from
  −6 to +48 points across 15 model labels, and the one reversal was a failure at the action boundary,
  not bad patches.
---

In one archived benchmark run, a coding agent scored 0 out of 50. A dashboard of test results would suggest that the agent wrote 50 wrong patches. It did not. The checker received 49 empty patches and hit one error. The tests never had a real patch to judge. An engineer who read only the dashboard would have gone looking for bad repair reasoning, which is the wrong part of the system.

This chapter is about avoiding that kind of mistake when you measure what a harness contributes. You can hold the model fixed, but the harness's effect still depends on which model uses it, which environment exposes the task, how much budget each attempt gets, and what counts as success. [[cht:where-capability-comes-from]] showed why this makes "how good is this harness?" a question with no single answer. Here we turn that into practice: how to pick the experiment that fits your decision, how to set it up so that the result means something, how to check what your grader can actually see, and how to report reliability honestly.

Most of the evidence comes from one experiment we ran for this study: a task-by-task re-analysis of published runs on Princeton's HAL leaderboard, including an audit of the 0-out-of-50 run above. The chapter explains that experiment in full. It also draws on published audits of coding benchmarks, a study of evolved harnesses, and our probes of closed coding agents, which [[ch:claude-code-worker]], [[ch:antigravity-worker]] and [[ch:codex-worker]] cover in detail. By the end you should be able to design a fair comparison between two harnesses and say what its result does and does not establish.

## A score that points the wrong way

The 0/50 run is a useful warning because nothing about it was hidden. Every fact needed to diagnose it was in the published archive. The aggregate score simply compressed those facts into one number that pointed at the wrong cause. A test dashboard counts outcomes at the end of the pipeline. It does not tell you which stage of the pipeline produced them.

A few terms are needed before going further.

- The **harness** ([[g:agent-harness]]) is the engineered loop around a model that builds its inputs, turns its outputs into permitted actions, and decides when to continue or stop. [[cht:what-is-a-harness]] defines it.
- An [[g:evaluation-harness]] is the system that resets the world, runs the agent, holds the grader and reports results. Princeton's HAL is one.
- A [[g:grader]] (or [[g:verifier]]) is the check that labels an attempt as pass or fail.
- An **arm** is one condition in a comparison, such as the baseline harness or the candidate harness.
- A **budget** is the cost, time or attempt limit that each arm may spend.
- A [[g:paired-comparison]] runs both arms on the same tasks, so that you can compare them task by task instead of comparing only their totals.

## Match the experiment to the decision

Three questions about a harness sound alike but need different experiments. Mixing them up is the most common way to run a careful experiment that answers the wrong question.

::: table {#tab:decisions wide}
**Three decisions, three instruments.** Each row names a decision, the quantity you need to estimate for it, and the experimental setup that can estimate it. [[ev:design]]

| Decision | What to estimate | Instrument |
| --- | --- | --- |
| Does the runtime uphold its contracts? | How often, and how badly, you get duplicate effects, lost results, stale edits or unauthorized operations under specified failure schedules | A deterministic action source, real state transitions, observable invariants and injected faults. A model is optional. |
| Will this architectural change improve outcomes? | The paired difference in accepted results at a declared budget, for a given model and task population | Randomized, interleaved runs of baseline and treatment on reset copies of the same tasks. Repeat across model families or snapshots. |
| Should a team use it? | Completed, accepted work within latency and risk limits, including human review, recovery and rework | A blinded review of artifacts, then a representative field trial that counts supervision and downstream corrections. |
:::

The first row is about mechanics. If you want to know whether a crash can submit a job twice, a live model only adds noise: it makes it hard to reproduce the exact sequence of actions that exposes the problem. A scripted action source that drives real state transitions, with faults injected at chosen points, answers the question directly. The recovery experiment in [[ch:execution-and-recovery]] is an instrument of this kind.

The second row is about outcomes, and outcomes depend on the model. So the instrument has to hold the model, tasks and budget fixed, vary only the harness, and run both arms on the same tasks in an order that cannot favor either one. Repeating the comparison under a second model family tells you whether the improvement belongs to the harness or to its fit with one model.

The third row is about a team's work, which includes things no benchmark sees: the time people spend reviewing, recovering and redoing. A blinded review of the artifacts comes first, because it is cheap. A field trial with representative work comes next, because only it counts supervision and later corrections.

### Writing the comparison down

It helps to write the outcome of one attempt as a function of everything it depends on:

```text
Y(h, m, t, r, b) = outcome under harness h, model configuration m, task t,
                   repetition r and budget b
```

Freeze the environment and grader revisions as part of the task definition, so that `t` names one exact world and one exact check.

A useful contrast between a candidate harness and a baseline is then the weighted mean, across tasks, of each task's average difference:

```text
contrast = sum over tasks t of  w(t) x [ mean over r of Y(candidate, m, t, r, b)
                                         - mean over r of Y(baseline,  m, t, r, b) ]
```

Declare the task weights `w(t)` in advance. They matter. A deployment with 80% routine edits and 20% long migrations can reach a different decision from a suite that weights each task family equally, because the two weightings average the same per-task differences in different proportions [[ev:deduction]].

Then run the same contrast under a second model. The difference between the two estimates measures how harness and model interact, for those two models. What you cannot estimate is a distribution-free "share of intelligence due to the harness". [[ch:where-capability-comes-from]] explains why such a share has no operational meaning: it changes with the task weights, the model, the budget and the grader, so there is no single value to measure.

## Our re-analysis of the HAL leaderboard

The rest of the evidence on comparisons comes from one experiment. It is a secondary analysis of published runs: no model was called, no new patch was produced and no benchmark case was rerun [[ev:reanalysis]]. The unit of evidence is a recorded attempt.

### The question

Leaderboards compare harnesses by one aggregate score per configuration. What do we learn if we instead join the same task IDs across two harnesses, look at cost alongside score, and audit the one run that reversed the usual ordering? For harness design, the question is whether "harness A beats harness B" is a stable, task-level fact, or a summary that hides very different behaviors.

### The data

**HAL** is Princeton's evaluation harness and public leaderboard for agents (Kapoor et al., October 2025). It runs agents inside an evaluation infrastructure that collects costs and grades. Within HAL, a **[[g:scaffold]]** is one particular agent design run on that infrastructure. Two of HAL's scaffolds matter here:

- **SWE-Agent**, a scaffold built specifically for repairing software repositories, and
- **HAL Generalist Agent**, a general-purpose scaffold.

The benchmark is **SWE-bench Verified Mini**, a 50-task subset drawn from SWE-bench Verified. Each SWE-bench task is a real GitHub issue from a Python project. The agent receives the repository and the issue text and must produce a patch, which is then graded by tests the project's maintainers wrote for the real fix and which the agent never sees.

We captured HAL's SWE-bench Verified Mini leaderboard page and kept every primary model label (with its displayed reasoning setting and date) that appears for both SWE-Agent and HAL Generalist Agent. That gave 15 paired model labels on the same 50 task IDs. They cover 11 distinct models, because four of the models (o4-mini, Claude Sonnet 4.5, Claude 3.7 Sonnet and Claude Opus 4.1) appear at two reasoning settings. For each label and scaffold, the capture holds the number of suite runs, the displayed accuracy, the displayed whole-suite cost and the success fraction on every task. The extractor that built the table checks itself in three ways: it matches the page's HTML table to its per-task heatmap by exact label, it checks that the two agree on each mean score to within rounding, and it checks that every task fraction is a whole number of successes out of the suite run count. The HAL paper's own October 2025 table predates several leaderboard additions, so the snapshot is the more complete source.

::: source-note
The study's index of experiments summarizes this result as spanning "15 models". The snapshot holds 15 model labels, which cover 11 distinct models at different reasoning settings. This chapter says "model labels" throughout.
:::

All 50 tasks come from two repositories: 25 Django issues and 25 Sphinx issues. The dataset's constructor selected them for a small storage footprint and for similarity to the larger dataset's historical score and difficulty distributions. Keep that in mind throughout. A subset chosen so that its average scores resemble the larger set's can still miss whole kinds of interaction between a scaffold and a repository.

### Scaffold effects depend on the model

For each label with one run per side, we classified every task by which scaffold passed it. A task can pass with both, with only SWE-Agent, with only HAL Generalist, or with neither [[ev:reanalysis]]. Four labels show the range:

::: table {#tab:hal-paired}
**Paired outcomes for four of the 15 model labels.** Counts are tasks out of 50, one suite run per scaffold. "Only" means only in those two runs; it does not mean an issue is intrinsically solvable by just one harness. Costs are HAL's displayed whole-suite estimates in US dollars. [[ev:reanalysis]]

| Model and reasoning setting | Both passed | SWE-Agent only | Generalist only | Neither | Displayed cost, SWE-Agent / Generalist |
| --- | ---: | ---: | ---: | ---: | ---: |
| o4-mini Low | 2 | 25 | 1 | 22 | 259.20 / 87.03 |
| Claude Opus 4.1 High | 22 | 5 | 1 | 22 | 1,599.90 / 399.93 |
| o3 Medium | 0 | 23 | 0 | 27 | 483.43 / 585.71 |
| DeepSeek R1 | 0 | 0 | 3 | 47 | 4.16 / 146.71 |
:::

Look at the first two rows. Under o4-mini Low, 25 tasks passed only with SWE-Agent and 1 only with HAL Generalist. Under Claude Opus 4.1 High, those counts were 5 and 1. The same two scaffolds, on the same 50 tasks, produced a large gap under one model and a small one under another. [[fig:paired-outcomes]] shows all 14 labels that have one run per side.

::: figure {#fig:paired-outcomes src="evaluating-harnesses--paired-outcomes"}
**Task-by-task outcomes of two scaffolds on the same 50 tasks, for each model label.** The blue segment counts tasks that passed only with SWE-Agent, the orange segment tasks that passed only with HAL Generalist. Those disagreeing tasks are where the comparison happens. Their balance changes sharply from model to model, from 25 against 1 under o4-mini Low to 0 against 3 under DeepSeek R1. [[ev:reanalysis]]
:::

Reading the comparison task by task shows things the totals hide. Under o3 Medium, HAL Generalist passed no task at all, so every one of SWE-Agent's 23 passes is a task the other scaffold missed. Under Claude Opus 4.1 High, the two scaffolds agreed on 44 of the 50 tasks (22 passed both, 22 failed both), and the whole difference between them rests on the remaining 6. Only the tasks where the arms disagree carry information about which arm is better. Tasks that both pass or both fail tell you about the tasks, not about the harnesses [[ev:deduction]].

Across all 15 labels, SWE-Agent's score minus HAL Generalist's score spans −6 to +48 percentage points. Score and cost do not move together. For o4-mini Low the gap is +48 at a higher reported cost for SWE-Agent; for o3 Medium it is +46 at a lower reported cost. [[fig:gap-cost]] shows every label.

::: figure {#fig:gap-cost src="evaluating-harnesses--gap-cost"}
**The score gap between the two scaffolds, for all 15 model labels, colored by which one cost more.** Bar length is SWE-Agent's score minus HAL Generalist's score. Blue bars mark labels where SWE-Agent's displayed whole-suite cost was higher, orange bars labels where it was lower. The same harness can be better and more expensive with one model and better and cheaper with another, and with DeepSeek R1 it is worse and cheaper. The Claude Opus 4.1 row uses the mean of SWE-Agent's two runs. [[ev:reanalysis]]
:::

The cost figures need care. They are HAL's default whole-suite API cost estimates, and HAL reports that SWE-Agent's cache discounts are omitted from them [[ev:builder]]. Infrastructure costs, operator time and whether the two scaffolds ran under comparable inference ceilings are unknown. So the costs tell you that the two scaffolds spent differently, not what either would cost per task in production.

What does this establish? The harness gap depends strongly on the model: a reader who saw only "SWE-Agent beats HAL Generalist" would not know whether to expect 8 points or 48 under their own model, or a reversal. That is a reason to run interaction studies, not a measured law. The subset contains only Django and Sphinx issues and was optimized for storage and aggregate resemblance. It cannot show how much of a gap comes from a particular editing tool, or that the pattern transfers to other repositories.

### Repeating one configuration

One label has two published SWE-Agent runs: Claude Opus 4.1 without the High reasoning setting. Comparing those two runs tells us how much a single run of one fixed configuration can move [[ev:reanalysis]].

::: figure {#fig:repeat-runs src="evaluating-harnesses--repeat-runs"}
**Two runs of the same configuration disagree on 11 of 50 tasks.** Each square is one task. 25 tasks passed in both runs, 11 in exactly one, and 14 in neither. The individual suite scores were 54% and 68%. [[ev:reanalysis]]
:::

The two runs disagreed on 11 of the 50 tasks. Compare that with the Claude Opus 4.1 High row in [[tab:hal-paired]], where two *different* scaffolds disagreed on only 6 tasks. The two labels are different configurations, so this is not a like-for-like comparison. But it shows that a single-run, per-task difference of that size is within what repetition alone produced for a closely related configuration [[ev:deduction]]. Single-run differences of that size need caution. We keep this two-run label out of the one-run counts above, and the gap shown for it in [[fig:gap-cost]] uses the mean of the two runs (61%).

::: source-note
The experiment's README gives the individual suite scores of the two runs as "54% to 68%, mean 61%". The committed snapshot stores only the per-task success fractions and the 61% mean, so the individual scores cannot be read from it. They are consistent with it: 25 tasks passing twice and 11 passing once make 61 passes across the two runs, which is 27 plus 34. The chapter reports the README's values.
:::

The records cannot tell us why the runs disagreed. Sampling noise, drift in the hosted service, runtime changes and genuine ambiguity in some tasks would all produce this pattern. The section on reliability below returns to this pair of runs to show how pass@k and pass^k summarize it.

### The row that reversed the ordering

In 14 of the 15 labels, SWE-Agent scored higher. The exception was DeepSeek R1, where SWE-Agent scored 0% and HAL Generalist 6%. Did the specialist scaffold produce patches that the tests rejected? We audited the run to find out [[ev:reanalysis]].

**The archive.** HAL publishes encrypted trace archives for its runs. The archive for this run dates it to 21 April 2025. It records the Together AI provider route, a cost cap of 4 US dollars per task instance, and the exact revision of the outer repository the run used. A submodule in that repository pins a SWE-agent configuration that requires the model to act through function calls, that is, through structured tool calls rather than commands written in plain text. HAL labels the outcome 0% on 50 submitted tasks. Our script decrypts the archive in memory with HAL's public decoder format and writes only aggregate counters to the repository.

**What the archive shows.** Read in the order the harness processed each task, the counters locate the failure exactly.

::: table {#tab:r1-stages wide}
**The DeepSeek R1 run under SWE-Agent, stage by stage.** Each row is one stage of the pipeline and what the archive records about it. [[ev:reanalysis]]

| Stage | Observation from the archive |
| --- | --- |
| Submitted to the evaluator | 50 task IDs, which match the heatmap's task IDs as a set. The enclosing grading record has 500 instances in total and 450 unsubmitted IDs, so the run's denominator is 50. |
| Model transport | 294 logger records cover two instrumented layers. Counting only the provider-client operation gives 147 distinct records: three for each of 49 tasks. The operation uses an OpenAI-compatible client to reach Together AI. |
| Action interface | All 147 requests offer three tools: bash, a string-replacement editor and a submit action. No response contains a structured tool call. 98 of the requests end with the adapter's correction for a missing tool call. |
| Termination | 77 provider responses have finish reason `stop` and 70 have `length`. The grading record reports 49 empty patches, one error and zero instances graded to completion. The 49 traced task IDs are exactly the 49 empty-patch IDs. The task with the error has no provider record in this archive. |
:::

::: figure {#fig:r1-trace src="evaluating-harnesses--r1-trace"}
**Where the 0-out-of-50 run actually failed.** The pipeline broke at the first boundary: no response contained a structured tool call, so no action ever reached the repository and no patch was ever tested. The leaderboard records the same run as 0 of 50 resolved. Numbers are read from the committed trace summary. [[ev:reanalysis]]
:::

The counts fit together in a simple way. With three requests per task, a request that ends with the [[g:adapter|adapter]]'s correction ("Your last output did not use any tool calls!", the text the audit script searches for) can only be the second or third, since the first request has no earlier response to correct. Two corrected requests for each of 49 tasks is 98, which is the number observed [[ev:deduction]]. So each traced task followed the same course: a request, a response with no tool call, a correction, another response with no tool call, another correction, a third response with no tool call, and then an empty patch.

So the answer is no. The specialist produced no patches at all. On 49 tasks no structured tool call was ever produced, so no repair artifact was ever tested. Calling those 50 failures a measure of repository-repair reasoning would erase the mechanism the trace reveals. They still count as failures for a user who chooses this configuration, but they are failures of the **action protocol**, the agreement between model, provider and harness about what a tool call looks like. In the terms of [[cht:the-harness-loop]], the investigation stops at the first event: no usable action came back.

The records cannot say *why* the structured calls were missing. The model's weights, the provider's serving, the serialization of the request, the prompt format and the length limits (70 responses stopped at the length limit) all remain possible causes.

**Two tests this suggests.** The engineering decision here needs two different tests, with different denominators, because they answer different questions [[ev:design]]:

- A **compatibility test**. Before a costly benchmark, run one disposable task through the *actual* provider, client, serializer, dispatcher and observation path, and confirm that a structured tool call arrives and executes.
- A **product test**. If customers can select an unsupported configuration, count that configuration's failures in the end-to-end failure rate.

The compatibility test excludes configurations that cannot work from the measurement of reasoning; the product test includes them, because a user who picks one still gets nothing. Replaying a valid tool call through the harness checks the dispatcher. Only a real model call checks that the model and the harness agree at the action boundary.

### What the re-analysis shows and what it does not

It shows four things.

- The harness gap depends strongly on the model: from −6 to +48 points across 15 labels on the same 50 tasks.
- Score and cost do not move together. The same harness can be better and more expensive with one model and better and cheaper with another.
- Two published runs of one label disagreed on 11 of 50 tasks. Single-run, per-task differences of that size need caution.
- The DeepSeek R1 failure happened at the action protocol. On 49 tasks no structured tool call was produced, so no repair artifact was ever tested.

It does not show:

- Why the structured calls were missing. The records cannot separate weights, provider serving, serialization, prompt format or length limits.
- Whether the gap between repeated runs comes from sampling noise, service drift, runtime changes or genuine task ambiguity.
- A common spending limit across the two scaffolds, or a price per future production task.
- Anything about all of software engineering, other repositories, or the causal gain from a specific tool. A two-repository subset chosen to preserve average scores can still omit whole classes of scaffold–repository interaction.
- Anything about the other rows' traces, how common action-protocol failures are, or whether a different adapter would help. Those need further work.

### Reproducing it

Everything runs from the experiment's folder, [[repo:experiments/evaluation/README.md|experiments/evaluation]], with Python 3.10 or newer. The base analysis needs only the standard library and the committed snapshot:

```sh
python3 hal_matrix.py
```

It prints the paired counts and gaps for all 15 labels. The leaderboard page is mutable, so the README records the SHA-256 of the HTML we captured. To refresh from the live page, download it, run `hal_matrix.py --extract` on it and `diff` the result against `hal_swe_snapshot.csv`; any differences should be explained by dates, new submissions or changed default prices. The trace audit, `hal_trace.py`, downloads the 6.7 MB official archive, checks its SHA-256, and needs the `cryptography` package. Alternatively, you can give `hal_trace.py` the JSON produced by HAL's own `hal-decrypt` command. Compare the output with `r1_trace_summary.json`.

## Submission is another seam

The R1 run failed where actions leave the model. A different scaffold shows a second place where an evaluation can lose information: where the work leaves the agent.

In the HAL Generalist source near the time of publication (the October 2025 revision), the agent can edit files in its working tree, but the adapter for SWE-bench Mini asks it to put the patch in its final response. An extractor then selects a marked-up diff, or else another code block, or else the raw text, and that becomes the submitted patch [[ev:source]]. So the edited working tree and the patch written in the response can diverge. An agent could fix the bug in the files and then write a slightly different, broken diff in its answer, and the grader would test the diff.

::: figure {#fig:submission-seam src="evaluating-harnesses--submission-seam"}
**Two copies of the work, one of them graded.** With the HAL Generalist adapter, the grader receives the patch extracted from the agent's final response, while the agent's file edits live in the working tree. The dashed box is a proposed diagnostic, not part of HAL.
:::

A diagnostic follows directly [[ev:proposed]]: apply the submitted patch to a fresh copy of the base repository and compare the resulting tree with the agent's edited tree before grading. Any difference is a submission-seam event. To measure the seam's effect on scores, randomly switch some runs from response extraction to collecting the patch from the working tree, and compare.

The archived comparison does not show how often this seam lost credit. It also does not show that this source revision ran for every row of the leaderboard. It shows only that the design leaves room for the two copies to differ, which is enough reason to check before attributing a low score to the model.

## Specify the experiment before tuning

The HAL re-analysis worked with runs other people designed. When you design the comparison yourself, seven steps turn it into evidence. Fix them before you start changing the harness, because every choice made after seeing results is a choice the results can influence [[ev:design]].

### Define acceptable work

State what the user receives, what must be preserved, which effects are permitted, and the deadline for acceptance. Make it concrete for the domain:

- **Coding.** Keep behavioral checks (do the tests pass?) separate from reviewability (would a maintainer merge this?).
- **Design.** Require that editable structure is preserved, and compare rendered variants at the viewports the product needs.
- **Video.** Inspect the exported timeline at shot boundaries, and play it with audio under the intended delivery settings.

Record each criterion with a reason and a severity. A good average cannot waive a hard requirement such as preserving existing work. If a candidate harness raises the mean score but sometimes deletes a user's earlier edits, the average does not make that acceptable.

### Choose independent test material

Partition tasks by repository, client brief, source-footage family or time, whichever fits the domain. When the claim is that a harness change *transfers*, hold out entire families: whole repositories or whole client briefs that the developers never looked at. This is a family [[g:holdout]]. Keep a fixed regression set for known defects, and rotate a separately sampled acceptance set so that you do not slowly tune the harness to one set of tasks.

Prevent the agent and its tools from reading grader inputs or answer-bearing metadata. And remember that holdouts expire. Once a person or an optimizer has inspected a holdout failure and changed the system in response, that case has become development evidence. It can no longer measure transfer.

### Pin the intervention

Record everything that could change the outcome: source and container image digests, model snapshot and provider, client schema and message conversion, reasoning setting, context and output limits, prompts, tool descriptions, dependencies, fonts and codecs for rendering, randomization schedules, and grader version. Capture an environment fingerprint and the compute actually available.

Hardware matters more than it seems. Anthropic found a six-percentage-point swing in Terminal-Bench 2.0 scores across resource configurations in its infrastructure experiments [[ev:measured]]. That is a measured effect for that setup, not a general constant, but it is enough to make CPU and memory ceilings, and contention from other jobs, controls you have to record and hold fixed.

### Spend a comparable budget

Give each arm the same user-relevant cap in the primary comparison: the same money, wall time or number of attempts. Log wall time, model and tool charges, cache hits, human minutes and [[g:side-effect|side effects]], so that the cap you chose can be checked.

Equal caps can still hide unequal work. Two arms that take the same number of actions can use very different amounts of internal computation, for example if one uses a higher reasoning setting. When a change reallocates work rather than adding it, publish at least one budget curve: the outcome at several budget levels, so that readers can see whether the candidate wins only at one point.

The most common unfair comparison pits a selector against a single attempt. A verifier that makes four drafts and picks one deserves a four-attempt baseline with the same feedback and an explicitly implemented selector. Otherwise you are measuring the value of four attempts, not the value of the verifier. Charge the cost of development search (for example, the runs spent evolving or tuning the harness) separately, and amortize it only over a stated deployment volume.

[[ch:observability-and-cost]] covers how to record these costs in the first place.

### Pair and interleave

Start each attempt from the same versioned world and user state. Randomize the order of arms within each task and each time block, so that drift in a hosted service does not line up with one arm. Prevent shared writable caches from carrying one arm's discoveries to the other: a package cache or a build directory warmed by the baseline can make the candidate look faster.

Record outages and evaluation failures, including whole dropped jobs. Publish user-visible outcomes over *all* assigned tasks, plus diagnostic breakdowns among the tasks that reached each stage. The HAL R1 run shows why both are needed: over all assigned tasks the score is 0 of 50, which is what a user experiences, while the stage breakdown shows that 0 of 49 traced tasks ever produced an action.

Repeat independent runs on each task. A fixed seed can reproduce a simulator or a fault schedule, but a remote model stays nondeterministic. The two Opus 4.1 runs, which disagreed on 11 of 50 tasks, show how much a repeat can reveal.

### Analyze at the task level

Keep paired gains *and* regressions, and inspect the tasks where the arms disagree. A candidate that fixes 10 tasks and breaks 8 is a different proposition from one that fixes 2 and breaks none, even though both have the same net gain of two tasks.

For one binary paired run, an exact paired test on the disagreeing counts works under its assumption that the arms are exchangeable, meaning that under "no real difference" either arm is equally likely to be the one that wins a disagreeing task. This is the exact form of McNemar's test. Tasks that both arms pass or both fail drop out. If `n` tasks disagree and the candidate wins `x` of them, the test asks how likely a split at least that lopsided would be if each disagreement were a fair coin flip. For example, if 10 tasks disagree and the candidate wins 9, the chance of 9 or more wins out of 10 is 11/1024, about 1.1%, or about 2.1% counting lopsided splits in either direction. (This example is an illustration of the arithmetic, not a study result.)

For stochastic runs with repeats, the right unit of resampling is the task, not the attempt. Resample task pairs together, keep each task's repeats grouped with it, and stratify or cluster by family. In practice this means a cluster bootstrap: draw tasks (or whole families) with replacement, carry along all of their runs in both arms, recompute the contrast, and repeat many times to see how much it moves. Show per-family results, and state how few independent families support any transfer claim.

Two mistakes shrink uncertainty falsely. Repeated turns within a conversation, or frames within a video, are observations *within* one trial; treating them as independent samples pretends you have far more data than you do. And small convenience samples cannot carry significance claims about populations. Do not draw significance claims from a two-family sample like the HAL subset, where resampling families would mean resampling from two clusters.

### Publish the failure evidence

Keep run and attempt IDs, the stop reason, the observed budget, the action schema version, commit [[g:receipt|receipts]], artifact identities and redacted grader outputs. For each failure, identify the first *observed* failed boundary and the last verified good state. The R1 audit was possible only because HAL kept enough of these records.

After a failure, you can replay recorded observations to test whether a parser or verifier now behaves differently on those inputs. But replay has a limit. A different action leads to a different future world, so a replay cannot tell you what a changed policy would have done downstream of its first different choice. To evaluate that, you need branched execution from a saved state, or a fresh rollout.

## A proposed mechanism test: does a task ledger help recovery?

*Status: this protocol has not been run* [[ev:proposed]].

Suppose a team believes that a persistent task ledger, a durable record of the task's goals, constraints and pending operations kept outside the conversation, improves recovery after context [[g:compaction]]. Here is how to test that claim without confounds:

1. Run baseline and candidate with the same history up to a real checkpoint, then fork each environment there.
2. Include checkpoints that contain a stale observation, a superseded user constraint and an unconfirmed write.
3. Give both forks equivalent remaining budgets.
4. Add a control that gets the same token allowance as the ledger but uses a conventional summary.
5. Cross both treatments with interrupted and uninterrupted operation.
6. Measure accepted work, stale edits, unnecessary repeated tool calls, time to the first valid resumed action, and wrong declarations of completion.

::: figure {#fig:ledger-fork src="evaluating-harnesses--ledger-fork" wide}
**A forked test for a task ledger (proposed, not run).** Every arm shares one history up to a real checkpoint seeded with three hazards. The summary control receives the ledger's token allowance, so any gain from the ledger cannot be explained by extra context alone. Each arm runs both interrupted and uninterrupted.
:::

Each element removes one confound. Forking from a shared checkpoint means that the arms face exactly the same situation, so differences come from what they do next. The three seeded hazards are the cases a ledger claims to handle. The summary control separates "the ledger's structure helps" from "any extra context helps". Crossing with interrupted operation matters because a ledger may help restarts but hurt uninterrupted work by consuming context.

The design also separates two effects. The fixed pre-fork state isolates the immediate recovery effect. A second run from the start of the task estimates the total effect, including how earlier use of the ledger changes the whole trajectory.

## Know what your verifier can establish

Every comparison rests on a grader. If the grader is wrong in a way that correlates with one arm, the comparison measures the grader.

### Audit passing and failing results

False positives (passes that should have failed) and false negatives (failures that should have passed) have different causes, so check both.

- METR had four maintainers review patches for 95 SWE-bench Verified issues in three repositories. They found a gap between automated success and the maintainers' merge decisions. Even the original human patches were accepted only about 68% of the time on reassessment, which shows how variable the human reference itself is [[ev:measured]].
- OpenAI inspected 138 tasks chosen because o3 succeeded on them inconsistently across repeated runs. It reported material test or specification issues in 59.4% of that deliberately difficult subset [[ev:measured]].

::: source-note
This chapter's source says the 138 tasks were "chosen because o3 succeeded on them inconsistently across repeated runs". The sources for [[ch:case-coding]] and [[ch:verification]] describe the same audit as covering issues "chosen because o3 failed to solve them consistently", and the coding case study's limits section calls it "a subset selected for o3 failures". "Failed consistently" can be read as "always failed", which is a different selection rule. This chapter uses its own source's wording, which says o3 sometimes succeeded and sometimes failed on these tasks. We did not check the OpenAI page itself.
:::

Neither study gives a general error rate for coding tasks. Both looked at selected samples. Together they justify auditing both passing and failing outputs, and recording the sampling rule you used to pick them, so that readers know what population your audit describes.

### A good final state can hide a broken process

In τ-bench, a simulated user and an agent bound by a policy interact through domain tools, such as an airline's booking system. A booking can end in the desired database state even if the agent skipped a required consent step [[ev:deduction]]. A grader that compares only the final database would pass that run.

So inspect both the final database and selected event [[g:predicate|predicates]], such as "authorization happened before the mutation". At the same time, avoid grading against one rigid reference sequence of actions when several solutions are valid, or you will fail correct runs that took a different route. For interactive products, vary the user simulator separately from the harness, and audit a sample of runs against real human interactions. [[ch:case-support]] shows the same problem in τ²-bench's telecom domain, where a required transfer to a human leaves no distinguishing change in the final database.

### Graders change too

Graders and benchmark environments have bugs, and fixing them changes historical scores. HAL's original audit found leakage in a few-shot airline scaffold and excluded those results. A later audit of the GAIA benchmark corrected exposure of ground-truth answers through the evaluation environment and revised a consistency metric [[ev:builder]]. Keep grader, dataset and access-policy revisions alongside historical scores, so that a score can always be traced to the exact instrument that produced it.

### Calibrate perceptual judges against the real decision

For visual or video output, an automated judge needs calibration against human acceptance decisions [[ev:design]]:

- Prepare accepted and rejected examples across content families, including plausible near-misses.
- Keep the original brief and reference assets, so that the judge sees what the human reviewer saw.
- Randomize presentation order, hide which system produced each item, and allow a tie or "uncertain" answer.
- Record how often the judge accepts human-rejected work and rejects human-accepted work, with denominators and uncertainty.
- Oversample disputed cases for debugging, but report the rate weighted to the deployment's mix of cases separately.
- For a video cut, ask reviewers to locate discontinuities in time and to separate technical defects from preference.

Two prompts to the same model agreeing is weak evidence: they can share blind spots. Changing the frame sampler, the rubric or the renderer changes the instrument, so a judge calibrated under one of them must be recalibrated under another. [[ch:case-design]] and [[ch:case-video]] show judges and samplers that miss exactly the defects their settings cannot see.

## Reliability: pass@k, pass^k and time horizons

A user who runs an agent several times on the same task can care about two different things: whether *some* attempt succeeds, or whether *every* attempt does. Two metrics capture them [[g:passk]]:

- **pass@k** is the chance that at least one of `k` attempts succeeds. It measures whether a good candidate exists.
- **pass^k** is the chance that all `k` attempts succeed. It measures repeatable success. This is the reliability definition used by τ-bench.

### Computing them from trials

For a task with `n` exchangeable trials (trials whose order does not matter and which were run under the same conditions), of which `s` passed, imagine choosing `k` of the `n` trials at random. The number of ways to choose `k` trials with no pass among them is `C(n−s, k)`, out of `C(n, k)` ways in total. So:

```text
pass@k for the task = 1 − C(n−s, k) / C(n, k)     (fraction of size-k subsets with at least one pass)
pass^k for the task = C(s, k) / C(n, k)           (fraction of size-k subsets where every trial passes)
for 1 <= k <= n, taking C(a, k) = 0 when k > a
```

Compute these per task, then average the per-task values across tasks with explicit weights.

Do not compute pass^k by raising the suite's mean success to the power `k`. That shortcut assumes every task has the same chance of success, and task difficulty varies. Two suites with the same mean show why:

- If half the tasks always pass and half always fail, the observed pass^2 is one half.
- If every task passes independently half the time, the expected pass^2 is one quarter.

::: figure {#fig:passk src="evaluating-harnesses--passk"}
**Same mean, different reliability.** Both suites succeed on half of all trials. In suite A, success is concentrated in the same tasks, so the tasks that pass, pass every time. In suite B, success is spread evenly, so passing twice in a row is rarer. Raising the mean to the power two gives the right answer only for suite B.
:::

Consistency is not the same as quality, either. An agent that always fails is perfectly consistent. So report pass^k together with accuracy and with the distribution of how severe the failures were (Rabanser et al., 2026).

### A worked example from the HAL data

The two SWE-Agent runs under the Claude Opus 4.1 label in [[fig:repeat-runs]] give `n = 2` trials for each of 50 tasks [[ev:reanalysis]]. Per task:

- A task that passed in both runs (`s = 2`, 25 tasks) has pass@1 = 1, pass@2 = 1 and pass^2 = 1.
- A task that passed in one run (`s = 1`, 11 tasks) has pass@1 = 1/2, pass@2 = 1 and pass^2 = 0.
- A task that passed in neither (`s = 0`, 14 tasks) has all three equal to 0.

Averaging with equal weights gives three summaries of the same outcomes:

::: table {#tab:three-summaries}
**Three honest summaries of the same two runs.** Each answers a different question. [[ev:reanalysis]]

| Summary | Value | Decision it informs |
| --- | ---: | --- |
| Either run succeeded (pass@2) | 72% (36 of 50) | Is a good candidate usually available? |
| Both runs succeeded (pass^2) | 50% (25 of 50) | Can I rely on one run repeating? |
| Average single-run success (pass@1) | 61% | What do I get from one run? |
:::

Now try the shortcut. Squaring the 61% mean gives about 37%, well below the observed 50%. The reverse shortcut, `1 − (1 − 0.61)²`, predicts about 85% for pass@2, well above the observed 72%. Both shortcuts fail for the same reason as suite A in [[fig:passk]]: success is concentrated in particular tasks, and 14 tasks failed both times [[ev:deduction]].

None of the three numbers estimates how often an automatic production selector would pick the right patch. pass@k helps a user only to the extent that a deployable selector finds the good candidate within budget. If the selector is a human reviewer choosing between two drafts, that adds a new cost and a new way to fail.

### Time horizons

A third reliability measure reports length rather than repetition. METR's **[[g:time-horizon]]** fits an agent's probability of success against how long human experts take on the same tasks, then reads off the human task duration at which the agent reaches a target success rate [[ev:measured]]. So a time horizon needs a reference worker (the human experts) and a task population. It is a different quantity from the agent's runtime, its allowed timeout, or how long it can operate unattended.

If you define local baselines of this kind, account for how familiar your human reference workers are with the code, which task family each task belongs to, and work that is easy to miss, such as the time spent clarifying a brief. For operational autonomy, measure other things as well: the time until a person has to intervene, the number of interruptions the agent recovers from, and how much of the work is still usable after an interrupted run.

## When extra search looks like better architecture

Some harness changes are found by search: a system proposes variations of the harness and keeps the ones that score better. Such results need special care about what was tuned on what.

Wang et al. evolved a terminal-task harness on 45 tasks, selected among candidate harnesses on 10 tasks, and evaluated on 34 held-out tasks [[ev:measured]]. Across three model configurations, the initial and the evolved harnesses both averaged 63.2% pass@1 (rounded). The per-model changes were +1.2, 0 and −1.4 points. On held-out tasks, the evolved harness was no better on average.

In the same study, allowing the harness to update itself *within* a game, on 25 public ARC-AGI-3 games, raised Claude Opus 4.8's average action efficiency relative to humans from 43.3 (their fixed VISTA* baseline) to 77.5 [[ev:measured]]. ARC-AGI-3 is a set of interactive puzzle games, and the score compares how many actions the agent needs with how many humans need.

Both settings answer coherent questions, but not the same one:

::: table {#tab:two-settings}
**Two evaluations in one study answer different questions.** [[ev:measured]]

| Setting | What it tests | Budget notes |
| --- | --- | --- |
| Terminal tasks | Whether a reusable harness change transfers to held-out tasks | Not recorded by this study |
| ARC-AGI-3 games | Local adaptation with ongoing feedback | 2,000 environment actions; internal reasoning is free in the scoring protocol |
:::

The models, tasks, metrics and budgets all differ between the two settings, so the difference in results cannot be attributed to any one design feature. In particular, free internal reasoning under a cap on environment actions rewards a harness that thinks more between actions, which a fixed baseline may not do [[ev:deduction]].

The engineering implication is to report the unit that learned and the unit that was tested [[ev:design]]. A tool built during a session can be very valuable on that session's remaining levels. A promise that future customers will benefit needs a transfer experiment on tasks the search never saw. A claim of lower cost needs prices and model and tool consumption reported alongside success. A claim of fewer interventions needs a recorded definition of "intervention" and an observation window. These distinctions are what make an unfavorable result actionable: they tell you whether the change failed to learn, failed to transfer, or was measured on the wrong quantity.

## Comparing harnesses built around closed models

Sometimes the model is a closed product, or the harness is an existing worker such as a coding CLI that you embed in your application ([[cht:existing-agents]]). You cannot pin everything, and the backend may change without notice. Use this sequence [[ev:design]]:

1. **Pin everything you can.** Record the CLI, adapter, settings, tool policy, dataset, environment and runtime versions. Record which model snapshot you requested and what identity the provider disclosed. If the backend is an unresolved alias, such as a "latest" model name, report that as a limit on attribution.
2. **Hold the model response fixed.** Where the worker supports it, point it at a [[g:scripted-endpoint|scripted local endpoint]] that plays the model's part. Use it to test a missing tool, an operation that needs permission, an interruption and a lost acknowledgment. Report the deepest boundary you actually exercised.
3. **Cross models and harnesses** on matched held-out jobs, with common acceptance checks, tool access and cost limits. Keep any cells that a provider makes impossible, and mark them, rather than dropping them. Label unequal search budgets, workspace access or integration defaults that are intrinsic to the product comparison.
4. **Test the delivered artifact downstream.** Have blind reviewers attempt a follow-on edit or task with it. Record disqualifications, human time and remaining defects alongside preference. If you cannot match the underlying model or tool surface, report a separate whole-product comparison.

Our probes of three closed coding agents show what step 2 can and cannot reach. They are summarized here; the owner chapters explain them in full.

**Claude Code and Antigravity without a live model** ([[ch:claude-code-worker]], [[ch:antigravity-worker]]). We talked to the real binaries (Claude Code 2.1.340 and Antigravity 1.5.17) inside an isolated sandbox with no paid key, saved session or live model [[ev:ours]]. Both answered their native control protocols and reported capabilities that a host can check before starting work. For Antigravity, unauthenticated initialization over [[g:acp|ACP]] (the Agent Client Protocol, a protocol for connecting editors and other hosts to coding agents) succeeded, while the request to create a new session returned "authentication required". We then ran real Claude Code through three complete turns against a deterministic local endpoint that spoke the streaming Messages protocol (the protocol of Anthropic's model API) in place of the hosted model. A real Read returned the marker from a scratch file. A Write the endpoint requested while it was unavailable returned a tool error. A Bash write asked the host for permission; the host denied it, the denial reached the model endpoint, and no file was created. Every turn still ended with a success result. Through an ACP adapter (version 0.116.0), Claude Code returned a session ID without any real provider key. So "session opened" is too weak to use as a common readiness gate across providers: one worker opens a session without working inference, while another stops at the same step to ask for authentication.

**Codex with a deterministic model endpoint** ([[ch:codex-worker]]). We ran Codex CLI 0.175.0 and an ACP adapter (2.13.0) against a local endpoint that supplied predetermined messages and tool calls [[ev:ours]]. Codex itself executed commands; the host supplied decisions and custom tools, not a shell. Thread IDs survived process exits, and ACP sessions mapped onto Codex's native threads. Interrupting a turn by ID produced a turn status of `interrupted` and no file effect. One result is a warning for anyone writing policy code: the binary accepted a `decline` decision that the approval request had not advertised, so the client should choose only from the decisions each request offers.

Measured against step 2, these probes exercised a missing tool, permission requests and interruption [[ev:deduction]]. Neither experiment exercised a lost acknowledgment; the Codex study states that it did not simulate a crash during a tool commit. The deepest boundary reached also differs by worker. For Antigravity it was the authentication check at session creation. For Claude Code behind the ACP adapter, it was session creation without any model prompt. Reporting those depths keeps a reader from assuming that a passing handshake means a working worker. None of the probes measures how often a hosted model makes a malformed choice: the scripted endpoint chose the operations on purpose.

## Putting it together

::: example A comparison plan, start to finish
This is an illustration of how the chapter's rules combine, not a result of the study. Suppose your team wants to know whether a candidate coding harness, which drafts four patches and selects one, beats your current single-attempt harness on the repositories you maintain.

1. **Name the decision.** This is the second row of [[tab:decisions]]: an architectural change, so you need paired, randomized runs at a declared budget. Adoption by the team would need a later field trial.
2. **Define acceptance.** Hidden behavioral tests run on a clean copy are one criterion; a maintainer's judgment that the patch is reviewable is a separate one. Breaking an existing test is a hard failure that no average can offset.
3. **Choose material.** Hold out whole repositories that nobody on the team has used while developing the candidate, so that a gain can be read as transfer. Keep a fixed regression set of known past failures. Make sure the agent cannot read the hidden tests.
4. **Pin and check compatibility.** Record the model snapshot, provider, client, prompts, tool descriptions, grader version, image digest and CPU and memory limits. Run one disposable task through the real provider path for each arm and confirm that a structured tool call arrives.
5. **Match the budget.** Give the baseline four attempts with the same feedback and an explicit selector, and the same cap on money and wall time. Publish results at one, two and four attempts as a budget curve.
6. **Pair, interleave and repeat.** Run both arms on every task from the same reset state, in random order, without shared writable caches, with at least two independent runs per task.
7. **Analyze per task.** Count gains and regressions, inspect the disagreeing tasks, use an exact paired test for single runs and a task-clustered bootstrap for repeats, and show results per repository. Report pass@1 for each arm, and pass@k only together with how the selector performed.
8. **Publish the failures.** For every failed attempt, keep the run ID, stop reason, budget used and the first failed boundary.
:::

::: takeaways
- A harness's effect is conditional on the model, environment, budget and success definition. Measure paired, task-level differences under stated conditions, and repeat under a second model.
- Pick the experiment by the decision: runtime contracts, architectural improvement and team adoption need different instruments.
- Look at what reached the grader. In our HAL re-analysis, a 0-out-of-50 score was 49 empty patches caused by a mismatch at the action boundary, and a separate adapter design lets the graded patch differ from the edited files.
- Only the tasks where two arms disagree carry evidence about which arm is better. Across 15 model labels the gap between the same two scaffolds ranged from −6 to +48 points, and two runs of one configuration disagreed on 11 of 50 tasks.
- Pin the setup and equalize budgets before tuning. Hardware alone moved one benchmark by six points, and a selector over four drafts deserves a four-attempt baseline.
- Audit both passes and failures, check the process as well as the final state, keep grader revisions with scores, and calibrate perceptual judges against real decisions.
- pass@k, pass^k and mean success answer different questions and must be computed per task. Report the unit that learned and the unit that was tested.
:::

## Check your understanding

::: exercise
A new harness scores 10 points higher than the baseline under one model. What two further results would you want before claiming the harness is better?

---

First, the paired, task-level breakdown behind the 10 points, with repeated runs: how many tasks it gained, how many it lost, and how large the disagreement between two runs of the *same* arm is. In the HAL data, two runs of one configuration disagreed on 11 of 50 tasks, so a single-run gain built on a handful of disagreeing tasks may be noise. The breakdown should also come from held-out task families at a matched budget, or the gain may reflect tuning or extra spending.

Second, the same contrast under a second model. The harness's effect depends on the model: the gap between the same two HAL scaffolds ranged from −6 to +48 points across model labels, and reversed sign for DeepSeek R1. Without a second model you know only that the harness fits this model, not that it is a better harness.
:::

::: exercise
Why is a replayed valid tool call not enough to show that a model and a harness work together?

---

Replaying a valid tool call tests only the part of the path after the call exists: the dispatcher and the tools. It does not test whether the real model, through the real provider, client and serializer, ever produces a structured tool call that the harness can parse. That is exactly where the HAL DeepSeek R1 run failed: every one of 147 requests offered three tools, and no response contained a structured tool call, so no action ever reached the repository. Only a real model call through the actual path checks that model and harness agree at the action boundary. That is why the chapter recommends a compatibility test on a disposable task before a costly benchmark.
:::

::: exercise
A suite has 50% mean success. Why can't you compute pass^2 as 0.5²?

---

Because squaring the mean assumes every task has the same chance of success, and task difficulty varies. If half the tasks always pass and half always fail, the mean is 50% but pass^2 is 50%, since the passing tasks pass every time. Only if every task passes independently half the time is the expected pass^2 equal to 25%. You have to compute pass^k per task, from each task's own trials, and then average. In the HAL data, squaring the 61% mean predicts 37%, while the observed rate of passing both runs was 50%.
:::

::: exercise
An evolved harness improves a game score within a session. What experiment would support a claim that future customers benefit?

---

A transfer experiment. Freeze the evolved harness, then evaluate it against the baseline on held-out tasks (ideally whole held-out families) that the evolution never saw, with matched budgets, paired runs and repeats. Report the unit that learned (one session) separately from the unit that was tested (new tasks). Wang et al. show why this matters: within-game updates on ARC-AGI-3 raised a score from 43.3 to 77.5, but a harness evolved on terminal tasks gained nothing on average on 34 held-out tasks (63.2% pass@1 before and after). A within-session gain shows local adaptation, not transfer.
:::

::: exercise
A booking ends in the correct database state. What else should the grader check?

---

That the process obeyed the rules along the way. In τ-bench, a booking can end in the desired state even if the agent skipped a required consent step. So the grader should also check selected event predicates, such as "authorization happened before the mutation", and any required events that leave no trace in the final state, such as a transfer to a human. It should not, however, require one rigid sequence of actions when several valid routes exist. For an interactive product, the evaluation should also vary the user simulator and audit a sample against real human interactions.
:::

::: exercise
A candidate harness generates four drafts and uses a verifier to pick one. It beats a baseline that makes a single attempt. What baseline would make the comparison fair, and what else should you report?

---

A baseline that also gets four attempts, with the same feedback, and an explicitly implemented selector, under the same user-relevant cap on cost or time. Otherwise the comparison measures the value of four attempts, not the value of the verifier. Report a budget curve (results at one, two and four attempts for both arms), the logged costs of each arm, and how often the selector actually picked a passing draft when one existed, since pass@4 helps a user only if a deployable selector finds the good candidate. Any search spent developing the verifier should be charged separately and amortized only over a stated deployment volume.
:::

## Sources

- [[repo:experiments/evaluation/README.md|Experiment: reading a harness comparison one task at a time]], our task-level re-analysis of HAL's SWE-bench Verified Mini leaderboard and audit of the DeepSeek R1 trace, with [[repo:experiments/evaluation/hal_swe_snapshot.csv|the captured table]] and [[repo:experiments/evaluation/r1_trace_summary.json|the trace summary]].
- Kapoor et al., [HAL](https://arxiv.org/html/2510.11977v1) (13 October 2025), the evaluation harness and leaderboard; its [original audit](https://arxiv.org/html/2510.11977v1#A5), [limitations (Appendix A4)](https://arxiv.org/html/2510.11977v1#A4) and the [correction record](https://hal.cs.princeton.edu/reliability/).
- HAL's [SWE-bench Verified Mini leaderboard](https://hal.cs.princeton.edu/swebench_verified_mini) (mutable) and the [SWE-bench Verified Mini subset construction](https://github.com/mariushobbhahn/SWEBench-verified-mini/tree/1ce432065d9ed226017ef1ac88b5f91818383c64).
- HAL Generalist adapter, October 2025: [patch request in the final response](https://github.com/princeton-pli/hal-harness/blob/b64fc7cc5c0aa7ea2fbf197d835805460bcf2e7b/agents/hal_generalist_agent/main.py#L726-L750) and [diff extraction](https://github.com/princeton-pli/hal-harness/blob/b64fc7cc5c0aa7ea2fbf197d835805460bcf2e7b/agents/hal_generalist_agent/main.py#L97-L121).
- Anthropic, [infrastructure noise](https://www.anthropic.com/research/infrastructure-noise) (5 February 2026), the Terminal-Bench 2.0 resource experiments.
- METR, [maintainer review of SWE-bench passing patches](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/) (10 March 2026).
- OpenAI, [SWE-bench Verified task audit](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) (23 February 2026).
- [τ-bench](https://arxiv.org/html/2406.12045v1) (17 June 2024), the simulated-user benchmark and the pass^k reliability definition.
- Rabanser et al., [revised 2 June 2026](https://arxiv.org/abs/2602.16666v3), on pairing consistency with accuracy and failure severity.
- METR, [time-horizon methodology](https://metr.org/blog/2025-03-19-measuring-ai-ability-to-complete-long-tasks/) (19 March 2025).
- Wang et al., [Rethinking the Evaluation of Harness Evolution](https://arxiv.org/html/2607.12227v4) (revision of 5 October 2026), Tables 3–4 and Appendix B.
- [[repo:experiments/closed-workers/README.md|Experiment: observing a closed-model worker without a live model]], explained in [[cht:claude-code-worker]].
- [[repo:experiments/codex-protocol/README.md|Experiment: a real Codex agent with a deterministic model endpoint]], explained in [[cht:codex-worker]].
