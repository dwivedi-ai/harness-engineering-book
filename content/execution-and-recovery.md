---
summary: >-
  When a run stops partway, each kind of failure has its own source of truth, and recovery is
  safe only when the harness asks the right one. A session log, an issue tracker and a workflow
  checkpoint each record something different, and none of them says whether an external effect
  happened. Our crash experiment shows a durable checkpoint submitting the same job twice when the
  worker dies between the provider's commit and the checkpoint. The chapter gives the means to
  prevent that: an intent saved before dispatch, a durable operation key, an effect ledger, provider
  lookup or deduplication, and explicit rules for what to do at restart.
---

A harness asks a renderer to export a video. The renderer accepts the job and starts work, but its reply never reaches the harness, because the connection times out. The harness's own records say the request did not succeed, so it tries again. Now two render jobs are running, and the account may be charged for both. The model did nothing wrong here. It asked for one render. The duplicate came from the software around it, which could not tell "never started" from "already running".

Agents fail partway through work all the time. A process dies, a request times out, a user cancels. This chapter is about what the harness should do next. The central idea is simple to state: **every kind of failure has a different source of truth, and recovery is safe only when the harness knows which one to ask.** A conversation log can tell you what was said. It cannot tell you whether a renderer committed a job.

The chapter builds on two earlier ones. [[cht:actions-and-tools]] argued that every write should return a [[g:typed-outcome]], and that `unknown` is a legitimate outcome. [[cht:context-and-memory]] argued that intents and receipts belong in a durable operation ledger, outside the conversation. This chapter explains how to resolve `unknown` and how to design that ledger. It looks first at where three real systems keep run state and what each one cannot tell you. It then examines the dangerous moment around a tool commit, which this study tested with a crash experiment, and turns the result into rules for operation identity, an effect ledger and a restart procedure. It ends with stopping, resuming after "continue", and retry budgets.

## Three failures that look the same

Each of these situations looks like a case for "just resume":

1. A coding worker exits normally while its issue is still open.
2. A session log survives, but the files a tool wrote are gone.
3. A render request times out after the renderer already accepted it.

They are different problems, and each one has a different place to look for the truth.

In the first, nothing is lost. The worker's process ended, but the work it was assigned is not finished. The question is whether the work is still eligible and who should pick it up. That answer lives in the issue tracker, not in anything the worker remembered.

In the second, the conversation is intact but the artifacts are not. This happens, for example, when the container a tool ran in is replaced. Replaying the conversation will not bring back the bytes. The question is which artifacts exist and whether they can be rebuilt.

In the third, an effect outside the harness may or may not have happened. The harness's local state cannot settle this. Only the provider knows whether it committed the job.

Two terms are used throughout. A **side effect** is a change outside the agent's own memory, such as a file write, a submitted job or a sent message. A [[g:checkpoint]] is a saved snapshot of a workflow's state, from which a run can resume after a crash.

## Where run state lives

Three systems show three different choices about where to keep run state. [[cht:case-execution]] covers each one in detail. Here is what each stores, and what it cannot tell you.

- **Symphony** is OpenAI's service for scheduling coding agents against issues in an issue tracker. The study read its specification and implementation at a 15 September 2026 snapshot [[ev:spec]].
- **LangGraph** is an open-source library for building agent workflows as graphs of nodes, with built-in checkpointing. The study read release 1.0.5, from 12 December 2025 [[ev:source]].
- **Managed Agents** is Anthropic's hosted agent architecture, which separates the session, the harness and the execution environment. It is known from an 8 April 2026 engineering account [[ev:builder]].

