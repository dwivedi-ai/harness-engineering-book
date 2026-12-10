---
summary: >-
  A product does not have to write its own agent loop. It can run the loop on a model API,
  embed an existing coding agent such as Claude Code, Codex or Antigravity as a worker, or serve
  an open-weight model itself. Each choice hands a different set of decisions to someone else.
  This chapter compares the options on tool calls, permissions, sessions, interruption and proof
  of effects, works through a product built above a worker, and ends with what to measure and a
  decision guide.
---

Suppose a product team wants an agent that repairs components in its design system. There are two obvious ways to build it. The team can call a proprietary model through its API and write every tool itself: reading a component, staging a change, rendering a preview. Or it can give an existing coding agent, such as Claude Code, Codex or Antigravity, a private checkout of the code and let that agent explore. Both designs use a closed model. What differs is which decisions the team keeps and which it hands to someone else.

The earlier parts of this book treated the harness as something you write. Many products do not need to write an agent loop from scratch. They can call a model API and run the loop themselves. They can embed an existing coding agent as a **worker**: a separate agent program that the product starts, gives a task to, and reads results from, while the worker runs its own loop. Or they can serve an open-weight model on their own infrastructure. Each choice hands a different set of decisions to someone else, and the decisions handed away are often exactly the ones that matter when something goes wrong.

This chapter opens Part IV. It first explains the options, and the protocols that connect them, for a reader who has not used them. It then compares what each option means for five concerns: tool calls, permissions, sessions and resume, interruption, and verifying that real effects happened. A worked design follows a product built above a worker, step by step, and shows which identities it has to keep. The chapter ends with what to measure before choosing a wrapper and a decision guide. The chapters after it examine the cases in detail: [[cht:claude-code-worker]], [[cht:codex-worker]], [[cht:antigravity-worker]], a production case in [[cht:github-action]], and [[cht:open-weight-serving]].

## The question that decides the design

Go back to the design-system team. Whichever design it picks, the work will sometimes leave the expected path. A tool fails. The customer changes the brief halfway through. A process disappears while a write is still outstanding. In each of these moments, something has to decide what happens next.

So the most important question to ask about any integration is: **who decides the next action** when a tool fails, the customer changes the brief, or a process disappears with a write still outstanding? If the product runs the loop on a model API, the product's own code sees the failed tool result and decides whether to call the model again, retry, or stop. If the product has embedded a coding agent, the worker sees the failure first and decides according to its own loop, and the product learns about it only through whatever the worker reports [[ev:deduction]]. Neither answer is wrong. But the product has to know which one it chose, because the product still answers to the customer for the outcome. The rest of this chapter follows that question through each option.

## The options, for a newcomer

There are seven options worth knowing. Some are ways to run a model, some are ways to drive an agent, and two are protocols that connect the pieces.

### A hosted model API with client tools

The application sends messages to a model API. When the model wants a tool, the API returns a **tool call**: a structured request naming a tool and its arguments. The application runs the tool, sends back the result, and decides whether to call the model again. The application owns the whole loop [[ev:docs]]. This is the loop the earlier chapters of this book describe, with the application as the harness.

### A provider-managed tool or agent

The provider runs a tool, or a whole agent run, on its own side. The application submits the task and receives the outcome. The application does not execute the tool, and it may not see each step [[ev:docs]].

### A headless coding CLI

A coding agent such as Claude Code, Codex or Antigravity can run as a subprocess without its interactive user interface. **Headless** means you pass a prompt on the command line or on standard input, and read text or JSON events from standard output. The agent runs its own loop inside that process: it picks tools, runs commands, reads files and calls the model. The application starts the process, feeds it the task and reads what comes out.

### A vendor agent SDK or native application protocol

Some agents offer a library or a two-way protocol instead of a one-shot command. Examples are the Claude Agent SDK and the Codex [[g:app-server|App Server]]. With these, the conversation between host and agent runs in both directions. The host can answer permission requests, provide its own tools, steer or interrupt a running turn, and reattach to an earlier session [[ev:docs]]. A **turn** here means one round of work started by one user prompt; a **session** (or thread) is the longer conversation that holds several turns.

### The Agent Client Protocol (ACP)

The **Agent Client Protocol (ACP)** is a common protocol between an editor (the *client*) and a coding agent. It covers initialization, capability negotiation, sessions, prompt turns, streamed updates and permission requests [[ev:spec]]. *Capability negotiation* means that at the start of a connection each side declares which optional features it supports, so the other side knows what it can ask for. Some agents speak ACP natively; Antigravity does, through `agy acp`. Others need an **adapter**, a separate program that speaks ACP on one side and the agent's own interface on the other. Claude Code and Codex need adapters. The point of ACP is that one editor user interface can host several different agents.

