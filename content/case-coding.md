---
summary: >-
  Four coding systems divide control among model, harness and environment in three ways: a
  model-directed agent loop, a fixed pipeline and an interactive session. Replaying Agentless's
  released patch selection shows that a passing generated reproduction test is weak evidence of a
  correct patch (38 of 87 such patches were unresolved by the benchmark), and that the same change
  in that signal can mean a real fix in one task and a different behavioral contract in another.
  Selecting a patch, passing a test and being fit to merge are three separate claims.
---

Agentless, an automated repair system, made one submission for each of the 300 tasks in a well-known coding benchmark. For 87 of the submitted patches, every recorded run of the system's own reproduction test said the patch fixed the issue. The benchmark's independent grader rejected 38 of them. For another 123 patches, not one recorded run of the reproduction test counted as a pass, and the grader accepted 26 of those [[ev:reanalysis]]. Each of these patches reached the benchmark because a harness decided which evidence to trust when it picked one candidate out of many.

Coding is the friendliest domain for studying harnesses. You can diff a worktree, run a program twice, and ask an independent grader to check the result in a clean environment. Even so, three outcomes stay distinct: the best patch a system can *select*, the patch that *passes* a behavioral test, and the patch a maintainer would *merge*. This chapter follows that distinction through four real systems (SWE-agent, mini-SWE-agent, Agentless and Codex CLI) and through two experiments of this study that replay and then test Agentless's released submissions.

