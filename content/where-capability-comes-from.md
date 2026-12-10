---
summary: >-
  An agent's observed capability comes from four contributors acting together: the model, the
  harness, the environment and the evaluator. Changing any one of them can change a score while
  the model weights stay fixed, and the size of a harness's effect depends on the model, the task
  mix, the budget and the grader. So "the harness accounts for X% of performance" has no
  transferable meaning. What you can measure is a paired difference under stated conditions.
  Training on harness trajectories then moves part of the harness into the model.
---

On the 50 coding tasks of one public leaderboard, OpenAI's o4-mini model at its low reasoning setting passed 54% of the tasks when it ran inside one agent design and 6% inside another. Under Claude Opus 4.1 at its high reasoning setting, the same two designs scored 54% and 46% [[ev:reanalysis]]. If someone asked how many points the first design "adds", the honest answer would be "48 points with one model and 8 with the other". The question has no single answer, because the harness's effect depends on which model is inside it.

When an agent succeeds, people naturally ask how much of the success came from the model and how much from the harness. This chapter explains why that question has no single answer. Capability as we observe it, in a benchmark score or in a deployment, comes from four contributors acting together: the model, the harness, the environment and the evaluator. Each of them changes a different part of the loop from [[cht:the-harness-loop]]. Training then blurs the line further, because a model trained on recordings of a harness can absorb some of the harness's behavior.

The chapter takes the four contributors one at a time, with an example of each. It then shows, with the leaderboard data above, that the same harness helps some models far more than others. That leads to the central argument: a "share of capability due to the harness" is not a quantity you can measure, while a paired difference under stated conditions is. The chapter ends with how training and harness engineering interact, and with a proposed experiment for telling an interface that is generally easier to use from one that a particular model has learned well.

## Four contributors to observed capability

[[tab:contributors]] lists what each contributor supplies. [[fig:contributors]] places them on the loop from [[ch:the-harness-loop]].