### The Model Context Protocol (MCP)

The **Model Context Protocol (MCP)** connects a host, such as an agent, to a server that exposes tools, resources or prompts [[ev:spec]]. It answers a different question from ACP. ACP lets a client host an agent session. MCP lets an agent use extra tools. A design application might use both at once: ACP to display the worker's session in the editor, and MCP to expose a revision-aware `stage_design_patch` tool to that worker, so that the worker stages its changes through the application rather than writing them directly.

Neither protocol puts the application in charge of everything the worker does. Providing one tool through MCP does not let the application control every other tool the worker has. Likewise, an ACP permission request gives the application a decision on *that* request. It does not route every read, internal step or provider-hosted operation through the application [[ev:spec]]. So for each boundary in your design, write down what is mediated there and what is not. [[fig:ea-boundary]] later in this chapter draws this for an embedded worker.

### A self-hosted open-weight model

The team runs the [[g:inference-server|inference server]] and the model weights itself. It can then inspect and change things that a hosted API hides: the [[g:chat-template|chat template]] that turns messages into the model's input text, the decoding constraints that limit what the model may generate, and the parser that recognizes a tool call in the output. It still has to build the agent loop, the permissions and the acceptance decision itself. [[cht:open-weight-serving]] examines this option.

### The options compose

These options are not exclusive; real systems stack them. A Claude Agent SDK client wraps a coding harness (Claude Code), which uses a model API and can call application tools. A single request to OpenAI's Responses API can use a hosted tool on the provider's side while returning another call for the application to execute. A local coding harness can use proprietary inference [[ev:docs]].

So "open" and "closed" are not properties of a whole system. Assess the openness of four things separately: the weights, the serving stack, the agent runtime and the protocol. A product can have closed weights, a hosted serving stack, an open-source agent runtime and an open protocol all at once. [[fig:ea-who-advances]] contrasts the two loops this chapter keeps returning to: one the application advances itself, and one advanced by an embedded worker.

