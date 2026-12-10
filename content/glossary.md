---
summary: >-
  Short definitions of the terms used across the book, grouped by topic. Each entry names the
  chapter that explains the idea in depth.
---

This glossary collects the terms that the chapters define and then rely on. Each entry starts with a short definition that can be read on its own; the same sentence appears when you hover over the term in a chapter. Some entries add an example or a caveat, and every entry ends with the chapter that explains the idea in depth. Terms are grouped by topic, then listed alphabetically within each group.

## The system and its layers

### Adapter

Code that translates between two interfaces so that one side can work with the other. In a design product, an adapter turns the actions a model proposes into native editor operations; in agent integration, an adapter speaks the Agent Client Protocol on one side and an agent's own interface on the other.

An adapter has its own version and its own behavior. In the codex-protocol experiment, a fresh App Server accepted the ACP session ID as its thread ID, which is a property of that adapter, not of ACP [[ev:ours]].

See [[cht:case-design]] and [[cht:existing-agents]].

### Agent harness

The engineered control loop that maps a task and observations into model inputs, turns model outputs into permitted changes to a world, and decides what evidence warrants another step, a handoff or termination.

See [[cht:what-is-a-harness]].

### Agent–computer interface (ACI)

The set of commands and observation formats an agent uses to act on a computer, as opposed to a raw shell.

SWE-agent's purpose-built search, view, edit and submit actions are the main example in this book. With GPT-4 Turbo on 300 SWE-bench Lite problems, that bundle resolved 54 problems against 33 for a shell-only agent [[ev:measured]]. Because the bundle changed commands and their output at once, the comparison does not say which component mattered.

See [[cht:where-capability-comes-from]] and [[cht:actions-and-tools]].

### Agentic application

The layer that defines the task, the user's identity and rights, the artifact schema and the acceptance decision. One application can own several of the other layers.

See [[cht:what-is-a-harness]].

### Control topology

How control is arranged in a system: who decides the next step and how work is split. Common topologies are a fixed workflow, a model-directed loop, a population search and parallel workers.

No topology is best in general. The right one depends on the shape of the work and on what makes feedback usable, and several can coexist in one product.

See [[cht:design-method]].

### Evaluation harness

Software that resets the world, provisions the agent, holds the grader and reports results. Princeton's HAL is an example.

A test that is feedback inside an agent harness can be a protected measurement inside an evaluation harness. The difference is whether the agent can see it.

See [[cht:what-is-a-harness]] and [[cht:evaluating-harnesses]].

### Execution environment

Where work takes effect, what is isolated, and what state can change without a model call. A local checkout, a simulated world and a remote renderer are different environments.

See [[cht:what-is-a-harness]].

### Model

The component that generates proposals from given inputs, with its weights and inference settings fixed.

See [[cht:what-is-a-harness]].

### Orchestrator

The component that owns routing, fan-out, cancellation and resource allocation. It may be part of one harness, or it may schedule many independent harness instances.

See [[cht:what-is-a-harness]] and [[cht:parallel-work]].

### Runtime

The machinery that schedules and resumes calls, messages, checkpoints and tool invocations. The same runtime can host different harness policies.

See [[cht:what-is-a-harness]].

### Scaffold

A particular agent design run inside an evaluation infrastructure. On the HAL leaderboard, SWE-Agent and HAL Generalist are two scaffolds compared on the same tasks.

How much one scaffold beats another depends on the model inside it. On the same 50 coding tasks, SWE-Agent's score minus HAL Generalist's ranged from 48 points above to 6 points below, depending on the model [[ev:reanalysis]].

See [[cht:where-capability-comes-from]] and [[cht:evaluating-harnesses]].

## The loop: seeing and acting

### Action protocol

The agreement between model, provider and harness about what a tool call looks like, so that the harness can run the action the model expresses. If it breaks, no action reaches the world, whatever the model intended.

On the HAL leaderboard, DeepSeek R1 scored 0% with SWE-Agent. Across 147 requests to the model provider, no response contained a structured tool call, and 49 tasks ended with empty patches [[ev:reanalysis]]. That is a failure of the action protocol, not a measured failure of repair reasoning.

See [[cht:evaluating-harnesses]] and [[cht:open-weight-serving]].

### Addressability

Whether the actor can name and change exactly the thing that must change. Test it by asking whether two different intended edits collapse into the same action.

