---
summary: >-
  A starting procedure for building or changing a harness. Begin from a real failure, not a
  framework: walk through real tasks by hand, name which of the four events failed, and run the
  test that tells competing explanations apart before adding machinery. Then write the work and
  its proof as one application-owned record, choose a control topology and a baseline that fit
  the task, and decide what stays inside your product before delegating to an existing agent.
---

Suppose your coding agent scores 0 out of 50 on a benchmark. The obvious responses are to write a better prompt, switch to a stronger model, or add a second model that reviews each patch before it is submitted. For the run in [[ch:the-harness-loop]] that scored exactly that, a reviewer would have had nothing to review. The trace showed that the model never returned a structured tool call, so no patch was ever written. The failure sat in the path that carries the model's actions to the dispatcher. The records cannot say which part of that path broke (the model's weights, the provider's serving, the serialization of the tool definitions, the prompt format or the length limits), so a new prompt or a new model would have been a guess, not a diagnosis.

The lesson generalizes. Harness changes are expensive to build and to maintain, and a change aimed at one boundary of the loop rarely fixes a failure at another. So the order in which you make design decisions matters. This chapter gives a starting procedure for building or changing a harness. It begins from a real failure instead of a framework choice. It then shows how to pick the first change worth trying, how to write down the work and the proof of that work together, how to choose a control topology that fits the task, and where to draw the line between your product and an existing agent you build on.

This chapter opens the part of the book about building harnesses. Part I explained what a harness is, how its loop runs and why capability cannot be split cleanly between model and harness. The chapters after this one go deeper into each piece of the procedure: actions and tools, context and memory, execution and recovery, verification, authority, parallel work, and observability and cost. The last of them follows one record from this chapter through a complete worked example.

The procedures and records here are the study's design recommendations, derived from the case studies [[ev:design]]. The example records are illustrative, not taken from a running system. [[fig:method]] shows the procedure as a whole.

