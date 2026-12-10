---
summary: >-
  Symphony, LangGraph and Anthropic's Managed Agents keep the truth about a run in three different
  places: an issue tracker, a graph checkpoint and a session log. Each store answers a different
  question, and none of them alone can say whether an external effect already happened. In our crash
  fixture, a checkpointed LangGraph graph submitted the same render job twice when the worker died
  between the queue's commit and the checkpoint; only a queue that deduplicates by a durable intent ID
  kept it to one job.
---

Suppose an agent is asked to export the title card of a video. Its harness calls a render service. The service accepts the job, commits it to its queue and starts work. A moment later the machine running the agent restarts, and a fresh worker picks up the run. The fresh worker looks at its saved state and sees that the render step never finished. Should it submit the job again?

If it does, and the render service treats every submission as new, there are now two jobs. The customer may be billed twice, and two artifacts may be published. If it does not, and the first submission never actually reached the service, the render never happens. The worker's own saved state cannot tell these two cases apart, because the thing it needs to know (did the service commit the job?) is recorded somewhere else.

This chapter studies three systems that make durable, resumable agent runs possible, and asks where each one keeps the truth about a run. OpenAI's **Symphony** keeps it in an issue tracker. **LangGraph** keeps it in a checkpoint of graph state. Anthropic's **Managed Agents** keeps it in an append-only session log. Each choice answers some recovery questions well and others not at all. The chapter then reports a crash experiment in which a "safe" resume from a durable checkpoint still submitted the same job twice, and ends with a protocol and a set of restart rules that close that gap. The general principles were introduced in [[cht:execution-and-recovery]]; this chapter traces them through real systems in detail. The lesson applies to any agent that is allowed to take actions with real effects.

## The question

The question this case answers is: **after a failure, who owns the next step, and what is the source of truth?**

Three situations show why this needs care. All three look like "just resume", and each one has a different source of truth.

1. **A coding worker exits normally, but its issue is still open.** The worker process ended without an error, so nothing crashed. But the work the issue describes may not be done. The source of truth for "is there still work to do here?" is the issue tracker, not the worker's exit code.
2. **A session log survives, but the files a tool wrote are gone.** The conversation can be replayed exactly. But the files lived in a temporary container that no longer exists. The log records that the files were written; it does not contain them. The source of truth for the files is whatever storage held their bytes.
3. **A render request times out *after* the renderer accepted it.** From the harness's side, the call failed. From the renderer's side, the job exists and may be running. The source of truth for "does the job exist?" is the renderer's own record.

Picking the wrong source of truth leads to one of three outcomes. You lose work (the harness believes a task is finished or an artifact exists when it is not). You waste work (the harness redoes something that was already done or is no longer wanted). Or you duplicate an effect (the harness repeats an action, such as a submission or a payment, that the world already contains). The rest of this chapter is about telling these cases apart.

## Background

### Three terms

A few terms from distributed systems are needed throughout.

A **side effect** is a change outside the agent's own memory: a file write, a submitted job, a sent message. Side effects are what make recovery hard. A pure computation can always be run again. A sent email cannot be unsent.

An **idempotent operation** has the same effect whether it runs once or several times. Setting a field to a value is idempotent; adding one to a counter is not. Many APIs make non-idempotent operations safe to retry with a **deduplication key**, also called an **idempotency key** or [[g:operation-key|operation key]]. The caller sends an ID with the request, and the provider treats any repeat with the same ID as the same request: it does the work once and returns the original result to every retry.

A [[g:checkpoint]] is a saved snapshot of a workflow's state, from which the workflow can resume after a crash.

Two more terms come up later. A [[g:receipt]] is evidence from the party that performed an effect (the render service, the queue, the artifact store) that the effect happened, such as a job ID. [[g:reconciliation|Reconciliation]] is the act of asking that party what actually happened before deciding whether to retry.

### The three systems