For example, if a video generator accepts a subject reference but has no timing control, a precise fix to an audio cue belongs in the timeline editor. Retrying the generator may destroy an approved take.

See [[cht:the-harness-loop]].

### Conditional update

A write that takes effect only if the target is still at the expected version; otherwise nothing changes. Databases call the same idea compare-and-set or optimistic concurrency.

See [[cht:actions-and-tools]].

### Observation

Whatever the harness reads back from the world, such as a file, a test log, a render or a database state.

See [[cht:the-harness-loop]].

### Observationally equivalent pair

Two world states that produce the same observation but need opposite decisions. Building such a pair tests whether a verifier can see the failure that matters.

The book's main example comes from Matplotlib: a hidden axes object can stay in a figure's object list while being correctly invisible in the render. A check that reads only the object list cannot tell that state from one where the axes is still drawn; the render can.

See [[cht:the-harness-loop]].

### Projection (model view)

The selected subset of instructions, history and observations that the harness actually sends to the model on a given call. It is always smaller than everything the harness knows.

The model sees the world only through the projection, so anything left out of it cannot inform the next proposal.

See [[cht:the-harness-loop]] and [[cht:context-and-memory]].

### Revision

A name for the immutable input that an operation read, such as one version of a video sequence. Evidence applies to the revision it was gathered on, so later checks compare against a named revision.

In the title-edit example, the record names base revision r17, and the pacing and sound requirements are checked against r17.

See [[cht:design-method]] and [[cht:worked-example]].

### Stable ID

An identifier that stays the same across edits, retries and restarts. A stable ID lets an agent name exactly the object it means, and lets a trace link every record of one attempt.

Without stable shape IDs, a request to move a caption becomes a sequence of search and guessing steps; with them, it becomes one direct edit [[ev:source]].

See [[cht:actions-and-tools]] and [[cht:observability-and-cost]].

### Tool contract

What a tool promises to its caller. A read returns a native ID, a revision, provenance and a handle to the full result; a write states the intent, target, expected version, permitted scope and expected effect.

See [[cht:actions-and-tools]].

### Trajectory (rollout)

The recorded sequence of observations and actions from one run. Trajectories can become training data, which moves harness behavior into the model.

Training on trajectories can help or hurt. In SWE-Gym, an agent trained on 491 successful teacher trajectories reached 15.3% on SWE-bench Lite. Adding 868 successful trajectories sampled from the fine-tuned model itself yielded 8.7% [[ev:measured]].

See [[cht:where-capability-comes-from]].

### Typed outcome

A structured result from a write that says what happened, such as rejected, stale, pending, applied or unknown, instead of a bare success. A successful transport response can carry any of these.

See [[cht:actions-and-tools]].

## Context and memory

### Compaction

Replacing part of a long history with a shorter summary so that the session fits the model's context.

A summary can drop fields, such as a receipt stored only in a structured tool result. It can also faithfully preserve a fact that has since gone stale.

See [[cht:context-and-memory]] and [[cht:case-context]].

### Durable state

Information stored outside the model's input so that it survives restarts, such as user constraints, versioned artifacts, operation ledgers, working notes and skills. Each kind needs a clear owner and a rule for when it becomes invalid.

See [[cht:context-and-memory]].

### Event tape

A fixed, scripted stream of events that an agent reads one after another and must act on, with an independent state machine computing the right action at each point. Because the tape is fixed, a run can be forked at any point and two continuations compared.

See [[cht:case-context]].

### Freshness check

A re-read of an artifact's current revision just before an action that depends on it, so that the action does not rely on a remembered state that has since changed.

See [[cht:context-and-memory]] and [[cht:case-context]].

### Invalidation (freshness)

Marking evidence or derived results as no longer valid because an input they depend on has changed.

The idea is borrowed from build systems, which separate scheduling work from deciding whether a result must be rebuilt. A test pass recorded against one dependency version, for example, goes stale when a parallel worker changes that dependency.

See [[cht:the-harness-loop]] and [[cht:context-and-memory]].

### Loss test / staleness test

Two tests for a memory design. The loss test checks that a needed fact survives compaction; the staleness test checks that a fact which survived perfectly is not used after the world changed.

A memory system can pass the first test and fail the second. A system that is very good at retention may even be more likely to fail the staleness test, because it keeps the old fact so reliably [[ev:deduction]].