::: table {#tab:run-state wide}
**Where three systems keep run state.** Each column answers a different question about recovery. The last column is the important one: something each design cannot establish on its own.

| System | What it persists | What decides the next step | What it cannot establish |
| --- | --- | --- | --- |
| **Symphony** (OpenAI, 15 September 2026 snapshot) | Work eligibility lives in the issue tracker. Each issue gets a workspace and a thread with the coding agent. | A serialized orchestrator polls the tracker, reconciles running work and fills slots. Scheduling is rebuilt from the tracker and filesystem after a restart. | Whether a previous external effect still needs reconciling. A stale tracker that says "active" can cause wasted work. |
| **LangGraph** (release 1.0.5, 12 December 2025) | Checkpoints of graph state at step boundaries, plus successful task writes recorded by task ID | On resume, the loop matches pending writes to scheduled tasks and skips completed work | Whether a tool provider already performed an effect. Checkpoint keys mean nothing to a separate provider. |
| **Managed Agents** (Anthropic, 8 April 2026, builder report) | An append-only session event log, outside the execution container | A replacement harness can reopen a session; a lost environment can be reprovisioned from a recipe | Arbitrary bytes produced in an ephemeral container, and exact external deduplication guarantees for arbitrary tools, which the public account leaves unspecified |
:::

**Symphony.** Symphony runs a poll loop. On each pass it reconciles running work against the tracker's current state, checks its configuration, then fetches eligible issues and fills free worker slots. A single serialized orchestrator owns local claims, running workers and retry timers [[ev:spec]]. After a restart, the specification deliberately rebuilds scheduling state from the tracker and the filesystem; a durable orchestrator database is optional. This has two consequences. First, having a single authority for claims is a deployment assumption. If two schedulers pointed at the same queue, both could claim the same issue, so they would need an ownership protocol. Second, freshness at the moment of publishing matters even if polling is quick. A tracker can change between the poll that started the work and the moment the result is published ([recovery rules §§7.4 and 8](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/SPEC.md#74-idempotency-and-recovery-rules)).

**LangGraph.** LangGraph's runtime advances in steps. In each step it selects the active nodes and runs them, and all of them see the same starting values. Their results become visible together at the step boundary [[ev:source]]. The runner records each successful task's writes by task ID. On resume, the loop matches these [[g:pending-writes|pending writes]] to the scheduled tasks and skips work that already completed, so one sibling's durable success can survive another sibling's failure. Three things still limit what a checkpoint can recover. Files and services that a node can reach may change while other nodes run, because the step boundary only governs the graph's own state. Which writes survive depends on the persistence mode, the saver (the storage backend for checkpoints) and exactly when a worker dies. And the keys the checkpointer uses mean nothing to an outside tool provider.

**Managed Agents.** In Anthropic's design, the harness appends events to a session log that lives outside the execution container. It builds the model's input from a range of that log and calls provisioned execution environments as tools. If the harness dies, a replacement can reopen the session. If an environment is lost, it can be reprovisioned from a recipe [[ev:builder]]. Anthropic reports roughly 60% lower median time to first token, and over 90% lower p95, for sessions that have no immediate container dependency. These are startup measurements. The account gives no matching measurement of task accuracy, total latency or reconstruction of unsaved files ([engineering account](https://www.anthropic.com/research/managed-agents)).

Put side by side, the three stores are evidence of different things:

| Store | What it is evidence of |
| --- | --- |
| Session log | The conversation |
| Issue tracker | Whether work is eligible |
| Graph checkpoint | Recoverable computation |

None of them alone can say whether a customer-visible artifact exists. So for any tool that returns a handle (a job ID, a file ID, a URL), keep the provider's handle and the version of the input it was given. Reopening a context window cannot rebuild bytes that were produced in a container that no longer exists.

## The ambiguous interval

The dangerous moment is between "the provider committed the job" and "the harness recorded that it did". If the worker dies there, the harness's local state says the job was never submitted, but the world already contains it. We call this the **ambiguous interval**.

The interval exists because two separate systems commit at two separate moments. The provider commits the job in its own database. The harness records the result in its own store. Unless the two take part in one shared transaction, there is always a gap between the commits, and a crash can fall into it. An outcome left in this state is an [[g:indeterminate-outcome]]: from local evidence alone, both "committed" and "not committed" fit.

### The recovery experiment

We tested this interval directly ([[repo:experiments/recovery/README.md|recovery experiment]]). It is a [[g:demonstration-by-construction|demonstration by construction]] [[ev:demo]]: a small, deterministic fixture built to expose one failure window, using real workflow software.

::: source-note
The source chapter labels this experiment and the native-editing experiment "our reproduction". The experiment's own README calls the recovery fixture a demonstration by construction, and the experiments index lists native-editing under "real software, constructed inputs". This chapter follows the experiment files: the recovery result is labeled a controlled demonstration, and the native-editing result is labeled our reproduction.
:::

**The question.** A workflow engine checkpoints its state durably. A node in the workflow submits a job to an external service, here a render queue. The worker crashes partway through, and a fresh worker resumes from the checkpoint. Does the job run twice? The answer decides whether durable checkpoints are enough to make retries safe, or whether the external service must also cooperate.

**The setup.** The fixture has these parts:

- **The workflow.** A real LangGraph 1.0.5 graph with one node, `enqueue`. The node takes the run's intent (the string `one-authorized-export`) and submits a render job. The graph uses LangGraph's SQLite checkpointer with the synchronous durability setting, so the checkpoint is written before the run is reported complete.
- **The queue.** A second SQLite database, separate from the checkpoint database. It has a `jobs` table and an `attempts` table. Each submission inserts one `attempts` row and, depending on the contract, a `jobs` row, in a single queue transaction. The queue and the checkpointer therefore have **separate transaction boundaries**, which is exactly the situation of a harness talking to an outside provider.
- **The crash.** A child process runs the graph and exits abruptly at one of three points, using `os._exit` with exit code 73. This bypasses any exception handling in the node, the way a killed process would. The three points are: before the node submits the job; after the queue transaction commits but before the node returns; and after the whole workflow has completed and its checkpoint is written.
- **The resume.** A fresh child process opens the same checkpoint database and the same workflow thread. If the checkpoint shows the run already finished, it reads the stored receipt and stops. Otherwise it asks LangGraph to continue the run, which reruns the node that did not complete.
- **The treatment.** Both arms get the same intent, the same graph, the same durability setting and the same crash points. The only difference is the queue contract:
  - The **unkeyed queue** accepts every submission and creates a new job row each time.
  - The **keyed queue** has a uniqueness constraint on the intent. A second submission with the same intent is ignored, and the caller receives the original job's ID as its receipt.
- **Isolation.** Each of the six cells (two contracts times three crash points) starts from a new pair of empty databases.

**Counting.** A *request* is counted when a queue transaction commits (one `attempts` row). A *job* is a row in the `jobs` table that survives both workers. The parent process asserts every expected exit code, request count and job count, so the run fails loudly if any cell behaves differently.

::: figure {#fig:crash-timeline src="execution-and-recovery--crash-timeline" wide}
**Where the first worker dies, and what the fresh worker does.** The first worker's run passes three points where the fixture can kill it. The queue database and the checkpoint database commit separately, so between the queue commit and the checkpoint save there is an interval in which the job exists but the checkpoint does not know it. Only a crash inside that interval (point B) makes the fresh worker submit again.
:::

**Reproducing it.** The README gives the exact commands. With Python 3.12 and uv, you create a virtual environment, install the pinned packages from `requirements.txt` (LangGraph 1.0.5, `langgraph-checkpoint-sqlite` 3.0.1 and their dependencies), run `probe.py`, and compare its output with the committed `observed.csv`. Installing needs network access or cached packages. The run itself uses only local temporary files and needs no model and no renderer. The recorded run used CPython 3.12.13.

**What happened.** [[tab:recovery-results]] gives the counts from `observed.csv`, and [[fig:recovery-counts]] shows them as bars.

::: table {#tab:recovery-results}
**Requests and jobs after both workers have run.** One fixture per cell. Only a crash after the queue commits and before the node returns produces a duplicate, and only with the unkeyed queue. [[ev:demo]]

| First worker exits | Unkeyed queue, requests / jobs | Keyed queue, requests / jobs |
| --- | --- | --- |
| Before submitting the job | 1 / 1 | 1 / 1 |
| After the queue commits, before the node returns | 2 / 2 | 2 / 1 |
| After workflow completion and checkpoint | 1 / 1 | 1 / 1 |
:::

::: figure {#fig:recovery-counts src="execution-and-recovery--recovery-counts"}
**Requests reach the queue twice after a crash at point B, under both contracts.** The keyed queue turns the second request into the same job; the unkeyed queue creates a second one. At the other two crash points, each contract sees one request and one job.
:::

Each row has a clear explanation.

- **Crash before submitting.** Nothing reached the queue. The checkpoint, written before the node ran, still lists `enqueue` as pending. The fresh worker runs the node once. One request, one job, under both contracts.
- **Crash after the queue commits, before the node returns.** The queue has committed a request and a job. But the node never returned, so LangGraph never recorded the node's result, and the checkpoint still lists `enqueue` as pending. The fresh worker does what the checkpoint tells it and runs the node again. That makes a second request under both contracts. The unkeyed queue creates a second job. The keyed queue finds the existing row for the same intent, creates nothing, and returns the original job's ID.
- **Crash after the checkpoint.** The checkpoint records a completed run with its receipt. The fresh worker reads it and does nothing. One request, one job.

So moving the crash point to either side of the ambiguous interval removes the duplicate in this fixture. Notice also what the keyed queue does and does not do. It does not prevent the retry: requests are 2 in the middle row under both contracts. It makes the retry harmless, because the provider recognizes the second request as the same intent.

In a production system, the middle row of the unkeyed column is the expensive one. A queue worker could run, and bill for, two jobs, while the agent sees a single successful receipt and has no reason to suspect anything.

**What this shows.** Three things.

- A durable checkpoint preserves the inputs needed to retry, but the world may already contain the result. The window between "queue committed" and "checkpoint written" is where duplicates come from.
- A provider that accepts a durable operation identity, an idempotency key, can join those two histories. The key lets the provider tell the harness "you already did this".
- If the provider offers neither deduplication nor an authoritative lookup, the two possible worlds may be indistinguishable from local state. Recording "outcome uncertain" is then meaningful product behavior, not a bug.

**What it does not show.** One fixture per deterministic cell tests semantics only. The experiment says nothing about how often crashes happen, how SQLite behaves under power loss, or how consistent a remote provider is. A real export service would also have to bind its key to the account and to the request parameters, reject reuse of a key with different parameters, and document how long it keeps keys ([AWS Builders' Library on idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)). The fixture's keyed queue does none of that; it only shows the mechanism.

### A protocol for the interval

The sequence in [[fig:interval-protocol]] is a design recommendation [[ev:design]]. It closes the interval with two rules: the harness saves the intent before it calls the provider, and on restart it asks the provider before resubmitting.

::: figure {#fig:interval-protocol src="execution-and-recovery--interval-protocol"}
**A protocol for the ambiguous interval.** The intent and its input revision are saved before the provider is called, so a crash at any later point leaves a record that the job may exist. The replacement harness asks the provider about that intent before doing anything else.
:::

Step by step:

1. **Save the authorized intent `I` and its input revision `R`** in a durable run store, before anything leaves the harness. From now on, a crash at any point leaves a record that says "`I` may have been submitted".
2. **Submit `I` for `R`** to the tool provider, passing the intent's operation key.
3. **The provider commits job `J`.** The worker can disappear right after this, before it hears back. This is the ambiguous interval.
4. **A replacement harness reopens pending intent `I`** from the run store. It does not need the old worker's memory, because the pending intent is in durable state.
5. **It asks the provider about `I`**, either by looking up the key or by resubmitting under the provider's deduplication contract, which returns the existing job if there is one.
6. **The provider returns the existing job `J`** and the input revision it was run on.
7. **The harness attaches the receipt to `I` and verifies the resulting artifact.** The receipt proves that the provider ran a job for this intent. It does not prove that the output is right, so the output still needs its own check ([[ch:verification]]).

The order of steps 1 and 2 is the whole point. If the harness submitted first and saved the intent afterwards, a crash between the two would leave no trace of the intent, and the interval would be back.

### The effect ledger

The durable run store in this protocol has a name: an [[g:effect-ledger]]. It is a durable record of each external effect a run attempted or caused, with the effect's identity, its inputs, its status and its [[g:receipt]] [[ev:design]]. A receipt is evidence from the party that performed the effect (the provider, service or artifact store) that it happened. A model's completion message is not a receipt.

Pulling together the rules in this chapter, an entry in such a ledger needs at least these fields. The sketch below is illustrative; it is not the format of any product.

```yaml
operation: op-7f3a            # operation key, minted once when the intent was authorized
intent: export-request-52     # the user request this effect serves
effect: render_private_preview
inputs:                       # everything that defines the output
  manifest: <digest of the input files>
  preset: <export preset>
  renderer: <renderer version>
  fonts: <font versions>
status: pending               # pending | applied | unknown | cancelled
provider_job: null            # the provider's handle, once known
receipt: null                 # the provider's evidence that the effect happened
verified: null                # result of checking the artifact itself
```

Each field exists to answer a question the harness will face at restart. The operation key and intent tell it which request this was, so a retry can be recognized as the same request. The inputs tell it what the output should be, so an old receipt is not reused for changed inputs. The status and provider handle tell it whether it has to ask the provider anything. The receipt and verification result tell it whether the effect can be relied on. [[cht:context-and-memory]] adds what the model should see from this ledger: the status, the input identity, the receipt and any unresolved effect, rather than the full history of attempts.

The ledger also serves verification. Some tasks constrain the path, not just the end state. A notification that has already been sent cannot be recalled, so a final-state check alone can hide it. [[cht:verification]] and [[cht:authority-and-safety]] explain why such tasks need an effect ledger alongside the final-state check.

## Operation identity and idempotency

An operation is [[g:idempotency|idempotent]] if repeating it has the same effect as doing it once. Providers usually make a call idempotent by accepting a caller-supplied key, an [[g:operation-key]], and treating repeats with the same key as the same request. The keyed queue in the experiment worked this way.

A key only works if it names the right thing. The following rules follow from the protocol above, and they match long-standing practice for distributed APIs ([AWS Builders' Library](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)) [[ev:design]]. Each rule prevents a specific failure.

**One ID per authorized intent.** The key names one decision by a user to have something done. A later, deliberate request for an identical export is a new decision and needs its own key. If it reused the old one, the provider would return the old job and the user's second export would silently never happen.

**Do not mint the ID inside the retried step.** Suppose the node in the experiment had created a fresh random request ID each time it ran. After the crash at point B, the resumed worker would rerun the node, mint a new ID, and send it to the keyed queue. The queue would see a key it had never seen and create a second job, exactly as the unkeyed queue did [[ev:deduction]]. A random ID created inside the retried node cannot recover the old intent. The key must be created once, when the intent is authorized, and saved before submission.

**Do not use a payload hash alone.** A hash of the request body seems like a natural key, because a retry sends the same body. But two intentional requests with the same body also produce the same hash, so the provider would treat a deliberate repeat as a duplicate. That is the failure the first rule describes.

**Let the provider bind the ID atomically.** The provider should bind a caller-supplied key to the request's parameters in the same step that creates the job, and return an equivalent result when the same key arrives again. It should reject reuse of a key with different parameters. Otherwise a bug that reuses a key for a different export would get back an unrelated job and treat it as its own.

**Check retention.** The provider must keep each key for at least as long as recovery might take. If a provider forgets keys after a period shorter than your worst-case recovery time, a late retry looks new and creates a duplicate. When retention is too short, the caller needs another way to reconcile, such as a lookup by its own reference.

**Avoid check-then-create.** A harness might try to get the same effect without provider keys: look up whether the job exists, and create it if not. If two workers do this at the same moment, both see "absent" and both create. The keyed queue in the experiment avoids this race because the uniqueness check and the insert happen in one database statement (an insert that is ignored when the intent already exists) [[ev:deduction]].

For an external effect such as a render, the identity must include everything that defines the output: the input manifest, the export preset, and the font and renderer versions. Then a cached or earlier render is reused only when its inputs truly match. Persist the operation ID and the input manifest *before* submission. If a remote model cannot be pinned to a fixed version, record the provider's response, the generation time and the immutable output bytes, so that you know exactly what was produced even if the same request would produce something different tomorrow. [[cht:worked-example]] applies these rules to a render, step by step.

## What to do at restart

When a harness restarts, it finds some combination of a durable record, a provider that may or may not answer questions, and a world that may have changed. [[tab:restart]] maps what you find to what you can conclude and how to respond [[ev:design]].

::: table {#tab:restart wide}
**What to do at restart.** The middle column is the key: it says what the evidence actually establishes, which limits what the response may assume.

| Event at restart | What can be established | Response |
| --- | --- | --- |
| The model generated a draft tool call with no durable intent | No recorded authorization to dispatch from that draft | Re-evaluate against the current user scope and input revision |
| Pending intent; provider lookup returns a matching committed job | The previous worker's effect is identified | Reattach, then inspect the job output |
| Pending intent; an authoritative provider says it is absent | No effect under that ID at the provider's consistency boundary | Submit under the same ID, within its guarantee |
| Timeout, no lookup, no deduplication | Both committed and uncommitted states fit the evidence | Keep the uncertainty. Use an independent receipt or human reconciliation before repeating a consequential write. |
| User cancels after provider acceptance | Local eligibility changed; remote work may continue | Record the cancellation, fence publication, request provider cancellation where supported, and reconcile its final status |
| The latest artifact revision differs from the one tested | A valid old receipt still refers to an old input | Rebase or rerun affected checks before delivery |
:::

::: figure {#fig:restart-decisions src="execution-and-recovery--restart-decisions" wide}
**Deciding what to do at restart.** Start from the effect ledger. A draft with no saved intent was never authorized. A pending intent is resolved by asking the provider; when the provider cannot answer, the outcome stays uncertain. Cancellation and a changed input revision are checked before anything is delivered.
:::

A few rows need a word of explanation.

**A draft with no durable intent.** The model may have produced a tool call just before the crash. Because no intent was saved, nothing authorized dispatching it. The draft was formed against the user's scope and the input revision as they were then. Both may have changed, so the draft has to be evaluated again, not replayed.

**An authoritative "absent".** "Authoritative" matters here. A provider whose lookups can lag behind its writes may say "absent" for a job it committed a moment ago. Submitting under the same ID is safe only within the provider's consistency guarantee, and, if the provider deduplicates, the same ID protects you even if the "absent" was wrong.

**Timeout, no lookup, no deduplication.** This is the case the experiment showed can be truly undecidable from local state. The honest response is to keep the operation marked uncertain (an indeterminate outcome) and not repeat a consequential write until something independent settles it: a receipt from another source, or a person who can check. [[g:reconciliation|Reconciliation]] means exactly this: after an interruption, checking the authoritative service or artifact to learn what actually happened, before deciding whether to retry.

**Cancellation after acceptance.** The user's decision changes local eligibility at once, but the provider may keep working. So the harness records the cancellation, fences publication (blocks any later step from publishing the job's output), asks the provider to cancel where it supports that, and then reconciles the job's final status. Otherwise a render that finishes after the cancel could still be delivered.

**A changed revision.** A receipt can be valid and still refer to an old input. If the artifact moved on since the job ran or since the checks passed, the harness must rebase or rerun the affected checks before delivery ([[ch:context-and-memory#evidence-has-a-time]]).

### Retries are not rollbacks

Several systems blur retrying and undoing. Three examples from source inspection [[ev:source]]:

- In Codex (OpenAI's coding agent), retrying a model stream is a transport action. It resends a request to the model provider. It implies nothing about rolling back external effects that tools caused during the failed attempt ([provider retry](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/codex.rs#L3183-L3240)).
- In mini-SWE-agent (a deliberately small coding agent whose model writes ordinary shell commands), a completed command can change the worktree before the trajectory file is saved, because the file is rewritten in a `finally` block after the step. A loop that needs transaction-level recovery would have to reconcile the worktree with the last recorded transition after a restart. This ordering comes from reading the source; crash behavior was not fault-injected ([[ch:case-coding]]).
- mini-SWE-agent's local and Docker backends implement the same action interface but enforce timeouts at different boundaries: on the local process group in one case, around the Docker client call in the other. Whether a child process is still alive after a timeout must therefore be checked per backend. A timeout message alone cannot settle it.

The common lesson is that "try again" and "undo what the last attempt did" are different operations. A harness that retries must know which effects the failed attempt may have left behind.

### Stopping is also a recovery event

How a run stops changes what it leaves behind. This study tested two ways of stopping a stream in the tldraw agent starter kit, an open template in which an agent edits shapes directly inside tldraw's canvas editor [[ev:ours]]. A single incomplete create action was held open until the editor showed its locked preview shape, and then the stream was stopped in one of two ways ([[repo:experiments/native-editing/README.md|native editing experiment]]):

| Next event | Shape afterwards | Chat afterwards |
| --- | --- | --- |
| Server cleanly closes the stream | Preview disappears | Incomplete action removed |
| User explicitly cancels, then the stream closes | Preview survives and becomes **unlocked** | Incomplete action remains pending |

Either behavior could be a deliberate product decision. But a product that promises to discard unfinished work must define which stop events keep that promise. A shape that is no longer locked can be pulled into later edits even though the stream that created it never completed. The same experiment also found that rejecting an agent's edit in this starter kit restores whole shape records, undoing later user moves; [[cht:case-design]] owns the experiment and explains both findings in full (see [[ch:case-design#two-ways-to-stop-a-stream|its section on stopping]]).

## Resuming when the user says "continue"

A user who types "continue" expects the same job to resume, with the same requirements. To make that work [[ev:design]]:

1. **Save the brief and its outstanding checks before dispatching the worker.** The requirements that define "done" must be in durable state, not only in the conversation.
2. **Give each attempted change a durable identity, and attach its receipt to that job.** Then the resumed worker can see which changes were made and which are uncertain.
3. **Expect three possible states after a stop:** a valid partial draft, an uncertain operation, or nothing. Reconcile the draft before replaying anything.
4. **Carry the same job into the next turn** until the user supersedes it, accepts it or stops it.

Without step 1, a resumed worker may do something sensible but lose the original brief. The work continues, but the user has to paste the requirements again, and if they do not, nothing checks them. [[cht:context-and-memory]] calls this persisting obligations, not just files.

## Bound retries across layers

Retries multiply. A request passes through several layers, and each may retry what lies beneath it. If the scheduler, the model client and the tool SDK each allow three attempts, one original request can produce 3 × 3 × 3 = 27 calls to the tool. Under load this makes things worse, because a struggling service receives more traffic exactly when it is failing. Google's SRE book describes this pattern in its chapter on cascading failures, and recommends controls that apply directly to agent harnesses ([Google SRE on retries and overload](https://sre.google/sre-book/addressing-cascading-failures/)) [[ev:design]]:

- **One shared deadline and attempt budget across layers.** Each layer draws from the same budget, so the total is bounded no matter how many layers retry.
- **Backoff with jitter for transient failures.** Waiting longer after each failure, with some randomness, keeps many clients from retrying in lockstep.
- **A bounded queue per costly resource.** A renderer or other expensive provider gets a fixed number of outstanding requests, so retries cannot pile up behind it.
- **Separate tracking of time spent waiting for tools and time spent generating.** Without this split, a slow renderer looks like a slow model, and the wrong component gets tuned.
- **Job-level status or heartbeats where available.** A silent renderer may still be doing valid work. Treating silence as failure triggers the very resubmission that creates duplicates.
- **A reserved final budget for inspecting the output.** If every attempt is spent on producing the artifact, nothing is left to check it.

[[cht:observability-and-cost]] covers how to trace these budgets.

::: takeaways
- A session log, an issue tracker and a workflow checkpoint each record something different: the conversation, eligibility and recoverable computation. None of them alone shows whether a customer-visible artifact exists.
- The dangerous window is between a provider's commit and the harness's record of it. In our experiment a crash there made a checkpointed LangGraph run submit the same job twice; only a keyed queue kept it to one job.
- Name each authorized intent with a durable operation key, minted once, saved with its input manifest before submission, and reused on every retry. Do not mint keys inside the retried step or derive them from a payload hash alone.
- Keep an effect ledger: each external effect with its key, inputs, status, provider handle and receipt. At restart, resolve pending entries by asking the provider before resubmitting.
- When neither lookup nor deduplication is available, record the outcome as uncertain and reconcile before repeating a consequential write.
- Define what each kind of stop (clean close, cancel, crash) does to partial work, and save the brief and its outstanding checks before dispatch so "continue" resumes the same job.
- Share one retry budget across layers. Three layers that each allow three attempts can mean 27 calls.
:::

## Check your understanding

::: exercise
In the recovery experiment, why does killing the worker *after* the checkpoint produce no duplicate, even with an unkeyed queue?

---

Because by then the checkpoint records that the run is complete, together with the receipt the node returned. The fresh worker opens the checkpoint, sees that no node is pending, reads the stored receipt and stops. It never calls the node, so the queue receives no second request. The duplicate in the middle row comes from the checkpoint still listing the node as pending after the queue had already committed. Once the checkpoint catches up with the world, a resume has nothing to redo.
:::

::: exercise
Why can't a random request ID generated inside the retried node prevent a duplicate?

---

The retry reruns the node, so it generates a new random ID. The provider has never seen that ID and treats the request as new. In the experiment's terms, the keyed queue would behave like the unkeyed one: after a crash between the queue commit and the node's return, it would create a second job. The key has to identify the authorized intent, not the attempt. That means minting it once, when the intent is authorized, saving it durably before the first submission, and sending the same key on every retry.
:::

::: exercise
A render times out and the provider has no lookup API and no deduplication key. What should the harness record, and what should it not do?

---

It should record the operation as uncertain (an indeterminate outcome) in its effect ledger, together with the operation's identity, the input manifest and the time of the timeout. Both "the job was committed" and "it was not" fit the evidence, and local state cannot tell them apart. It should not automatically resubmit, because if the first job was committed, a resubmission creates a duplicate and may be billed twice. Before repeating a consequential write, it needs an independent receipt (for example, output that appears where the renderer delivers results) or a person who can reconcile with the provider. Until then, anything that depends on the render stays blocked.
:::

::: exercise
A user cancels after the provider accepted a job. List the steps the harness should take.

---

First, record the cancellation in durable state, because it changes what the harness may do from now on. Second, fence publication: block any later step from delivering or publishing the job's output, since the job may still finish. Third, request cancellation from the provider, where the provider supports it. Fourth, reconcile the job's final status with the provider, because the remote work may have completed before the cancel arrived, and the ledger should say what actually happened.
:::

::: exercise
You are adding a "send invoice email" tool to a billing agent. Which fields would you put in its effect-ledger entry, and when would you write each one?

---

Before sending, write the operation key (minted when the user or policy authorized this invoice email), the intent it serves, the inputs that define the email (recipient, invoice ID and invoice revision, template version) and the status `pending`. Then call the email provider with the key. When the provider replies, write its message ID as the provider handle and the reply as the receipt, and set the status to `applied`. If the call times out, set the status to `unknown` rather than retrying blindly, and reconcile with the provider's lookup if it has one. This matters more than usual because a sent email cannot be recalled: the ledger is the only record that the effect happened, and a final-state check of the billing database would not show it.
:::

## Sources

- [[repo:experiments/recovery/README.md|Experiment: what a synchronous checkpoint can recover]], this study's crash experiment, with [[repo:experiments/recovery/observed.csv|the recorded output]] and [[repo:experiments/recovery/probe.py|the probe]].
- [[repo:experiments/native-editing/README.md|Experiment: who owns a shape after an agent edits it]], the source of the two ways to stop a stream; explained in full in [[cht:case-design]].
- Symphony [service specification §§3–8](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/SPEC.md#7-orchestration-state-machine), [recovery rules §§7.4 and 8](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/SPEC.md#74-idempotency-and-recovery-rules) and [orchestrator poll and reconciliation](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/elixir/lib/symphony_elixir/orchestrator.ex#L251-L333), at the 15 September 2026 snapshot.
- LangGraph 1.0.5 [Pregel execution phases](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/langgraph/langgraph/pregel/main.py#L323-L374) and [pending writes and step completion](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/langgraph/langgraph/pregel/_loop.py#L508-L591).
- Anthropic, [Managed Agents engineering account](https://www.anthropic.com/research/managed-agents) (8 April 2026), a builder report including the time-to-first-token figures.
- mini-SWE-agent [query, failure and save paths](https://github.com/SWE-agent/mini-SWE-agent/blob/a83fcae82d2a08f0ee0c688f9d137b3566c097f8/src/minisweagent/agents/default.py#L88-L190), and Codex [provider retry](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/codex.rs#L3183-L3240).
- AWS Builders' Library, [Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), for the operation-key rules.
- Google SRE book, [Addressing cascading failures](https://sre.google/sre-book/addressing-cascading-failures/), for retry budgets.
- [[cht:case-execution]], the case study of Symphony, LangGraph and Managed Agents.