::: figure {#fig:ea-who-advances src="existing-agents--who-advances" wide}
**Who advances the loop.** On the left, the application calls the model API, receives each tool call, runs its own handler and decides whether to call again. On the right, the application hands a task to an embedded worker. The worker's own loop calls the model and runs the worker's tools on a private checkout. The application sees only what crosses the boundary: events, permission requests that reach it, and calls to tools the host defined.
:::

## Comparing the integrations

[[tab:ea-integrations]] puts the options side by side. Read the second column first: it answers the chapter's main question. The third column lists what the outer application can still own directly. The last two columns give a reason to choose each option and a reason to move away from it later; the second of these is the condition that should make you revisit the choice [[ev:deduction]].

::: table {#tab:ea-integrations wide}
**Six integrations compared.** Who advances the model and tool loop, what the outer application can own directly, and a reason to choose or leave each one. ACP appears once for both native and adapted agents.

| Integration | Who advances the model/tool loop? | What the outer application can own directly | A reason to choose it | A reason to move away from it |
| --- | --- | --- | --- | --- |
| Hosted model API with client tools | The application, on each returned call | Input assembly, tool schemas and dispatch, retry, observations, history, stop conditions | A support or design product has its own world model, actor permissions and objective verifier | Rebuilding code exploration, terminal behavior and context management may dominate the project |
| Provider-managed tool or agent | The provider, for the delegated operation or run | Task submission, selected configuration, integration with the product's artifacts | One delegated service already supplies the needed tool or execution environment | Tool-level policy, recovery or evidence the product needs may be unavailable |
| Headless coding CLI | The existing CLI | Process lifetime, private workspace, input, parsed events, independently inspected result | A bounded maintenance job needs repository navigation and testing | A live editor needs to answer tool requests, steer or reattach while work proceeds |
| Vendor agent SDK or native application protocol | The existing agent, with host callbacks or requests on defined paths | Richer session and turn lifecycle, selected tools, permission decisions, event routing | A product relies on specific native features and can pin an implementation | An interface tied to one worker complicates portability and version migration |
| ACP, native or adapted | The agent underneath the protocol | A common editor connection with negotiated capabilities and versioned extensions | Several workers must appear in one editor UI | Capabilities and failure semantics diverge; some native features need an extension or a worker-specific integration |
| Self-hosted inference plus application loop | The application and the inference operator | Serving runtime, model and template choice, decoding constraints, parsing and observability, as the stack supports | The defect lives in the serving or representation layer, or local inference is a product requirement | Operating and validating the stack is extra work; product effects, permissions and acceptance still need design |
:::

Two patterns stand out [[ev:deduction]]. First, the more of the loop the product hands away, the less it can own directly, and the more it has to check after the fact. A headless CLI leaves the product with the process, the workspace, the input, the event stream and an independent inspection of the result. That is enough for a bounded job; it is not enough for a live editor that has to answer requests while the work runs.

Second, a common protocol buys portability at the cost of detail. ACP lets several workers appear in one editor. But the workers underneath still differ in their capabilities and in what their failures mean, and a feature that one worker supports natively may need a protocol extension, or a separate worker-specific integration, to reach the editor.

## The three workers at a glance

This study examined three coding agents as embedded workers: Claude Code, Codex and Antigravity. [[tab:ea-three-workers]] summarizes the native interface of each, the ACP route we examined, and the strongest evidence we gathered locally [[ev:ours]].

::: table {#tab:ea-three-workers wide}
**The three workers at a glance.** For each worker: its process or native interface, the route by which it speaks ACP, and the strongest evidence this study gathered on its own machines. [[ev:ours]]

| Worker | Process or native interface | ACP route examined | Strongest local evidence |
| --- | --- | --- | --- |
| Claude Code | Print mode and JSON events; bidirectional stream control behind the official Agent SDK | Adapter over the Agent SDK | File content reached a scripted Messages endpoint. Denying a real permission request prevented a write while the turn still completed. |
| Codex | `exec` with JSON events, plus the separate bidirectional App Server protocol | Maintained adapter over App Server (an earlier adapter embedded a different runtime boundary) | A native host tool returned data; interruption and resume across processes were exercised; ACP replayed history. |
| Antigravity | One-shot print or multi-turn headless JSON stream; a separate Python SDK | Native `agy acp` | Without credentials, initialization negotiated capabilities and session creation returned an authentication error. |
:::

All three were tested with a scripted local model endpoint or with no model at all, never with a live hosted model. A **scripted endpoint** is a small local server that speaks the provider's model API but returns fixed, predetermined responses. It lets the real agent binary run its real loop while the test decides exactly what "the model" asks for. Two of the study's experiments did this.

In the **closed-workers** experiment [[ev:ours]], we ran the real Claude Code CLI 2.1.340 against a scripted endpoint for Anthropic's Messages API inside an isolated Linux namespace. The endpoint asked for three operations in three turns. A Read of a scratch file worked, and the file's marker text reached the endpoint in the next request. A Write, requested when the tool list sent to the model was empty, came back as a tool error. A Bash command that would have written a file triggered a permission request to the host; the host denied it, the denial reached the endpoint, and no file appeared. All three turns still ended with a successful result. The same experiment put the Claude ACP adapter 0.116.0 in front of the same binary, where `session/new` returned a session ID with no real provider key, while Antigravity 1.5.17 returned "Authentication required" at the same step. [[ch:claude-code-worker]] explains the experiment in full, and [[ch:antigravity-worker]] covers the Antigravity part.

In the **codex-protocol** experiment [[ev:ours]], we ran the real Codex CLI 0.175.0 and the ACP adapter 2.13.0 against a scripted Responses endpoint. A host-defined tool registered through App Server was called back with its arguments and IDs, and its value reached the endpoint. A fresh process resumed an earlier thread, and the client interrupted a running turn by its ID and saw the turn end with status `interrupted`. Through ACP, loading a session in a new adapter process replayed the old assistant message. [[ch:codex-worker]] explains that experiment in full.

## What each option means for five concerns

The matrix above compares integrations as a whole. [[tab:ea-five-concerns]] compares them on the five concerns that decide whether a product can operate the agent safely. The embedded-worker column covers every way of embedding a worker (CLI, SDK, native protocol, ACP), because they share the same basic boundary: the worker runs its own loop [[ev:deduction]].

::: table {#tab:ea-five-concerns wide}
**What each option means for the five concerns.** Tool calls, permissions, sessions and resume, interruption, and verifying real effects, for a direct API loop, an embedded worker and self-hosted open weights.

| Concern | Direct API loop | Embedded worker (CLI, SDK, native protocol, ACP) | Self-hosted open weights |
| --- | --- | --- | --- |
| Tool calls | The application receives each call and executes it. | The worker executes its own tools. The host sees host-defined tools (dynamic tools, MCP) and permission requests only. | As with the API loop, plus the team can inspect the template, parser and decoding constraint. |
| Permissions | Enforced in the application's handlers. | The worker's sandbox, modes and hooks decide first. A host callback only governs requests that reach it. | Enforced in the application. |
| Sessions and resume | The application stores native messages or keeps a provider continuation. | Worker-specific session or thread IDs; load may replay history; adapters map IDs differently. | Application-owned. |
| Interruption | The application stops calling the model. | Interrupt a specific turn by ID; the acknowledgement and the terminal turn state are separate signals. | Application-owned. |
| Verifying real effects | Tool handlers can return receipts. | A successful turn or exit code does not prove the artifact exists. Inspect the workspace or remote system. | Same as API loop; a parsed call can still carry invalid or wrong arguments. |
:::

Each row is worth reading slowly.

**Tool calls.** In a direct loop, every tool call passes through the application's code, so the application sees and can check every one. An embedded worker executes its own tools: it reads files and runs shell commands inside its own process. The host sees only two kinds of traffic: calls to tools the host itself defined (Codex calls these *[[g:dynamic-tool|dynamic tools]]*; MCP tools are another example) and permission requests the worker chooses to send. A self-hosted model gives the same visibility as the API loop, and in addition lets the team inspect how a tool call was produced: the template, the parser and the decoding constraint.

**Permissions.** In a direct loop the application enforces permissions in its own tool handlers. In an embedded worker the worker's own sandbox, permission modes and hooks decide first. A host callback governs only the requests that reach it. A request that the worker's own rules allow or deny never reaches the host at all. [[ch:claude-code-worker]] traces this for Claude Code.

**Sessions and resume.** A direct loop stores the provider's native messages, or keeps a provider-managed continuation, and can rebuild the conversation from them. Each worker has its own session or thread IDs. Loading a session may replay its history as if it were new activity, and adapters map IDs in different ways. In the codex-protocol experiment, a fresh native App Server could read the ACP session ID as a thread ID [[ev:ours]]. That is a property of that adapter, not of ACP.

**Interruption.** A direct loop interrupts by not calling the model again. With a worker, you interrupt a specific turn by its ID, and two signals come back: an acknowledgement that the interrupt request was accepted, and later a terminal state for the turn. They are separate, and only the second says what happened to the turn.

**Verifying real effects.** A tool handler in a direct loop can return a [[g:receipt]], a durable record from the system that performed the effect. With a worker, a successful turn or a zero exit code does not prove that the artifact exists. You have to inspect the workspace or the remote system. Self-hosting does not remove this problem: a tool call that parsed correctly can still carry invalid or wrong arguments.

::: figure {#fig:ea-boundary src="existing-agents--boundary" wide}
**What crosses the boundary between a product and an embedded worker.** The product owns the job, the customer's identity and authority, the authoritative document and the acceptance decision. Prompts, streamed updates and permission requests cross through the session protocol; host-defined tools cross through MCP or dynamic tools. The worker's own settings, modes and hooks decide many operations before any request reaches the host, and its file reads, shell commands and model calls never cross at all.
:::

[[fig:ea-boundary]] draws this boundary for an embedded worker. The useful habit it suggests is to list, for each operation the worker might perform, which arrow it travels along. Operations that never cross the boundary are invisible to the product until it inspects their results.

## Direct API control in practice

When the application runs the loop itself, it has to handle the provider's tool-call protocol exactly. Consider a product-owned operation called `read_component`. Two providers handle it slightly differently [[ev:docs]].

**OpenAI Responses.** The application receives a function name, its arguments and a call ID. It runs its handler and sends back a `function_call_output` item with the matching `call_id`. One response can contain several calls, so the application must be ready to run more than one and return each result under its own ID. For applicable reasoning models, OpenAI's guide says to preserve the reasoning items the API returned when continuing manually after tool calls.

**Anthropic client tools.** The assistant's message contains a `tool_use` content block. The application replies with a user message that supplies a `tool_result` block linked to it by `tool_use_id`. The order of the blocks and where the result is placed are part of the protocol, not a convention. Tools that Anthropic executes on its own servers have different ownership: the provider runs them and the application does not dispatch them.

The practical lesson is to **record the native messages**, or keep access to the provider-managed continuation. Rebuilding a turn from the visible prose alone can lose what is needed to continue it, such as the call IDs that link results to requests or the reasoning items a model expects to see again.

### A call ID is not a business operation ID

A provider's call ID links a request to its result *inside one conversation*. A product often needs a different identity: a business operation ID that survives a fresh model call, a different worker, or a retry hours later. This is what earlier chapters call an [[g:operation-key]].

Here is a case where the difference matters. A preview render can safely be retried under a key derived from the job, the document revision and the render options: if the same render is requested twice, the second request finds the first result. Publishing that preview is different. It needs its own authority check, its own identity and its own acceptance record. Now suppose the conversation's call ID is the only deduplication key. The model asks to publish, the connection drops before the result comes back, and the model is called again. It replans, and asks to publish again under a new call ID. The same intended publish now has a new identity, and nothing stops it from happening twice [[ev:deduction]].

The study's recovery experiment shows the failure window behind this with a real checkpointed process [[ev:demo]]. A real LangGraph 1.0.5 workflow submitted a render job to a separate SQLite queue, and the worker process was killed at three points; a fresh process then resumed from the workflow's checkpoint. When the kill came after the queue had committed the job but before the workflow had saved its checkpoint, the fresh process submitted again. An unkeyed queue ended with 2 jobs from 2 requests. A queue keyed on the intent received the same 2 requests but kept 1 job, and returned the original receipt to the second caller. Killing the worker before the submission, or after the checkpoint, produced 1 job in both arms. The experiment has no model in it. What it shows is the window itself: the checkpoint preserved the intent, but the world already held the effect, and only an identity the queue recognized could join the two histories. [[ch:execution-and-recovery]] explains the experiment in full.

## Worked design: a product built above a worker

This section is a *design recommendation* [[ev:design]]: one way to divide the work, with the reason for each step. It continues the design-system example.

An editor's customer asks: "Increase the contrast of this shared button and show me every affected state." A coding worker can explore the component code and its tests well. But the editor owns two things the worker cannot: the open, mutable design that the customer is looking at, and the customer's identity and rights. A prompt and a screenshot cannot express that ownership. The steps below say who advances each piece of work, and [[fig:ea-worked-design]] lays them out by actor.

1. **Create the job.** The editor records the component ID, the base document revision, the requested states, the tenant and the permitted effect. It creates a private checkout or an isolated document branch. The worker gets the brief and the ability to inspect this branch, nothing more. If the worker is shown a live editor view, that view only means something when it is tied to its revision and viewport; a screenshot without them cannot be checked later.
2. **Let the worker explore.** An adapter links the job to the provider's session and current turn. It translates the worker's requests into the minimum application operations. The expensive repository investigation stays inside the coding harness, which is the reason for embedding a worker at all. When the worker is ready, it calls an application tool that stages a candidate. That tool checks that the object exists and that its base revision still matches. It returns a durable candidate reference and a receipt for the write.
3. **Observe the consequences in the product.** The editor renders the staged variant in each required state and compares it with the baseline. It checks component references, expected text and that only permitted edits were made. It measures contrast from the actual foreground and background values, not from the worker's description. Human review may still be needed for legibility and taste. The editor stores the verification against the exact candidate, so a later edit invalidates the earlier acceptance.
4. **Handle a concurrent change.** Suppose a teammate changes the same color token before the customer approves. A compare-and-set against the base revision detects the mismatch. The editor keeps the teammate's new document, rebases or restages the proposal, and re-renders the affected states. It must not simply undo by applying an inverse diff of a whole record, because that can erase a later change to a different property of the same record.
5. **Reconcile interruption and publication.** If the customer cancels while rendering is in progress, the editor stops scheduling work, asks the worker to interrupt, and reconciles any render or stage that was already submitted. A result that arrives after cancellation can stay in private history; it does not reach the customer's document. At publish time, the editor checks the exact candidate revision, the customer's current authority and the approval, then records a durable commit receipt. If the connection dies after the publish was submitted, the editor looks the operation up before trying again.

::: figure {#fig:ea-worked-design src="existing-agents--worked-design" wide}
**Who advances each step of the worked design.** The editor creates the job, owns staging, rendering and verification, and alone can publish. The worker explores inside a private checkout and reaches the document only through a staging tool that checks the base revision and returns a receipt. A concurrent edit sends the flow back to restaging; publication checks the exact candidate, current authority and approval.
:::

The warning in step 4 comes from an experiment [[ev:ours]]. In the study's native-editing experiment, using tldraw's agent starter with the tldraw 5.7.0 SDK, an agent changed a card's label and the user then moved the card. Rejecting the agent's label change restored the old label *and* moved the card back to where it had been, losing the user's move. A card that had been deleted through the SDK's remote-change path reappeared when the label change was rejected. The agent had edited one property, but the review handler restored the whole shape record. [[ch:case-design]] explains the experiment in full.

### What to persist, and why each needs its own identity

The worked design keeps several records. It is tempting to merge them, for example to use the provider's session ID as the job ID. [[tab:ea-persist]] lists the facts to persist and why each needs a separate identity.

::: table {#tab:ea-persist}
**What to persist, and why each fact has a separate identity.** Each row is a different question the product may later need to answer.

| Fact to persist | Why it has a separate identity |
| --- | --- |
| Product job, tenant and user | A provider session can outlive a login or span turns. The caller's current authority still matters. |
| Worker implementation, protocol, capabilities, session and turn | To reattach to the intended worker and diagnose changed behavior after an upgrade. A session can contain several turns. |
| Event origin and native ID where available | A historical message may reappear after load. A transport retry or duplicate UI notification must not run a tool twice. |
| Operation, recipient and durable receipt | To tell whether work happened during a lost response or cancelled turn. Some tools cannot supply this; such attempts stay indeterminate until checked. |
| Base version, candidate version, verifier inputs and release decision | A clean process exit or a plausible explanation cannot tell which artifact the customer approved. |
:::

The fourth row deserves a note. Some tools cannot supply a receipt. When such a tool's result is lost, the attempt has an [[g:indeterminate-outcome]]: the product does not know whether the effect happened, and it should record that it does not know until it can check.

### When the worker or its connection disappears

Treat a disconnect as an observation about the connection, not about the work. The worker may have finished, may still be running somewhere, or may have stopped halfway through an effect. The connection dropping tells you none of these.

So first inspect the durable job record and the authoritative artifact or external service. Then choose one of three paths, depending on what you find ([[fig:ea-disconnect]]) [[ev:design]]:

- **No outstanding effects.** Reconnect to the recorded session if the worker supports it, or rebuild the context from the job record and resume at a verified boundary.
- **A pending effect whose recipient supports lookup.** Reconcile by operation ID: ask the recipient whether the operation with that ID happened, and continue from its answer. This is [[g:reconciliation]].
- **Neither an idempotent operation nor an authoritative read-back.** Keep the uncertainty. Do not automatically resubmit a consequential change.

::: figure {#fig:ea-disconnect src="existing-agents--disconnect"}
**What to do when the worker or its connection disappears.** A disconnect says nothing about the work, so the first step is to inspect the job record and the authoritative artifact. What you find decides among resuming, reconciling by operation ID, and keeping the outcome marked as uncertain.
:::

The third path is uncomfortable, and it has a design consequence. The cost of reconciliation can justify limiting the worker's tools to private, reversible work in the first place: if the worker can only write to a private branch, a lost connection can never leave a consequential effect in doubt ([[cht:execution-and-recovery]]).

### Three meanings of "Stop"

A customer clicks "Stop". That word can mean three different things, and each needs its own evidence [[ev:design]]:

1. **Turn cancellation.** The worker stops the turn in progress. A worker's acknowledgement may close it.
2. **Logical cancellation of the job.** The product decides that this job will do no further work. This needs a durable rule about future work and about results that arrive late.
3. **Rollback of a committed effect.** Something that already happened is undone. This needs a domain mechanism, such as deleting a private render, or a compensation that is safe under concurrent edits.

Treating "Stop" as all three makes a promise the application cannot keep. A worker acknowledging an interrupt does not undo a render that was already submitted, and a job marked cancelled does not stop a late result from arriving. Document the exact promise in the product.

Two experiments show why this matters [[ev:ours]]. In the codex-protocol experiment, the acknowledgement of an interrupt and the turn's terminal status (`turn/completed` with status `interrupted`) were separate signals, and neither undoes a tool effect already committed elsewhere ([[ch:codex-worker]]). In the native-editing experiment, two ways of stopping the same unfinished stream gave different results in tldraw's agent starter. When the server closed the stream cleanly, the unfinished preview shape disappeared and its incomplete action was removed. When the user explicitly cancelled first, the preview shape survived at x=50, was no longer locked, and its action stayed pending ([[ch:case-design]]).

## What to measure before choosing a wrapper

Choosing a worker, and the wrapper around it, should rest on measurement. Use the same corpus of jobs and the same initial state across worker versions. Start with deterministic control tests. Then use real model trials for quality, and blinded product review for acceptance [[ev:design]].

The order matters because the two kinds of test answer different questions. A scripted endpoint can prove that the wrapper preserves a denial: it can make the "model" request exactly the forbidden operation and check that nothing happened. It cannot estimate whether a real model will make good proposals. The reverse problem also exists: a strong model can hide a broken wrapper by rarely hitting the failing path, so a high success rate in real trials does not show that the wrapper handles failure correctly.

[[tab:ea-injected]] lists conditions to inject, where to look for the result, and which decision each result informs. "The authoritative boundary" means the place where the truth is recorded: the workspace, the remote system, the job record, not the worker's own report.

::: table {#tab:ea-injected wide}
**Conditions to inject before choosing a wrapper.** For each injected condition, what to inspect at the authoritative boundary and which decision the result informs.

| Injected condition | Inspect at the authoritative boundary | Decision the result informs |
| --- | --- | --- |
| Tool missing, malformed call, tool denied | Captured model-facing result, receipt and artifact | Can the product tell a recoverable tool error from a fulfilled request? |
| Prompt blocked on permission while the host disconnects | Outstanding decision, timeout, workspace, response after reconnect | Can the job end without an accidental grant or tying up a worker forever? |
| Interrupt after remote acceptance, before the receipt | Job record, remote operation lookup, late completion | Is this operation safe to retry or compensate? |
| Load a session into a fresh client | Replayed history versus new events, tool and root scopes, pending turns | Can reconnection duplicate messages, side effects or permissions? |
| Upgrade the worker or adapter, holding model and fixture fixed where possible | Native packet trace, exposed tools, negotiated options, usage, verified artifact | Does a "compatible" interface keep the product contract? |
| Compare the direct API with a CLI on held-out tasks | Success on the same release checks, cost per accepted job, time, human interventions, incident recovery | Is delegated exploration worth the loss of step-level control for this product? |
:::

The first five rows can be run as deterministic control tests, with a scripted endpoint in place of the model [[ev:deduction]]. The closed-workers and codex-protocol experiments are examples of the first and fourth rows. The last row is a [[g:paired-comparison]] with a real model, and it is the only one that tells you whether delegating exploration to a worker pays for itself. [[cht:evaluating-harnesses]] explains how to run such comparisons fairly.

## A decision guide

Make the choice an architecture decision with a named reversal condition: write down what you chose, why, and which observation would make you change it. Then ask the following questions in order [[ev:design]].

1. **Does the product own a world model, actor permissions and an objective verifier, with a small set of tools?** Use a direct API loop. You get clear ownership of state, policy and cost.
2. **Is the job bounded, with effects you can check after the process exits?** Use a headless CLI in a private workspace. Judge success by inspecting the artifact, not the exit code.
3. **Must the product answer permissions or provide tools mid-turn, steer or interrupt a running turn, or reattach to a session?** Use the vendor SDK or native protocol, and pin its version.
4. **Must several workers appear in one editor UI?** Use ACP. Check that the adapter exposes the capability you need, and pin the adapter and the worker separately.
5. **Is the defect in rendering, parsing or decoding, or is local inference required?** Self-host, and budget for operating and validating the serving stack. See [[cht:open-weight-serving]].

These choices can coexist in one product. For the component editor above, the study suggests this architecture [[ev:design]]. Use a coding worker for repository exploration, if matched trials show that it raises the yield of accepted patches within budget. Keep editor staging and publication as application tools, because revision conflicts and customer authorization belong to the editor. And name the reversal condition: revisit the direct API loop if the product later needs strict control over every intermediate edit, or if the worker cannot expose enough evidence to verify where a change came from. [[cht:evaluating-harnesses]] covers the trials, and [[cht:worked-example]] follows a similar editing request from intent to delivery.

::: takeaways
- The central question for any integration is who decides the next action after a tool failure, a changed brief or a lost process.
- ACP lets a client host an agent session; MCP gives an agent extra tools. Neither routes every action of the worker through your application, so list what is mediated at each boundary.
- A provider's call ID links a request to its result within one conversation; it is not a business operation ID. Give consequential effects their own durable ID and receipt.
- A successful turn, exit code or assistant message does not prove that the intended effect happened. Inspect the artifact or the remote system.
- "Stop" covers turn cancellation, job cancellation and rollback of a committed effect. Each needs its own mechanism and its own evidence.
- Choose with deterministic control tests first, then matched model trials, and name the condition that would reverse the choice.
:::

## Check your understanding

::: exercise
Your product exposes a `publish` tool to a Codex worker through a dynamic tool. Which party must enforce the user's authority to publish, and why does Codex's sandbox not help?

---

The product must enforce it, inside the handler that runs the `publish` tool. A dynamic tool is defined and executed by the host: the worker asks for it, but the host's code performs the effect. Codex's sandbox and approval policy govern the commands Codex itself runs, such as shell commands in its workspace. They do not extend to a remote publishing service that the host calls on the worker's behalf.

So the handler has to check the user's current authority, the exact candidate revision and the approval before it publishes, and it should give the publish its own durable operation ID and receipt. The model asking to publish, however confidently, is not evidence that the user may publish.
:::

::: exercise
A session is loaded into a fresh ACP client and old tool updates are replayed. What could go wrong if the product triggers effects on displayed updates?

---

Loading a session replays its history through the same kind of updates the client receives for live activity. If the product starts an effect whenever it displays a tool update (sending a notification, calling an external API, staging a change), every reload will start those effects again, once for each replayed update. The user sees duplicated messages at best and duplicated [[g:side-effect|side effects]] at worst.

The fix is to keep display separate from effects. Record each event's origin and native ID where available, treat replayed history as history, and trigger effects only from the product's own job record, keyed by a durable operation ID that a replay cannot create twice.
:::

::: exercise
Why can a scripted model endpoint validate a wrapper but not choose between workers?

---

A scripted endpoint returns predetermined responses, so the test controls exactly which operation "the model" requests. That makes it ideal for checking the wrapper's handling of specific paths: a missing tool, a denied permission, an interruption. The result is deterministic, and a failure points straight at the wrapper or the worker's runtime.

Choosing between workers is a different question: which one produces more accepted work, at what cost, on your tasks. That depends on the quality of real model proposals and on how each worker's loop uses them, which a script deliberately removes. Answering it needs matched trials with a real model on held-out tasks, judged by the same release checks. The two kinds of test also protect each other: a strong model can hide a broken wrapper by rarely hitting the failing path.
:::

::: exercise
A customer clicks "Stop" while the worker is rendering a preview, and the worker acknowledges the interrupt. Which promises can the product now make, and which can it not?

---

The acknowledgement supports only the first meaning of "Stop": the worker accepted the request to cancel its current turn. Even that is not final until the turn's terminal state arrives. It says nothing about a render that had already been submitted to a renderer, which may still complete.

For the second meaning, the product must durably mark the job as cancelled, stop scheduling work, and decide what to do with a late result (for example, keep it in private history and never show it in the customer's document). For the third meaning, rollback, the product needs a domain mechanism, such as deleting the private render, and must first reconcile whether the render was actually committed. The product should tell the customer exactly which of these it does.
:::

::: exercise
A team proposes to use the provider's session ID as its job ID, to save a table. Using [[tab:ea-persist]], give two situations where this breaks.

---

First, authority: a provider session can outlive a login or span several turns, but the product must check the caller's *current* authority when it acts. A session ID does not record which tenant and user the job belongs to or whether they still have the right to publish.

Second, reattachment and upgrades: after a worker or adapter upgrade, or a reconnection through a different adapter, the session may be identified differently (adapters map IDs differently), and a session can contain several turns. The product needs its own stable job ID, with the worker implementation, protocol, session and turn recorded beside it, so it can reattach to the intended worker and diagnose changed behavior.
:::

## Sources

- Agent Client Protocol: [initialization](https://agentclientprotocol.com/protocol/initialization) and [prompt turns](https://agentclientprotocol.com/protocol/prompt-turn), for capability negotiation and what a permission request covers.
- Model Context Protocol, [architecture specification, November 2025](https://modelcontextprotocol.io/specification/2025-11-25/architecture), for the host and server roles.
- Anthropic, [tool use overview](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview), for client and server tools, `tool_use` and `tool_result` blocks.
- OpenAI, [function calling guide](https://developers.openai.com/api/docs/guides/function-calling), for `function_call_output`, `call_id`, several calls per response, and preserving reasoning items.
- [[repo:experiments/closed-workers/README.md|Experiment: observing a closed-model worker without a live model]], explained in [[ch:claude-code-worker]] and [[ch:antigravity-worker]].
- [[repo:experiments/codex-protocol/README.md|Experiment: a real Codex agent with a deterministic model endpoint]], explained in [[ch:codex-worker]].
- [[repo:experiments/recovery/README.md|Experiment: what a synchronous checkpoint can recover]], explained in [[ch:execution-and-recovery]].
- [[repo:experiments/native-editing/README.md|Experiment: who owns a shape after an agent edits it]], explained in [[ch:case-design]].