See [[cht:context-and-memory]] and [[cht:case-context]].

### Provenance

Where a fact came from and which version of the source it reflects. For example, "job J was accepted" has a provenance: the render service's response, at a particular time, to a particular request.

See [[cht:actions-and-tools]] and [[cht:case-context]].

### Skill library

A store of reusable executable procedures, as in Voyager, that an agent retrieves as examples and invokes in a persistent world. What gets admitted to it is a verification decision.

See [[cht:case-search-skills]].

### Source precedence

A rule that says which store wins when two sources of a fact disagree. For example, a fresh read of an artifact outranks a remembered fact about it.

See [[cht:context-and-memory]] and [[cht:case-context]].

## Execution and recovery

### Ambiguous interval

The window between the moment a provider commits an effect and the moment the harness records that it did. A worker that dies inside it leaves a local record saying the work was never done, while the world already contains it.

In this study's recovery experiment, a crash inside this window produced two jobs with an unkeyed queue and one with a keyed queue [[ev:demo]].

See [[cht:execution-and-recovery]] and [[cht:case-execution]].

### Checkpoint

A saved snapshot of a computation's progress from which a run can resume. A checkpoint records recoverable computation; it does not by itself say whether an external effect happened.

See [[cht:execution-and-recovery]] and [[cht:case-execution]].

### Effect ledger

A durable record of each external effect a run attempted or caused, with its identity, inputs, status and receipt.

It is needed when the task constrains the path as well as the result, because the final state alone can hide an effect such as a notification that cannot be recalled.

See [[cht:execution-and-recovery]] and [[cht:verification]].

### Idempotency / operation key

A stable, durable identity for one authorized intent, carried through retries so that a provider can recognize a repeated request and deduplicate it. A fresh random ID per retry, or a hash of the payload alone, does not serve this purpose.

In this study's recovery experiment, a crash after the queue committed a job, but before the workflow's checkpoint recorded it, produced two jobs with an unkeyed queue and one with a keyed queue [[ev:demo]].

See [[cht:execution-and-recovery]].

### Indeterminate outcome

An operation whose result is unknown, for example after a timeout when there is no way to look the result up or deduplicate a retry. If the operation is consequential, it should stay marked uncertain until reconciled rather than be resubmitted automatically.

See [[cht:execution-and-recovery]].

### Pending writes

In LangGraph, the saved writes of each task that finished within a superstep, recorded as soon as that task finishes. On resume, tasks whose writes are already saved are skipped and the rest are rerun, so one sibling's durable success can survive another sibling's failure.

See [[cht:case-execution]].

### Receipt

Evidence from the party that performed an effect, such as a provider, a service or an artifact store, that the effect happened. A model's completion message or a promise in a transcript is not a receipt.

See [[cht:execution-and-recovery]].

### Reconciliation

After an interruption, checking the authoritative service or artifact to learn what actually happened before deciding whether to retry.

See [[cht:execution-and-recovery]].

### Side effect

A change outside the agent's own memory, such as a file write, a submitted job or a sent message. Side effects are what make recovery hard: a pure computation can be run again, but a sent email cannot be unsent.

See [[cht:execution-and-recovery]].

### Superstep

One step of LangGraph's runtime: select the nodes scheduled to run, run them against the same starting state, then apply all their updates together at the step boundary. The state at each boundary is well defined, and that is what a checkpoint saves.

The stability covers only the graph's own channels. Files and services that a node can reach may still change while other nodes in the same step run, and the checkpoint does not cover them [[ev:source]].

See [[cht:case-execution]] and [[cht:parallel-work]].

## Verification and acceptance

### Admission

Accepting a result into a reusable store, such as a program database or a skill library, where later work will build on it. Admission needs stronger evidence than selecting the next candidate.

See [[cht:verification]] and [[cht:case-search-skills]].

### Candidate selection

Choosing which of several candidate outputs to pursue or submit, often with a cheap selector or ranker. A selector can be useful for this even when it disagrees with the final grader.

In this study's replay of Agentless, 38 of the 87 submitted patches whose generated reproduction tests passed were still unresolved by the benchmark [[ev:reanalysis]]. The tests helped rank candidates but were weak evidence for delivery.

See [[cht:verification]].

### Certificate

Evidence that can be checked independently of how the output was produced.