::: figure {#fig:method src="design-method--method" wide}
**The design procedure in six steps.** Each step narrows the next: the walk-through supplies a real failure, naming the event points to one boundary in the loop, and the discriminating test decides whether a change is worth building. Only then do the record, the topology and the ownership boundary get designed.
:::

## Start from a real failure

Before you write any harness code, find out what a competent person actually does with the task. For a new system, pick three tasks:

1. an ordinary task,
2. an ambiguous task, and
3. a task that gets interrupted halfway through a write.

Each of the three exercises a different part of the harness. The ordinary task shows the main path: what the person looks at, which tools they use and how they decide they are done. The ambiguous task shows where the person has to stop and ask, or choose between readings, which is a decision the harness will have to support. The interrupted task shows what has to survive a crash: halfway through a write, part of the change may already be in the world, and the person resuming has to find out which part.

Walk through each one by hand, using the same tools the agent would have. Do not use anything the agent will not get, such as a graphical debugger or a colleague's memory. Write down the exact observation that made you change course. That observation is what the harness must eventually deliver to the model. In the Matplotlib story from [[ch:what-is-a-harness]], for example, the observation that settles whether the bug is fixed is the rendered figure, not the figure's internal list of axes. A person walking through that task by hand would look at the picture, and the walk-through would show that the harness needs to render one [[ev:deduction]].

A cheap baseline helps here. Run a cheap model plus a fixed workflow (a sequence of steps the application runs in a set order) on the same tasks. The places where it fails show which parts of your manual walk-through still depend on a human operator: a judgment you made without noticing, or an observation you took for granted. Those are the parts the harness has to supply.

## Diagnose before you build

A failed task hides several separate events. When you diagnose one, distinguish at least the four that [[cht:the-harness-loop]] explains in detail:

1. The model proposed something sensible.
2. The tool performed the intended operation.
3. The resulting artifact satisfied the requirement.
4. The delivered version was the version inspected.

Evidence for one event can say almost nothing about the next. Two examples show how different the fixes can be.

**The HAL run stopped at the first boundary** [[ev:reanalysis]]. On HAL, Princeton's public leaderboard for agents, SWE-Agent with DeepSeek R1 scored 0 out of 50 coding tasks. The archived trace shows why. The grader received 49 empty patches and one error. The archive holds 147 requests to the model provider for those 49 tasks, each offering the same three tools, and zero responses contained a structured tool call. So no tool ever ran. [[cht:evaluating-harnesses]] explains this audit in full.

**VFLM can fail at the last boundary** [[ev:source]]. VFLM is a research system that writes SVG layouts for text over a background image. During inference the model can request a render of an intermediate draft and look at the result. But the model can then write a different SVG as its final answer, and nothing in the inference driver requires the final answer to be the draft it inspected. So the inspected version need not be the delivered one. [[cht:case-design]] walks through it.

The first needs a fix to the [[g:action-protocol|action protocol]]: the path from the model's response, through the provider and the client, to the dispatcher. The second needs a check on the final artifact. Neither fix helps the other. A better reviewer would not have produced a single tool call in the HAL run, and a repaired tool-call path would not make VFLM's delivered SVG match the one it looked at.

## Choose where to spend complexity

Once you have a symptom, run a test that tells the competing explanations apart before you add machinery. A symptom usually has more than one possible cause, and each cause calls for a different change. The test should be the cheapest observation that separates them. [[tab:symptoms]] lists common symptoms, the first test worth running, and the change to try if the test confirms the diagnosis.

::: table {#tab:symptoms wide}
**Symptoms, the test that discriminates, and the change worth trying.** Each row ties a symptom to one boundary in the loop. The fourth column names the cheaper explanation to rule out first, or the limit of the fix.

| Symptom | First test that discriminates | Change worth trying if confirmed | Cost or competing explanation | See |
| --- | --- | --- | --- | --- |
| Model talks fluently and never acts | Inspect the response the real client received, then the dispatcher input, then the resulting effect | Repair tool-schema or provider-path compatibility. Add a fixture that runs through the whole stack. | A model with a valid tool interface can still choose to finish early. | [[ch:evaluating-harnesses]] |
| Plausible candidates, poor choice | Blindly grade a sample of rejected candidates. Record whether a good candidate existed. | If good candidates are repeatedly rejected, invest in a different observation or selector. | Sampling more proposals cannot fix a selector that systematically prefers the wrong property. | [[ch:case-coding]] |
| Files survive a restart, obligations disappear | Interrupt after an edit but before its independent acceptance check | Persist unresolved obligations and their evidence references, then rebuild the model's view. | Larger summaries can hide a stale assumption. | [[ch:case-context]] |
| Browser output succeeds but looks wrong | Save and reopen the actual native artifact. Render it in the delivery environment and inspect it. | Address native objects for edits. Use render observations for visual effects. | A second image judge cannot see broken interactivity or uneditable flattened text from pixels alone. | [[ch:case-design]] |
| Video frames look good individually, but action or pacing is wrong | Play the cut with sound. Locate the required event over an interval. | Record time ranges, shot dependencies and direction of motion. Sample where the assertion can be tested. | Sampling only at boundaries misses defects in the middle of a shot. | [[ch:case-video]] |
| Multiple workers repeat the same diagnosis | Compare read sets, proposed fixes and shared failing tests | Supply a differential oracle or split the diagnosis into disjoint partitions before adding workers. | Some failures that cross partitions only appear after integration. | [[ch:parallel-work]] |
| Duplicate jobs or unexplained charges | Interrupt just before and just after a tool commit. Reconcile the ledger against the provider. | Persist an identity for each effect. Require a conditional commit or provider deduplication. | A provider's key can expire. A local retry budget only bounds duplicates. | [[ch:execution-and-recovery]] |
:::

The last column matters as much as the third. It names the cheaper explanation you should rule out first, or the limit of the fix. Take the first row. If the model never acts, the obvious suspect is the tool definitions. But a model with a perfectly valid tool interface can still decide to finish early, and those two causes need different changes. Looking at the raw response the client received, and then at what reached the dispatcher, tells them apart.

Some terms in the table are worth unpacking. A *differential oracle* is a second implementation you trust, used to localize a failure by comparing outputs: when the two disagree on one input, that input points at the defect. A worker's [[g:read-set|read set]] is the set of files or objects it looked at. If several workers have the same read set and propose the same fix, adding more workers will not find anything new. A *conditional commit* is a write that succeeds only if the target is still at the version the writer expected, so a stale retry fails instead of applying twice. [[cht:parallel-work]] and [[cht:execution-and-recovery]] develop these.

### What the cited experiments show

Four rows of the table rest on experiments from this study. Each is explained in full in its own chapter; here is what each one found.

**Plausible candidates, poor choice: the Agentless replay** [[ev:reanalysis]]. Agentless, the fixed repair pipeline from [[ch:what-is-a-harness]], generates several candidate patches per issue and chooses one partly by running [[g:reproduction-test|reproduction tests]] that the model itself wrote. This study replayed Agentless's released selection code on its released data for all 300 SWE-bench Lite tasks and matched every one of its 300 published choices. Then it checked the chosen patches against the benchmark's results. Of the 87 submitted patches whose generated reproduction tests all passed, 38 were unresolved. Of the 123 whose generated tests all failed, 26 were resolved. So the selector's evidence was weak in both directions, and sampling more candidates for the same selector to choose from would not repair that. [[cht:case-coding]] explains the replay.

**Video frames look good, pacing is wrong: the decoded-frame test** [[ev:demo]]. This study built three ten-second synthetic clips at 24 frames per second, with a scene change at frame 120 and a small marker standing in for a graphic that must stay on screen. One clip was clean. In the second, the marker disappeared for six frames around the cut (frames 117 to 122). In the third, it disappeared for six frames inside the shot (frames 151 to 156). Six broadly spaced samples caught neither defect. Six samples concentrated around the cut caught the first defect (4 of the 6 samples landed on it) and missed the second entirely. Sampling one frame per second exposed each defect in only 6 of the 24 possible phases. A checker that samples frames can be blind to a defect just because of where its samples fall. [[cht:case-video]] explains the test.

**Duplicate jobs: the recovery experiment** [[ev:demo]]. This study ran a real workflow built with LangGraph 1.0.5, a framework that runs agent workflows as graphs and saves their state in durable checkpoints. One node of the workflow submits a render job to a separate SQLite queue. The study killed the worker at three points and started a fresh worker from the workflow's durable checkpoint. When the worker died after the queue committed the job but before the checkpoint recorded it, the resumed worker submitted again. With a queue that accepts every submission, that produced 2 requests and 2 jobs. With a queue keyed by the intent, the same 2 requests produced 1 job. Killing the worker before the submission, or after the checkpoint, produced 1 job in both cases. A durable checkpoint alone does not prevent the duplicate; an identity for the effect, honored by the provider, does. [[cht:execution-and-recovery]] explains the experiment.

**Model never acts: the HAL trace.** This is the audit described in the previous section.

::: source-note
The source chapter lists all four of these experiments as "our reproduction". The study's experiment index classifies the Agentless replay and the HAL trace as re-analyses of released data, and the decoded-frame test and the recovery experiment as [[g:demonstration-by-construction|demonstrations by construction]]. This chapter uses those labels, as the chapters that own the experiments do.
:::

## Define the work and the proof together

A task description and its acceptance test should be written at the same time. If you write the task alone, the agent has no way to know when it is done. If you write the test alone, it may check the wrong thing. Writing them together forces you to say, for every part of the request, what observation would show that it was met.

Here is an example. A user editing an existing video sequence says: "Shorten the opening title to 'Winter Light', keep it editable, and give me a preview with the original timing and audio."

A sensible product can infer permission from this request to create an editable candidate and a private preview. Publishing externally is a different matter. It would need a separate authorization decision if it is ever requested, because nothing in the brief asks for it. [[cht:authority-and-safety]] discusses how to make that decision.

**Step 1: translate the brief into operations and evidence.** Resolve the objects the request touches: the title object, its parent sequence, the affected shot interval, the font assets and the audio track. Each of these must be named precisely, because both the edit and the later checks will refer to them.

**Step 2: handle ambiguity only where it costs something.** Suppose there are two plausible "opening title" objects, and changing the wrong one would cause rework. Then show their thumbnails and ask which one is meant. If the request names an object unambiguously, a routine clarification only delays the edit. The rule is to ask when a wrong guess would be expensive, not whenever a question is possible.

**Step 3: separate hard requirements from judgments.** Lock down the non-negotiable properties: the exact copy, native editability, timing and audio. Each of these can be checked mechanically. A human preference such as "still feels centered" is different. There is no mechanical check for it, and two reviewers might reasonably disagree. Review it against side-by-side renders, and record it as a judgment together with the reviewer's identity and the scope of what they approved.

**Step 4: write it down as an application-owned record.** "Application-owned" means the record lives in your application's storage, not in the model's context, so it survives restarts and the model cannot rewrite it. A compact record could look like this:

```yaml
intent: title-edit-218
actor: editing-user
allowed_effects: [create_candidate, render_private_preview]
target: {sequence: S, base_revision: r17, object: title-4}
requirements:
  - {id: copy, type: exact_text, expected: Winter Light}
  - {id: structure, type: editable_text_node, expected: title-4}
  - {id: pacing, type: compare_timeline_ranges, against: r17}
  - {id: sound, type: compare_audio_track, against: r17}
observations:
  - {kind: object_tree, revision: r17, source: editor}
  - {kind: baseline_export, revision: r17, source: renderer, asset: preview-91}
```

Read it from the top. `intent` is a [[g:stable-id|stable ID]] for this user request. `actor` is the user who asked, so authority is checked against a real person rather than the model. `allowed_effects` lists what the harness may do; publishing is absent. `target` names the sequence, the object and the revision the edit starts from. Each entry under `requirements` is one hard requirement with a check type and what it compares against: the exact text, an editable text node that is still `title-4`, and timeline ranges and an audio track that match revision `r17`. `observations` records the evidence already gathered about the starting point, an object tree from the editor and a baseline export from the renderer, so that the later checks have something to compare with. [[fig:record]] shows how the brief maps onto the record, and what stays outside it.

::: figure {#fig:record src="design-method--record" wide}
**From brief to record.** The brief becomes four parts of an application-owned record: the target, the allowed effects, the hard requirements with their checks, and baseline observations. Publishing and the "still feels centered" judgment stay outside: one needs its own authorization, the other is decided by a person and recorded at review time.
:::

Three terms in this record recur throughout this part of the book:

- A **revision** (here `r17`) names the immutable input that an operation read. Because it never changes, a later check can say exactly what it compared against.
- An **operation key** belongs to this one user intent and stays the same through retries. If the harness crashes after submitting a render and retries, the provider can recognize the second request as the same operation, as the keyed queue did in the recovery experiment above. [[cht:execution-and-recovery]] develops this.
- An **allowed effect** is something the harness may do without asking again. Neither a tool receipt nor the model's "done" message authorizes anything outside this list.

::: source-note
The source says these three terms recur "in this record", but the example record has no operation-key field. The worked example's explanation of the same record says the operation key belongs to the `intent` through retries. This chapter reads `intent: title-edit-218` as the identity that the operation key is tied to.
:::

[[cht:worked-example]] follows this record from the edit through delivery.

## Match control topology to the task

**Control topology** means who decides the next step and how work is split. The main options are a fixed workflow that the application schedules, a loop where the model picks each action, a population search, and several workers. [[fig:topologies]] sketches each one. No single topology is best. The right one depends on the shape of the work and on what makes feedback usable.

::: figure {#fig:topologies src="design-method--topologies" wide}
**Four control topologies.** In a fixed workflow the application decides the order of stages. In a model-directed loop the model picks each next action. In a population search an evaluator selects among many generated candidates. With several workers, the work is split and the results are integrated. Real systems often combine them.
:::

[[tab:topology]] matches six shapes of work to an architecture that has a reason to exist for each, says what makes feedback usable there, and says where the design stops transferring.

::: table {#tab:topology wide}
**Control topology by shape of work.** The second column is an architecture with a reason to exist for that shape, not the only possible one. The last column says where the design's lessons stop transferring.

| Shape of work | Architecture with a reason to exist | What makes feedback usable | Where transfer breaks |
| --- | --- | --- | --- |
| Bounded issue repair with testable behavior | Localize, branch candidate patches, test, rank, optionally abstain | A clean base, a preserved failing example and a regression signal | Generated tests can embody the same wrong interpretation as the patch |
| Open-ended work in an existing repo or scene | Model-directed loop with typed tools, addressable objects and a reviewable diff | Errors and rendered consequences returned on demand | Interfaces change what the model can notice. Many specialized commands add search overhead. |
| Program optimization with an inexpensive evaluator | Population search, cheap rejection, more expensive confirmation | Numeric evidence or a certificate can select among many candidates | The optimizer adapts to any blind spot in the objective. Partial successes can enter the archive. |
| Story-driven multi-shot work | Plan, condition or generate takes, inspect boundaries, edit selected media | Entity and state references, exact ranges, audio and sequence playback | A judge that sees one shot misses dependencies across cuts. Many independent samples consume a shared render budget. |
| Multi-app fulfillment | Interactive execution with scoped authority, a state diff and a receipt ledger | Access-controlled provider results and checks for collateral changes | The final state alone can hide a prohibited intermediate action or an irreversible disclosure. |
| Multi-session implementation | Task authority outside the worker, durable checkpoints, fresh context projections and acceptance gates | A recoverable artifact, explicit remaining obligations, reconciliation | Replaying a workflow cannot undo or deduplicate arbitrary provider effects. |
:::

Two rows show how to read the table. Bounded issue repair is the Agentless pattern: the task is small and has testable behavior, so it pays to generate several candidate patches, test them and rank them, and to abstain (submit nothing) when no candidate is convincing. Its weak point is in the last column. When the tests that rank the candidates were generated by the same model from the same reading of the issue, a wrong reading can pass its own test. The Agentless replay above is consistent with this: 38 of the 87 patches that passed their generated tests were unresolved. Program optimization with an inexpensive evaluator is the opposite case. When a program's quality can be scored cheaply and numerically, the harness can afford to generate very many candidates and reject most of them quickly, keeping an expensive check for the survivors. A [[g:certificate]] here is a piece of evidence that can be checked independently, such as a proof that a solution meets a constraint. But an optimizer that searches hard enough will find any blind spot in the scoring, so the objective itself has to be right.

The multi-app row is about tasks that act across several applications on a user's behalf. The AppWorld benchmark (August 2024) shows what usable feedback looks like there: it compares snapshots of the apps' state before and after a task and tests for [[g:collateral-change|collateral changes]], modifications outside what the task asked for. The last column says why that is still not enough: a final state that looks right can hide a forbidden step along the way. A later reversal can restore a database row, but it cannot recall a notification that was already delivered.

These designs can coexist. For example, one interactive editor may branch three candidates in private, ask the user for a preference, and then commit one through a serialized authority, a single component that applies changes one at a time so that two commits cannot interleave. Adding more model personas, such as a "planner" and a "critic", is only one way to add search or critique.

The case studies show these designs in practice: [[ch:case-coding]] for Agentless, [[ch:case-search-skills]] for FunSearch and Voyager, [[ch:case-support]] for multi-app customer support, and [[ch:case-execution]] for Symphony and LangGraph. For multi-worker designs, [[cht:parallel-work]] uses Anthropic's compiler project, in which parallel workers stalled on the same bug until the author changed the diagnostic oracle so that each worker received localized evidence of its own [[ev:builder]].

### Pick the baseline that matches your question

The comparison you run should match the decision you are making [[ev:design]]:

- To measure a **tool-interface** effect, compare interfaces on the same task with the same model. SWE-agent's comparison of a shell-only agent with its full interface, described in [[ch:where-capability-comes-from]], has this shape.
- To learn whether **autonomous planning** adds value on a repeated repair workload, include a fixed workflow as a baseline. If an Agentless-style pipeline does as well at lower cost, the planning is not paying for itself.
- To study **long-running collaboration**, include interruptions, ongoing processes and changes by other people. A benchmark of isolated tasks with a clean start contains none of these, so it cannot show how a harness handles them.

[[cht:case-coding]] discusses these comparisons for coding agents, and [[cht:evaluating-harnesses]] explains how to run them.

## Pick an ownership boundary before choosing a framework

Many teams build on top of an existing agent such as Claude Code or Codex instead of writing their own loop. For a team with a real native product, write one architecture decision against [[cht:existing-agents]] before choosing a framework. Name four things:

1. the customer operation that must stay inside the product,
2. the expensive search that can be delegated to the worker,
3. the artifact or service that supplies an authoritative receipt, and
4. the failure after which an automatic retry would be ambiguous.

Here is an illustration from the title-edit example. Committing the edit to the user's sequence stays in the product. Generating and trying candidate layouts can go to the worker. The editor's new revision number and the renderer's export are the authoritative receipts. A render job submitted just before a crash, with no response, is the failure after which a blind retry could produce a duplicate. Naming these four things settles which records your product must keep regardless of what the worker reports.

Verify that decision with one scripted worker response and one read-back of a real artifact. The scripted response checks that your product handles what the worker actually sends; the read-back checks that the artifact in the world is what the receipt claims. [[cht:github-action]] shows how a reviewer's output becomes an external effect in deployed software.

::: takeaways
- Start from a real failure and the artifact the user would accept, not from a framework. Walk through an ordinary, an ambiguous and an interrupted task by hand, and note the observation that changed your course.
- Separate the four events (proposal, operation, artifact, delivery) before choosing a fix. Fixes for different boundaries rarely overlap.
- Run the cheapest test that tells competing explanations apart before adding machinery, and rule out the cheaper explanation first.
- Write the task and its proof as one application-owned record: target, base revision, allowed effects and hard requirements, with judgments recorded separately when a person makes them.
- Choose control topology by the shape of the work and by what makes feedback usable, and pick a baseline that matches the question you are asking.
- Before building on an existing agent, decide which operation stays in your product, what can be delegated, what supplies the authoritative receipt and where a retry becomes ambiguous.
:::

## Check your understanding

::: exercise
An agent produces a fluent explanation of a fix but the repository never changes. Which of the four events failed, and what is the first thing you would inspect?

---

The failure is at event 1 or event 2: either no usable action came back from the model, or an action came back and the tool did not perform the intended operation. The fluent explanation is not evidence of either, because text is not an action.

Inspect the raw response the real client received first. Did it contain a structured tool call at all? In the HAL run, none of the 147 responses did. If a tool call is there, inspect what reached the dispatcher, and then read back the target to see whether the file changed. Keep the competing explanation in mind: a model with a valid tool interface can also choose to finish early, which calls for a different fix from a broken tool-call path.
:::

::: exercise
Why does the example record list "still feels centered" as a judgment rather than a requirement?

---

Because there is no mechanical check for it. Each hard requirement in the record has a check type and something to compare against: exact text, an editable text node, timeline ranges and audio matching revision `r17`. "Still feels centered" is a human preference. Two reasonable reviewers could disagree, and the answer depends on taste and context.

So it is handled differently. A person reviews it against side-by-side renders, and the decision is recorded as a judgment with the reviewer's identity and scope. That keeps the record honest about what was verified automatically and what was decided by someone, and by whom.
:::

::: exercise
Your agent picks a poor patch even though the candidate pool looks plausible. Why is sampling more candidates not the first fix?

---

Because the failure may be in the selector, not in the pool. If the selector systematically prefers the wrong property, more candidates just give it more chances to choose a wrong one. The Agentless replay shows how weak a selector's evidence can be: 38 of the 87 submitted patches whose generated reproduction tests passed were still unresolved by the benchmark.

The first test is to blindly grade a sample of the rejected candidates and record whether a good one existed. If good candidates are repeatedly rejected, invest in a different observation or a different selector. Only if good candidates are rarely present does sampling more of them make sense.
:::

::: exercise
Give an example where a fixed workflow would be a better baseline than a model-directed loop.

---

A repeated repair workload of bounded issues with testable behavior, such as SWE-bench-style bug fixing. If you want to know whether letting the model plan its own steps adds value, compare it with a fixed workflow such as Agentless, which localizes, generates candidates, tests and ranks in a set order. If the fixed workflow matches the agent at lower cost, autonomous planning is not paying for itself on that workload.

A cheap model running a fixed workflow is also the right baseline at the very start of a design, when you walk through tasks by hand. Its failures show which parts of the manual walk-through still depend on a person.
:::

## Sources

- [[repo:experiments/evaluation/README.md|Experiment: HAL trace inspection]] (re-analysis).
- [[repo:experiments/coding/README.md|Experiment: Agentless replay]] (re-analysis).
- [[repo:experiments/recovery/README.md|Experiment: what a synchronous checkpoint can recover]] (controlled demonstration).
- [[repo:experiments/temporal/README.md|Experiment: which defects a frame sampler can see]] (controlled demonstration).
- [[cht:case-video]] for the video case behind the multi-shot row.
- Anthropic, [the compiler project](https://www.anthropic.com/research/building-c-compiler) (February 5, 2026), a builder report on parallel agents building a C compiler.
- [AppWorld](https://aclanthology.org/2024.acl-long.850/) (ACL, August 2024), state-based evaluation with checks for collateral changes.