The four systems run under three **execution contracts**. By an execution contract this chapter means the arrangement that answers three questions: who chooses the next operation, what carries over from one operation to the next, and what ends the run. SWE-agent and mini-SWE-agent run a model-directed agent loop that ends when the model submits a patch. Agentless runs a fixed pipeline whose stages the application schedules. Codex CLI runs an interactive session in which a user can interrupt, processes can outlive a tool call, and a turn ends with a result whose acceptance is left to someone else. [[ch:what-is-a-harness#a-story-to-start-with]] told one story from our replay, a Matplotlib patch judged differently by two tests. This chapter gives the whole experiment and its follow-up, and connects them to the ideas of Part II: tool interfaces ([[cht:actions-and-tools]]), the difference between selecting and delivering a result ([[cht:verification]]), and what a restart must reconcile ([[cht:execution-and-recovery]]).

## The question

Who decides the next step in a coding agent, what state carries over between steps, and what evidence closes the loop? And when a coding system says "this patch is validated", what has actually been checked?

## Background

### The benchmark

Most of the evidence in this chapter comes from **SWE-bench**, a benchmark built from real GitHub issues in open-source Python projects. Each task gives the agent a repository at the commit before the real fix, plus the text of the issue. The agent must submit a patch. A grader then applies the patch to a clean copy of the repository and runs held-out tests that the agent never saw. Those tests come from the project's own fix. Each task record names two sets of them: the tests that the real fix makes pass (the record calls them `FAIL_TO_PASS`; this chapter calls them **issue tests**), and existing tests that must keep passing (`PASS_TO_PASS`, here **preservation tests**). The real fix itself is called the **gold patch**.

A task counts as **resolved** when the grader's held-out tests pass. **SWE-bench Lite** is a 300-problem subset. **SWE-bench Verified** is a subset that humans screened for well-specified tasks. A 50-task subset of Verified, called SWE-bench Verified Mini, appears near the end of the chapter.

### The four systems

**SWE-agent** comes from a 2024 research paper by Yang et al. It gives the model a custom command set designed for language models: search the repository, view a window of a file, edit a range of lines, and submit. The model also has a shell. A purpose-built command set of this kind is called an agent-computer interface ([[g:aci]]).

**mini-SWE-agent** (version 2.4.6) is a deliberately small agent published under the same GitHub organization as SWE-agent. The model writes ordinary shell commands, and a short loop runs them.

**Agentless** (version 1.5.0) is not an agent loop at all. A fixed pipeline localizes the bug, samples many candidate patches, tests them, and picks one by rule.

**Codex CLI** (version 0.91.0) is OpenAI's interactive coding client. A session loop handles user messages, tool calls, cancellation and long-running processes.

### Where control lives

The key difference among the four systems is who chooses the next operation and what survives between operations. [[tab:where-control-lives]] sets them side by side [[ev:source]].

::: table {#tab:where-control-lives wide}
**Where control lives in four coding systems.** Read across a row to see who chooses, what persists and what ends the loop. The SWE-agent row comes from the paper (§§3–5 and appendix A); the other rows come from reading each system's source at a pinned revision.

| System | Who chooses the next operation? | What survives to the next operation? | What closes the loop? |
| --- | --- | --- | --- |
| SWE-agent | The model, choosing a shell command or a purpose-built search, view, edit or submit action | Repository, shell and editor state. The model sees selected past observations. | The editor returns a new view or rejects an edit. Held-out tests grade the submitted change. |
| mini-SWE-agent | The model, as shell commands. A sequential controller dispatches the actions in a response. | A message list and the environment's filesystem. Each Docker invocation starts a new interpreter in the configured directory. | The benchmark configuration asks for a patch and a separate submission command. The environment recognizes a sentinel string and an exit code. |
| Agentless | The application. It schedules localization, patch sampling, reproduction-test generation, testing and ranking. Models only fill in intermediate artifacts. | Ranked locations, candidate patches and execution results, in per-stage files | A rule picks one candidate. The SWE-bench grader scores it independently. |
| Codex CLI | The model requests tools. A session loop handles user input, dispatch, cancellation, further inference and turn completion. | Working tree, selected rollout items, compactable model history, and live processes | Tool results can trigger another inference. A finished turn yields a result for the user. The application or the user must supply acceptance criteria. |
:::

Two entries need a word of explanation. In mini-SWE-agent's Docker environment, "a new interpreter" means each command runs in a fresh shell process that starts in the configured directory. So shell state, such as a changed directory or an exported variable, does not carry over from one command to the next. Only the filesystem does. In Codex CLI, a "rollout" is the session's recorded log of items, and "compactable" history is history that can be replaced by a shorter summary when it grows too long ([[g:compaction]]).

These are four ways to split work among software, the model and the environment. None is the right baseline for every question. Pick the comparison by what you want to learn:

- To measure **tool-interface effects**, compare interfaces on the same tasks with the same model.
- To learn whether **autonomous planning** adds value on a repeated repair workload, include a fixed workflow like Agentless.
- To study **long-running collaboration**, include interruptions, ongoing processes and changes made by other people.

**Source snapshots.** The Agentless figures use the October 29, 2024 release (its commit is dated October 28 in the author's time zone). The Codex source is the commit of January 25, 2026. The mini-SWE-agent source is the July 22, 2026 commit for v2.4.6. The SWE-agent findings come from the original paper's historical experiment. Statements about each system hold for that snapshot; later versions may differ.

## How each system runs

### The agent loop: SWE-agent and mini-SWE-agent

Both SWE-agent and mini-SWE-agent run the same basic loop ([[fig:agent-loop]]):

1. The model reads the issue and the latest observations.
2. It emits an action: a shell command, or (in SWE-agent) a search, view or edit command.
3. The environment runs the action and returns its output, possibly trimmed or summarized.
4. The loop repeats until the model submits or a budget runs out.
5. A separate grader runs held-out tests on the submitted patch.

::: figure {#fig:agent-loop src="case-coding--agent-loop"}
**The agent-loop contract.** The model chooses every action. The harness runs it, formats what came back and checks the budget before asking the model again. When the model submits, the patch leaves the loop and a separate evaluation harness grades it with tests the agent never saw.
:::

The model drives this loop. The harness decides three things inside it: which actions exist, how their output is shown, and when to stop. The evidence sections below show that each of those decisions changes results.

### The pipeline: Agentless

Agentless replaces the loop with a fixed sequence of stages ([[fig:pipeline]]). The application decides what happens next; a model is called only to fill in the artifact of a stage, such as a list of suspicious files or a candidate patch.

::: figure {#fig:pipeline src="case-coding--pipeline" wide}
**The Agentless pipeline.** Localization narrows from files to code elements to edit locations. Candidate patches are sampled for each proposed location. Reproduction tests are generated separately and can be checked on the old program first. Every candidate is run against regression and reproduction tests, a rule picks one patch, and the SWE-bench grader scores that patch independently.
:::

The stages work as follows [[ev:source]]:

- **Localize.** Agentless finds candidate files in two ways, by prompting a model and by retrieval. A file gets votes when it appears in each top list, and the combined votes rank the files. Later stages narrow the context from files to code elements (classes and functions) and then to edit locations.
- **Sample patches.** For each proposed location, a model writes several candidate patches.
- **Generate reproduction tests.** Separately, a model writes **reproduction tests**: small programs meant to fail on the old code, because they reproduce the issue, and pass once the issue is fixed. Candidate tests can first be run on the old program, to keep tests that actually reproduce the problem.
- **Run tests.** Each candidate patch is run against **regression tests** (existing tests in the repository, which should keep passing) and against the reproduction tests.
- **Rank and pick.** A rule combines votes and test results and picks one patch. The evidence section describes the rule step by step.

The intermediate results live in files, one set per stage. That design choice turns out to matter: because the authors released those files, this study could replay the final choice exactly.

### One turn in Codex CLI

Codex CLI runs a different contract again. A user talks to it in a session, tools can start processes that keep running, and the user can interrupt at any time. The following reconstruction uses the CLI 0.91.0 source alongside OpenAI's January 23, 2026 explanation of the agent loop [[ev:source]] [[ev:builder]]. It describes that public client version. Private server internals and later clients may differ.

::: figure {#fig:codex-turn src="case-coding--codex-turn" wide}
**One turn in Codex CLI 0.91.0.** The numbers match the five steps in the text. Tool results can lead back to another inference; the turn ends with a result for the user, who (or whose application) must decide whether it is acceptable. Effects pass through the host's mediation, except for MCP tools, whose servers enforce their own rules.
:::

1. **Prepare inference.** A turn records the user's input and any applicable skill items. Before each inference, the loop drains pending input (messages the user typed while the agent was working), copies the history and derives the view the model will see (its [[g:projection|model view]]). A router builds the tool specifications. The request includes model-specific support for parallel tool calls, base instructions and any output schema. What can be expressed is limited by both the provider's and the client's capabilities.
2. **Dispatch completed items.** The model's streamed response can contain text and completed tool requests. The client tracks the tool calls' futures (handles to work in progress) in request order. Tools that are declared safe to run in parallel take a shared lock; all others take an exclusive lock. A cancellation token races the dispatch, so a user interrupt can stop it. The result is that tool results come back in the order they were requested even though they execute concurrently. Correctness still depends on each tool declaring its parallel safety honestly, and on writers outside Codex that the lock does not cover.
3. **Mediate effects.** For tools on its execution-orchestrator path, the host decides whether the user must approve the call, picks the initial sandbox, and interprets the policy when an operation is denied. OpenAI's January account places enforcement for [[g:mcp|MCP]] tools with the servers that provide them. (MCP, the Model Context Protocol, is an open protocol through which external servers offer tools to a client.) One tool menu can therefore span several trust domains. An application that integrates Codex needs, for each [[g:adapter|adapter]], an account of the identity it acts as, the effects it may cause and how those effects can be audited.
4. **Continue or yield.** In unified execution, Codex's mode for running processes, a long-lived process can return a process ID and partial output; later tool calls can wait on that process or write to its input. Follow-up work or pending user input can trigger another inference. A finished model response and a finished subprocess have different lifecycles: the model can be done talking while a build it started is still running. Stream retries have a provider-specific limit and backoff. Retrying a request is a transport action. It does not roll back any external effect the earlier attempt caused.
5. **Compact and resume.** Remote compaction replaces the current history, keeps internal "ghost snapshots" for undo, recomputes token accounting, and persists a compacted rollout item that holds the replacement history. When history is prepared for the model, normalization can insert a synthetic "aborted" output for a function call that has no matching result, to keep the call/result sequence well formed. That inserted label says nothing about what the interrupted call did. Only a fresh look at the file, process or service can tell you what an interrupted [[g:side-effect|side effect]] actually did ([[g:reconciliation]]).

Compared with the agent loop, two things are new. The session has more than one source of input (the model and the user), and it has state that outlives a model response (live processes and the rollout file). Both make "what happened?" harder to answer after an interruption. [[cht:case-execution]] studies durable sessions of this kind in more depth, and [[cht:codex-worker]] covers driving Codex from another application.

## What the evidence shows

### SWE-agent: the cost of the next observation

Yang et al. first posted the SWE-agent paper on May 6, 2024, and revised the version studied here on November 11, 2024. With GPT-4 Turbo on the same 300 SWE-bench Lite problems, they compared a shell-only agent with the full SWE-agent interface [[ev:measured]]:

::: table {#tab:swe-agent-bundle}
**Shell-only agent versus the full SWE-agent interface.** GPT-4 Turbo on the 300 SWE-bench Lite problems (paper, Tables 2–3 and §5.1). Cost is the reported mean per task.

| Configuration | Resolved | Reported mean cost |
| --- | ---: | ---: |
| Shell-only agent | 33 (11%) | $1.46 |
| Full SWE-agent interface | 54 (18%) | $1.67 |
:::

The full interface changed both the available commands and the output they returned. So this comparison shows an effect for the whole bundle under that setup, not for any single part of it. The paper's ablations, which change one component at a time from the published configuration, are better guides to individual components [[ev:measured]]:

::: table {#tab:swe-agent-ablations wide}
**SWE-agent ablations.** Each row changes one component of the published GPT-4 Turbo configuration; the first value in each cell is the published setting. Resolution rates on SWE-bench Lite (paper, ablation table and trajectory analysis in §5.1).

| Change to the published configuration | Resolved on Lite | Why it matters |
| --- | ---: | --- |
| Summarize search results / step through matches one at a time / remove the specialized search | 18.0% / 12.0% / 15.7% | A cursor invites another step even when a different query would be more useful. The authors saw agents exhaust matches one by one. |
| Show 100 lines / 30 lines / the entire file | 18.0% / 14.3% / 12.7% | A large view can bury the relevant line. A small one may force a second read to see the enclosing definition. |
| Keep the last five full observations / keep the full history | 18.0% / 15.0% | Older shell output competes with the current working set. The result concerns this history policy and this model. |
:::

The pattern across the rows is that each design choice changes the cost of the *next* step. A search that steps through matches makes "show me the next match" the cheapest action, so the agent takes it, even when a better query would find the answer sooner. A 30-line window makes the next read likely; a whole-file view makes the next read unnecessary but hides the line that matters. Keeping old output in the history makes every later step carry it.

The paper also couples line-numbered file views with edits that replace a range of lines. When an edit to a Python file is rejected as invalid, the model gets the error message, the attempted edit shown in context, and the original view. That gives it what it needs to correct the edit immediately [[ev:measured]]. The flip side is that rejecting invalid intermediate edits early can block a legitimate refactor that has to pass through broken states, such as renaming a function across several files. A useful follow-up would compare an atomic multi-file edit against per-file rejection on incomplete renames [[ev:proposed]]. [[cht:actions-and-tools]] treats this kind of tool contract in general.

### mini-SWE-agent: where the policy moved

The mini-SWE-agent controller is small partly because policy moved elsewhere. Its benchmark configuration file (YAML) sets the working directory, the shell, the environment setup, how observations are formatted, the step budget and the submission protocol [[ev:source]]. Reading the controller alone would miss much of the harness [[ev:deduction]].

Three details matter for harness builders [[ev:source]]:

- **Trimming output is not trimming cost.** For long command output, the model sees the first and last 5,000 characters, a count of the characters left out, and advice to read more narrowly. The adapter still captures the full output before this formatting step. So a failing assertion in the middle of a noisy test log can vanish from the model's view, even though the nonzero exit code survives. The model learns that something failed, but not what.
- **Budgets are checked before the next query, but charged after it.** Step, cost and wall-clock limits are checked before each model query, but the cost of a query is charged after its response arrives. An expensive final call can therefore overshoot the limit. Responses that do not follow the expected format (for example, a reply with no command in it) are still counted and billed. The trajectory file (the run's record of steps, [[g:trajectory]]) is rewritten in a `finally` block, which runs after the step's work. So a command can finish and change the worktree before the trajectory that records it is saved. If the process crashes in between, the files on disk are ahead of the record. Recovery after a crash would have to reconcile the worktree with the last recorded transition instead of trusting either one. We established this ordering by reading the source; we did not inject crashes.
- **Same interface, different authority.** The local and Docker environments implement the same action interface, but they reach different things. The local environment passes a merged copy of the host's environment variables to a host subprocess, so a command can see whatever the host process can see. The Docker environment runs commands in a container with configured values and explicitly forwarded variables. Timeouts also act differently: on the local process group in one case, and around the Docker client call in the other. Whether a child process is still alive after a timeout must therefore be checked separately for each backend. A timeout message alone cannot tell you.

**The two designs are compatible** [[ev:deduction]]. SWE-agent's results suggest that purpose-built tools help; mini-SWE-agent suggests that a plain shell is enough. These are not contradictory. A model trained on shell use may do its own searching, slicing, patching and verification cheaply. A model that keeps losing its place may benefit from a cursor. The two studies use different model generations, policies and benchmark splits, so neither score identifies the best tool vocabulary for a new model. A trial that could tell the two apart would change only how search results are presented, keep the same command budget and the same hidden tests, and trace repeated queries, exhausted budgets and the edits that followed [[ev:proposed]].

### Agentless: where to look, and how one patch is chosen

**Diversity of where to look** [[ev:measured]]. Xia et al.'s October 29, 2024 revision of the Agentless paper targets a tractable shape of work: an issue points into an existing project, locations can be proposed before any code is written, and competing patches can be tested on fresh copies of the repository (paper, §§3 and 5.2). The authors sampled 40 repairs as four groups of ten, each group tied to a different proposed location. That setup resolved 96 issues. Pooling all the locations into one prompt and drawing 40 samples resolved 85. In this experiment, varying *where* the model looked mattered, not only how many times it was asked for code.

**How the ranker picks a patch** [[ev:source]]. Agentless stores a normalized form of each candidate patch, which it uses to decide when two candidates are the same change. Its ranker then applies a rule with several fallbacks:

1. Find the minimum regression-failure count reported among the candidates (how many existing tests the best candidate breaks).
2. Among nonempty normalized patches with that minimum, prefer those with a passing reproduction observation.
3. If none qualify, drop the reproduction requirement.
4. Another fallback can vote across all nonempty normalized patches. It counts equivalent normalized patches, breaks ties by the earliest sample, and returns the matching raw patch.

Two consequences follow. First, a positive minimum failure count can still produce a selection: if every candidate breaks some existing test, the ranker still returns one. Second, the output carries only the selected diff and the task identifier. No field says which condition was relaxed. A caller that promises "validated repairs" needs the evidence and the fallback reason next to the diff, because the diff alone looks the same whether it passed every check or none.

**The published ablation** [[ev:measured]]. The paper's cumulative selection ablation (Table 4) reports 77 of 300 tasks resolved with majority voting alone, 81 with regression results added, and 96 with reproduction results also added. Read naively, reproduction tests added 15 resolved tasks. The subsections that follow show what lies under that number.

### Replaying the Agentless ranker

This is the first of the two experiments this chapter owns ([[repo:experiments/coding/README.md|experiment README]]).

**Question.** The experiment asked two things. First, can the published selection be recovered from the released inputs? If it can, we can study exactly which evidence drove each choice. Second, how often does a passing generated reproduction test accompany a patch that the benchmark marks unresolved? If often, a harness should not present "passed our reproduction check" as proof of a fix.

**Setup** [[ev:reanalysis]]. The data are the authors' full Agentless v1.5.0 release on SWE-bench Lite and the independent benchmark submission of October 30, 2024. The release contains four repair sample groups, each with candidate indices 0 to 9, so 40 candidate files in all. The replay script:

1. It reads candidate indices 0–9 from each group, including the normalized patches and the cached regression and reproduction observations.
2. It projects each record down to the fields the upstream ranker reads, preserving missing keys, row order, raw patches and normalized keys.
3. It invokes the unmodified release ranker three times, enabling more evidence each time: voting only, then voting with regression results, then voting with regression and reproduction results.
4. It compares the decoded patch strings task by task, including empty strings and final newlines.

The script checks the SHA-256 digest of the ranker file before running it, and the README pins the digests of the release archive, the published predictions and the benchmark outcomes. The programs run offline with Python's standard library. They read cached observations and execute the selection program. They do not run generated patches or tests, contact model services or rebuild the benchmark containers. Reproducing the run needs a 691 MiB download; the recorded run used Python 3.15.2 on Linux.

**Results** [[ev:reanalysis]]. The replay recovers every published choice ([[fig:replay]]).

::: figure {#fig:replay src="case-coding--replay"}
**The released selection replays exactly.** With voting alone, the unmodified ranker reproduces 212 of the 300 published patches byte for byte. Adding regression results brings this to 265. Adding reproduction results as well reproduces all 300, so the published selection is fully determined by the released inputs.
:::

The archive's submitted predictions file was also identical, as a whole file, to the SWE-bench submission. So every published choice can be traced to the evidence the ranker saw.

Adding reproduction results on top of regression results changed the selected patch on **35 tasks**. This counts *changed decisions*, not wins. The replay did not grade the alternative patches, so on its own it cannot say which of the 35 changes helped and which hurt. Joining the two experiments' committed tables (the 300-row evidence table described below and `decisions.csv`, which lists the 35 changed tasks) shows one more thing: in all 35 changed tasks, the new choice was a patch whose matching reproduction records were all true, which is what step 2 of the rule prefers. The benchmark resolved 16 of those 35 new choices and left 19 unresolved [[ev:reanalysis]].

::: source-note
The source case study calls the replay "our reproduction", while the study's experiment index lists it as a re-analysis of released data. It re-ran released code on released inputs, which matches this book's re-analysis label, so the chapter uses that label. Also, the counts 212 and 265 appear only in the experiment README as printed program output; no committed file records them. The 265 and the 300 agree with the committed tables (35 changed rows in `decisions.csv`, and selected-patch digests that match across both experiments). The 212 can be checked only by rerunning the replay.
:::

### What evidence the selected patch carried

**Setup** [[ev:reanalysis]]. The audit script read all 40 candidate reproduction-result files. Within each task, it matched the submitted patch to the exact recorded patch text and collected every matching observation. A task can have several matching observations, because several samples can contain the same patch. The script then joined the official grader's list of 96 resolved tasks by task identifier. The result is a committed 300-row table ([[repo:experiments/coding/selected_patch_evidence.csv|selected_patch_evidence.csv]]) that records, for every task, the evidence group, the number of matching observations, a SHA-256 digest of the submitted patch and the benchmark outcome.

**Results** [[ev:reanalysis]]. Only 210 tasks appeared in any reproduction-result file. For every one of them, the submitted patch had at least one exact match, and all the records for that patch agreed with each other: either all true or all false. [[fig:evidence]] shows how those groups fared with the benchmark.

::: figure {#fig:evidence src="case-coding--evidence"}
**What the generated reproduction check said about each submitted patch, against the benchmark outcome.** Of 87 patches whose matching records all said "pass", 38 were unresolved. Of 123 whose records all said "fail", 26 were resolved. Another 86 nonempty submissions came from tasks with no reproduction rows at all. Totals: 96 resolved, 204 unresolved.
:::

Read this carefully. Among the selected patches, a generated reproduction "pass" went with a higher resolution rate: about 56% in the all-true group (49 of 87), against about 21% in the all-false group (26 of 123). But 38 of the 87 "passing" patches were still unresolved. And only 87 of the 300 submissions, fewer than a third, carried a passing reproduction record at all. The other 213 had all-false records, no records, or no patch. An application presenting every submitted patch as "passed a reproduction check" would misdescribe the evidence for most outputs in this run.

Two details of the pipeline affect how to read "false" [[ev:source]]:

- The ranker maps absent reproduction rows to false, and it can still return a patch after relaxing that filter.
- The program that produces the observations writes false when a test log is missing.

So a false label is ambiguous. It can mean "the test ran and the issue was still reproduced", or "there was no log". The table keeps absent rows separate, but it cannot tell an application failure from a missing log for every false value.

Two more cautions apply. Repeated matching observations are not independent grading trials; they can come from the same patch appearing in several candidate files. (The hidden-axes Matplotlib patch, for example, matched 25 records, all false.) And these are properties of **selected** patches, and the selection used this very signal. They do not estimate how an independent test would do on arbitrary candidates. The benchmark is also a second, imperfect outcome measure, as the last part of the evidence section shows.

**What this shows** [[ev:reanalysis]]. The published selection is fully determined by the released inputs. A generated reproduction "pass" is weak delivery evidence: 38 of 87 all-true patches were unresolved, and 86 nonempty submissions had no reproduction rows at all. For harness design, this means you should record what property a test observed, which version of the code it ran against and its execution status. A generated test can be useful for choosing the *next candidate* ([[g:candidate-selection]]) even when it is not strong enough to authorize [[g:delivery]].

**What it does not show.** It does not show whether the 35 changed decisions helped or hurt, because no alternative patch was graded. And it does not give an unbiased relation between generated tests and correctness, because patches were selected partly by these tests and the benchmark is itself imperfect.

### Two Matplotlib cases

We inspected the selected patches and generated tests for two Matplotlib tasks, chosen because they show disagreement in opposite directions [[ev:reanalysis]]. They illustrate mechanisms. They do not estimate how common either one is.

**The generated check observes the wrong state** (`matplotlib__matplotlib-23314`). This is the case told in [[ch:what-is-a-harness#a-story-to-start-with]]. A user reported that hidden 3D axes still appeared in a rendered figure. The generated reproduction test makes two 3D axes, hides one, and expects the figure's collection of axes to shrink to one entry. The submitted patch instead skips drawing any axes marked invisible, leaving it in the collection. The patch passed the benchmark, and all 25 of its matching reproduction records were false. Matplotlib's own regression test for this bug renders the figure and compares the PNG with a reference image [[ev:source]]. Measuring the rendered effect allows several correct implementations. The membership check baked one implementation choice, removal from the list, into what is really a visual requirement. The two states, "hidden axes still in the list but not drawn" and "hidden axes removed from the list", form an [[g:observationally-equivalent-pair]] for the user, who sees the same picture, but the generated test separates them.

**Test and patch agree on an interface that is too narrow** (`matplotlib__matplotlib-18869`). The generated test checks, among other things, whether `version_info` is a tuple of integers. The submitted patch adds that attribute by splitting the version string. Its two matching reproduction records were true; the benchmark marked it unresolved. The upstream change exposes `__version_info__` instead, and its merged tests cover release-candidate, development and post-release version strings as well as ordinary versions [[ev:source]]. Here the generated test and the patch shared an assumption about the interface (the attribute's name and type) and about the input domain (ordinary versions only). Because the test was written from the same assumption as the patch, it could not catch the mistake. The cached data alone do not reveal which assertion decided the grader's verdict.

Neither task is among the 35 changed decisions, so in both the full ranker kept the patch that regression results alone had already picked [[ev:reanalysis]]. That tells you how each patch got through. In 18869 the regression-only choice already carried passing reproduction records, so the reproduction preference simply confirmed it. In 23314 the submitted patch had no passing record at all, so it most likely reached the benchmark through step 3 of the rule, after the reproduction requirement was dropped [[ev:deduction]]. This is the situation where the missing "reason" field matters. A reader of the submitted diff could not tell that none of its 25 matching reproduction records was a pass, and that the system's own check had not endorsed it.

The two cases fail in opposite directions. In the first, the generated test rejected a correct fix because it observed an internal representation instead of the effect. In the second, it accepted an inadequate fix because it encoded the same narrow reading of the issue as the patch. A test that a system writes for itself can share the system's blind spots.

### Which of the 35 changed selections helped?

This is the second experiment this chapter owns ([[repo:experiments/selection-outcomes/README.md|experiment README]]). It picks up where the replay stopped.

**Question.** Enabling generated reproduction results changed 35 of the 300 selections. Did those 35 changes help or hurt? The paper reports an aggregate gain, not which decisions produced it. For harness design, the question is whether a generated test is a reliable signal for *choosing between candidates*, and what "helped" even means when different tests disagree.

The experiment approaches the question four ways:

1. Bound the possible outcomes using only published counts.
2. Run real reference tests on all changed tasks in the largest repository among them (SymPy).
3. Look closely at one apparent loss and one gain.
4. Search other historical submissions for the same patches.

Its per-decision evidence is in a committed table, `decisions.csv`, with one row for each of the 35 changed tasks: the digest of the regression-only patch and of the full-selection patch, the official grade of the full selection, the local test outcomes where they exist, and the number of exact matches found in historical submissions.

**Inputs.** The experiment reused the release, archive and official results from the replay. Running the replay with an export option writes out exactly the ranker's predictions for each of the three variants. With and without that option, the replay printed 212/300, 265/300 and 300/300, and the digest of the full export equals the digest of the historical submission.

#### Bounding the outcome from published counts

The published numbers already narrow the answer a lot [[ev:reanalysis]]. Start from what is known directly:

- The official full submission solved 96 tasks. Of these, 16 are among the 35 changed tasks and 80 are among the 265 unchanged ones.
- On the other 19 changed tasks, the full submission was unresolved.
- The paper reports 81 successes with regression filtering alone, that is, before reproduction results were added.

Now add two assumptions: that the paper's regression-only ablation used the released candidates, and that identical patches received identical grades across runs. Under these assumptions, the 265 unchanged tasks contributed the same 80 successes to the regression-only run, because their patches are byte-identical. So the 35 regression-only patches contributed exactly 81 − 80 = **1** success, and the other 34 failed.

Where that one old success sits decides the whole paired table. If it sits on one of the 16 tasks where the new choice also passed, the change from old to new produced 15 fixes and no losses. If it sits on one of the 19 tasks where the new choice failed, the change produced 16 fixes and one loss. Either way the net gain is 15, matching 96 − 81.

::: table {#tab:bounds}
**The two paired tables the published counts allow.** Each row splits the 35 changed tasks by their outcome under the regression-only choice (old) and the full choice (new), for one possible location of the single old success.

| Where the one old success went | Fail to pass | Pass to fail | Pass to pass | Fail to fail |
| --- | ---: | ---: | ---: | ---: |
| The new selection also passed | 15 | 0 | 1 | 19 |
| The new selection failed | 16 | 1 | 0 | 18 |
:::

These bounds are sharp under the two assumptions: some placement of the single old success produces either row, so the counts alone cannot narrow it further. Direct archive evidence covers the 96 official full grades and the checked byte identity of the 265 unchanged choices. The old grade count and the assumption that grades are stable across runs carry the rest of the inference. We found no task-level grading log from the original Agentless regression-only run that settles which row is true.

The aggregate "+15" therefore hides a question that matters for anyone deploying the selector: did it lose a task that used to work? The counts say "possibly one".

#### Reference tests on all 15 changed SymPy tasks

**Setup** [[ev:ours]]. We chose **all 15 changed SymPy tasks** before looking at any variant's result. SymPy, a Python library for symbolic mathematics, was the largest single project in the changed set (15 of the 35 tasks, against at most five for any other project), and all its tasks can use one common Python environment. For each task, we applied its pinned reference test patch to the base tree, picked out the named issue-test functions, and ran four **arms** separately:

- **base**: the original code with no fix.
- **gold**: the project's real fix.
- **regression-only**: the patch the ranker chose without reproduction results.
- **full**: the patch the ranker chose with reproduction results (the one actually submitted).

The issue test patch is applied in every arm, so every arm runs the same tests. The runner uses Bubblewrap, a Linux sandboxing tool, to put each run in its own user, mount and network namespaces, with an isolated temporary directory, a read-only source tree, a read-only Python environment (Python 3.8.20 with pytest 6.2.5) and a fresh writable directory for the XML results. It runs pytest with `--noconftest`, the exact test functions and a fixed interpreter. It does **not** reproduce the official legacy Docker images, command and output parser. The 60 arm runs (15 tasks × 4 arms) took about four minutes on the study's host, with two concurrent workers and a 120-second deadline per arm.

**Results** [[ev:ours]]. Across the 23 named issue tests, every base failed at least one issue test and every gold patch passed all of them. That confirms the tests detect the issue and that the environment can run a correct fix. The regression-only selection failed on 14 tasks and passed on one. The full selection passed on eight and failed on seven, and its local pass or fail matched the archived official grade on all 15 tasks. That agreement on the 15 submitted patches is the experiment's calibration: the local runner reached the same verdicts as the official grader where both exist.

::: figure {#fig:sympy src="case-coding--sympy"}
**Paired outcomes on the 15 changed SymPy tasks.** Each row is one task, labeled by what happened to its issue tests when the selection changed from the regression-only patch to the full patch: eight gains, one loss (17655) and six tasks that failed both ways. The left block runs only the named issue tests; the right block runs every designated test with a 90-second limit per arm, where four tasks gave incomplete results.
:::

So, on issue tests, the 15 SymPy decisions split into eight fail-to-pass changes (15011, 18189, 20154, 20442, 21055, 21614, 23117, 24909), one pass-to-fail change (17655) and six tasks that failed both before and after (11400, 12236, 13177, 13437, 14317, 20049). One of the six shows how a binary grade hides partial progress: in 14317 the full selection fixed one of the two failing issue tests but not the other, so it still counts as a failure.

**Adding preservation tests** [[ev:ours]]. Issue tests check the fix. Preservation tests check that the fix did not break anything else. A targeted run included **all** designated tests (issue tests plus preservation tests) for the apparent loss, 17655, and one contrasting gain, 24909. It took about 56 seconds.

- In 17655, the regression-only patch passed all 11 tests, including the nine preservation tests. The replacement chosen with reproduction results failed both issue-specific tests.
- In 24909, the regression-only patch failed one of three tests. The replacement passed all three.
- In both tasks, gold passed every test and base failed the issue-specific tests.

These local results fit the *second* row of [[tab:bounds]], where the one old success went to a task the new selection failed. Claiming that row for the original full-cohort grading would need one more assumption: that the historical grader would also have passed the locally successful 17655 patch.

A full preservation run covered all 15 tasks, with a 90-second deadline per arm; it took about 15 minutes 26 seconds. Eleven tasks gave complete results in all four arms, covering 322 designated test functions (counted per task). Of those eleven, seven went from fail to pass, one from pass to fail (17655) and three failed both before and after. All seven gains among the complete tasks stayed gains with preservation tests included. Four tasks are excluded from this count:

- 12236: a bare preservation-test name (`test_noncommutative`) was ambiguous, because it exists in more than one file.
- 13177: the regression-only arm exceeded the deadline.
- 13437: the base and gold arms exceeded the deadline.
- 18189: the base arm exceeded the deadline.

#### One loss and one gain, up close

**The loss, 17655** [[ev:ours]]. The original SymPy issue concerned multiplying a geometric point by a number. The generated reproduction script released with Agentless adds a point to the product of a second point and a SymPy floating-point scalar, and compares the result of multiplying on the left with multiplying on the right inside that addition. The benchmark's issue tests check something else: standalone integer multiplication of a 2D point and a 3D point. The old (regression-only) patch implements reflected multiplication, so that a number times a point works. The replacement changes how point addition handles a multiplication expression. The cached generated-reproduction flag switched from false (old patch) to true (new patch), while the two named benchmark tests went from passing to failing. When we ran the generated script ourselves, even the official gold fix printed "Issue reproduced". These are two distinct behavioral contracts, and the generated script's contract is one that the project's own fix does not meet. Calling the new patch a "winner" or a "loser" means nothing until you say which contract you intend to optimize.

**The gain, 24909** [[ev:ours]]. The reference test asks whether a unit prefix applied to a watt (for example, "milli" times watt) gives a scaled unit. The failing alternative constructs a new quantity at the end of prefix multiplication. The successful replacement changes the branch that simplifies a product of units to the dimensionless scalar 1. Here too, the cached generated-reproduction results switched from false to true (two exact candidate records on each side), and this time they agreed with the benchmark test.

So **the same direction of change in the generated observation carried opposite evidence in the two cases.** A flip from false to true meant a real fix in 24909 and a patch satisfying a different contract in 17655. A harness that only counts flips cannot tell these apart.

**Exit codes hide the result** [[ev:ours]]. We ran the two generated scripts against all four arms, so that base and gold acted as negative and positive controls. [[tab:generated-scripts]] shows the outcome.

::: table {#tab:generated-scripts}
**The generated reproduction scripts, run against all four arms.** "Cached" columns count the released Agentless records for that exact patch (base and gold were never candidates, so they have none). Every run exited with status 0; only the printed text differs.

| Task | Arm | Cached true | Cached false | Exit status | Printed |
| --- | --- | ---: | ---: | ---: | --- |
| 17655 | base | 0 | 0 | 0 | Issue reproduced |
| 17655 | gold | 0 | 0 | 0 | Issue reproduced |
| 17655 | regression-only | 0 | 1 | 0 | Issue reproduced |
| 17655 | full | 1 | 0 | 0 | Issue resolved |
| 24909 | base | 0 | 0 | 0 | Issue reproduced |
| 24909 | gold | 0 | 0 | 0 | Issue resolved |
| 24909 | regression-only | 0 | 2 | 0 | Issue reproduced |
| 24909 | full | 2 | 0 | 0 | Issue resolved |
:::

All eight invocations exited with status zero, including those that printed "Issue reproduced". The scripts report their verdict by printing it, not through the exit code. We kept the printed output as the outcome. For 17655 only the full selection printed "Issue resolved"; for 24909 both gold and full did. An evaluator that recorded only exit codes would have seen eight successes and erased the signal entirely.

#### Searching historical submissions

**Setup** [[ev:reanalysis]]. If another system had submitted exactly the same regression-only patch to the benchmark, its archived grade would tell us whether that patch passed. We inventoried all **84 SWE-bench Lite submission directories** at a pinned revision of the benchmark's results archive, including Agentless itself. The collection covers 75 `all_preds.jsonl` files, four `preds.json` files and five submissions stored as per-task `patch.diff` log files. The join checks the pinned Git tree first, then the benchmark's public submission bucket. Missing files stay missing. It compares each regression-only patch with historical predictions **for the same task**, matching the complete decoded patch string.

**Results.** Across 84 × 35 = 2,940 possible pairs there were 2,846 nonempty predictions. The join found 15 exact matches, spread over seven tasks. All 15 matches were outside their own submission's resolved list. None of the matches is for 17655, so no archived grade confirms or refutes the apparent loss. Four of the seven matched tasks are ones where the full selection was resolved, so for those four the archive supports a fail-to-pass reading [[ev:reanalysis]]. The hits support some negative classifications but leave the identity of the original single success open.

#### What this experiment shows and does not show

**It shows:**

- Published aggregate counts alone narrow the 35 changed decisions to two possible paired tables. Local tests on SymPy fit the one where the new selection made 16 fixes and one regression.
- A generated reproduction flag flipping to "true" can mean a real fix (24909) or a patch that satisfies a different contract from the benchmark's (17655). The flag needs to say which property it observed.
- Generated scripts can return process success on both sides of a contrast. Record the observed output, not just the exit code.

**It does not show:**

- The original grading. The local runner is not the official Docker setup. Its agreement with the official grade on all 15 submitted patches limits some environmental concerns, but cannot exclude different behavior on the alternative patches that were never submitted.
- Anything about the other 20 changed task pairs; no experiment ran them.
- Equivalent patches with different formatting. The exact-string join deliberately misses them.
- Independent trials. The same patch appearing in several agents' submissions is not a random replication, nor a replay under the original grading environment.

### A structural risk of pipelines

A fixed workflow has real strengths. It can enforce an exploration budget precisely and cache expensive work across proposals. But it commits early to a search space [[ev:deduction]]. A reranker can rescue a rare good patch from among many candidates. Yet if file localization excluded the module that needed to change, every downstream candidate misses the same change, and no ranking rule can recover it.

You can diagnose this by comparing two numbers under an independent grader: how often the candidate pool contains a success, and how often the selected patch succeeds. Condition both on whether any candidate touched the required behavior. If the pool rarely contains a success, work on localization or sampling. If the pool often contains one but the selector misses it, work on the selector. Counting only the final result hides which stage needs work.

### Codex: tool order and prompt caching

Model providers can cache the processed beginning of a prompt and reuse it when the next request starts with the same text, which makes that request cheaper and faster. Tool declarations are part of that prompt prefix. OpenAI describes cache misses caused by tool declarations arriving in a nondeterministic order [[ev:builder]]: when the order changes from one request to the next, the prefix no longer matches and the cache cannot be reused. The pinned Codex source sorts MCP tools and has tests for their order [[ev:source]].

The lesson reaches beyond Codex. Adding ten tools can change reachable behavior, token overhead and cache hit rate all at once [[ev:deduction]]. If a study credits a latency gain to better planning, record prompt-prefix reuse and actual billed tokens, to rule out the cheaper explanation that the cache simply started working.

### Comparing two harnesses task by task

The evaluation experiment, owned by [[cht:evaluating-harnesses]], gives a different kind of coding evidence ([[repo:experiments/evaluation/README.md|experiment README]]). We joined public per-task outcomes for two **scaffolds** ([[g:scaffold]]), SWE-Agent and the HAL Generalist Agent, on the 50-task SWE-bench Verified Mini leaderboard run by Princeton's HAL (an [[g:evaluation-harness]] that runs many agents on standard benchmarks). The tasks are 25 Django and 25 Sphinx issues. Fifteen model labels had been run with both scaffolds [[ev:reanalysis]].

The difference, SWE-Agent minus Generalist, ranged from −6 to +48 percentage points across the 15 labels. For o4-mini Low it was +48 at a higher reported cost. For o3 Medium it was +46 at a lower reported cost. So the harness gap depends strongly on the model, and score and cost do not move together. One configuration had been run twice (SWE-Agent with the non-High Opus 4.1 label): 25 tasks passed in both runs, 11 in only one, and 14 in neither. A single run is a noisy estimate at the level of individual tasks.

The one reversal, DeepSeek R1, scored 0% with SWE-Agent. The archived trace shows why. Across 147 requests to the model provider, no response contained a structured tool call, and 49 tasks ended with empty patches. That is a failure at the **action protocol** boundary (the format in which the model must express an action so the harness can run it), not a measured failure of repair reasoning: no patch was ever produced, so none was tested. The records cannot say whether the weights, the provider's serving stack, serialization, the prompt format or length limits caused it. [[cht:open-weight-serving]] examines where a tool call gets its structure.

### From a passing patch to engineering work

The evidence so far concerns benchmark grades. Real engineering adds two further questions: can the agent see the effect of its change in a running system, and would a maintainer accept the change?

**Changing the project itself** [[ev:builder]]. In a February 11, 2026 deployment account, OpenAI describes per-worktree application startup, temporary observability data local to each worktree, and versioned guidance kept in the repository. With these, a symptom in the user interface could be matched to logs from the instance that was running the current candidate change. The mechanism is reproducible in principle. The team's estimate of how fast humans would otherwise have built the product is a counterfactual from one team. A fixed-model experiment could hold generation constant, vary access to worktree-bound telemetry, and measure diagnosis time and acceptance on new incidents [[ev:proposed]]. [[cht:where-capability-comes-from]] discusses this kind of environment work.

**Tests and maintainers disagree in both directions** [[ev:measured]].

- OpenAI audited 138 SWE-bench Verified issues, chosen **because o3 did not solve them reliably across repeated runs**. It found material problems in 59.4% of that subset (about 82 issues), including hidden requirements and tests tied to specific implementation choices. Automated tests can reject satisfactory behavior, as the generated test did in the hidden-axes case.
- In a March 10, 2026 note, METR had four maintainers from three repositories review 296 agent patches and 47 historical human patches. The maintainers accepted 68% of the historical human patches. After adjusting for that baseline, roughly half of the test-passing agent patches would still have needed changes before merging. The agents got no round of reviewer feedback. A passing test can leave a lot unresolved.

**When a reference program exists.** ProgramBench (May 5, 2026) gives a builder documentation and access to a program's behavior, then grades a new implementation with held-out differential tests, which run the reference program and the new one on the same inputs and compare their outputs. The builder can probe edge cases and pick its own design. Behavioral agreement still depends on the distribution of test inputs, and it says little about maintenance cost or architectural clarity [[ev:deduction]]. Without a reference implementation, those signals must come from specifications, users, simulations or reviewers.

Taken together, these results separate the three claims from the start of the chapter. "Selected by our ranker", "passed held-out tests" and "would be merged" are different statements, backed by different evidence, and each can be true while the others are false.

## Lessons for harness builders

The following are proposed trials, not proven fixes [[ev:design]]. The SWE-agent ablations and our Agentless replay are precedents for them, not proof that a trial will help your team.

::: table {#tab:lessons wide}
**First changes to try for recurring observations in coding harnesses.** Each row pairs a symptom with a change and with the measurement that tells you whether the change worked.

| Recurring observation | First change to try | Measurement that tells you if it worked |
| --- | --- | --- |
| The agent rereads files or walks every match | Summarize results by file and location, allow selective expansion, keep the raw output addressable | Reads before the first relevant edit; accuracy at fixed cost; per-task regressions |
| A tool reports success but the wrong artifact ships | Carry the candidate's hash, the test environment and the selection reason into the handoff. Rebuild and run acceptance checks on the submitted diff. | Mismatches between checked and delivered bytes; false acceptances found by an independent reviewer |
| More samples give plausible variants but few correct repairs | Vary proposed locations and tests separately. Check candidate-pool success before changing the judge. | Correct candidate available versus selected; cost per *additional* solved task |
| After an interruption the agent repeats edits or starts a duplicate build | Persist process and artifact handles; reconcile their status before dispatching again | Duplicate effects, recovery latency and missing receipts under interruption at known points |
| A new model changes how useful a tool seems | Cross the same tasks and budgets with both model versions and both interface variants | Paired success and cost differences, including sign reversals by task family |
:::

Four principles summarize the chapter [[ev:design]]:

- **Design observations around the cost of the *next* step,** not just the current one. A cursor, a window size or a history policy decides what the agent will find cheapest to do next.
- **Record why a candidate was selected,** including any condition the selector relaxed. The Agentless output carried no such field, so a patch chosen by fallback looked the same as one that passed every check.
- **Keep "passed our generated test", "passed held-out tests" and "would be merged" as separate claims.** Each needs its own evidence.
- **Record what property a test observed, which version it ran against and its output, not just its exit code.** In 17655 and 24909 the exit code was zero every time; the information was in the printed text and in what the script checked.

## Limits of the evidence

- The SWE-agent results are one historical experiment with GPT-4 Turbo on SWE-bench Lite. Its ablations do not transfer automatically to newer models.
- The mini-SWE-agent and Codex findings come from reading pinned source code. No crash or fault injection was performed. Codex's private server behavior and later versions may differ.
- Our Agentless replay is offline. It read cached observations and did not run generated patches or rebuild benchmark containers.
- The paired-outcome bounds rest on two stated assumptions: that the paper's regression-only ablation used the released candidates, and that identical patches get identical grades.
- The SymPy reruns used a local pytest sandbox, not the official Docker images, and the other 20 changed task pairs were not run. The historical join matches exact strings only and does not count equivalent patches with different formatting.
- The two Matplotlib and two SymPy cases illustrate mechanisms. They do not estimate how often each happens.
- The HAL comparison is a secondary analysis of public runs, mostly one run per side, on a 50-task, two-repository subset.
- The OpenAI deployment account is a single team's report. The OpenAI audit studied a deliberately difficult subset, chosen by o3's results, so its 59.4% does not describe the whole benchmark.

::: takeaways
- Coding systems divide control in three ways: a model-directed agent loop (SWE-agent, mini-SWE-agent), a fixed pipeline whose stages the application schedules (Agentless), and an interactive session with user input and long-lived processes (Codex CLI). Each closes the loop with different evidence.
- Interface choices change what the next step costs. In SWE-agent's ablations, stepping through search matches, the size of the file window and the history policy each moved the resolution rate by several points with the same model.
- Agentless's released selection replays exactly from its inputs (300 of 300), and adding reproduction results changed 35 choices. A changed decision is not a win; only paired outcomes say which changes helped.
- A generated reproduction "pass" is weak delivery evidence: 38 of 87 selected patches with all-true records were unresolved, 26 of 123 all-false patches were resolved, and a false label can also mean a missing log.
- The same flip in a generated signal can carry opposite evidence. In SymPy 17655 it accompanied two lost benchmark tests and a script that even the gold fix fails; in 24909 it accompanied a real fix.
- Record the property a check observed, the version it ran on, its output and the reason a candidate was selected. Exit codes and bare diffs erase the information that matters.
- "Selected", "passed held-out tests" and "would be merged" are separate claims. Maintainer review and benchmark audits show that tests and people disagree in both directions.
:::

## Check your understanding

::: exercise
Of the 87 submitted patches whose reproduction records were all true, 38 were unresolved. Why can't you read 38/87 as the false-positive rate of Agentless's generated reproduction tests in general?

---

Because these are *selected* patches, and the selection used the reproduction signal itself. The ranker preferred candidates with a passing reproduction observation, so the 87 are not a random sample of candidates; they are the ones the signal pushed forward. A rate measured on the output of a filter does not describe the filter on arbitrary inputs.

There are further problems. Repeated matching observations are not independent trials, since the same patch can appear in many candidate files. The benchmark is itself an imperfect outcome measure, as the OpenAI audit and the METR review show. And a false label is ambiguous, because absent rows and missing logs are also recorded as false. An unbiased estimate would need an independent test run on candidates that were not chosen by the same signal.
:::

::: exercise
The full Agentless submission resolved 96 tasks, 16 of them among the 35 tasks whose selection changed. The paper reports 81 successes with regression results alone. Derive the two possible paired tables for the 35 changed tasks, and state the assumptions you need.

---

Assume that the regression-only ablation used the released candidates and that identical patches receive identical grades. The 265 unchanged tasks have byte-identical patches in both runs, so they contribute the same 96 − 16 = 80 successes to the regression-only run. That leaves 81 − 80 = 1 success among the 35 regression-only patches.

If that success is on one of the 16 tasks where the new patch passed, the table is 15 fail-to-pass, 0 pass-to-fail, 1 pass-to-pass and 19 fail-to-fail. If it is on one of the 19 tasks where the new patch failed, the table is 16 fail-to-pass, 1 pass-to-fail, 0 pass-to-pass and 18 fail-to-fail. Both give the same net gain of 15, which is why the aggregate cannot tell them apart. The local SymPy tests found a pass-to-fail case (17655), which fits the second table.
:::

::: exercise
In SymPy 17655 and 24909, the generated reproduction flag flipped from false to true when the selection changed, yet one was a loss and the other a gain on the benchmark. What would you add to the record a harness keeps for each generated test, so that a reviewer could tell such cases apart?

---

Record what the test observes and what it expects: the input it constructs, the property it checks and the expected behavior, written so a reviewer can compare it with the issue. In 17655 the generated script compared left and right multiplication inside an addition with a floating-point scalar, while the benchmark tested integer multiplication of 2D and 3D points. Seeing both contracts side by side shows they are different.

Also record the version of the code the test ran against, the test's printed output (not only its exit code, which was zero in every run), and the result of running the test against the base and, where one exists, a reference fix. The control runs are especially informative: in 17655 the official gold fix still printed "Issue reproduced", which shows the generated test encodes a contract the project's own fix does not meet.
:::

::: exercise
mini-SWE-agent rewrites its trajectory file in a `finally` block after a command has run. Describe what a restart after a crash has to do, and why it cannot simply trust the trajectory.

---

A command can complete and change the worktree before the trajectory that records it is saved. After a crash, the files on disk may therefore be one step ahead of the recorded history. If the restart trusts the trajectory and replays the last command, it may apply an edit twice or run a build twice. If it trusts the worktree and ignores the trajectory, it loses track of which step produced the current state.

So the restart has to reconcile the two: compare the worktree with the state the last recorded transition implies (for example, by diffing against the last known patch), work out whether the unrecorded command took effect, and only then decide whether to rerun it. Operations with effects outside the worktree, such as a started process or a submitted job, need their own handles or receipts to check, because the filesystem will not show them.
:::

::: exercise
Your team wants to know whether a summarized search tool helps a new model on your repair tasks. Design the comparison.

---

Change only the search presentation. Run the same model on the same tasks with the same command budget and the same hidden tests, once with summarized search results and once with the alternative (for example, stepping through matches, or a plain shell). Keep everything else fixed, including the view size and history policy, since the SWE-agent ablations show those also move results.

Analyze the results task by task as a [[g:paired-comparison]], counting gains and regressions separately rather than only the aggregate. Trace process measures that explain the outcome: repeated queries, reads before the first relevant edit, exhausted budgets and the edits that followed. Because a tool's usefulness can change with the model, repeat the comparison when you change model versions, and look for sign reversals by task family.
:::

::: exercise
A team reports that a planning change cut their agent's latency by a third. What cheaper explanation should you rule out first, and what would you record to rule it out?

---

Prompt caching. If the change also altered the tool list or its order, or anything else at the start of the prompt, the provider's cache hit rate may have changed. Codex's experience shows that tool declarations arriving in a nondeterministic order cause cache misses, so a change that happened to stabilize the prompt prefix could cut latency without any better planning.

Record prompt-prefix reuse (cache hits) and the actual billed tokens for both configurations, along with the number of tools and their declaration order. If cache reuse changed between the runs, compare latency on requests with matched cache behavior before crediting planning.
:::

## Sources

- Yang et al., [SWE-agent paper](https://arxiv.org/html/2405.15793v3) (revised November 2024): the agent-computer interface, Tables 2–3 and the §5.1 ablations.
- Xia et al., [Agentless paper](https://arxiv.org/html/2407.01489v2) (October 2024 revision): §§3 and 5.2 for the location-diversity result, Table 4 for the cumulative selection ablation.
- Agentless v1.5.0: [release with generated tests, candidates and results](https://github.com/OpenAutoCoder/Agentless/releases/tag/v1.5.0), [ranker source](https://github.com/OpenAutoCoder/Agentless/blob/b150f28465a77a81a7f4776384957a4271f5bd69/agentless/repair/rerank.py#L156-L289), [reproduction-test selection on the old program](https://github.com/OpenAutoCoder/Agentless/blob/b150f28465a77a81a7f4776384957a4271f5bd69/agentless/test/run_reproduction_tests.py#L33-L65), [reproduction-test result producer](https://github.com/OpenAutoCoder/Agentless/blob/b150f28465a77a81a7f4776384957a4271f5bd69/agentless/test/run_reproduction_tests.py#L92-L130), [file-list combination](https://github.com/OpenAutoCoder/Agentless/blob/b150f28465a77a81a7f4776384957a4271f5bd69/agentless/fl/combine.py#L24-L53) and [reproduction instructions](https://github.com/OpenAutoCoder/Agentless/blob/b150f28465a77a81a7f4776384957a4271f5bd69/README_swebench.md).
- [SWE-bench submission for Agentless 1.5](https://github.com/SWE-bench/experiments/tree/7639de41cdb526af5e96f85e591d725f76ef1cc1/evaluation/lite/20241028_agentless-1.5_gpt4o), with the official grader results.
- mini-SWE-agent v2.4.6 source: [benchmark configuration](https://github.com/SWE-agent/mini-SWE-agent/blob/a83fcae82d2a08f0ee0c688f9d137b3566c097f8/src/minisweagent/config/benchmarks/swebench.yaml#L75-L161), [controller](https://github.com/SWE-agent/mini-SWE-agent/blob/a83fcae82d2a08f0ee0c688f9d137b3566c097f8/src/minisweagent/agents/default.py#L88-L190), [Docker adapter](https://github.com/SWE-agent/mini-SWE-agent/blob/a83fcae82d2a08f0ee0c688f9d137b3566c097f8/src/minisweagent/environments/docker.py#L101-L150) and [local adapter](https://github.com/SWE-agent/mini-SWE-agent/blob/a83fcae82d2a08f0ee0c688f9d137b3566c097f8/src/minisweagent/environments/local.py#L19-L92).
- Codex CLI 0.91.0 source: [tagged tree](https://github.com/openai/codex/tree/3684bc646e0f1123e76a90f03cfb1111358f1aa1), [session loop](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/codex.rs#L2902-L3024), [turn loop](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/codex.rs#L2923-L3008), [prompt assembly](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/codex.rs#L3135-L3181), [stream and collection](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/codex.rs#L3324-L3391), [provider retry](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/codex.rs#L3183-L3240), [dispatch locking](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/tools/parallel.rs#L48-L104), [host orchestrator](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/tools/orchestrator.rs#L35-L158), [process manager](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/unified_exec/process_manager.rs#L162-L328), [compaction](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/compact_remote.rs#L43-L81), [history normalization](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/context_manager/normalize.rs#L14-L95), [rollout persistence policy](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/rollout/policy.rs#L5-L66) and [MCP tool sorting](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/tools/spec.rs#L1367-L1387).
- OpenAI, [Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) (January 2026), a builder's account of the loop, MCP enforcement and prompt caching.
- OpenAI, [Harness engineering](https://openai.com/index/harness-engineering/) (February 2026), a deployment account of per-worktree startup and observability.
- OpenAI, [Why we no longer evaluate SWE-bench Verified](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) (February 2026), the audit of 138 issues.
- METR, [Many SWE-bench-passing PRs would not be merged into main](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/) (March 2026), maintainer review of agent and human patches.
- [ProgramBench paper](https://arxiv.org/abs/2605.03546) (May 2026) and the [authors' evaluation design](https://programbench.com/).
- Matplotlib's [upstream regression test for hidden 3D axes](https://github.com/matplotlib/matplotlib/blob/345d4ca44334c18f844bb3db644437ec4225ec3d/lib/mpl_toolkits/tests/test_mplot3d.py#L22-L31), the [version-info change](https://github.com/matplotlib/matplotlib/pull/18869) and its [version tests](https://github.com/matplotlib/matplotlib/blob/adbc5c5294444c7f6c030ca2e765807ecdbed423/lib/matplotlib/tests/test_matplotlib.py#L8-L20).
- The original SymPy issues for the [loss, 17655](https://github.com/sympy/sympy/issues/17116), and the [gain, 24909](https://github.com/sympy/sympy/issues/24832); the [pinned SWE-bench Lite task records](https://huggingface.co/datasets/princeton-nlp/SWE-bench_Lite/tree/6ec7bb89b9342f664a54a6e0a6ea6501d3437cc2).
- [[repo:experiments/coding/README.md|Experiment: what a selected patch says about verification]], the Agentless replay and evidence audit, with its [[repo:experiments/coding/selected_patch_evidence.csv|300-row evidence table]].
- [[repo:experiments/selection-outcomes/README.md|Experiment: which Agentless selection changes actually helped?]], the bounds, SymPy reference tests, generated-script runs and historical join.
- [[repo:experiments/evaluation/README.md|Experiment: reading a harness comparison one task at a time]], the HAL comparison, explained in full in [[cht:evaluating-harnesses]].