For example, this study checked all 130,816 pairs of points in a cap set released by FunSearch, with a checker that shares nothing with FunSearch, and found zero violations [[ev:reanalysis]].

See [[cht:verification]] and [[cht:case-search-skills]].

### Collateral change

A modification outside what the task asked for. State-based evaluators such as AppWorld test for these explicitly.

See [[cht:verification]].

### Delivery / acceptance

Delivery is handing a result to the user; acceptance is the decision that it is fit for purpose. Acceptance concerns suitability and ownership, and it usually needs the strongest evidence, checked against the exact version delivered.

See [[cht:verification]].

### End-to-end argument

The principle, from Saltzer, Reed and Clark (1984), that lower layers of a system can improve local reliability, but the application still has to verify its intended outcome.

In a harness, a successful tool call shows only that an interface accepted a request. It does not settle whether the user's intended outcome was reached.

See [[cht:the-harness-loop]] and [[cht:verification]].

### Evaluation cascade

Running a cheap check before an expensive one, so that only candidates that survive the cheap check reach the expensive one.

With cheap-check cost `c`, full-check cost `r` and survival fraction `q`, a cascade saves evaluation cost when `c < (1 − q) · r`. This ignores the cost of wrongly rejecting good candidates.

See [[cht:verification]].

### False release

A result that a release gate lets through although it fails the check that matters, such as an answer containing a sentence that humans judged unsupported by its citations.

In this study's re-analysis of citation data, a gate requiring a citation on every sentence released 183 ELI5 answers, and 142 of them were false releases [[ev:reanalysis]].

See [[cht:case-research]].

### Negative control

An input built so that a correct check must reject it, run to show that the check can detect the failure at all. A checker that always said "pass" would also pass the real input, so a pass means little without one.

The cap-set checker replaced the last point of the released set with the third point on a line through two others. It reported 57 violating pairs on the altered set and none on the released one [[ev:reanalysis]].

See [[cht:case-search-skills]].

### Path constraint

A requirement about how a task was done, not only where it ended, such as obtaining consent before a change or transferring to a human agent. Checks on the final state cannot see these.

The support case study calls such a requirement a process obligation. In the released GPT-4.1 τ²-bench archive, two failed runs matched the reference database exactly; the task required a transfer to a human agent, and the agent never made it [[ev:reanalysis]].

See [[cht:verification]] and [[cht:case-support]].

### Proxy

Any cheaper stand-in for the real acceptance check, such as a thumbnail instead of a full render, or a unit test instead of the integrated build.

Agreement between two workers that read the same proxy adds little evidence about what the proxy cannot see [[ev:deduction]].

See [[cht:parallel-work]].

### Regression test / preservation test

Existing tests that must keep passing after a change. The book says regression tests for the repository tests a harness runs itself, and preservation tests for the held-out set of such tests that SWE-bench grades with.

See [[cht:case-coding]].

### Reproduction test

A small test generated from an issue's text, meant to fail on the old code because it reproduces the problem, and to pass once the problem is fixed. Agentless generates them and uses their results to choose among candidate patches.

A passing reproduction test is weak evidence of a fix. Of the 87 patches Agentless submitted whose reproduction tests all passed, the benchmark's grader rejected 38 [[ev:reanalysis]].

See [[cht:case-coding]].

### Validity / optimality

Two different claims about a search result. Validity, also called feasibility, says the result meets the constraints, which an independent check can establish; optimality says nothing better exists, which needs a separate argument such as an upper bound.

This study's independent check showed that FunSearch's released 512-point set in eight dimensions is a valid cap set [[ev:reanalysis]]. It says nothing about whether a larger one exists.

See [[cht:case-search-skills]] and [[cht:verification]].

### Verifier, grader, oracle

Three words for things that judge results, each stressing a different role. A verifier checks an output inside or at the edge of the loop; a grader scores outcomes for an evaluation, ideally held out from the agent; an oracle is a source assumed to know the right answer.

Examples of oracles are a reference test, a state machine and an oracle plan. Some oracles supply information that is not available in deployment, so a result obtained with one may not carry over.

See [[cht:verification]] and [[cht:evaluating-harnesses]].

## Authority and coordination

### Allowed effect (grant)

Something the harness may do without asking again, listed in the task's record. Neither a tool receipt nor the model's "done" message authorizes anything outside the list.