::: table {#tab:contributors}
**Four contributors to observed capability.** Each one changes a different part of the loop, so each can change a result on its own.

| Contributor | What it supplies |
| --- | --- |
| Model | Learned perception, prior knowledge, generalization, candidate generation and choices among the available actions |
| Harness | Which problems the model has to solve at inference time: what it sees, which actions exist, when it stops |
| Environment | Real transition semantics (what actually happens when you act), and sometimes privileged state the agent cannot see |
| Evaluator | Which properties become visible as "success" |
:::

::: figure {#fig:contributors src="where-capability-comes-from--contributors"}
**Where each contributor acts in the loop.** The harness controls three places: what the model sees, which actions exist and when the run stops. The model generates and chooses actions. The environment determines what an action actually does, and the evaluator decides which properties of the result count as success.
:::

The environment's "transition semantics" are the rules of what happens next: run this command in this repository and you get this output and this new state. "Privileged state" is information the environment holds but the agent cannot observe, such as the held-out tests a benchmark grades with.

The important consequence is that **changing any one of these four can change the system's observed capability while the model weights stay fixed.** The next three sections show this for the harness, the environment and the evaluator. The model's own contribution is the one people usually assume, and the section after them shows that it cannot be separated cleanly from the harness's.

## The harness changes which problem the model solves

Consider the instruction "move the caption obscured by the large image", given to an agent working in a design editor. [[fig:caption-edit]] shows two ways the same request can play out.

::: figure {#fig:caption-edit src="where-capability-comes-from--caption-edit"}
**The same request with and without a stable shape ID.** Without IDs, the model has to search the canvas, guess which shape is the caption and estimate coordinates, and each guess can be wrong. With a stable ID for each shape, the same request becomes one direct edit on a named object.
:::

- **Without stable IDs**, the model must search the canvas, guess which shape is the caption, and estimate coordinates. That is a sequence of search and guessing steps, and an error at any of them moves the wrong thing or moves it to the wrong place.
- **With a stable shape ID**, the same request becomes one direct edit on a named object.

The model is the same in both cases. The problem it faces is different. The harness has not made the model smarter; it has made the task easier. This is often how a harness improves results: it changes which problem the model has to solve.

The change also creates new ways to fail. In tldraw's agent starter kit, which [[cht:case-design]] examines, an [[g:adapter|adapter]] between the model and the editor converts the model's coordinates into the editor's coordinates and normalizes shape IDs [[ev:source]]. That conversion is a single shared component, so a bug in it would not produce scattered errors. A bug in a global coordinate transform can make *every* coordinate wrong in the same direction [[ev:deduction]]. A harness that removes a class of model errors can add a class of harness errors, and those are often systematic rather than random.

### The best-known measurement: SWE-agent's interface

The clearest measured example comes from the SWE-agent paper (Yang et al., 2024) [[ev:measured]]. As [[ch:what-is-a-harness]] described, SWE-agent gives the model purpose-built commands for searching, viewing and editing files. Its authors ran GPT-4 Turbo on the same 300 SWE-bench Lite problems twice: once as an agent with only a shell, and once with the full SWE-agent interface. [[fig:swe-agent-bundle]] shows the result.

::: figure {#fig:swe-agent-bundle src="where-capability-comes-from--swe-agent-bundle"}
**The same model, two interfaces.** With GPT-4 Turbo on 300 SWE-bench Lite problems, the shell-only agent resolved 33 (11%) and the full SWE-agent interface resolved 54 (18%), at a slightly higher reported mean cost per problem ($1.67 against $1.46). The comparison measures the whole interface bundle, not any single command.
:::

The model did not change, and the share of problems resolved rose from 11% to 18%. But be careful about what this comparison can tell you. The full interface bundled new commands *and* changed what their output showed the model. So the comparison shows an effect of the bundle under that setup, not of any single component. It cannot tell you whether the search command or the file viewer mattered more. The paper's ablations, which change one component at a time, are better guides to individual design choices. For example, with the same model, a file viewer that showed 100 lines at a time resolved 18.0% of the problems, while showing 30 lines resolved 14.3% and showing the entire file resolved 12.7% [[ev:measured]]. [[cht:actions-and-tools]] covers these ablations and what they suggest about designing observations.

## The environment changes what the model can find out

Some of the work of a harness can move into the environment itself. OpenAI's February 2026 account of its own engineering practice describes making its application bootable per Git worktree, so that each separate checkout of the repository could run its own copy of the app, and exposing the app's user interface and observability data to Codex, its coding agent [[ev:builder]]. Observability data here means the signals a running system emits about itself, such as logs and metrics.

This changes what evidence the model can collect after an edit. An agent that can only read code and run unit tests has to reason about how the app will behave. An agent that can start the app in its own checkout and look at the result can observe how it behaves. The model is the same, but the environment now answers questions it could not answer before.

The team also reports its throughput. That is an internal outcome, and it is confounded: the repository was new rather than an existing codebase, and the team's practices and workload also shaped the result. None of these can be separated from the environment change in the account. The lesson that transfers is narrower, and you can test it in your own organization: compare the agent's ability to *reproduce and localize a defect* before and after a clean, observable environment becomes available [[ev:design]].

## The evaluator changes what counts as success

The evaluator decides which properties of a result are visible as success. In the Matplotlib story from [[ch:what-is-a-harness]], the same patch was a failure to the generated [[g:reproduction-test|reproduction test]] and a success to the benchmark's grader. Neither the model nor the harness changed; only the observer did. [[ch:the-harness-loop]] explained why: the generated test inspected the figure's list of axes, and the benchmark's test inspected the rendered image.

So a score is always a score under a particular evaluator. When two reports disagree about how capable a system is, check whether they used the same evaluator before concluding that the systems differ.

## The same harness helps some models more than others

Princeton's HAL leaderboard makes it possible to compare two harness designs on identical tasks across many models. HAL is an evaluation harness and public leaderboard. One of its leaderboards uses SWE-bench Verified Mini, a 50-task coding benchmark made of 25 Django issues and 25 Sphinx issues, and it runs several agent designs, which it calls [[g:scaffold|scaffolds]]. Two of them are SWE-Agent and HAL's own general-purpose agent, HAL Generalist. This study captured every model label that the leaderboard ran under both, which gives 15 matched pairs on the same 50 tasks [[ev:reanalysis]]. A model label is a model plus, for some models, a reasoning-effort setting such as Low or High.

[[fig:hal-scores]] shows both scores for every label. The gap between the two scaffolds varies a lot by model.

::: figure {#fig:hal-scores src="where-capability-comes-from--hal-scores"}
**The same two scaffolds, 15 model labels.** Each row shows one model label's suite score under HAL Generalist and under SWE-Agent on the same 50 tasks (the 15 labels cover 11 distinct models at different reasoning settings). The number at the right is the gap in percentage points. The gap ranges from +48 to -6, so "how much SWE-Agent adds" depends on the model. The Claude Opus 4.1 row without a reasoning setting shows the mean of two SWE-Agent runs.
:::

Per-task results show the same thing more directly. [[tab:one-scaffold-only]] counts, for two model labels, the tasks that passed under only one of the two scaffolds.

::: table {#tab:one-scaffold-only}
**Tasks that passed under only one scaffold.** Same 50 tasks, one published run per scaffold. Under o4-mini Low the two scaffolds differ on 26 tasks; under Claude Opus 4.1 High, on 6.

| Model and effort | Passed only with SWE-Agent | Passed only with HAL Generalist |
| --- | ---: | ---: |
| o4-mini Low | 25 | 1 |
| Claude Opus 4.1 High | 5 | 1 |
:::

The gap between the same two scaffolds is not a property of the scaffolds alone. It is a property of the pairing of scaffold and model. Statisticians call this an *interaction*: the effect of one factor (the scaffold) depends on the level of another (the model).

Three more observations from the same data, which [[cht:evaluating-harnesses]] develops in full:

- Score and cost do not move together. Under o3 Medium, SWE-Agent scored 46 points higher at a lower displayed suite cost ($483.43 against $585.71). Under o4-mini Low, it scored 48 points higher at a higher one ($259.20 against $87.03).
- The one reversal, DeepSeek R1, is the 0-out-of-50 run from [[ch:the-harness-loop]]. Its trace shows the model never returned a structured tool call, so that gap measures a broken action path rather than repair skill.
- Repeated runs of one configuration also disagree. The Claude Opus 4.1 label without a reasoning setting has two SWE-Agent runs, and they disagreed on 11 of the 50 tasks. So small single-run differences between two scaffolds need caution.

The data has limits that matter here. The subset contains only Django and Sphinx tasks, so it supports an *interaction study*, not a general rule about which scaffold is better. And because the two scaffolds differ in many ways at once, it cannot say how much of a gap comes from a particular editing tool.

## Why "X% of capability comes from the harness" is ill-defined

It is tempting to want one number: "the harness accounts for 30% of performance." That number does not exist in any transferable form. To see why, write the outcome of one run as a function of everything it depends on:

```text
Y(h, m, t, r, b) = outcome under harness h, model configuration m, task t,
                   repetition r and budget b
```

The repetition `r` is there because the same configuration on the same task can succeed on one try and fail on the next, as the two Opus 4.1 runs above showed. The budget `b` is whatever limits the run, such as a cap on steps, tokens or money.

A useful comparison of a candidate harness with a baseline is then the weighted mean, across tasks, of each task's average difference: for each task, average `Y(candidate)` over repetitions, subtract the average `Y(baseline)`, and then combine the per-task differences using declared task weights. This is a [[g:paired-comparison]], because both harnesses run on the same tasks. Three things make the resulting number depend on context [[ev:deduction]]:

1. **Task weights.** You must declare them in advance. A deployment with 80% routine edits and 20% long migrations can reach a different decision from a suite that weights task families equally, because the two weightings average the same per-task differences in different proportions.
2. **The model.** Running the same contrast under a second model can give a different answer. The difference between the two estimates measures the interaction between harness and model. The HAL data shows how large it can be: +48 points under one model, +8 under another.
3. **Budget and evaluator.** A different budget and a different grader change `Y` itself. A tighter step limit can cut off runs that would have succeeded. A different grader can turn a pass into a fail, as the Matplotlib patch showed.

::: example How task weights can flip a decision
The numbers here are made up to show the arithmetic. Suppose a candidate harness, compared with the baseline, raises the pass rate on routine edits by 5 points and lowers it on long migrations by 10 points. With the two families weighted equally, the contrast is 0.5 × 5 + 0.5 × (−10) = −2.5 points, and the candidate looks worse. With 80% routine edits and 20% migrations, it is 0.8 × 5 + 0.2 × (−10) = +2 points, and the candidate looks better. The per-task results are identical. Only the declared weights changed.
:::

So a "fraction of capability due to the harness" only means something relative to a task distribution and a counterfactual baseline (the specific alternative harness you compared against). A distribution-free share of intelligence attributable to the harness has no operational meaning: there is no procedure that would measure it, because every procedure has to choose the tasks, the baseline, the model, the budget and the grader. What you *can* measure is a paired difference for a stated model, task population and budget. [[cht:evaluating-harnesses]] sets out how to run that comparison.

## When training and harness engineering meet

So far the model has been fixed. But the tool interface is also a training distribution. When a model is fine-tuned on [[g:trajectory|trajectories]] (recorded sequences of observations and actions) collected inside a harness, the harness's observation format, action schema, error messages and stopping rules become part of what the model learns. Fine-tuning can therefore move apparent "harness skill" into the model. After training, some of what looked like the harness's contribution is now in the weights, and the split between the two shifts again.

### SWE-Gym: more successful trajectories made the agent worse

SWE-Gym shows that this can go either way (December 2024, revised June 2025, §§4.2–4.3) [[ev:measured]]. Its authors trained a 32-billion-parameter agent based on Qwen that acts through OpenHands, an open-source agent harness:

- Trained on 491 successful trajectories from a teacher model, it resolved 15.3% of SWE-bench Lite.
- Adding 868 successful trajectories sampled from the fine-tuned agent itself lowered that to 8.7% in the reported Lite experiment.

Both sets of training data contained only successful runs, yet adding the second set made the agent worse. A successful rollout can still contain wasted actions, or strategies that happened to work on one task but do not transfer to others, and training on it teaches those too. Those are possible explanations, not findings: the study shows a reversal under that recipe and does not identify a single cause. The paper also reports a separate setup built on MoatlessTools, another agent harness, but that setup uses a different training configuration, so it is not a second test of the same recipe.

### Systems that train on the loop itself

Other systems train the model on the harness loop directly:

- **VFLM**, the text-layout model from [[ch:the-harness-loop]], was trained by its authors on iterative render trajectories: recordings of the model drafting a layout, viewing a render of the draft and revising. [[cht:case-design]] covers it.
- **MVAgent**, a multi-shot video system, uses candidate renders to give feedback during training, but its authors describe it choosing a single output per shot at inference. [[cht:case-video]] covers it.

Training a model to carry out a procedure internally, instead of having the harness run it step by step, can reduce inference cost. But some things stay outside the model no matter how it is trained [[ev:deduction]]. An authorization check, a provider's receipt for a completed action, and a decoded artifact (the actual file or video, as opposed to the model's belief about it) are external facts. A model can learn to predict them. It cannot replace them.

### A proposed way to measure the difference

Suppose you fine-tune a model on your harness's trajectories and then change the tool schema. Did the new schema help or hurt? A single before-and-after comparison cannot answer cleanly, because the trained model learned the old schema. The study proposes the following design [[ev:proposed]]. It is a design recommendation, not an executed experiment.

1. Evaluate a **frozen model across harnesses** to assess a deployment change.
2. Then **cross base and harness-trained models** with the original and revised tool schema, on held-out task families (groups of related tasks that were kept out of training; see [[g:holdout]]).
3. If two models were trained on different schemas, include both training directions.
4. Count tool-format failures, valid edits, recovery behavior and actual task acceptance.
5. Measure the amortized cost of producing and filtering training trajectories separately.

[[fig:crossed-design]] shows the crossed part of the design.

::: figure {#fig:crossed-design src="where-capability-comes-from--crossed-design"}
**The proposed crossed design.** Two models (a base model and one fine-tuned on the original schema's trajectories) each run with two tool schemas. Comparison 1 shows what the revision does for a model that learned neither schema; comparison 2 shows what it does for the model that learned the original. Reading the two together separates a better interface from a well-learned one.
:::

The value of the design is in reading comparisons 1 and 2 together. If the revised schema helps the base model, it is likely an interface that is more usable for many models. If the trained model does much better on the original schema than on the revision while the base model does not, the original's advantage was something that one model had learned especially well. Both may justify deploying it. They imply different migration costs when the tool or the model changes: a generally better interface keeps its advantage with a new model, while a learned one may have to be learned again.

::: takeaways
- Observed capability comes from the model, the harness, the environment and the evaluator together. Changing any one of them can change results while the model weights stay fixed.
- A harness often works by changing the problem the model must solve, for example a stable object ID instead of coordinate guessing. It can also add new, systematic failure modes of its own.
- SWE-agent's interface bundle raised resolution from 11% to 18% for GPT-4 Turbo on the same 300 problems. That measures the bundle, not any single tool.
- Harness effects interact with the model. On the same 50 tasks, 25 passed only with SWE-Agent and 1 only with HAL Generalist under o4-mini Low; under Claude Opus 4.1 High those counts were 5 and 1.
- "Percent of capability from the harness" is ill-defined without a task distribution, a baseline, a model, a budget and a grader. Measure paired differences under stated conditions instead.
- Training on harness trajectories moves behavior into the model, and can help or hurt (SWE-Gym: 15.3% with teacher trajectories, 8.7% after adding self-sampled ones). External facts such as authorization and receipts stay external.
:::

## Check your understanding

::: exercise
A vendor says its harness "adds 20 points" to any model. What three things would you need to know before believing the number applies to your workload?

---

First, the task distribution and its weights. The 20 points is a weighted average of per-task differences on some task set; if your mix of tasks differs (say, mostly routine edits instead of an equal mix of families), the same per-task differences can average to a different number, even with the opposite sign.

Second, the model. The HAL data shows the same pair of scaffolds differing by 48 points under one model and 8 under another, and in one case reversing. You need the contrast measured under the model you will actually use, not "any model".

Third, the budget and the evaluator, and the baseline. The number is a difference against a specific alternative harness, at a specific budget, under a specific grader. A different step or cost limit, or a grader that checks different properties, changes the outcome itself. Ask what the baseline was, what the budget was and how success was judged, and whether repeated runs were used, since single runs of the same configuration can disagree on many tasks.
:::

::: exercise
Why does the SWE-agent comparison not tell you whether the search tool or the file viewer mattered more?

---

Because the comparison changed many things at once. The full interface added new commands (search, view and edit) *and* changed what their output showed the model, and the shell-only agent had none of them. The 11% to 18% difference is the effect of the whole bundle under that setup. To attribute the effect to one component, you need an ablation that changes that component alone while keeping the rest fixed. The paper's ablations do this, for example by varying how many lines the file viewer shows, and they are the better guide to individual choices.
:::

::: exercise
You fine-tune a model on your harness's trajectories, then change the tool schema. What would the proposed crossed design tell you that a single before-and-after comparison would not?

---

A single before-and-after comparison runs the fine-tuned model on the old schema and then on the new one. If the score drops, you cannot tell whether the new schema is worse in general or whether the model simply learned the old schema during training and has not learned the new one.

The crossed design adds a base model that was trained on neither schema, and runs both models on both schemas, on held-out task families. If the new schema helps the base model but hurts the fine-tuned one, the new schema is the more usable interface and the fine-tuned model's advantage was learned. If it hurts both, the new schema is worse. Counting tool-format failures, valid edits and recovery as well as acceptance shows *where* the difference comes from, and measuring the cost of producing training trajectories separately tells you what it would cost to retrain for the new schema.
:::

::: exercise
Two teams report the pass rate of the same agent on the same coding tasks. One reports 40%, the other 55%. Both used the same model and harness. Using the four contributors, what would you check first?

---

With the model and harness fixed, look at the other two contributors. First the evaluator: did both teams grade with the same tests and the same acceptance rule? The Matplotlib patch failed one test and passed another, so a different evaluator alone can move a score. Then the environment: were the repositories, dependencies and services the same, and could the agent observe the same things (for example, run the app or only the tests)?

Then check the conditions in `Y(h, m, t, r, b)` that are easy to overlook: the budget (step, token or cost limits) and the number of repetitions. Repeated runs of one configuration on HAL disagreed on 11 of 50 tasks, so a single run from each team may differ without any real difference between their setups.
:::

## Sources

- Yang et al., [SWE-agent paper](https://arxiv.org/html/2405.15793v3) (May 2024, revised November 2024), Tables 2–3 and §5.1: the shell-only and full-interface comparison and the interface ablations.
- OpenAI, [Harness engineering](https://openai.com/index/harness-engineering/) (February 11, 2026): the builder report on per-worktree app instances and observability for Codex.
- Kapoor et al., [HAL](https://arxiv.org/html/2510.11977v1) (October 2025): the evaluation harness and leaderboard.
- Pan et al., [SWE-Gym](https://arxiv.org/html/2412.21139v2) (December 2024, revised June 2025), §§4.2–4.3: the teacher and self-sampled trajectory results.
- [[repo:experiments/evaluation/README.md|Experiment: HAL scaffold comparison and trace audit]], with the captured leaderboard table [[repo:experiments/evaluation/hal_swe_snapshot.csv|hal_swe_snapshot.csv]].
- [[cht:case-design]] for tldraw's agent starter kit and VFLM, and [[cht:case-video]] for MVAgent.
