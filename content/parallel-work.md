---
summary: >-
  Running several agents at once pays off when the workers bring back different evidence and
  change different things, and it fails when they share a blind spot or a mutable dependency.
  This chapter walks through the main evidence (Anthropic's compiler project, the Kim et al.
  scaling study, Anthropic's research system), shows how real systems keep parallel work safe,
  and ends with a checklist to fill in before you delegate.
---

Running several agents at once is a popular way to make a harness "bigger". Split the task, give each part to a worker, collect the results. It is easy to set up, and on some tasks it clearly helps. On others it makes things worse: the workers duplicate each other's effort, overwrite each other's changes, or agree with each other about something none of them could actually check.

This chapter argues that parallelism is mainly an *information* and *ownership* problem, not a head-count problem. It pays off when workers bring back different evidence and touch different things. It fails when they share a blind spot or a mutable dependency. The chapter first defines two terms and works through a small example, then reviews the three main pieces of evidence in this study: Anthropic's compiler project, a controlled scaling study by Kim and colleagues, and Anthropic's research system. It then looks at how several real systems make parallel work safe, and how each one still leaves a gap. It ends with a checklist to fill in before you delegate, a symptom you can test for, and an open question.

The chapter assumes you know what a [[g:control-topology]] is from [[cht:design-method]]. Several workers are only one way to add search or critique to a harness; a single loop can also branch candidates, and an evaluation cascade ([[ch:verification]]) can add critique without adding workers.

## Two terms

- **Topology**: how control is arranged. One model-directed loop, a fixed pipeline, a parent that delegates to child workers, a population search, and so on.
- **[[g:write-set|Write set]] and [[g:read-set|read set]]**: the objects a worker may change, and the objects whose state its decisions depend on.

These two sets are what decide whether two pieces of work can run at the same time. If the write sets of two workers overlap, they can overwrite each other. If one worker's write set overlaps another worker's read set, the second worker may be deciding on the basis of something that is about to change. Only when neither overlap exists is the work independent.

## A small example first

Two workers edit a short film. One owns the opening shot; the other owns the ending. Each has its own workspace, so their file writes never collide.

Both shots, however, depend on one mutable character reference: the sheet that says what the main character looks like. If worker A updates the character's costume while fixing the opening, worker B's ending is now inconsistent, even though no file conflict occurred. Neither worker did anything wrong by its own lights, and a merge tool would report a clean merge.

::: figure {#fig:shared-dependency src="parallel-work--shared-dependency" wide}
**Separate workspaces prevent write collisions, not semantic conflicts.** Two workers edit different shots in separate workspaces, so their write sets do not overlap. Both read the same character reference. When worker A changes the costume, worker B's ending no longer matches, and no file-level check reports a conflict.
:::

Separate workspaces control **write collisions**. They do not control **semantic dependency**, where one worker's change invalidates the basis of another worker's decision. In the language of the two terms above, the workspaces kept the write sets apart, but A's write set (which grew to include the character reference) overlapped B's read set. That distinction runs through the rest of this chapter.

## Evidence 1: the compiler project

Anthropic had multiple agents build a C compiler and reported how the work went [[ev:builder]]. The run hit an instructive plateau, in three phases.

1. **Independent failing tests, independent work.** While the agents worked on separate failing tests, their work did not overlap. Each failing test was its own piece of evidence, pointing at its own part of the compiler.
2. **One shared failure, convergence.** Once the remaining problem was a kernel that failed to build, all the agents faced the same failure. They converged on the same blocking bug and overwrote each other's changes. More workers did not mean more progress, because they all had the same single piece of evidence.
3. **A new oracle, a new decomposition.** The author then used GCC, an existing, trusted C compiler, to compile most files, and the candidate compiler for subsets. That gave each worker localized evidence to investigate. Some failures still required pairs of files.

::: figure {#fig:compiler-phases src="parallel-work--compiler-phases" wide}
**How a diagnostic oracle changed the decomposition in Anthropic's compiler project.** With many failing tests, each worker had its own evidence. With one failing kernel build, every worker saw the same failure and they collided on the same bug. Compiling most files with GCC and only a subset with the candidate compiler gave each worker a localized failure again.
:::

The reasoning behind the third phase is a standard debugging technique [[ev:deduction]]. If a build that uses the trusted compiler for everything except one subset of files fails, the fault most likely lies in how the candidate compiled that subset. Different workers can be given different subsets, so each gets its own evidence again. The failures that "still required pairs of files" are most likely the ones this partition cannot separate: two files that each compile correctly in isolation but break when both come from the candidate compiler.

The important architectural intervention was therefore the [[g:diagnostic-oracle]], an external reference that localizes failures, and it worked by changing how the problem decomposed. Adding agents did not create independent evidence; the oracle did.

*Limit:* this is a builder's stress test. It has no matched comparison of alternative schedulers, so it cannot tell you how much of the progress came from the oracle and how much from anything else that changed during the run.

## Evidence 2: the Kim et al. scaling study

Kim and colleagues ran a controlled study of multi-agent topologies [[ev:measured]]. Across the tested topologies:

- teams **improved** on Finance Agent, and
- teams **degraded** on PlanCraft.

The study has been revised. Its April 2026 revision (v3) covers six benchmark families, with 20-instance samples per configuration on its two added coding and terminal suites, and it balances the maximum number of iterations across team configurations, so a team does not win simply by being allowed more steps.

The direction of the effect reversed with the task family. The same team structures that helped on one kind of task hurt on another.

*Limit:* the study shows a reversal by task family. It does not prove that a rule derived on those tasks will select the best architecture for a new product. A result that holds for a held-out configuration within a benchmark suite and a result that holds for a fresh production task family are different claims.

## Evidence 3: Anthropic's research system

Anthropic's account of its multi-agent research system describes questions that could be searched independently. Those questions benefited from parallel context windows, at considerable token cost [[ev:builder]]. A parallel context window is a separate worker with its own context window, so the material one worker reads does not crowd the others' context.

Read this together with the Kim et al. study. Whether parallel workers help depends on the task. Research questions that split into independent searches are the kind of work where each worker brings back different evidence, which is exactly the condition the compiler project found.

## What the three cases have in common

::: table {#tab:three-cases}
**When parallel work helped and when it did not.**

| Case | When parallelism helped | When it didn't |
| --- | --- | --- |
| Compiler project [[ev:builder]] | Workers had separate failing tests, or a differential oracle localized each failure | All workers faced the same blocking bug |
| Kim et al. [[ev:measured]] | Finance Agent | PlanCraft |
| Research system [[ev:builder]] | Independently searchable questions | (Cost: considerable tokens) |
:::

Parallel workers add value when they bring back *different* evidence. Consensus between two agents reading the same proxy adds little evidence about what that proxy cannot see. A **proxy** here is any cheaper stand-in for the real acceptance check, such as a thumbnail instead of a full render, or a unit test instead of the integrated build.

Here is why agreement among workers is weak. Suppose three workers each look at the same thumbnail of a video and all report "the logo is present throughout". Their agreement tells you the logo is present in the thumbnail. It tells you nothing about a six-frame gap the thumbnail does not show, because none of them looked anywhere else. [[ch:verification]] makes the same point about critics: another critic with the same observation has the same missing information. Three votes from one observation are one observation.

## Where parallelism is natural, and where it hides a dependency

Several real systems run work in parallel safely. Each does it by making the unit of parallel work follow the read and write sets, and each still leaves a specific gap that a harness builder has to cover.

### STORM: independent sections, then an assembly pass

STORM writes Wikipedia-style articles. After researching a topic, it outlines the article and can draft its sections concurrently. Each section has local reference positions: within a section, "[1]" means that section's first source. An assembly pass then unifies citations across sections and saves the mapping from URLs to reference numbers [[ev:source]].

The assembly pass exists because sections are independent in their text but not in their references. If section A's first source is section B's fourth, naively concatenating both sections yields a fluent article with incorrect references.

::: table {#tab:storm-refs}
**Why STORM needs an assembly pass.** An illustrative case: two sections drafted independently cite the same source under different local numbers.

| | Section A as drafted | Section B as drafted | After naive concatenation | After assembly |
| --- | --- | --- | --- | --- |
| Source X | [1] | [4] | Both "[1]" and "[4]" appear, pointing at different entries in a merged list | One global number for X, used in both sections |
| What a reader sees | Correct | Correct | Fluent text, wrong references | Correct references |
:::

The assembly pass fixes identity: one source, one number. It does not fix a second problem. Independently drafted sections can repeat the same unsupported statement from one source. Counting those repetitions as corroboration would give that source several votes. Several sections citing one source are one observation, however many times it appears in the article. [[cht:case-research]] covers STORM in more detail.

### PaperQA: several tool calls do not imply independence

PaperQA2 is a research agent for scientific literature. One model action can contain several tool calls, and the environment runs them in order against shared session state [[ev:source]]. The order matters: two evidence queries each set a different temporary question, and if they overlapped, retrieved contexts or a question could attach to the wrong branch. Ordered execution gives them a defined visibility order.

So in PaperQA's step it would be dangerous to infer independence from the mere presence of several tool requests in one action. The deciding evidence is which objects the calls read and write. Parallelizing retrieval into isolated result sets, merged by query and document version, is a possible design, but it would need its own merge and deduplication contract [[ev:proposed]].

### Codex: locks by declaration

The Codex runtime can execute several tool calls from one model response concurrently. It takes a shared lock for tools advertised as parallel-safe and an exclusive lock for the others, and it tracks the results in request order, so the model sees results in the order it asked for them even though execution overlapped [[ev:source]].

This shows that ordered observations can coexist with concurrent execution. But the safety comes from the declarations. If a tool is marked parallel-safe and actually writes to a shared file, the lock will not stop two calls from colliding. And no lock inside Codex covers an outside writer, such as a developer editing the same repository. Correctness still depends on the tools' declarations and on external writers. [[cht:case-coding]] covers the Codex turn loop.

### LangGraph: a stable snapshot per step

LangGraph's runtime works in supersteps. In each step it selects the active nodes and runs them; all nodes in a step see the same starting channel values. Their results become visible together at the step boundary, and a **reducer** controls how several values for one channel combine [[ev:source]].

This gives the graph a stable state to advance from, and it handles the case where two nodes write the same channel: the reducer decides, instead of whichever finished last. But the snapshot covers only the graph's own channels. Files and services reachable from a node can still change while other nodes run. Two nodes that both call the same external service, or read and write the same file, are not protected by the superstep. [[cht:case-execution]] covers LangGraph's checkpoints.

### Symphony: one owner per claim

OpenAI's Symphony is an outer scheduler that assigns coding agents to issues in a tracker. It uses a single serialized [[g:orchestrator]] to own claims on issues, along with running workers and retry timers [[ev:spec]]. One component decides which worker owns which issue.

That single authority is a deployment assumption. Two independently operating schedulers pointed at the same queue would each believe they own their claims, and nothing would stop them from starting duplicate workers. They would need an ownership protocol, such as leases or a shared claims table with conditional writes.

::: table {#tab:parallel-mechanisms}
**How five systems keep parallel work safe, and what they leave open.**

| System | Unit of parallel work | What keeps it safe | What it does not cover |
| --- | --- | --- | --- |
| STORM | An independently referenced section | An assembly pass that unifies citations | The same source repeated across sections, counted as several votes |
| PaperQA2 | None within a step: calls run in order | Ordered execution against shared session state | Any speedup from concurrent retrieval |
| Codex | Tool calls from one response | Shared or exclusive locks by declared parallel safety; results in request order | Wrong declarations; writers outside Codex |
| LangGraph | Nodes in one superstep | One starting snapshot; updates applied together through reducers | Files and services the nodes reach |
| Symphony | One issue per worker | A single serialized orchestrator that owns claims | A second scheduler on the same queue |
:::

## Parallelism inside one interactive loop

Parallel work does not require a multi-agent framework. A single interactive editor may branch three candidates in private, ask the user for a preference, then commit one through a serialized authority. Here the parallel part (generating alternatives) is cheap and private, and the shared part (the committed document) has one owner.

::: figure {#fig:branch-commit src="parallel-work--branch-commit" wide}
**Branch privately, commit serially.** Workers or candidates run in parallel on private branches, each with a declared write set, and each returns evidence, a proposed change and the read set it depended on. One owner adjudicates and commits changes one at a time against the current state, re-checking any change whose read set moved. A final integrated check runs on the merged result.
:::

The same shape scales up to several workers [[ev:design]]. Each worker gets a private branch and a declared write set. Each returns not just a proposed change but the evidence behind it and the read set it depended on: which version of the character reference, which revision of the file. One owner commits changes serially against the current world. Before committing a change, the owner checks whether anything in its read set has changed since the worker started; if so, the change has to be re-checked or redone rather than applied blindly. This is how the film example above would be caught: B's read set includes the character reference, A's commit changed it, so B's ending is flagged before it lands.

This pattern also keeps authority simple. The workers propose; only the owner commits. Workers should not each inherit the parent's full credentials, and in this design they do not need them ([[cht:authority-and-safety]]).

## Checklist before delegating

Before you split work across workers, write down six things [[ev:design]]:

1. **Distinct input.** What does each worker see that the others don't? If the answer is "nothing", the workers are extra samples from the same observation.
2. **Evidence returned.** What can each worker bring back that the parent could not get alone? A diagnosis localized to one subset, a search result from one source, a rendered take.
3. **Permitted write set.** Which objects may each worker change? Enforce it, for example with separate workspaces and scoped credentials, rather than only stating it in the prompt.
4. **Adjudication.** How will the parent decide when two workers disagree? A rule written in advance ("the differential build wins over a worker's diagnosis") beats asking a model to pick after the fact.
5. **Merge cost.** What does it cost to merge and retest against the *current* world, not the world each worker started from? This cost grows with the number of workers and with how long they run.
6. **Shared dependencies.** Which mutable objects (a character reference, a shared design token, a common configuration file) do several workers read? Either freeze them for the duration, give them one owner whose changes trigger re-checks, or do the dependent work serially.

If workers diagnose independently, preserve their contrary observations and sampled artifacts *before* using summaries to coordinate. Summaries tend to erase the disagreement that would tell you something. Suppose two of three workers say a test fails because of a parser bug and the third says the test fixture is stale. A coordinator that summarizes this as "workers agree: parser bug" has thrown away the one observation that might point at the real cause. Keep the third worker's evidence (its logs and the artifact it inspected) where the parent and later readers can reach it.

## A symptom you can test

One failure pattern is common enough to check for directly.

::: table {#tab:symptom}
**A symptom of parallel work without independent evidence.**

| Symptom | First test | Change worth trying |
| --- | --- | --- |
| Multiple workers repeat the same diagnosis | Compare read sets, proposed fixes and shared failing tests | Supply a differential oracle or disjoint diagnostic partitions before adding more workers |
:::

If the workers' read sets are the same and they all point at the same failing test, they are the compiler project's second phase: one piece of evidence observed several times. The fix is not more workers but a way to give each worker different evidence, as GCC did.

Partitioning has a limit. Some cross-partition failures emerge only after integration, such as the compiler failures that required pairs of files. So a clean partition does not remove the need for a final integrated check on the merged result.

## An open question: more agents or a better oracle?

Three interventions are easy to mix up. The compiler project improved parallelism by changing its diagnostic oracle. The scaling study found reversals by task family. And in Anthropic's experiments with long-running application development, model upgrades changed the value of the harness's sprint boundaries: the builders describe dropping explicit context resets for a different model and later simplifying the sprint boundaries [[ev:builder]]. An experiment that simply compares "more agents" with "one agent" can confound all three: a gain might come from the extra agents, from a better oracle introduced along with them, or from a model that no longer needs the old structure.

This study proposes a test [[ev:proposed]] (see [[ch:open-questions]]):

1. Cross three factors: model snapshot, diagnostic access, and one worker versus decomposed work.
2. Give the single worker an equal total budget, and parallel alternative candidates where the task permits, so the team does not win just by drawing more samples.
3. Count the costs of integration, verification and context transfer.
4. Record the first independent evidence, overlapping edits, merged regressions and critical-path latency.
5. Include a task with a shared mutable dependency.

How to read the result:

- If most of the gain appears with the better diagnostic even for one worker, the engineering effort belongs in localization and environment access.
- If distinct workers then add a further gain, check whether it came from disjoint evidence or simply from extra samples.

::: takeaways
- Parallel work is an information and ownership problem, not a head-count problem. It pays when workers bring back different evidence and change different things.
- In the compiler project, the key change was a diagnostic oracle (GCC for most files, the candidate for subsets) that gave each worker localized evidence again.
- Kim et al. measured team gains on Finance Agent and losses on PlanCraft. Expect reversals by task family.
- Separate workspaces prevent write collisions, not semantic conflicts over a shared dependency. Compare each worker's read set with the others' write sets.
- Agreement between workers that read the same proxy is weak evidence, and several sections citing one source are one observation. Value comes from disjoint observations.
- Branch privately and commit serially through one owner, re-checking any change whose read set moved, then run a final integrated check.
- Specify input, returned evidence, write set, adjudication, merge cost and shared dependencies before delegating.
:::

## Check your understanding

::: exercise
Three workers all report the same root cause for a failing build. Why might this be weak evidence? What would make it stronger?
---
If the three workers read the same failing build output, they had one observation between them, and their agreement adds little beyond what that output shows. They may simply share a blind spot, as the compiler agents did when they all converged on the kernel failure. The evidence becomes stronger when it comes from different observations: for example, a differential build that compiles only the suspected files with the candidate compiler and reproduces the failure, a minimized failing input, or a fix that makes the failure disappear while the rest of the build still passes. Compare the workers' read sets first; if they are identical, treat the three reports as one.
:::

::: exercise
Give an example from your own work of two tasks with disjoint write sets but a shared read dependency.
---
Answers vary. One example: two engineers change different services, each in its own repository, but both read the same shared configuration value (a timeout or a feature flag). One of them changes the value as part of their work. The other's change was designed and tested against the old value. No merge conflict appears, but the second change may now be wrong. The film example in this chapter has the same shape: different shots, one shared character reference.
:::

::: exercise
A team-of-agents configuration beats a single agent on your benchmark. What comparison would tell you whether the gain came from better evidence or just more samples?
---
Give the single agent an equal total budget and let it generate parallel alternative candidates where the task permits, so it gets as many samples as the team. Keep the model snapshot and the diagnostic access the same in both arms, or vary them as separate factors. If the single agent with equal samples closes the gap, the team's gain came from extra samples. If the team still wins, check whether its workers actually observed different things (disjoint inputs or partitions); only then can you attribute the gain to independent evidence.
:::

::: exercise
Two workers draft sections of a report in parallel, and both cite the same blog post for the claim that a library is "the fastest available". The assembled report lists two supporting citations. What is wrong, and what should the assembly step do?
---
The claim has one source, not two. The two sections repeated the same statement from the same post, and counting them separately gives that post two votes. The assembly step should do two things: unify the citation so the post has one reference number (the identity problem STORM's assembly pass solves), and record that the claim rests on a single source, so it is not presented as corroborated. Whether the post supports the claim at all is a separate check.
:::

## Sources

- Anthropic, [compiler project](https://www.anthropic.com/research/building-c-compiler) (5 February 2026), a builder report.
- Kim et al., [scaling study of agent systems](https://arxiv.org/html/2512.08296v3), v3 (April 2026), §§4–5.
- Anthropic, [multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) (June 2025), a builder report.
- Shao et al., [STORM](https://aclanthology.org/2024.naacl-long.347/) (NAACL 2024); the study inspected its section drafting and assembly code.
- PaperQA v5.3.4, [pinned environment step](https://github.com/Future-House/paper-qa/blob/f59b3ab6f6f3ce371b30d6d3d18f15a1d53c131c/paperqa/agents/env.py#L160-L185), for ordered tool execution.
- Codex, [dispatch locking](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/tools/parallel.rs#L48-L104) at a pinned revision.
- LangGraph, [Pregel execution phases](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/langgraph/langgraph/pregel/main.py#L323-L374) at a pinned revision.
- OpenAI Symphony, [recovery rules](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/SPEC.md#74-idempotency-and-recovery-rules) in the service specification.
- Anthropic, [long-running application experiments](https://www.anthropic.com/research/harness-design-long-running-apps) (March 2026), on sprint boundaries and model upgrades.
- The case studies that cover these systems in depth: [[cht:case-coding]], [[cht:case-execution]] and [[cht:case-research]]; [[cht:design-method]] for choosing a control topology.