In the title-edit example, the allowed effects are creating a candidate and rendering a private preview. Publishing is absent from the list: a request for a preview is not permission to publish.

See [[cht:design-method]] and [[cht:authority-and-safety]].

### Diagnostic oracle

An external reference that localizes failures, so that parallel workers each get independent evidence to investigate.

In Anthropic's compiler project, agents converged on the same blocking bug until GCC was used to compile most files, which gave each worker localized evidence [[ev:builder]].

See [[cht:parallel-work]].

### Dual control

A setting where two actors can each change part of one world, such as a support agent controlling provider-side settings while a customer controls the device. Each actor observes different things, so the evidence must record who observed and who performed each step.

τ²-bench is the book's main example of a dual-control benchmark.

See [[cht:case-support]].

### Intent record

A compact record, owned by the application rather than the model, of what the user asked for and what counts as proof. It names the target and its revision, the allowed effects, the hard requirements and the baseline observations.

See [[cht:worked-example]] and [[cht:design-method]].

### Operation boundary

The point where an action is dispatched. Authorization belongs here, in a component that knows the user, the resource and the current grant.

Prompts and schema validation express intent, but they do not establish rights.

See [[cht:authority-and-safety]].

### Read set / write set

What a candidate's decision depended on (its read set) and what it changed (its write set). Comparing them with concurrent changes tells you whether an edit can be reapplied or must be checked again.

See [[cht:parallel-work]] and [[cht:worked-example]].

### Typed transformation

Letting untrusted content fill a field of a known type under effects that are already allowed, without letting it choose the operation or the target. For example, a brief's text may become a caption string but may not choose which file gets published.

See [[cht:authority-and-safety]].

## Measurement

### Arm

One condition in a comparison, such as the baseline harness or the candidate harness.

The coding experiment ran four arms on each changed SymPy task: the original code, the project's real fix, the patch chosen without reproduction results and the patch chosen with them [[ev:ours]].

See [[cht:evaluating-harnesses]].

### Budget curve

Results reported at several budget levels, such as one, two and four attempts, instead of at a single budget. It shows whether a candidate wins only at one point.

See [[cht:evaluating-harnesses]].

### Demonstration by construction

A small fixture built to expose one mechanism. It shows that a failure can happen and why, and says nothing about how often it happens.

See [[cht:experiments]].

### Gold patch

The real fix for a SWE-bench task, taken from the project's own history. The tests that come with it are the held-out tests the grader runs.

A gold patch need not satisfy a check generated from the issue. In one SymPy task, the generated reproduction script still printed "Issue reproduced" with the gold patch applied [[ev:ours]].

See [[cht:case-coding]].

### Holdout (family holdout)

Test material kept away from development. For claims that a design transfers, hold out whole families of tasks, such as repositories, client briefs or footage sources.

Once someone has inspected a holdout failure and changed the system in response, that case becomes development evidence.

See [[cht:evaluating-harnesses]].

### Issue test

A held-out test from a SWE-bench task that the project's real fix makes pass. Issue tests check that the reported problem is resolved, and the agent never sees them.

See [[cht:case-coding]].

### Paired comparison

Running a baseline and a treatment on reset copies of the same tasks, then analyzing the per-task differences, including both gains and regressions.

See [[cht:evaluating-harnesses]].

### pass@k / pass^k

Two summaries of k trials of the same task. Pass@k measures whether at least one trial succeeds; pass^k measures whether all of them succeed.

Pass@k describes available successful candidates, and a user gets its benefit only if a deployable selector finds the success within budget. Pass^k describes repeated success, which is what a user relying on every run needs.

See [[cht:evaluating-harnesses]].

### Privileged state

Information the environment or evaluator holds that the agent cannot observe, or that a deployed system would have to estimate. Held-out benchmark tests and a simulator's exact joint positions are examples.

In the released revision path of one design-to-code study, the prompt included the reference HTML, which supplies the target text that an agent given only a screenshot would not have [[ev:source]].

See [[cht:case-embodied]] and [[cht:where-capability-comes-from]].

### Product test

Counting the failures of every configuration a customer can select, including ones that cannot work at all, in the end-to-end failure rate. It answers what a user gets, where a compatibility test answers which configurations can be measured.

See [[cht:evaluating-harnesses]].

### Reward basis