::: table {#tab:three-systems wide}
**The three systems in this case.** Each is pinned to the version or date the study examined. The right-hand column is the subject of the chapter: where each system keeps the record it resumes from.

| System | What it is | Where it keeps the source of truth |
| --- | --- | --- |
| **Symphony** (OpenAI, 15 September 2026 snapshot) | An outer scheduler that assigns coding agents to issues in a tracker | The issue tracker and the filesystem |
| **LangGraph** (release 1.0.5, 12 December 2025) | A library for building agent workflows as graphs of nodes, with checkpointing | A checkpoint store of graph state |
| **Managed Agents** (Anthropic builder account, 8 April 2026) | A hosted agent architecture that separates the session, the harness and the execution environment | An append-only session event log |
:::

**Symphony** sits outside the coding agent. Teams already track work as issues in an issue tracker. Symphony watches that tracker, decides which issues are ready for an agent, gives each one a worker with its own workspace, and keeps doing so as issues change. It does not change how the coding agent itself reasons or calls tools. The study read Symphony's published service specification and its Elixir implementation at a pinned commit.

**LangGraph** is an open-source library for writing agent workflows as graphs. Each node is a function (often a model call or a tool call), and edges say which node runs next. The graph's shared state is held in named **channels**. Each node reads channel values and returns updates to them. A **checkpointer** saves the graph's state to a store, such as a SQLite database, under a thread ID, so that a run can be resumed later from the last saved point. The study read LangGraph's source at release 1.0.5 and also ran it in the experiment described below.

**Managed Agents** is Anthropic's hosted architecture for running agents. Its main design move is to separate three things that are often bundled into one process: the session (the record of what happened), the harness (the process that runs the loop) and the execution environment (the container where tools run). The study's evidence about it is Anthropic's own engineering account, which is a builder report.

## How each system works

### Symphony: the tracker decides which work is eligible

Symphony runs a poll loop. On each tick, a single orchestrator does three things in order [[ev:spec]]:

1. **Reconcile** running work against the tracker's current state. If the tracker says an issue is closed or has moved, the orchestrator acts on running workers accordingly.
2. **Check configuration.**
3. **Fetch eligible issues** from the tracker and fill any available worker slots with them.

The **orchestrator** is a single, serialized process. It owns the local claims (which issue is being worked on by whom), the running workers and the retry timers. Each **worker** owns a per-issue workspace and a conversation thread with the coding agent. The workflow configuration and the initial task prompt come from a file in the repository [[ev:source]].

This division matters for where you make changes. If you want to change *which* issue gets a worker, or when, you change the scheduler and its configuration. You do not touch the model's own turn loop. The coding agent can stay exactly as it is.

::: figure {#fig:symphony src="case-execution--symphony" wide}
**Symphony's poll loop.** One serialized orchestrator reconciles running workers against the tracker, checks configuration, then fills free slots with eligible issues. Each worker has its own workspace and agent thread. The durable records (green) are the tracker and the workspaces on disk. The orchestrator's own state is rebuilt from them after a restart.
:::

The interesting part is what Symphony does when a worker exits. The orchestrator distinguishes several events, and in several of them the tracker, not the worker, decides what happens next [[ev:source]]:

::: table {#tab:symphony-exits}
**What Symphony does when a worker's situation changes.** Read from the orchestrator and worker code at the pinned commit. Note that a normal exit is not treated as "done".

| Event | Symphony's response |
| --- | --- |
| A turn succeeds | The worker refreshes the issue and can continue the same thread, up to a turn limit |
| The worker exits normally | The orchestrator usually schedules a short continuation check |
| The worker is blocked on input | Handled by a separate code branch |
| The worker fails | Retry with backoff |
| The tracker moves the issue to a terminal state | Stop the worker and request workspace cleanup |
| The tracker changes the issue's routing | Stop the worker, keep the workspace |
| A tracker refresh fails | Leave active workers running |
:::

Look at the second row. A worker that exits cleanly has not proven that the issue is resolved. So the orchestrator usually schedules a check, and the tracker's state decides whether more work is needed. This is the first situation from the opening of the chapter, handled correctly. The key point is that **the scheduler's "done" condition is observable outside the model**. The model can say it has finished; the tracker decides.

The last row is a deliberate choice too. If the orchestrator cannot reach the tracker, it does not know whether issues have changed. It chooses to leave running workers alone rather than stop them on missing information.

### LangGraph: the checkpoint records a computation boundary

LangGraph's runtime is called Pregel. It runs a graph in **supersteps**. Each superstep has three phases [[ev:source]]:

1. **Select** the active nodes, the ones scheduled to run in this step.
2. **Run** them. All nodes in a step see the same starting channel values, even if they run in parallel. One node's updates are not visible to another node in the same step.
3. **Apply** their updates to the channels at the step boundary. When several nodes write to the same channel, a **reducer** decides how the values combine, for example by appending all of them to a list or keeping only one.

This design gives the graph a stable state to advance from. At each step boundary, the state is well defined, and that is what a checkpoint saves. But the stability applies only to the graph's own channels. Files and services that a node can reach may still change while other nodes in the same step are running. The checkpoint does not cover them.

Recovery inside a superstep works through **pending writes**. The runner records each successful task's writes, keyed by task ID, as soon as that task finishes [[ev:source]]. Suppose a step runs two sibling nodes, and one finishes while the other crashes. On resume, the loop matches the saved pending writes to the tasks scheduled for that step, skips the tasks whose writes are already saved, reruns the rest, and then applies the whole step's writes to its checkpoint. So one sibling's durable success can survive another sibling's failure.

::: figure {#fig:superstep src="case-execution--superstep" wide}
**A LangGraph superstep with one failed sibling.** Both nodes start from the same saved state. Node A finishes and its writes are saved under its task ID. Node B crashes. On resume, A is skipped and only B reruns; then the step's writes are applied and a new checkpoint is saved. The render queue that B calls keeps its own records, which the checkpoint knows nothing about.
:::

Exactly which writes survive depends on the persistence mode (LangGraph's durability setting, which controls when state is written to the store), on the saver (the storage backend) and on exactly when a worker dies. In the SQLite saver, checkpoints and pending writes are stored under distinct keys [[ev:source]]. None of those keys means anything to an outside tool provider. That last fact is the root of the duplicate job in the experiment below: the checkpointer can say which *computations* finished, but it has no way to ask the render queue which *jobs* exist.

### Managed Agents: session, harness and environment are separate

Anthropic describes moving the harness out of its execution container. In its account, the architecture works like this [[ev:builder]]:

1. The harness appends events to a **session log**. The log is append-only: events are added, never rewritten.
2. The harness builds the model's input from a selectable range of that log, not necessarily the whole thing.
3. It calls provisioned **execution environments** (containers where code and tools run) as tools.
4. If the harness process dies, a replacement can reopen the session and continue. If an environment is lost, it can be re-provisioned from a recipe.
5. Credentials for custom tools sit in a vault behind a proxy.

::: figure {#fig:managed-agents src="case-execution--managed-agents" wide}
**Managed Agents separates three lifetimes.** The session log (green) is the durable record. The harness is a replaceable process that reads and appends to it. Execution environments are provisioned from a recipe and called as tools. Losing the harness loses nothing the log holds; losing an environment loses any bytes written only inside it.
:::

The value of the separation is that each part can fail on its own without taking the others down. A harness crash does not lose the conversation, because the conversation is in the log. A lost container does not lose the session, because the container can be rebuilt. But notice what the recipe rebuilds: a fresh environment, not the old one's contents. This is the second situation from the opening of the chapter. The log survives; files that existed only in the old container do not.

## What the evidence shows

### Symphony rebuilds its state from the tracker

Symphony's specification deliberately rebuilds scheduling state from the tracker and the filesystem after a restart. A durable database for the orchestrator is optional [[ev:spec]]. This keeps the design simple: without the optional database, there is no second store that can disagree with the tracker [[ev:deduction]]. It also has three consequences worth knowing.

First, having **one authority for claims is a deployment assumption**. The orchestrator is the only thing that knows which worker holds which issue. If someone pointed two schedulers at the same queue, both could claim the same issue. That would need an ownership protocol, such as leases or locks in a shared store, which the single-orchestrator design does not provide.

Second, the tracker can say an issue is eligible while a previous external effect still needs reconciling. The tracker knows the issue is open. It does not know that a worker, before it died, had already pushed a branch or submitted a job.

Third, a stale tracker that says "active" can cause wasted work. If someone resolved the issue a moment ago and the tracker has not yet caught up, a worker may keep working on it. Even if polling is quick, what matters is freshness at the moment of publishing: the check that the issue is still wanted should happen right before the result is published, not only when the worker started.

### A crash can make a checkpointed graph submit twice

To see what a checkpoint does and does not protect, this study built a small, real LangGraph 1.0.5 graph and crashed it on purpose. The experiment is owned by [[ch:execution-and-recovery]], which explains it in full; here is the part this case needs [[ev:demo]].

The graph had a single node. That node submitted a render job to a queue, which was a second SQLite database, separate from the database the workflow checkpointer used. So the queue and the checkpointer had **separate transactions**: committing one did not commit the other. The graph ran with LangGraph's synchronous durability setting. A child process ran the graph and exited abruptly at one of three points. It called `os._exit`, which ends the process at once and skips any error handling in the node, as a crash would. Then a fresh child process opened the same thread and resumed.

The experiment compared two queue contracts. An **unkeyed** queue accepts every submission as a new job. A **keyed** queue has a uniqueness constraint on the job's intent, so a second submission with the same intent is coalesced into the first, and the caller gets the original receipt back. A *request* was counted when the queue's transaction committed. A *job* was a row in the queue that survived both workers. Each cell started from a fresh pair of databases.

::: figure {#fig:kill-points src="case-execution--kill-points" wide}
**Three places to kill the worker.** The queue and the checkpoint store commit separately. A kill before the queue commits, or after the checkpoint is saved, leaves the two records consistent. A kill between them (the ambiguous interval) leaves a job in the queue that the checkpoint does not know about, so the resumed worker submits again.
:::

::: table {#tab:recovery-result}
**Requests and jobs after a crash and a resume.** One deterministic run per cell. Data: `experiments/recovery/observed.csv`. [[ev:demo]]

| First worker dies | Unkeyed queue: requests / jobs | Keyed queue: requests / jobs |
| --- | --- | --- |
| Before submitting the job | 1 / 1 | 1 / 1 |
| After the queue commits, before the node returns | 2 / 2 | 2 / 1 |
| After workflow completion and checkpoint | 1 / 1 | 1 / 1 |
:::

Only the middle row is dangerous. In the first row, the job was never submitted, so the resumed worker submits it once. In the last row, the checkpoint already records that the node finished, so the fresh worker reads it and does nothing. In the middle row, the job exists in the queue but the checkpoint does not know it, because the node died before returning. The resumed graph reruns the node and submits again **under both contracts**: both queues see two requests. The unkeyed queue creates a second job. The keyed queue coalesces the second request into the first and returns the original receipt, so there is still one job. Moving the kill point to either side of this window removes the duplicate.

In production, this is the case where a queue worker could bill twice, even though the agent sees one successful receipt. The experiment shows that the failure mode exists in a real framework. It does not estimate how often it happens.

**What it establishes.** A durable checkpoint can preserve the inputs needed to retry a step while the world already contains that step's result. A provider that accepts a durable operation ID can join those two histories: the retry carries the same ID, and the provider recognizes it. If the provider offers neither deduplication nor an authoritative lookup, the two possible worlds (job committed, job not committed) can look identical from local state. In that case, recording "outcome uncertain" and stopping to reconcile is a meaningful product behavior, not a bug.

::: source-note
The case study source labels this experiment "our reproduction". The experiment's own README and the experiments index call it a "[[g:demonstration-by-construction|demonstration by construction]]": a deterministic fixture built to expose one failure window. This chapter uses the controlled-demonstration label, because the fixture was built to show that a mechanism exists, not to reproduce someone else's result.
:::

### Managed Agents speeds up the first response

Separating the harness from the container had a measured effect on startup. Some sessions do not need a container right away; the first thing they need is a model call. For those sessions, the new architecture took container provisioning off the path to the first model call. Anthropic reports roughly 60% lower median time to first token, and over 90% lower time to first token at the 95th percentile (p95, the time that only the slowest one in twenty sessions exceeds) [[ev:builder]].

These are the builder's own deployment measurements of startup responsiveness. The account gives no matching measurement of task accuracy, of total latency over a whole task, or of how well the design recovers files that were never saved outside a container.

### Comparing the three sources of truth

Put side by side, the three stores are evidence of three different things.

::: table {#tab:three-stores}
**What each store is evidence of.** Each answers one recovery question well. None answers whether an external effect happened.

| Store | What it is evidence of |
| --- | --- |
| Session log (Managed Agents) | The conversation |
| Issue tracker (Symphony) | Whether work is eligible |
| Graph checkpoint (LangGraph) | Recoverable computation |
:::

None of them alone can tell you whether a customer-visible artifact exists. The session log records that the agent asked for a render. The tracker records that the issue is still open. The checkpoint records which nodes finished. Only the render service, or the artifact store, knows whether the render exists.

The public Managed Agents account does not specify deduplication or storage guarantees for the external operations of arbitrary tools [[ev:builder]]. So a builder cannot assume that reopening a session will avoid repeating an external effect. For a tool that returns a handle (a job ID, an object key), keep the provider's handle and the version of the input it was made from in durable state. And remember that reopening a context window cannot rebuild bytes that were produced in an ephemeral container. If an artifact matters, it has to be saved somewhere durable before the container goes away.

## Lessons for harness builders

### Design for the ambiguous interval

The dangerous window is between "the provider committed the work" and "the harness recorded that it did". [[ch:execution-and-recovery]] calls this the **ambiguous interval**. A worker that dies inside it leaves two records that disagree, and the local one is the one the next worker reads.

The study proposes a protocol that closes the window [[ev:design]]. The harness records its intent durably *before* it calls the provider, and on restart it asks the provider before doing anything again.

::: figure {#fig:intent-protocol src="case-execution--intent-protocol"}
**A protocol for the ambiguous interval (design recommendation).** The harness saves the authorized intent and input revision before submitting. If the worker disappears after the provider commits, the next worker reopens the pending intent, looks it up at the provider (or resubmits under the provider's deduplication contract), gets back the existing job, and attaches the receipt.
:::

In words:

1. Save the authorized intent `I`, and the revision `R` of the input it applies to, in a durable run store.
2. Submit `I` for `R` to the tool provider. The provider commits job `J`.
3. The worker may disappear at this point.
4. On restart, the next worker reopens the pending intent `I`.
5. It looks `I` up at the provider, or resubmits under the provider's deduplication contract, so that a repeat is recognized.
6. The provider returns the existing job `J` and the input revision it was made for.
7. The harness attaches the receipt to the intent and verifies the resulting artifact.

The protocol only works if the operation ID names the right thing. Five rules follow, and each one rules out a common mistake [[ev:design]]:

- **The ID names one authorized intent.** It identifies "this export, which the user asked for", not "an export with these settings". If the user later deliberately asks for an identical export, that is a new intent and needs its own ID, or the provider will wrongly treat it as a retry.
- **A random ID generated inside the retried node is useless.** If the node creates a fresh random request ID each time it runs, the retry creates a new one too, and the provider sees two unrelated requests. The ID must be created and saved *before* the step that may be retried.
- **A hash of the payload alone confuses intentional repeats with retries.** Two deliberate, identical requests have the same hash, so the second would be silently dropped.
- **The provider should bind the caller's ID to the parameters atomically**, and return an equivalent result on retry. Its retention window (how long it remembers the ID) must cover your recovery time. If the provider forgets IDs after an hour and your recovery can take a day, you need another way to reconcile.
- **"Check first, then create unconditionally" still races.** If two workers both check, both see nothing, and both create, you get two jobs. The check and the create must be one atomic operation at the provider.

None of these rules is new. They are familiar choices in distributed-API design, described for example in the AWS Builders' Library article on making retries safe with idempotent APIs. They matter directly once an agent is allowed to act.

### What to do at restart

When a worker restarts, it should look at what it can actually establish, and respond accordingly. The study's table maps each situation to a response [[ev:design]]:

::: table {#tab:restart-actions wide}
**What to do at restart.** The middle column is the key: it states what the evidence available at restart actually establishes, which limits what the harness may safely do.

| Event at restart | What you can establish | Response |
| --- | --- | --- |
| The model drafted a tool call, but no durable intent was saved | Nothing authorized dispatch of that draft | Re-evaluate the draft against the current user scope and input revision |
| A pending intent exists, and a provider lookup finds a matching committed job | The previous worker's effect is identified | Reattach to the job, then inspect its output |
| A pending intent exists, and an authoritative provider says it is absent | No effect exists under that ID, within the provider's consistency guarantee | Submit under the same ID |
| A timeout, with no lookup and no deduplication | Both "committed" and "not committed" fit the evidence | Keep the uncertainty. Get an independent receipt or human reconciliation before repeating a consequential write |
| The user cancels after the provider accepted the job | Local eligibility changed; remote work may continue | Record the cancellation, block publication, request provider cancellation if supported, and reconcile the final status |
| The latest artifact revision differs from the one tested | An old, valid receipt refers to an old input | Rebase, or rerun the affected checks, before delivery |
:::

Two rows deserve a comment. The first says that a tool call the model drafted before the crash is not an instruction. It was never authorized for dispatch, and the user's scope or the input may have changed since. The fourth row is the honest answer to the opening example when the render service offers no help: the harness does not know whether the job exists, so it records an [[g:indeterminate-outcome]] and gets evidence before repeating anything consequential.

### Operational rules

Three further rules come from ordinary production engineering.

**Bound retries across layers.** Retries multiply. If a scheduler, a model client and a tool SDK each try a failing call three times, one original request can turn into 3 × 3 × 3 = 27 calls. Under load, those extra calls make the overload worse. Use one shared deadline and one attempt budget across layers, backoff with jitter (randomized waits) for transient failures, and a bounded queue for each costly resource. The Google SRE book's chapter on cascading failures describes these controls.

**Measure tool waiting separately from model generation time.** A slow run might be a slow model or a slow tool, and the fixes are different.

**Do not mistake silence for failure.** A renderer that has not replied for a while may be doing valid work. Killing it and retrying wastes that work and may duplicate it. Use job-level status or heartbeats where the provider offers them. And reserve some of the run's budget for the end, so that there is time to inspect the output once it arrives.

## Limits of the evidence

The Symphony and LangGraph findings come from reading pinned specifications and source code [[ev:source]]. They describe what those versions do, not how deployments configure them.

The crash experiment is one deterministic fixture per cell, using local SQLite databases [[ev:demo]]. It shows that the duplicate can happen and exactly where. It does not estimate how often crashes land in the ambiguous interval, how SQLite behaves under power loss, or how consistent a remote provider is. A real export service would also bind its key to the account and the request parameters, reject reuse of a key with different parameters, and document how long it retains keys.

The Managed Agents numbers are the builder's own deployment measurements, and they measure startup latency only [[ev:builder]].

::: takeaways
- Decide which store is authoritative for each question: whether work is eligible (a tracker), what computation finished (a checkpoint), what was said (a session log), and whether an external effect happened (the provider's own record).
- A checkpoint records what the workflow knows, not what the world contains. In our fixture, a crash between the queue's commit and the checkpoint made a resumed LangGraph graph submit the same job a second time.
- Give every consequential action a durable intent ID before dispatch, saved outside the step that may be retried, and use the provider's deduplication or lookup on resume. With a keyed queue, the same crash produced one job instead of two.
- When you cannot tell whether an effect happened, record that uncertainty rather than guessing, and reconcile before repeating a consequential write.
- A clean worker exit is not proof that work is done. Symphony lets the tracker, which the model does not control, decide whether more work is needed.
- Separating session, harness and environment lets each fail alone, but rebuilding an environment from a recipe does not bring back bytes written only inside the old one.
:::

## Check your understanding

::: exercise
In the crash experiment, why does killing the worker *after* the checkpoint produce no duplicate, even with the unkeyed queue?

---

Because by then the checkpoint records that the node finished, together with its result (the receipt). When the fresh worker opens the same thread, it reads a completed state with no further nodes to run, so it does not run the node again and never contacts the queue. The queue saw exactly one request. The duplicate only appears when the queue has committed but the checkpoint has not, because that is the only point at which the local record says "not done" while the world says "done".
:::

::: exercise
A teammate proposes making the render node safe to retry by generating a random UUID at the start of the node and sending it as the idempotency key. Will this prevent duplicates? What would you do instead?

---

No. When the node is retried after a crash, it runs from the beginning and generates a new random UUID. The provider receives two requests with two different keys and treats them as two jobs, exactly like the unkeyed queue. The key must identify the authorized intent and must exist before the step that may be retried. Create it when the intent is authorized, save it with the input revision in the durable run store, and have the node read it from there. Then a retry carries the same key, and a provider that deduplicates by key returns the original job.
:::

::: exercise
A render request times out. The render service offers no lookup API and no deduplication. What should the harness record, and what should it not do?

---

It should record that the outcome is uncertain: both "the job was committed" and "the job was not committed" fit the evidence. It should keep the intent and input revision with that status. It should not automatically resubmit, because if the first request was committed, a resubmission creates a second job with real cost or a second published artifact. Before repeating a consequential write, it needs an independent receipt (for example, the artifact appearing in storage, or the provider's billing record) or a human to reconcile.
:::

::: exercise
Symphony's tracker says an issue is still active, so the orchestrator gives it a new worker. Name two ways this can go wrong, and what would prevent each.

---

First, a previous worker may already have produced an external effect for this issue (pushed a branch, submitted a job) before it died. The tracker knows the issue is open, not what was done, so the new worker may repeat the effect. Preventing this needs a record of attempted effects with durable IDs, reconciled with the provider before acting. Second, the tracker may be stale: someone may have resolved the issue moments ago. The new worker then does wasted work, or worse, publishes something no longer wanted. Preventing this needs a [[g:freshness-check|freshness check]] against the tracker right before publishing, not only when the worker starts.
:::

::: exercise
In a Managed Agents-style design, the harness process dies, and at the same time the execution container is lost. Which parts of the run can be recovered, and which cannot?

---

The conversation can be recovered: the session log is durable and separate, so a replacement harness can reopen it and rebuild the model's context from it. The environment can be re-provisioned from its recipe, so the agent gets a working container again. What cannot be recovered is any file that existed only inside the lost container. The log may say that a tool wrote the file, but it does not hold the bytes. Anything that matters must be saved to durable storage, with a handle and input version recorded, before the container can disappear. Also, the public account does not specify deduplication for external tool effects, so any tool call that was in flight still needs reconciliation.
:::

::: exercise
Your scheduler, model client and tool SDK each try a failing call up to three times. How many calls can one original request become, and what would you change?

---

Up to 3 × 3 × 3 = 27 calls. Under overload, this multiplies traffic exactly when the system is least able to handle it. Replace the independent retry loops with one shared deadline and one attempt budget that all layers draw from, use backoff with jitter for transient failures, put a bounded queue in front of each costly resource, and measure tool waiting separately from model time so you can see where the delay actually is.
:::

## Sources

- OpenAI Symphony, [service specification §§3–8](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/SPEC.md#7-orchestration-state-machine), the normative description of the poll loop and orchestration state machine (15 September 2026 snapshot).
- OpenAI Symphony, [recovery rules §§7.4 and 8](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/SPEC.md#74-idempotency-and-recovery-rules), on rebuilding state from the tracker and filesystem.
- OpenAI Symphony Elixir implementation: [orchestrator poll and reconciliation](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/elixir/lib/symphony_elixir/orchestrator.ex#L251-L333), [worker exit handling](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/elixir/lib/symphony_elixir/orchestrator.ex#L207-L239), [reconciliation actions](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/elixir/lib/symphony_elixir/orchestrator.ex#L421-L443) and the [worker turn loop](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/elixir/lib/symphony_elixir/agent_runner.ex#L100-L172).
- LangGraph 1.0.5: [Pregel execution phases](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/langgraph/langgraph/pregel/main.py#L323-L374), [runner commit of task writes](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/langgraph/langgraph/pregel/_runner.py#L425-L459), [pending writes and step completion](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/langgraph/langgraph/pregel/_loop.py#L508-L591), [applying channel writes](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/langgraph/langgraph/pregel/_algo.py) and the [SQLite saver](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/checkpoint-sqlite/langgraph/checkpoint/sqlite/__init__.py#L380-L470).
- Anthropic, [Managed Agents engineering account](https://www.anthropic.com/research/managed-agents) (8 April 2026), a builder report on separating session, harness and environment, with the startup latency figures.
- AWS Builders' Library, [Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), on operation IDs, parameter binding and retention.
- Google SRE book, [Addressing cascading failures](https://sre.google/sre-book/addressing-cascading-failures/), on retry budgets, backoff and bounded queues.
- [[repo:experiments/recovery/README.md|Experiment: what a synchronous checkpoint can recover]], with its [[repo:experiments/recovery/probe.py|probe]] and [[repo:experiments/recovery/observed.csv|recorded output]]. Explained in full in [[cht:execution-and-recovery]].
- Related chapters: [[cht:case-context]] for receipts lost in summaries, [[cht:worked-example]] for applying intent IDs to a render, and [[cht:cross-domain]].
