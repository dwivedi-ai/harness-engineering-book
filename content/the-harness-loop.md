---
summary: >-
  Every harness runs some version of one loop: observe the world, project a model view, take the
  model's proposal, validate and dispatch it, check the result, then continue, deliver or
  escalate. This chapter walks through that loop and names four events to tell apart when a task
  fails. It then gives three questions that separate loops that look alike on paper: can the
  actor address the target, can the observer see the failure that matters, and is the evidence
  still current?
---

In one archived benchmark run, a coding agent was given 50 real GitHub issues and solved none of them. A dashboard that shows only scores invites an obvious conclusion: the agent wrote 50 bad patches. The run's trace says something else. The benchmark's grader received 49 empty patches and one error. On the 49 tasks the trace covers, the model never once returned an action in the structured form the harness could execute, so no edit reached a repository and no test ever judged a patch. The failure was real, but it happened somewhere other than where the score pointed.

To find failures like this one, you need a picture of the harness that has distinct places where things can go wrong, and the habit of asking which place broke before you choose a fix. This chapter gives you both. It walks through the harness loop step by step, from observing the world to deciding whether to continue. It then names four events that a failed task can hide, and shows two real cases that fail at opposite ends of that list. Next come three questions that separate loops that look alike on paper. The chapter ends with a preview of a theme the rest of the book develops: a "pass" can mean very different things depending on where in the loop it happened.

[[cht:what-is-a-harness]] defined the harness by the decisions it makes: what the model sees, what it can change, what survives an interruption and what evidence is enough to deliver. This chapter shows where in a running loop each of those decisions takes effect. The vocabulary it introduces (observation, projection, proposal, the four events and the three questions) is the vocabulary that later chapters use to diagnose almost every failure.

## The loop, step by step

[[fig:harness-loop]] shows the loop as a causal model: each arrow means "this influences that". It is this study's own synthesis, meant as a shared picture for engineering reviews, not a claim about how any particular product is built. Real systems merge some steps, skip others or run several loops at once, but every harness in this book can be read against this picture.