The part of a τ²-bench task that selects which grading signals count toward its result: whether the databases match, whether assertions about the final state hold, and whether the required actions appear.

See [[cht:case-support]].

### Submission seam

The point where an agent's work becomes the artifact that is graded or delivered. If the artifact is copied out through a separate channel, it can differ from the work itself.

In the HAL Generalist source, the agent edits files in its working tree, but the submitted patch is extracted from its final response, so the two can diverge [[ev:source]].

See [[cht:evaluating-harnesses]].

### Through-stack fixture (compatibility test)

A small test that sends one real request through the actual client, provider, serializer and dispatcher, and checks that a structured tool call arrives and produces an observable effect. Run it before a costly benchmark to exclude configurations that cannot work.

See [[cht:actions-and-tools]] and [[cht:evaluating-harnesses]].

### Time horizon

METR's measure of agent capability: the duration of tasks, measured by how long human experts take, at which an agent reaches a target success rate. It is distinct from agent runtime, timeouts or unattended operating time.

See [[cht:evaluating-harnesses]].

## Observability and cost

### Effective budget

The limit actually in force on a run, as opposed to the one written in a configuration file. Several layers impose limits, such as a cost cap per task, an output length limit per response, an attempt limit per layer and a deadline.

In the HAL DeepSeek R1 run, the archive records a cap of 4 US dollars per task, and 70 of the 147 responses ended because they reached the length limit [[ev:reanalysis]].

See [[cht:observability-and-cost]].

### Minimum trace

The smallest set of records that can settle a dispute about what happened in a run: identity, configuration with the effective budget, the inputs actually sent, effects, and an outcome with its category, grader revision, accepted artifact IDs and reason for termination.

See [[cht:observability-and-cost]].

### Process metric / outcome metric

Process metrics show where time and attempts go inside the loop, such as the share of requests reaching a real tool. Outcome metrics show what the user received and what it cost, such as cost per accepted task or duplicated effects.

In the HAL DeepSeek R1 run, requests reaching a real tool were 0 of 147, so a harness tracking that process metric would have shown the problem before any grading [[ev:deduction]].

See [[cht:observability-and-cost]].

### Release gate

The set of checks something must pass before it is released, such as a harness version before it ships or an answer before it reaches a reader.

See [[cht:observability-and-cost]] and [[cht:case-research]].

### Replay / rerun

Replay feeds recorded inputs into a changed component and compares its output with the recorded output; rerun executes the task again. Replay suits a deterministic component downstream of the model, while any change that could alter what the model does needs a rerun.

Replay breaks as soon as the new policy chooses a different action, because the recording has no observation for an action that was never taken [[ev:deduction]].

See [[cht:observability-and-cost]].

## Search and embodied agents

### Affordance (affordance score)

An estimate of whether a skill can succeed in the current state of the environment. For example, "pick up the red block" has low affordance if no red block is visible.

In the released SayCan tabletop notebook, the affordance is a name lookup: an option scores 1 if the names of its object and destination appear in the detected list, and 0 otherwise [[ev:source]].

See [[cht:case-embodied]].

### Cap set

A set of points in which no three form a line. FunSearch released a 512-point cap set in eight dimensions, and this book uses it as the main example of a result that can be checked cheaply, exactly and independently.

See [[cht:case-search-skills]].

### Embodied skill

A pre-built low-level controller for one action, such as "pick up the sponge". A high-level planner chooses among skills and does not control motors itself.

See [[cht:case-embodied]].

### Island

In FunSearch, one of several separate subpopulations in the program database, each evolving independently. Within an island, programs that behave alike are grouped into clusters.

See [[cht:case-search-skills]].

### Predicate (success predicate)

A yes/no check on the state of the environment, such as "the drawer moved more than 0.12". A success predicate is a predicate that decides whether a task was done.

See [[cht:case-embodied]].

## Media, design and analytics

### Code signature

A signature over generated code that lets later steps trust that the code they rerun is the code the application produced. It authenticates the code; it does not show that the code is correct.

See [[cht:case-analytics]].

### Comparative judgment / absolute judgment

A comparative judgment says which of two results is better; an absolute judgment says whether a result clears the delivery bar. They are different tasks, and agreement between comparative judges does not turn a relative verdict into an absolute one.

See [[cht:case-video]].

### Conditioning

