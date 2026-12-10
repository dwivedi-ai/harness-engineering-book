---
summary: >-
  In τ²-bench's telecom domain, a support agent controls the provider's systems while a simulated
  customer controls the phone. Replaying the benchmark's released evaluators on 456 recorded trials
  shows that matching the reference final database is neither necessary nor sufficient for success:
  106 of 156 successes ended with a different database, and 2 failures matched it because a
  required transfer to a human leaves no trace in the final state. Across the 16 released result
  files, switching the agent's policy from a manual to a workflow helps in some conditions and
  hurts in others.
---

A customer calls a phone company: their mobile data stopped working. The support agent can inspect the customer's account and change some settings on the provider's side, such as whether the line is active or roaming is allowed. The customer can inspect and change the phone itself: airplane mode, the data toggle, the SIM card. Neither party can do the other's part.

Now consider two ways the call can go. In the first, the agent gives one correct instruction, the customer follows it, and the device needs no other change. In the second, the agent gives an incorrect instruction, the customer changes several settings, and reception briefly improves. Both calls can end with the customer saying "it works now" and the agent replying with a reassuring summary. That final message tells a supervisor very little about which call happened.

This chapter studies a support agent that shares the work with the customer in this way. The agent controls the provider's systems and the customer controls the device. That split changes what the agent can observe, what counts as success, and how a benchmark score should be read. The case uses **τ²-bench**, a public benchmark that simulates exactly this arrangement, together with this study's replay of the benchmark's own evaluators on its released runs. It establishes two results. First, comparing the final state of the world with a reference run is the wrong acceptance check here, in both directions. Second, the effect of a change in how the agent's policy is written can reverse sign from one test condition to another. The chapter builds on the distinction between final state and path from [[cht:verification]] and on receipts from [[cht:execution-and-recovery]], and it matters to anyone building an agent that works alongside a human who holds some of the controls.

## The question

When two parties each control part of the world, what evidence shows that a support task was done correctly?

In the phone example, the evidence that is easiest to collect is the conversation: the agent's instructions and the customer's reports. But the customer's "data works now" is an observation made by the customer, about the device, at one moment. The agent's tool results are observations made by the provider's systems, about the account. A correct outcome may require facts from both sides, and some requirements, as this chapter will show, are not facts about either side's final state at all.

## Background: τ²-bench and its telecom domain

**τ²-bench** is a benchmark for conversational agents published in June 2025 (Barres et al.). Each task puts an agent in conversation with a simulated user. The simulated user is itself a language model that plays the customer: it is given a description of the customer's situation and goals, and it talks to the agent the way a customer would. The file names of all the runs this chapter analyzes label the user simulator as GPT-4.1. The agent is given a written policy (the rules a human support representative would follow) and a set of tools for the provider's systems. The conversation runs until one side ends it or a limit on steps or errors is reached, and then an evaluator decides whether the task succeeded [[ev:source]].

The telecom domain is a **dual-control** simulator: both the agent and the simulated user can act on the world [[ev:source]]. Concretely:

- The environment keeps **provider state** (the account, the line, billing) and **device state** (the phone's settings) separately.
- The agent calls the provider's tools.
- The simulated user can take device actions while talking to the agent.
- The environment synchronizes selected consequences across the two sides. Examples are whether a line is active, whether roaming is allowed, and whether a payment request is outstanding. We read these rules in the pinned environment and synchronization code.

Each task embeds an initial state, the expected actions where applicable, and **assertions**: checks on conditions in the final state [[ev:source]]. So a single dialogue contains tool requests from two actors, changes that one party can see and the other cannot, and messages that make claims about those changes.

The term [[g:dual-control]] names this arrangement in general: two actors can each change part of one world, each observes different things, and the evidence must record who observed and who performed each step.

## How it works

### The conversation loop

[[fig:support-dual-control]] shows one round of the loop. The agent changes provider state directly with a tool call. It cannot touch the device, so it sends an instruction in the conversation instead. The simulated user carries the instruction out as a device action, or does something else. The environment then propagates some consequences between the two sides, such as whether the line is active, whether roaming is allowed and whether a payment request is outstanding. Finally the user reports back in words.

::: figure {#fig:support-dual-control src="case-support--dual-control" wide}
**One round of a dual-control conversation.** The agent acts on provider state through tools; the simulated user acts on device state. The agent learns about the device only through the user's messages and through the consequences the environment synchronizes, such as line status, roaming and payment requests. The user's report "data works now" is the user's observation, not the agent's.
:::

Notice the asymmetry of information. The agent observes provider state through its own tool results, which are reliable records produced by the system that holds the state. It observes the device only secondhand, through what the user says. The user, in turn, sees the device but not the account. Any acceptance decision based on the transcript alone mixes these two kinds of evidence without recording which is which [[ev:deduction]].

### How a run is graded

After the conversation ends, the evaluator grades the run in five steps (we read these in the pinned evaluator code) [[ev:source]]:

1. It initializes a **predicted environment** from the task's initial state and replays the actions recorded in the run.
2. It separately initializes a **reference environment** and applies the task's specified gold actions, the actions of the task's reference solution.
3. It hashes each side's database (provider and device) in both environments, and it evaluates the task's assertions against the predicted world.
4. An action evaluator searches the [[g:trajectory]] for the tool calls the task requires.
5. Each task's **reward basis** selects which of these signals count toward the result, a reward of 1 (success) or 0 (failure).

::: figure {#fig:support-grading src="case-support--grading" wide}
**How τ²-bench grades a telecom run.** The evaluator replays the recorded actions into a predicted environment and the gold actions into a reference environment. It computes three signals: whether the databases match, whether the assertions hold in the predicted world, and whether the required actions appear. The task's reward basis decides which signals count. For every task in the replayed archive, that basis was the assertions alone or the assertions plus the required actions; the database comparison was recorded but did not decide the reward.
:::

In the released GPT-4.1 archive with the manual policy in the default condition, 94 of the 114 tasks use environment assertions alone, and 20 also require specific actions. Three simulations that ended prematurely take an early path that assigns zero [[ev:reanalysis]].

::: source-note
The split of 94 and 20 tasks, and the statement that both failures with matching databases came from one locked-SIM task, appear in the case-study text but not in the committed outputs of the experiment (`observed.csv`, `replay.json`). The replay script does check that every task's reward basis is one of these two kinds. The chapter reports the split and the task identity as the study states them.

The case study and the experiment's README also call the three early terminations "step-limit terminations". The replay script gives zero to runs that ended at either the step limit or the error limit, and its output does not say which limit each of the three runs hit, so the chapter says only that they ended at a limit.
:::

The reward basis is part of the benchmark's definition. A dashboard that displayed every available diagnostic (for example, the database comparison) as an acceptance condition would silently change what the benchmark measures [[ev:deduction]].

## What the evidence shows

All numbers in this section come from this study's reanalysis of the 16 released telecom result files for GPT-4.1 and o4-mini, plus a replay of the pinned evaluators on one of them [[ev:reanalysis]].

### The experiment

The experiment asked two questions of the released runs:

1. **What does the evaluator actually check?** If we rerun the release's own evaluators on the recorded trials, do we get the same rewards, and would a simpler gate, "the final database matches the reference", agree with them?
2. **Does a policy format help consistently?** Does switching the agent's policy from a written manual to a step-by-step workflow improve results in every condition, or can the direction flip?

Both matter for harness design: the first for choosing an acceptance check, the second for choosing how to present a policy to an agent.

**Data.** The June 2025 release of τ²-bench contains 16 telecom result files for two agent models, GPT-4.1 and o4-mini. Each file covers the same 114 task IDs with four recorded trials per task, so 456 trials per file and 7,296 trial outcomes in total. Every file name labels the user simulator as GPT-4.1. The 16 files form a complete grid: two agent models, two policy formats and four conditions.

::: table {#tab:support-conditions}
**The conditions in the released telecom runs.** Each intervention changes what information and which controls the system has, not just one variable. The file-name codes are those used in `observed.csv`.

| Condition | File-name code | What changes |
| --- | --- | --- |
| Default | `default` | The agent and the simulated user share control, as described above |
| Oracle plan | `op` | The agent receives extra task-specific guidance that a deployed agent would not have |
| Solo | `no-user` | There is no separate user; the agent gets the device controls and the task information itself |
| Solo with plan | `no-user-op` | Both of the above |
| Policy: manual vs workflow | `telecom` vs `telecom-workflow` | The format of the agent's policy: a written manual or a step-by-step workflow |
:::

**Evaluator replay.** We ran the pinned release's unmodified environment and action evaluators on the GPT-4.1 manual/default archive, using the task specifications embedded in that archive. A small enclosing script applies the two reward bases that these tasks use and the upstream rule that gives zero to runs that ended early. It then compares each recomputed reward, assertion vector (the pass or fail result of each assertion) and database decision with the one recorded in the archive.

**Aggregation.** A second script reads all 16 files and counts, for each, the successful trials, the tasks that passed all four trials, and two diagnostics recorded by the benchmark's evaluator at run time: successes whose final database differed from the reference, and failures whose database matched it.

**Reproducibility.** A manifest, `inputs.sha256`, pins every archive by its SHA-256 digest, and the aggregation script refuses files that do not match. One [[g:provenance|provenance]] detail differs between sources: the release repository identifies the files, while the GPT-4.1 manual/default archive itself records a different generation revision (`f125e68a`). The replay needs a Python 3.13 environment with pinned packages and the τ²-bench source at the pinned commit; the full commands are in the [[repo:experiments/dual-control/README.md|experiment's README]].

### The released rewards reproduce exactly

Of the 456 trials in the GPT-4.1 manual/default archive, 453 reached replay. The other three ended at a termination limit and received zero, as the upstream rule prescribes. For all 453 replayed trials, the recomputed assertion vector and the decision on whether both databases matched the reference were identical to the recorded ones. The final reward matched on all 456 trials, and the replay counted the same 156 successes as the archive [[ev:reanalysis]].

So the published rewards are exactly what the published evaluators compute. That matters for what follows: the disagreements below are properties of the benchmark's definition of success, not errors in the released data.

### Final state and success disagree in both directions

The replay and the recorded diagnostics expose two kinds of disagreement between "the final database equals the reference" and the benchmark's reward [[ev:reanalysis]]:

::: table {#tab:support-disagreements}
**Two disagreements between database equality and success** in the GPT-4.1 manual/default archive (456 trials). Data: `experiments/dual-control/observed.csv`, `replay.json`. [[ev:reanalysis]]

| What happened | Count | Why |
| --- | ---: | --- |
| Successful run whose final database differed from the gold execution | 106 of 156 successes | Assertions accept alternative trajectories within the task's contract |
| Failed run where both database hashes matched and every assertion passed | 2 | Both were the same locked-SIM task, and both lacked its required **transfer to a human agent** |
:::

::: figure {#fig:support-db-vs-reward src="case-support--db-vs-reward"}
**Database equality and success, trial by trial.** Each square is one of the 456 trials in the GPT-4.1 manual/default archive. A gate that required the final database to equal the reference would reject the 106 orange successes and accept the 2 aqua failures.
:::

Each disagreement has a clear cause.

**Successes with a different database.** The assertions check only the conditions the task names, and they accept alternative trajectories within the task's contract. A run that reaches the required conditions by a different sequence of changes can leave other fields in a different state from the gold run while every required condition holds [[ev:deduction]]. So 106 of the 156 successful trials ended in a world that is not byte-for-byte the reference world.

**Failures with a matching database.** The two failures failed because the task required a **transfer to a human agent**, and the agent never made it. A transfer is a **process obligation**: something that must happen during the conversation, with no distinguishing change in the final database. Both databases can match the reference exactly and every assertion can pass, and the run is still wrong. The book's term for such a requirement is a [[g:path-constraint]]: a requirement about how a task was done, which a check on the final state cannot see. These tasks enforce it through the action evaluator.

The two causes also point at a gap the assertions leave open. Because assertions check only the conditions the task designer named, they do not rule out [[g:collateral-change|collateral changes]] the designer forgot to mention: an unrequested plan change, for instance, would pass unless some assertion happened to cover it [[ev:deduction]]. A wholesale rule that "the database must equal the reference" would close that gap, but it would also flip both sets of decisions above: it would fail most of the recorded passes and pass the two recorded failures.

**The pattern holds in every released file.** The same two diagnostics are recorded in all 16 archives. In every one of them, between 63% and 76% of the successful trials ended with a final database that differed from the reference ([[fig:support-db-differs-all]]). Failures with a matching database are rarer: 2 in the GPT-4.1 manual/default file, 1 in the GPT-4.1 workflow/default file, 8 in the GPT-4.1 workflow/oracle-plan file, and none in the other 13 [[ev:reanalysis]]. Only the manual/default file was replayed through the evaluators; for the other 15 these are the diagnostics the benchmark recorded at run time, and we did not inspect which tasks the extra 9 failures belong to.

::: figure {#fig:support-db-differs-all src="case-support--db-differs-all"}
**In all 16 released files, most successes end with a database that differs from the reference.** Each bar is the share of successful trials whose final database differed from the gold execution, for one agent model, policy format and condition. The shares range from 63% to 76%.
:::

For a live service, the lesson is to record three different things for each task [[ev:design]]: the properties you want to hold at the end, the properties that must be preserved (no collateral changes), and the obligations that take the form of events, such as a transfer or a consent.

### A policy change can help in one condition and hurt in another

The second question concerns the 16-file grid. The benchmark's authors varied three things:

- **Policy format:** a written manual versus a step-by-step workflow. We read both original texts in the release.
- **Oracle plan:** extra task-specific guidance that a deployed agent would not have.
- **Solo:** no separate user; the agent gets the device controls and the task information itself.

[[tab:support-matrix]] gives the full grid. Each cell shows two numbers: the successful trials out of 456, and the tasks that passed all four of their trials out of 114. The second number measures reliability rather than average success; it is the count behind the [[g:passk|pass^k]] measure with k = 4.

::: table {#tab:support-matrix wide}
**Successful trials out of 456 / tasks passing all four trials out of 114,** for every agent, policy format and condition in the released telecom runs. Data: `experiments/dual-control/observed.csv`. [[ev:reanalysis]]

| Agent and policy | Default | Oracle plan | Solo | Solo with plan |
| --- | ---: | ---: | ---: | ---: |
| GPT-4.1 manual | 156 / 22 | 332 / 67 | 235 / 37 | 329 / 65 |
| GPT-4.1 workflow | 236 / 39 | 258 / 45 | 312 / 60 | 341 / 64 |
| o4-mini manual | 192 / 30 | 439 / 101 | 307 / 69 | 451 / 109 |
| o4-mini workflow | 271 / 45 | 401 / 81 | 329 / 58 | 412 / 87 |
:::

Read across the rows:

- For GPT-4.1 without an oracle plan, switching from the manual to the workflow policy raised successes from 156 to 236, a gain of 80 trials.
- With an oracle plan and a separate user, the same switch moved GPT-4.1's successes from 332 down to 258, a loss of 74.
- On the manual policy with an oracle plan, going solo moved GPT-4.1 from 332 to 329, while o4-mini moved from 439 to 451.

[[fig:support-policy-flip]] shows the effect of the policy switch for every agent and condition.

::: figure {#fig:support-policy-flip src="case-support--policy-flip"}
**The policy format's effect changes sign across conditions.** Each bar is the change when the agent's policy switches from the written manual to the step-by-step workflow: in successful trials out of 456 (top) and in tasks passing all four trials out of 114 (bottom). For both models the workflow helps by about 80 trials in the default condition and hurts in the oracle-plan condition. The two panels disagree in sign for o4-mini solo and for GPT-4.1 solo with plan.
:::

The direction of the policy effect reverses within one agent and one task set. For both models, the workflow helps in the default condition (by 80 and 79 trials) and hurts with an oracle plan (by 74 and 38). Choosing a policy format from a single averaged score is therefore risky. The two summary numbers in each cell can even disagree with each other: for o4-mini in the solo condition, the workflow added 22 successful trials but 11 fewer tasks passed all four trials, and for GPT-4.1 solo with plan it added 12 successes and one fewer all-four task [[ev:reanalysis]]. Repeated trials of the same task, the simulator's behavior and variation in decoding all prevent a causal claim about individual turns.

Two of the conditions also deserve care for a different reason. The oracle plan supplies information that is unavailable at deployment. The solo condition changes two things at once: who holds authority over the device, and how the agent learns about the problem (directly, rather than through a customer's descriptions). In every row of the table, solo produces more successes than the default condition (for example, 235 against 156 for GPT-4.1 with the manual) [[ev:reanalysis]]. But because of the double change, that gap cannot be attributed to the user alone. A score from either condition gives a misleading estimate of what a real user-facing workflow would achieve.

### What the experiment shows and what it does not

The experiment shows three things [[ev:reanalysis]]:

- A policy format can help in one condition and hurt in another, within one agent and one task set. Do not adopt a format on the strength of a marginal average.
- The released rewards are reproducible from the released evaluators.
- A wholesale "final database equals reference" gate would change decisions in both directions: it would fail most recorded passes and pass two recorded failures. The real evaluator checks something narrower than full state equality, plus required events.

It does not show causal effects on individual turns, because task repetitions, simulator behavior and decoding variation prevent that claim. It shows no new behavior: we did not run new conversations, reproduce the original model sampling, or validate telecom service in the physical world.

## Lessons for harness builders

These are design recommendations derived from the case [[ev:design]].

**Record who observed and who performed each step.** Keep "the customer reports that data works" and "the provider observes an active line" as distinct pieces of evidence, each with a timestamp. The first is a claim by one party about the device; the second is a record from the system that holds the account. A harness that merges them into "issue resolved" has lost the ability to tell a working fix from a lucky moment.

**Keep receipts for required events.** If a provider receipt can verify a required handoff, such as a transfer to a human agent, store it. A promise in the transcript ("I'll transfer you now") cannot substitute for it. Events like this leave no mark on the final state, so the receipt is the only durable evidence that they happened. See [[g:receipt]].

**Diagnose by replay.** When a run fails, replay it from the last state both parties agreed on. Find the first point where an instruction was misunderstood, where an intended action lacked the authority to happen (the agent cannot press a button on the customer's phone), or where the resulting state failed a task [[g:predicate|predicate]]. This is exactly what the benchmark's predicted environment makes possible, and a production harness can keep enough of a log to do the same.

**Treat a solo baseline as a different product.** A worker with direct access to the human's controls is a useful diagnostic baseline. It tells you how well the agent reasons when nothing is lost in communication. But it estimates a different system from the one you will ship, because in production the customer holds the device.

**The pattern transfers.** The same reasoning applies to a design editor with a human operator working concurrently, or to a video editor waiting on a remote render. Wherever another party controls part of the world, record whose observation each piece of evidence is, and treat required events as events.

## Limits of the evidence

- Users, devices and accounts are all simulated.
- The synchronization rules give the benchmark designer an all-seeing comparison of both databases that a production supervisor does not have.
- We did not run new conversations, reproduce the original model sampling, or validate telecom service in the physical world.
- Consent, human effort, delayed synchronization, imperfect telemetry from devices and the cost of unnecessary steps all need separate measurement.

::: takeaways
- With two actors, "the final state matches the reference" is neither necessary nor sufficient for success: in the replayed archive, 106 of 156 successes differed from the gold database, and 2 failures matched it.
- The benchmark's released rewards are exactly reproducible from its released evaluators; the disagreements come from what success means, not from errors in the data.
- Some obligations are events, such as a transfer to a human. They need receipts, not state checks.
- Benchmark conditions like an oracle plan or solo control change the information and authority available, so a policy that helps in one condition can hurt in another (+80 trials by default, −74 with an oracle plan for GPT-4.1).
- Store each piece of evidence with who produced it and when, and keep the customer's report separate from the provider's record.
:::

## Check your understanding

::: exercise
Why can a run fail even when both database hashes match and every assertion passes?

---

Because the task can require an event that leaves no distinguishing trace in the final state. In the two cases found in the replay, the task (a locked SIM) required the agent to transfer the customer to a human agent. A transfer is a process obligation: it either happened during the conversation or it did not, and the provider and device databases look the same either way. The benchmark checks such obligations with its action evaluator, which searches the trajectory for the required tool call. Both runs lacked the transfer, so they failed despite matching databases and passing assertions.
:::

::: exercise
Why does the solo condition not isolate the value of the workflow policy, or the cost of having a user?

---

The solo condition changes two things at once. It moves authority over the device from the user to the agent, and it changes how the agent learns about the problem: it receives the task information directly instead of hearing it from a customer. Any difference between solo and default therefore mixes the effect of control with the effect of information. The policy comparison inside the solo condition measures the policy under those changed circumstances, which is a different product from the one deployed with a real customer. The table also shows that the policy's effect is not stable across conditions, so a result from one condition does not carry over to another.
:::

::: exercise
What three kinds of property should a live support service record for each task?

---

First, the properties that must hold at the end (for example, mobile data works on the device and the line is active). Second, the properties that must be preserved (no collateral changes to the account, plan or billing that the customer did not ask for). Third, the obligations that take the form of events (a transfer to a human, a consent, a notification), each backed by a receipt from the system that performed it. Final-state checks cover the first, a diff against the starting state covers the second, and only an event record covers the third.
:::

::: exercise
A team proposes to grade its own support agent by comparing the final database with the database produced by a reference script. Using this chapter's numbers, explain what would go wrong.

---

The gate would make errors in both directions. In τ²-bench's replayed archive, 106 of 156 successful runs ended with a database that differed from the gold run, because there are many acceptable ways to reach a correct state and the assertions accept them. The gate would reject all of those. At the same time, two failed runs matched the reference exactly, because their only fault was a missing transfer to a human, which does not change the database. The gate would accept those. The team should instead check the specific conditions the task requires, check for collateral changes, and verify required events from receipts.
:::

::: exercise
For GPT-4.1, the workflow policy added 80 successful trials in the default condition and lost 74 with an oracle plan. If you had only the average over all four conditions, what decision might you make, and why would it be unreliable?

---

The average change for GPT-4.1 across the four conditions is positive (+80, −74, +77 and +12 trials), so you might adopt the workflow everywhere. But the effect reverses sign with an oracle plan, so the average hides a condition in which the workflow clearly hurts. The averaged number also depends on which conditions happen to be in the grid, and two of them (oracle plan and solo) do not exist in deployment. The reliable approach is to compare the formats in the condition that matches your deployment, report the gains and losses separately, and look at reliability across repeated trials as well as average success.
:::

## Sources

- Barres et al., [τ²-bench](https://arxiv.org/html/2506.07982v1) (June 2025), the benchmark paper.
- Pinned [telecom environment and synchronization code](https://github.com/sierra-research/tau2-bench/blob/37199f36924c8896f5e048360691f8476cd89ba1/src/tau2/domains/telecom/environment.py#L27-L148).
- Pinned [environment comparator](https://github.com/sierra-research/tau2-bench/blob/37199f36924c8896f5e048360691f8476cd89ba1/src/tau2/evaluator/evaluator_env.py), [action matcher](https://github.com/sierra-research/tau2-bench/blob/37199f36924c8896f5e048360691f8476cd89ba1/src/tau2/evaluator/evaluator_action.py) and [termination and reward routing](https://github.com/sierra-research/tau2-bench/blob/37199f36924c8896f5e048360691f8476cd89ba1/src/tau2/evaluator/evaluator.py).
- The original [manual and workflow policy texts](https://github.com/sierra-research/tau2-bench/tree/37199f36924c8896f5e048360691f8476cd89ba1/data/tau2/domains/telecom) and the [released run files](https://github.com/sierra-research/tau2-bench/tree/37199f36924c8896f5e048360691f8476cd89ba1/data/tau2/results/final).
- [[repo:experiments/dual-control/README.md|Experiment: replaying a two-party support evaluator]], with `observed.csv` (the 16-file aggregation), `replay.json` (the evaluator replay) and `inputs.sha256`.
- [[cht:cross-domain]], which compares this case's success signals with those of the other domains.