::: figure {#fig:harness-loop src="the-harness-loop--loop" wide}
**The harness loop.** The numbers match the steps in the text. Along the top, the harness reads part of the world (2), projects it into a model view (3), takes the model's proposal (4) and validates and dispatches it (5), so that the world changes (6). The dispatch returns a typed outcome, which the harness records in its run state. Along the bottom, an acceptance check observes the world independently (7), and the harness decides to continue, deliver or escalate (8). The model reaches the world only through the projection and the dispatcher.
:::

Read the steps with the minimal coding agent from Chapter 1 in mind: a model that edits a repository through tools to fix the Matplotlib bug in which hidden 3D axes still appeared in the rendered figure.

1. **The world.** The world holds the artifact being worked on (here, the repository), the user, and any external services the task touches. It is *versioned*: the code at one commit is not the code at the next. Anything the harness learns about the world is about one version of it.
2. **Observation.** The harness reads part of the world back: a file, a test log, a rendered image, a row in a database. An **observation** is whatever the harness reads back from the world. In the minimal agent, the output of a shell command is an observation.
3. **Projection.** The harness then decides which observations, instructions and history the model actually receives on this call. This selected input is the **projection**, also called the **model view**. It is always smaller than everything the harness knows. In the minimal agent, this is the line `view = select what the model should see from history`.
4. **Proposal.** The model returns a proposal: a tool call, an edit or a final answer such as "done". A proposal is a request. Nothing has happened in the world yet.
5. **Validate and dispatch.** The harness checks the proposal against the user's authority (may this user do this?) and against the tool's contract (is the call well formed, and does it name a real target?). If the proposal passes, the harness performs it. If it fails, the harness rejects it with an error, which the model can see on a later call.
6. **The world changes.** The action takes effect: a file is edited, a job is submitted, a message is sent. The harness records what the dispatch returned. Another observation closes the loop if the result should influence the next decision.
7. **Acceptance check.** A [[g:verifier]] checks whether the result is acceptable. The verifier may see the world quite differently from the model. It may run tests the model never saw, look at a rendered image instead of source code, or ask a person.
8. **Decide.** The harness decides whether to continue, deliver the result to the user, or escalate to a human. That decision updates the harness's run state, and the loop either goes around again or ends.

The wide box in the middle of the figure is the harness's **policy and run state**. The policy is the set of rules that govern the loop: what goes into a model view, which actions are permitted, what counts as acceptance and how much may be spent. The run state is what the harness knows about this run so far: the user's task and authority, the history of proposals and outcomes, and the decisions already taken. Notice where the user enters. The user's task and authority come into the loop through the harness's run state, not through the model. A model can repeat what the user asked for, but it is the harness that holds the record of what the user actually asked for and is allowed to do.

Step 6 hides a detail that later chapters treat as central. When the harness dispatches an action, it needs to learn what happened, and "it worked" is often not a precise enough answer. A request can be refused, find that its target changed since it was read, be accepted but not yet finished, take effect, or end in a state where nobody can tell whether it took effect. [[cht:actions-and-tools]] recommends that every write return a [[g:typed-outcome]] that says which of these happened (`rejected`, `stale`, `pending`, `applied` or `unknown`), because a successful transport response such as an HTTP 200 can carry any of them [[ev:design]]. Whatever the harness records at this step is what it will rely on if the process dies and has to resume, which is the subject of [[cht:execution-and-recovery]].

### Two features that are easy to miss

First, **the model touches the world only through steps 3 and 5.** It sees the world only through the projection, and it changes the world only through the dispatcher. Anything left out of the projection cannot influence the next proposal. Any proposal the dispatcher rejects never takes effect. These are the two places where a harness exerts most of its control over the model, which is why [[cht:context-and-memory]] and [[cht:actions-and-tools]] are devoted to them.

Second, **the acceptance check in step 7 may observe something completely different from what the model saw in step 3.** Often this is deliberate. As Chapter 1 explained, a check the agent cannot see is better evidence than one it could shape its work to pass. But it also means the model and the verifier can disagree without either of them being broken. In the Matplotlib case, the generated [[g:reproduction-test|reproduction test]] looked at the figure's internal list of axes, while Matplotlib's upstream test looked at the pixels of the rendered figure. The same patch received opposite verdicts because the two checks observed different things.

### The same steps in a fixed pipeline

The loop does not have to be a single agent cycling through tool calls. Agentless, the fixed repair pipeline from Chapter 1, contains the same steps arranged differently. It observes the repository, builds a separate prompt (a projection) for each stage, collects proposals in the form of candidate patches and generated reproduction tests, runs tests on the candidates, and uses a ranking rule to choose one candidate to submit. The benchmark's grader then plays the part of the independent acceptance check. What differs from the minimal agent is who decides the next step. In Agentless the application fixes the order of the stages. In a model-directed loop, each proposal chooses the next action. The diagnostic tools in the rest of this chapter apply to both.

## Four events to tell apart when something fails

When a task fails, the cause could sit at any step of the loop. To find it, an engineer needs to distinguish at least four events.

::: table {#tab:four-events}
**Four events to tell apart.** Each row is a separate claim about a run, and each needs its own evidence. A failed task means at least one of them did not happen.

| # | Event | Example question |
| --- | --- | --- |
| 1 | The model proposed something sensible | Did a usable action come back at all? |
| 2 | The tool performed the intended operation | Did the edit apply to the right object? |
| 3 | The resulting artifact satisfied the requirement | Does the figure actually look right? |
| 4 | The delivered version was the version inspected | Is the thing the user got the thing we checked? |
:::

Each event needs a different kind of evidence. For event 1, the evidence is the raw response the harness received from the model, and whether it contained a well-formed action. For event 2, it is what the tool returned and, better, a read-back of the target after the action: did the intended object change, and did anything else change with it? For event 3, it is a check that observes the property the user cares about, such as the rendered figure. For event 4, it is an identity, such as a revision number or a content hash, that shows the delivered artifact is the same one that was inspected.

The important point is that **evidence for one event can say almost nothing about the next.** A well-formed tool call says nothing about whether the edit landed on the right object. An edit that landed correctly says nothing about whether the figure now looks right. A figure that looked right when it was inspected says nothing about the file the user received, unless the harness can show that the two are the same. Two real cases, shown in [[fig:two-failures]], fail at opposite ends of this list.

::: figure {#fig:two-failures src="the-harness-loop--two-failures"}
**Two failures at opposite ends of the four events.** In the HAL run, no structured action ever came back from the model, so events 2 to 4 were never reached. In VFLM, the inspected draft can pass events 1 to 3, and the failure can come only at event 4, when the delivered SVG is not the one that was rendered and seen.
:::

### Failure at the first boundary: a run that never acted

The run from the opening of this chapter comes from Princeton's HAL, an evaluation harness and public leaderboard that runs many agents on standard benchmarks under controlled conditions and reports their scores and costs. One HAL leaderboard uses SWE-bench Verified Mini, a 50-task subset of the SWE-bench Verified coding benchmark (25 Django issues and 25 Sphinx issues). Like SWE-bench Lite, it gives the agent a real issue and a repository and grades the patch with tests the agent never sees. HAL runs several agent designs on these tasks and calls each design a [[g:scaffold]]. One scaffold is SWE-Agent, built on the SWE-agent project described in Chapter 1. Another is HAL's own general-purpose agent, HAL Generalist.

Among the 15 model labels that this leaderboard ran under both scaffolds, SWE-Agent scored higher than HAL Generalist for all but one. The exception was DeepSeek R1: under SWE-Agent it scored 0 out of 50, while HAL Generalist with the same model solved 3 tasks. Because this one row reversed the usual ordering, this study audited the archived trace of the 0-out-of-50 run [[ev:reanalysis]]. The run's configuration required the model to act through structured function calls. A structured tool call is a part of the model's response, separate from its text, that names a tool and gives its arguments in a machine-readable form. It is what the harness's dispatcher executes. Here is what the archive shows:

- The grader received 49 empty patches and hit one error. No task was graded to completion.
- The archive holds 147 requests to the model provider for those 49 tasks, three for each task.
- Every request offered the same three tools: a bash shell, a string-replacement file editor and a submit action. Zero responses contained a structured tool call.
- 98 of the requests ended with the [[g:adapter|adapter]]'s correction, a message asking the model for the missing tool call.
- Of the 147 responses, 77 ended normally (finish reason `stop`) and 70 ended because they reached the output length limit (finish reason `length`).

So the investigation stops at event 1. No action ever reached the repository, so no patch was ever tested. The records do not show *why* the structured calls were missing. The model's weights, the provider's serving stack, the serialization of the tool definitions, the prompt format and the length limits all remain possible causes. But calling these 50 failures a measure of the agent's skill at repairing repositories would hide the mechanism the trace reveals. They still count as failures for anyone who chooses this configuration. The point is that the fix lies in the [[g:action-protocol|action protocol]], not in repair reasoning. [[cht:evaluating-harnesses]] explains this audit in full, together with the leaderboard comparison it came from.

### Failure at the last boundary: an inspected draft that was not delivered

VFLM is a research system that places text over a background image. It receives the image and the text that must appear, and writes an SVG layout. During inference the model can ask to see a draft: it issues a render request that contains a complete candidate SVG, the inference driver renders that SVG over the background image, and the resulting picture goes back into the conversation so the model can revise. The model's final answer, however, is extracted from the conversation and rendered separately. In the driver's source code, nothing requires the final SVG to be the last candidate the model inspected, and nothing requires a quality judgment on the final render [[ev:source]].

Here events 1 to 3 may all look fine for the inspected candidate. The model proposed a render, the render happened, and the image the model saw may have been exactly right. Event 4 is where it can fail: the SVG that is delivered may not be the SVG that was inspected. [[cht:case-design]] walks through VFLM in full.

The fixes for these two failures have nothing in common. The HAL run needs a working tool-call path from the model, through the provider and the client, to the dispatcher. VFLM needs the delivered artifact to be the inspected one, for example by rendering and checking the exact final answer. Improving one does nothing for the other. That is why it pays to name the event before choosing a fix.

In practice, naming the event requires a record at each boundary [[ev:design]]. For event 1, keep the raw model response and whether it contained a usable action. For event 2, keep the dispatched request, the outcome the tool returned and a read-back of the target. For event 3, keep what the acceptance check observed and which version it ran against. For event 4, keep an identity for both the inspected artifact and the delivered one. [[cht:observability-and-cost]] describes the [[g:minimum-trace|minimum trace]] a harness should keep.

## Three questions that separate similar-looking loops

Two harnesses can both be described as "the model edits, then a checker runs" and still behave very differently. Three questions expose the difference. The first is about the action side of the loop (steps 4 to 6). The second is about the observation side (steps 2 and 7). The third is about time.

### Can the actor address the thing that must change?

Every action interface exposes some controls and not others. Shell commands, a patch to a program's syntax tree, a native object edit in a design tool and a request to a text-to-video generator each let the actor reach different things. The property that matters is **addressability**: whether the actor can name and change exactly the thing that must change.

A useful test is to ask: **do two *different* intended edits collapse into the *same* action?** If they do, the interface cannot express the difference between them, and no amount of model skill can recover it. Two examples:

- A video generator may accept a reference for the subject but offer no control over timing. Suppose the user wants an audio cue to land a fraction of a second earlier. Every timing the user could want becomes the same request to the generator, because the request has no input for timing. The precise fix belongs in the timeline editor, which can address the cue directly. Retrying the generator instead may destroy a take the user had already approved.
- A design editor keeps a native object graph: its own structured record of the shapes, text and groups in a document. Acting on that graph gives an agent access to relationships hidden behind the pixels, such as which shape is the caption and which group it belongs to. But the graph can omit what a viewer actually sees, such as the exact font treatment or clipping. So the graph is the right place to make the edit, and a render is still needed to check the visible result.

The case studies on [[ch:case-coding|coding]], [[ch:case-design|design]] and [[ch:case-video|video]] show these differences in real systems, and [[cht:actions-and-tools]] turns them into rules for designing tools.

### Can the observer tell a good state from the failure that matters?

Sometimes two possible worlds produce the *same* observation but need *opposite* decisions. Three examples:

- A hidden axes object can stay in a figure's list of axes while being correctly invisible in the render. This is the Matplotlib case.
- A design brief may allow either of two layouts, and only the user's preference can tell which one is wanted.
- Two identical frames at the boundaries of a video shot can surround very different motion in between.

[[fig:equivalent-pair]] works through the first example. Before the fix, the hidden axes is in the figure's list and is drawn. After the submitted fix, it is still in the list but is not drawn. A check that only inspects the list sees two entries in both worlds. One world is the bug and the other is the fix, so they need opposite verdicts, and that check cannot give them.

::: figure {#fig:equivalent-pair src="the-harness-loop--equivalent-pair"}
**An observationally equivalent pair from the Matplotlib case.** The buggy figure and the fixed figure both keep the hidden axes in the figure's list, so a check that inspects the list sees the same thing in both. Only an observation of the rendered image separates the bug from the fix.
:::

In such cases, **adding another critic with the same observation does not help.** A second test that also inspects the list, or a second model judge that reads the same output, is missing the same information as the first. If the two agree, that only shows they share a blind spot. What helps is a *different* observation that carries the missing information: a render, a trajectory (the recorded sequence of steps), a simulated action, or a targeted question to the user. Each of the three examples has its own remedy. The hidden axes needs a render. The two acceptable layouts need a question to the user. The motion between two boundary frames needs frames from inside the shot.

To test whether an observer has this problem, deliberately build an **observationally equivalent pair**: two states that the observer cannot distinguish but that should get different verdicts. If the observer gives both states the same verdict, you have shown that it cannot make the decision you are relying on it for. Later chapters build several such pairs. In one, an editable text title and a [[g:flattening|flattened]] image of the same title matched on all 19,200 pixels at the intended size, yet only one of them kept a title that could still be edited [[ev:demo]]. [[cht:case-design]] explains that experiment, and [[cht:verification]] collects the others.

### When does the evidence apply?

A passing check is a statement about a specific revision of the artifact, in a specific environment, under specific conditions. When any of those changes, the evidence can go stale even though the check itself was correct. Three examples:

- A model can repair a shot in a video and then, in a later step, cut away the repaired frames in the export. The check on the repaired shot passed, but the export no longer contains what was checked.
- A parallel worker can change a shared dependency after a test passed. The test result describes the old dependency.
- A summary of a long session can faithfully preserve yesterday's state while today's state has changed. The summary is accurate about the past and wrong about the present.

The remedy is to bind each piece of evidence to what was observed (which revision, which environment, which inputs) and to invalidate dependent claims when those inputs change. This is **invalidation**, and [[fig:evidence-binding]] shows the idea.

::: figure {#fig:evidence-binding src="the-harness-loop--evidence-binding"}
**Evidence bound to its inputs.** A test pass is recorded together with the source revision, dependency version and environment it ran against. When a parallel worker changes one of those inputs, the harness marks the pass as stale instead of continuing to rely on it.
:::

Build systems already solve a version of this problem for compiled files. A build system such as Make has to make two separate decisions: in what order to run the build steps (scheduling), and whether a result built earlier is still valid or must be rebuilt. Mokhov and colleagues' *Build Systems à la Carte* (2018) shows that these two decisions can be designed separately. That separation transfers to agent harnesses [[ev:deduction]]. A harness can reuse a render when the render's dependencies are known and unchanged. It must treat three cases explicitly, because for them "unchanged inputs" cannot be checked: unknown dependencies, nondeterministic services that can return a different result for the same request, and user preferences that have changed. [[cht:context-and-memory]] develops this into rules for what to keep and when to discard it.

## A preview: what a "pass" can and cannot tell you

The loop has several places where something can "pass", and they mean different things. Saltzer, Reed and Clark's **end-to-end argument** (1984) explains why. Lower layers of a system can improve local reliability, but the application still has to verify its intended outcome itself. The classic example in their paper is a file transfer: every network link can check its own data, yet the only way to know that the file arrived intact is for the receiving end to check the whole file. In a harness, a tool that reports success is a lower layer in this sense. Its report is useful, but it does not settle whether the user's goal was met.

::: table {#tab:pass-signals}
**Four signals that can "pass", and what each one establishes.** They are different claims with different evidence requirements, so treat them separately.

| Signal | What it establishes |
| --- | --- |
| A successful tool call | An interface accepted a request |
| A candidate's rank | An ordering under that selector |
| A database change | That an intended change occurred |
| A human acceptance decision | Suitability and ownership |
:::

This study's replay of the Agentless ranker on SWE-bench Lite shows why the distinction matters [[ev:reanalysis]]. Agentless chooses among candidate patches partly by running reproduction tests that the model itself generated. Of the 87 submitted patches whose generated reproduction tests passed, 38 were unresolved by the benchmark's held-out tests. Of the 123 submitted patches whose generated reproduction tests failed, 26 were resolved. (The remaining 90 of the 300 submissions had no reproduction results at all, or were empty.) So a pass on the generated test was far from proof of a fix, and a fail was not proof of a broken one.

Feedback gathered during the search, like this, can still be useful for *choosing* the next candidate: it is better than nothing for ranking. It is weaker evidence for *delivering* a candidate to a user as done. [[cht:case-coding]] explains the replay in full, and [[cht:verification]] builds on the difference between selecting a candidate and delivering it.

::: source-note
The source chapter calls both the Agentless replay and the HAL trace audit "our reproduction". The study's experiment index lists both as re-analyses: they re-ran released code on released inputs, or read archived traces, without re-running the original systems. This chapter uses the re-analysis label for both, as [[ch:case-coding]] and [[ch:evaluating-harnesses]] do.
:::

::: takeaways
- The harness loop is: observe the world, project a model view, get a proposal, validate and dispatch it, observe the effect, check acceptance, then continue, deliver or escalate. The harness records a typed outcome and its decisions in run state that it owns.
- The model touches the world only through the projection and the dispatcher. The acceptance check may observe something entirely different from what the model saw.
- Diagnose a failure by naming which of four events broke: a sensible proposal, the intended operation, a satisfied requirement, or delivery of the version that was inspected. Evidence for one says almost nothing about the next, and fixes at different boundaries rarely overlap.
- Ask three questions of any loop: can the actor address the thing that must change, can the observer distinguish the failure that matters, and is the evidence still current for the version being delivered?
- Another critic with the same observation shares the same blind spot. Test an observer by building an observationally equivalent pair, and fix it with a different observation.
- A tool success, a rank, a state change and a human acceptance are different kinds of evidence. A generated test that passed is useful for choosing a candidate but weak for delivering it.
:::

## Check your understanding

::: exercise
An agent reports "edit applied", but the file is unchanged. Which of the four events failed, and what would you log to confirm it?

---

Event 2 failed: the tool did not perform the intended operation, or performed it on the wrong object. Event 1 succeeded, because a usable action came back and was dispatched. The "edit applied" message is the tool's own report, which establishes only that an interface accepted a request.

To confirm it, log the dispatched request (the target path or object ID, the expected version and the parameters), the outcome the tool returned, and a read-back of the target after the action, for example the file's content hash before and after. If the hash did not change, the edit never landed. If another file changed instead, the edit addressed the wrong object. A typed outcome would help here: a tool that can return `stale` or `unknown` instead of a bare success makes this kind of failure visible at the moment it happens.
:::

::: exercise
Construct an observationally equivalent pair for a chart-generating agent whose checker only confirms that the chart code runs.

---

Take two programs that both run without error and produce a chart. In the first, the chart computes the quantity the user asked for, for example the average rate per group. In the second, it computes a different quantity from the same data, for example a pooled rate that weights large groups more heavily, or it plots the wrong column. The checker observes only "the code ran", so it sees the same thing in both worlds. The user needs opposite verdicts: accept the first, reject the second.

The pair shows that the checker cannot decide correctness. A different observation is needed, such as a check of the computed values against an independent calculation, a test on data built so that the two quantities disagree, or a question to the user about which quantity they mean.
:::

::: exercise
A design agent's text passed a readability check yesterday. Today a teammate changed the background image. Is yesterday's evidence still valid? What should have been recorded to decide automatically?

---

No, not without re-checking. Readability of text over an image depends on the image, so the check was about yesterday's background. The evidence is stale until the text is rendered over the new background and checked again.

To decide automatically, the harness should have recorded the check's result together with everything it depended on: the revision of the text object, the identity of the background image (a revision or content hash), the fonts, the renderer and the viewport. When the background's identity changes, the harness can see that an input of the readability pass has changed and invalidate it. Without that record, the harness cannot tell which passes a change affects, and it either re-checks everything or trusts stale evidence.
:::

::: exercise
To catch more layout errors, a team adds a second model judge that looks at the same screenshot as the first. Why might this fail to help, and what would you suggest instead?

---

If the errors that slip through are ones the screenshot cannot show, the second judge is missing the same information as the first. Examples are text that has been flattened into pixels and can no longer be edited, a layout that matches one acceptable option when the user wanted the other, or a defect that appears only at another size. The two judges may agree, but their agreement only shows that they share a blind spot.

First build an observationally equivalent pair for the failures you care about, and check whether the current judge can separate them. If it cannot, add a different observation rather than another judge: a query of the native document structure for editability, a render at another scale or in the delivery environment, or a targeted question to the user for a preference.
:::

## Sources

- [[repo:experiments/evaluation/README.md|Experiment: reading a harness comparison one task at a time]], this study's re-analysis of HAL's SWE-bench Verified Mini leaderboard and its audit of the DeepSeek R1 trace. Explained in full in [[cht:evaluating-harnesses]].
- [[repo:experiments/coding/README.md|Experiment: what a selected patch says about verification]], this study's replay of the Agentless v1.5.0 selection on SWE-bench Lite. Explained in full in [[cht:case-coding]].
- Kapoor et al., [HAL](https://arxiv.org/html/2510.11977v1) (October 2025), and the [SWE-bench Verified Mini leaderboard](https://hal.cs.princeton.edu/swebench_verified_mini).
- The [VFLM inference driver](https://github.com/FolSpark/VFLM/blob/79cd0e5877fb2180d7064ec5e57b6b13177f0acc/infer_mymodel_format_v3.py#L148-L275) at its June 9, 2026 revision, and Guo et al., [the VFLM paper](https://arxiv.org/html/2603.22187v1) (March 2026). Covered in [[cht:case-design]].
- Saltzer, Reed and Clark, [End-to-End Arguments in System Design](https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf) (1984).
- Mokhov et al., [Build Systems à la Carte](https://www.microsoft.com/en-us/research/publication/build-systems-la-carte/) (2018), for separating scheduling from deciding whether a result must be rebuilt.
- [[repo:experiments/visual/editability.md|Experiment: can a pixel check tell editable text from flattened text?]], the pixel-identical title pair. Explained in full in [[cht:case-design]].