Inputs given to a generator to steer it, such as reference images, layouts or embeddings. It is the channel through which a harness passes continuity into a new generation.

See [[cht:case-video]].

### Consensus rule

A delivery rule that accepts a choice automatically only when two judges pick the same candidate, and routes every other outcome to review.

On 1,069 pairs of generated videos, requiring GPT-4o and Gemini 1.5 Pro to agree delivered 725 picks, and human voters had called both clips bad in 147 of them (20.3%) [[ev:reanalysis]].

See [[cht:case-video]].

### Cut

The edit point where one shot ends and the next begins. Continuity errors show up at cuts, because the viewer sees the end of one shot and the start of the next back to back.

See [[cht:case-video]].

### Deliverable validator

A check, run outside the worker, that the files a run produced form the deliverable that was asked for. OpenDesign's validator separates four problems: missing output, an unreadable entry file, the wrong artifact type and an entry file the run never touched.

See [[cht:case-opendesign]].

### Encoding

In a chart, the mapping from data fields to visual channels, such as which field goes on which axis and which one sets the color.

See [[cht:case-analytics]].

### Entry file

The main file that opens a deliverable, such as the page a browser loads first.

See [[cht:case-opendesign]].

### Flattening

Replacing editable objects with a picture of them. A flattened design can look identical to the original and still be impossible to edit, because its text is now only pixels.

At the intended size of 240 by 80 pixels, a native title and a flattened copy matched in all 19,200 pixels; only a structural query showed which document kept its text [[ev:demo]].

See [[cht:case-design]].

### Native editable scene

An editor's own document format, in which every shape is a record with an ID, a type, a position and properties such as its text or color. An agent that edits it leaves the design editable for the next person.

See [[cht:case-design]].

### Provisional diff / replacement protocol

A provisional diff is a temporary change shown while a model's action is still streaming in. The replacement protocol reverses it and applies the updated version when the next fragment arrives, instead of treating each fragment as a new command.

Without a replacement protocol, one streamed proposal to create a shape could create several shapes [[ev:source]].

See [[cht:case-design]].

### Sampling phase

The starting offset of a regular frame-sampling schedule. A once-per-second sampler on 24-frame-per-second video has 24 possible phases, each looking at a different set of frames.

In this study's temporal demonstration, each six-frame dropout was caught by only 6 of the 24 once-per-second phases [[ev:demo]].

See [[cht:case-video]].

### Shot

One continuous clip from one camera setup.

See [[cht:case-video]].

### Take

One generated attempt at a shot. Generators are stochastic, so two takes from the same inputs differ, and a harness or a person must select among them.

See [[cht:case-video]].

### Timeline occurrence

One use of a take in the edit: which take, which media range of it, where it sits, and the transitions and audio around it.

See [[cht:case-video]].

### Transformation

In a data-analysis tool, a short generated program that turns the source tables into the table a chart needs.

A transformation can run cleanly and still compute the wrong quantity. In this study's analytics experiment, a pooled program and a mean-of-rates program agreed on a balanced fixture and disagreed, 82% against 50%, once one channel was reweighted [[ev:ours]].

See [[cht:case-analytics]].

## Integrating existing agents

### Agent Client Protocol (ACP)

A common protocol between an editor, called the client, and a coding agent. It covers initialization, capability negotiation, sessions, prompt turns, streamed updates and permission requests, so that one editor can host several different agents.

Antigravity speaks ACP natively; Claude Code and Codex need an adapter [[ev:docs]].

See [[cht:existing-agents]] and [[cht:codex-worker]].

### App Server

Codex's native two-way protocol. On one connection either side can send requests, so a host can answer approval and tool callbacks, steer or interrupt a specific turn, and resume a thread.

See [[cht:codex-worker]].

### Capability negotiation

The exchange at the start of a connection in which each side declares which optional features it supports, so the other side knows what it can ask for.

A successful handshake shows that a worker can describe itself, not that it can run a turn. With no credentials, Antigravity 1.5.17 negotiated ACP version 1 and listed its capabilities, then refused to open a session [[ev:ours]].

See [[cht:existing-agents]] and [[cht:antigravity-worker]].

### Control request / permission callback

A control request is a message on the Claude Agent SDK's control channel, matched to its response by a request ID. A permission callback is the host's handler for one kind of control request: the worker asking whether it may use a tool.

A permission callback governs only the requests that reach it. Settings, permission modes and hooks can decide a request before the host's `can_use_tool` callback runs [[ev:docs]].

See [[cht:claude-code-worker]].

### Dynamic tool

A tool that a host registers with Codex when it starts a thread and implements itself, so that Codex calls back into the host when the model uses it.

In the codex-protocol experiment, a host-registered tool was called back with its arguments and IDs, and its value reached the model endpoint [[ev:ours]].

See [[cht:codex-worker]].

### Embedded worker

An existing coding agent, such as Claude Code, Codex or Antigravity, run inside a product to do a task. The worker's own loop calls the model and runs its tools; the product sees only what crosses the boundary.

See [[cht:existing-agents]].

### Finalizer

A step that runs after a worker session ends and completes or checks its work, such as posting buffered review comments or validating a deliverable.

In Anthropic's GitHub Action for Claude Code, the finalizer that posts buffered comments does not require the worker to have succeeded, so a failed session can still publish comments [[ev:source]].

See [[cht:github-action]].

### Headless mode (print mode)

Running a coding agent as a subprocess without its interactive interface: the host passes a prompt on the command line or standard input and reads text or JSON events from standard output. Print mode is Claude Code's version of it.

In Antigravity's continuous headless mode, one process serves many turns, so a host that waits for the process to exit before reading results reports nothing until the very end [[ev:docs]].

See [[cht:existing-agents]] and [[cht:claude-code-worker]].

### Model Context Protocol (MCP)

A protocol that connects a host, such as an agent, to servers that expose tools, resources or prompts. MCP lets an agent use extra tools, where ACP lets a client host an agent session.

Providing one tool through MCP does not let the application control the worker's other tools [[ev:spec]].

See [[cht:existing-agents]].

### Readiness check

A check, before a product relies on a worker, of the highest step its next action depends on: a started process, a handshake, an open session, a completed turn, an answered permission request or an inspected workspace. Each step needs its own evidence.

An open session is too weak a check across workers. Claude Code behind its ACP adapter opened a session with no credentials, at the step where Antigravity refused [[ev:ours]].

See [[cht:antigravity-worker]].

### Scripted endpoint

A small local server that speaks a provider's model API but returns fixed, predetermined responses. It lets a real agent binary run its real loop while the test decides exactly what the model asks for.

See [[cht:existing-agents]].

### Session resume / session load

Two ways to return to an earlier conversation with a worker. Resuming continues a stored thread, possibly in a new process; loading a session through ACP may replay its history to the client as if it were new activity.

In the codex-protocol experiment, a replacement adapter process replayed the old assistant text as session updates [[ev:ours]]. A product that triggers effects from displayed messages could trigger them twice.

See [[cht:codex-worker]] and [[cht:existing-agents]].

### Thread / turn / item

Codex's three units of work. A thread is a resumable conversation; a turn is one round of work inside it, from the user's input to Codex's result; an item is one unit of activity inside a turn, such as a command execution, an assistant message or a file change.

See [[cht:codex-worker]].

### Workload identity (OIDC)

A short-lived token that a platform issues to a running job, proving which job it is, so that another service can trust it in place of a stored secret. On GitHub this is an OIDC (OpenID Connect) token.

See [[cht:github-action]].

## Serving and models

### Chat template

A small program distributed with a model that turns a list of messages, and any tool declarations, into the single formatted string the model was trained on. The model therefore reads tool schemas as text; the server does not enforce them.

See [[cht:open-weight-serving]].

### Constrained decoding

Generation in which the server removes, at each step, any token that would make the output break a grammar or a JSON schema. If generation runs to completion, the text is guaranteed to match the schema.

A schema guarantees form, not intent. With a schema that allowed only blue and red, a request for magenta returned a valid `{"color": "red"}` [[ev:ours]].

See [[cht:open-weight-serving]].

### Inference server

Software that loads model weights and offers an HTTP interface that accepts requests, runs the model and returns text. Ollama is one that runs on a local machine.

See [[cht:open-weight-serving]].

### Prefix cache

Reuse of the processed form of a prompt's beginning when a later request starts with exactly the same tokens. An append-only history, or one with a stable leading prefix, keeps the cache useful.

Rewriting the prefix during compaction can throw away cache reuse and make the next request wait for the summarizer [[ev:deduction]].

See [[cht:context-and-memory]].
