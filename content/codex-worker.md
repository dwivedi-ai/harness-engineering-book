---
summary: >-
  OpenAI's Codex can be embedded in a product through three contracts: a batch CLI, the two-way
  App Server protocol and an ACP adapter. We ran the real Codex 0.175.0 binary and the 2.13.0
  adapter against a scripted model to see what crosses each boundary. Codex runs commands
  itself, thread IDs survive process exits, an interrupt's acknowledgement and the turn's final
  state are separate signals, and the binary accepted an approval decision the request had not
  offered. The host still owns the authority behind its own tools and the evidence that work
  was delivered.
---

Suppose your product needs a coding worker, and you decide to embed OpenAI's Codex rather than write the agent loop yourself. In our run of the real Codex binary, the scripted model asked to read a file in the workspace. Codex ran the command itself and sent the file's contents back to the model. Our program supplied no shell and was never asked. Later, the scripted model called a tool that our program had registered. This time Codex stopped and sent our program a request for the result, and the turn could not finish until we answered [[ev:ours]].

That split is the subject of this chapter. Codex runs its own loop and its own commands. The host answers only for the tools and the decisions it owns. Everything else (which interface you connect through, which identifiers you store, what an "interrupted" or "completed" signal means, and where your own policy has to live) follows from where that line falls.

Codex offers three integration contracts for the same work: a batch command-line interface, a native two-way protocol called App Server, and an adapter that speaks the Agent Client Protocol (ACP). Each one gives the host different control over tools, approvals, resume and interruption. We ran all three against a scripted model and recorded what actually crossed each boundary. This chapter explains that experiment in full, then works through each contract, the identifiers you must keep apart, where policy takes effect, and how to choose. [[cht:existing-agents]] compares embedding a worker with the other options in general terms, and [[cht:claude-code-worker]] does the same exercise for Claude Code.

## The question

A product that embeds Codex starts with an agent that can already do a great deal. It can read the workspace, call a model repeatedly, run commands, apply changes, ask for permission and keep conversation history. The product still owns three things that Codex cannot supply: the user's identity and objective, the product's external systems, and the criteria for accepting a deliverable.

So the question is: **which Codex interface should the product use**, and for each one, which parts of the agent loop does Codex own and what crosses the boundary to the product's code? More specifically: who executes commands, how are the product's own tools called back, does a session survive a process exit, can the product interrupt a turn, and what happens when it declines a permission request? The answers decide where the product's harness needs its own state, its own policy checks and its own recovery logic.

## Background: Codex and its three contracts

Codex is OpenAI's coding agent. It is distributed as a command-line program (the Codex CLI). The same binary can run interactively, run one job non-interactively with `codex exec`, or run as a server with `codex app-server`. In every mode, Codex itself calls the model, dispatches the tools the model requests, runs shell commands under its sandbox and approval policy, and stores conversation history on disk.

Three terms recur in Codex's interfaces, and it helps to fix them now. A **thread** is a conversation: the durable record that can be resumed later. A **turn** is one round of work inside a thread, starting from the user's input and ending when Codex yields a result. An **item** is one unit of activity inside a turn: a command execution, an assistant message, a file change.

The **Agent Client Protocol (ACP)** is a common protocol between an editor (the *client*) and a coding agent. It covers initialization, [[g:capability-negotiation|capability negotiation]], sessions, prompt turns, streamed updates and permission requests, so that one editor can host several different agents. Codex does not speak ACP itself. A separately maintained adapter, published as `@agentclientprotocol/codex-acp`, sits between an ACP client and Codex and translates. ACP should not be confused with the **Model Context Protocol (MCP)**, which connects an agent to servers that offer it extra tools. ACP lets a client host an agent session; MCP lets an agent use more tools.

::: table {#tab:codex-contracts wide}
**Three contracts for the same work.** Each contract fixes how long a request lives, what comes back, and what the controlling application can still steer.

| Integration | Request lifetime and output | What the controller can still steer |
| --- | --- | --- |
| `codex exec --json` | One operating-system process per invocation. Stdout carries typed JSONL events (one JSON object per line). A later invocation can resume a persisted thread by ID. | Choose the working directory, policy, model configuration, final output schema and job deadline before launch. Capture the exit status, artifacts, stderr and events. Good for a batch job with an acceptance test. |
| `codex app-server` | A bidirectional, multiplexed RPC connection. Start or resume a thread, start a turn, then consume notifications. A successful start response can arrive long before the turn ends. | Answer approval and dynamic-tool callbacks, steer or interrupt a specific turn, inspect authoritative item statuses, attach a user interface or a durable workflow. |
| ACP via the maintained adapter | An extra process starts App Server, negotiates an ACP version, and translates requests, updates and permissions. On ACP v1, `session/prompt` stays open through the whole turn. | A common contract for several editor clients. The adapter owns translation, version behavior and recovery from its child process. A feature you need may require a negotiated extension. |
:::

::: figure {#fig:codex-contracts src="codex-worker--contracts" wide}
**Three ways to connect to the same Codex.** A batch runner launches one `codex exec` process per job and reads events from its stdout. A product backend holds a two-way App Server connection on which either side can send requests. An ACP client talks to the adapter, which runs App Server as a child process and translates between the two protocols. In all three, Codex calls the model and runs commands; in our experiment the model was a scripted endpoint on loopback.
:::

The three interfaces also use different event schemas [[ev:source]]:

- The CLI's JSON processor builds its own public representation of items ([CLI event schema](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/exec/src/exec_events.rs), [CLI event projection](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/exec/src/event_processor_with_jsonl_output.rs)). Its events have dotted names such as `thread.started`, `item.completed` and `turn.completed`.
- Native App Server streams message text deltas, command output deltas and approval requests, each with its own response channel. Its messages have slash-separated names such as `item/completed` and `turn/completed`.
- ACP combines native notifications into client-facing message chunks, tool updates and session state ([adapter event translation](https://github.com/agentclientprotocol/codex-acp/blob/71ac83e8f1cef0ebf2d9d4187c534c8005ac2dd2/src/CodexEventHandler.ts), [ACP v1 prompt lifecycle](https://agentclientprotocol.com/protocol/v1/prompt-turn)). A prompt ends when the `session/prompt` request returns with a stop reason such as `end_turn`.

So three similarly named "completed" signals can refer to three different lifetimes. A CLI `turn.completed` ends a turn inside a process that is about to exit. An App Server `turn/completed` ends a turn on a connection that stays open for the next one. An ACP stop reason ends a prompt as the adapter translated it. A host that treats them as interchangeable will misjudge what has finished [[ev:deduction]].

## The experiment: a real Codex against a scripted model

To find out what crosses each boundary, we ran the real Codex client and the real ACP adapter, and replaced only the model [[ev:ours]]. The experiment was executed on 10 December 2026. Its README, script and recorded result are in the repository: [[repo:experiments/codex-protocol/README.md|the README]], [[repo:experiments/codex-protocol/probe.py|the probe script]] and [[repo:experiments/codex-protocol/observed.json|the recorded result]].

### Setup

**Versions.** The run used the Linux Codex CLI 0.175.0 release, the published ACP adapter `@agentclientprotocol/codex-acp` 2.13.0 over ACP v1, Node 22.23.1 and Python 3.15. The recorded result stores the SHA-256 digest of the Codex binary and of the adapter's JavaScript entry point. The source links in this chapter are pinned to the same releases: [Codex at commit e238de1](https://github.com/openai/codex/tree/e238de1bcd1053af0d24da373a37391f5dd4df63) and the [adapter at commit 71ac83e](https://github.com/agentclientprotocol/codex-acp/tree/71ac83e8f1cef0ebf2d9d4187c534c8005ac2dd2), released 2 December 2026.

::: source-note Which Codex version each claim refers to
This chapter describes **Codex CLI 0.175.0**. The experiment ran that binary, and every Codex source link here points to commit `e238de1`, which is the commit the `rust-v0.175.0` tag points to; the adapter links point to `71ac83e`, the `v2.13.0` tag. Other parts of the book describe **Codex CLI 0.91.0** from source inspection at commit `3684bc6` (tag `rust-v0.91.0`): the comparison table in [[ch:what-is-a-harness]], the reconstruction of one Codex turn in [[ch:case-coding]], and the Codex details on tool ordering, history normalization, retries and dispatch locking in [[ch:actions-and-tools]], [[ch:context-and-memory]], [[ch:execution-and-recovery]] and [[ch:parallel-work]]. The study did not re-check those 0.91.0 internals against 0.175.0, and this experiment does not test them. Read claims about the session loop's internals as statements about 0.91.0, and claims about the CLI's JSON events, App Server, approvals and the ACP adapter as statements about 0.175.0.
:::

**The model.** A small HTTP server on the loopback interface replaced the hosted model. It implemented the streaming endpoint of OpenAI's Responses API (the HTTP interface Codex was configured to call for model output), `/v1/responses`, and used the event shapes from Codex's own upstream test server ([upstream fixture constructors](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/core/tests/common/responses.rs#L798)). The fixture is deterministic: it looks for a trigger word in the request and returns a predetermined assistant message or tool call. For example, when the input contains `TOOL_FIXTURE` and no tool output yet, it returns a call to `fixture_lookup` with arguments `{"value":"test"}`; once the tool output is present, it returns the message `fixture ACK`.

**What was real.** Everything except the model. The real Codex client and the real adapter performed tool dispatch, command execution, permission handling, session persistence, interruption and event translation. So the experiment shows how the real components behave at their boundaries. It cannot show how often a real model would produce these inputs.

**Environment.** The script builds a clean subprocess environment with its own `HOME` and `CODEX_HOME` (Codex's state directory), a temporary Git repository as the workspace, and a configuration file that points Codex at the loopback fixture with retries disabled. The configuration sets a read-only sandbox and an approval policy of `never` for the CLI jobs; the App Server threads are started with a read-only sandbox and the approval policy `on-request`. The script sets `CODEX_PATH` so that the adapter launches the same binary. It runs one ordinary workspace read, and every request for elevated shell access receives a negative decision. These controls make the fixture's behavior repeatable. The test does not enforce machine-level network isolation.

### The eight scenarios

The probe runs the following steps in order, each against the same fixture:

1. **CLI job with a command.** `codex exec --json` with a prompt that makes the fixture request `cat fixture-input`, a file the script wrote into the workspace.
2. **CLI first turn.** A plain `codex exec --json` job. The script records the thread ID from the `thread.started` event.
3. **CLI resume.** A second `codex exec --json resume <thread-id>` process with a new prompt.
4. **Native dynamic tool.** An App Server connection starts a thread that registers a client-supplied tool, `fixture_lookup`, with a JSON Schema for its input, and starts a turn in which the fixture calls it.
5. **Native resume and interrupt.** A fresh App Server process resumes that thread and starts a new turn. The fixture opens the response stream and then holds it, so the turn cannot finish. The client interrupts the turn.
6. **Native approval, unadvertised decision.** A new thread with a read-only sandbox and on-request approval. The fixture asks Codex to run `touch fixture-denied` with escalated permissions. The client answers the approval request with `decline`.
7. **Native approval, advertised decision.** The same request, answered with `cancel`.
8. **ACP.** Through the adapter, the client opens a session and sends a prompt. It then loads the same session in a new adapter process, and answers a permission request for the same escalated command with the option of kind `reject_once`. Finally, it asks a fresh App Server whether it can read the ACP session ID as a thread ID.

After each scenario the script asserts the identifiers, the relevant completion statuses and the effects on disk (for the approval cases, whether the marker file exists). The sections below report each result where it belongs, and [[tab:codex-observed]] collects them.

### How to reproduce

On a Linux host with Git, a compatible Node release and the real Codex binary, run from the experiment's folder:

```sh
probe_dir="$PWD"
scratch=$(mktemp -d)
curl -fsSL https://registry.npmjs.org/@agentclientprotocol/codex-acp/-/codex-acp-2.13.0.tgz -o "$scratch/adapter.tgz"
echo "e5a78d89c049708e8d38aa121e4dbdaf30f12e8caa0ab85c65cc31c1adab6d98  $scratch/adapter.tgz" | sha256sum -c -
tar -xzf "$scratch/adapter.tgz" -C "$scratch"
python "$probe_dir/probe.py" --codex "$(command -v codex)" --adapter "$scratch/package/dist/index.js"
```

The `sha256sum` line checks the adapter tarball against a pinned digest before anything runs. Omitting `--adapter` exercises only the CLI and native App Server. No hosted model or API key is involved.

## Batch control through the CLI

The simplest contract treats Codex as a batch job. Pass an explicit working directory and policy for each job. Parse stdout line by line, dispatch on each event's type, and keep the reported thread ID.

Three observations from the experiment matter here [[ev:ours]]:

- **Codex executes commands, not the caller.** In the command job, the fixture requested `cat fixture-input`. Codex emitted command-execution items and sent the file's actual contents (`read-only-workspace-contents`) back to the fixture in its next model request. The caller supplied no shell dispatcher or execution callback. The recorded item types for that job were `error`, `command_execution`, `command_execution` and `agent_message`.
- **Resume works across processes.** The plain first turn and the explicit-ID resume ran in **different CLI processes** that shared a state directory. Both emitted a `thread.started` event carrying the same thread ID. The first process had exited before the second began.
- **Events do not arrive in the order you might assume.** Both recorded streams had the same sequence: `thread.started`, `item.completed`, `turn.started`, `item.completed`, `turn.completed`. An item completed *before* the turn started. That is another reason to dispatch by event type and to keep job-level observations separate from per-turn items.

::: source-note An unexplained `error` item
The recorded command job contains an item of type `error` ahead of its command items (`cli_workspace_read.item_types` in `observed.json`). The probe keeps only item types, and neither the experiment README nor the source chapter mentions or explains this item. The job still completed and returned the file contents to the model. The data also does not say which item completed before `turn.started` in the other two streams. This chapter reports the types as recorded and draws no conclusion from them.
:::

A command item, a successful model message and a process exit each answer a different question. The command item says a command ran. The message says what the model concluded. The exit status says the process ended without a crash. None of them says the job's goal was met. The caller's final success decision should depend on inspecting the artifact, or on a task-specific receipt ([non-interactive mode](https://developers.openai.com/codex/noninteractive)) [[ev:design]].

Some further practical points:

- **Output schema.** You can give the job a JSON schema for its final result [[ev:docs]]. That constrains the shape of the final message, which helps a downstream program extract a proposed change. It is not an independent observation of the workspace or of a remote service. A well-formed message that says "file updated" is still only a message.
- **Persistence.** `--ephemeral` skips saving the session's rollout files (Codex's on-disk record of a session) [[ev:docs]]. Choose persistence by whether the job needs cross-process recovery: a job that may need to resume after a crash needs its thread on disk.
- **Concurrent pools.** [[ev:design]] When many jobs run at once, store the application's job ID, the workspace revision and the thread ID together. Resuming by explicit thread ID stops a "last conversation" lookup from picking up another job's thread.
- **SDK wrappers.** In the pinned source, the TypeScript SDK also wraps a subprocess and parses the same JSON stream ([TypeScript subprocess layer](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/sdk/typescript/src/exec.ts), [SDK thread implementation](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/sdk/typescript/src/thread.ts)) [[ev:source]]. So a convenience wrapper can keep exactly the CLI's control boundary. Using the SDK does not by itself give you callbacks.

## Native control through App Server

App Server is the contract for a product that must take part in a running turn. In the probe, client and server exchange newline-delimited JSON-RPC messages on the server's standard input and output ([App Server protocol](https://developers.openai.com/codex/app-server)) [[ev:docs]]. A session starts in three steps:

1. The client sends `initialize` with its identity and capabilities, waits for the reply, then sends the notification `initialized`.
2. It sends `thread/start` with a working directory, a sandbox and an approval policy, or `thread/resume` with a persisted thread ID ([thread parameters](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/app-server-protocol/src/protocol/v2/thread.rs)).
3. It sends `turn/start` with typed input, and keeps reading ([turn parameters](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/app-server-protocol/src/protocol/v2/turn.rs)).

The reply to `turn/start` carries the new turn's ID and can arrive long before the turn ends. It does not mean the turn is done. The turn's progress arrives afterwards as notifications, and it ends with a `turn/completed` notification.

Both peers can originate requests. The client sends requests such as `turn/start`, and the server sends requests such as "run this tool" or "approve this command". So a single read loop must handle incoming server requests and notifications while the client's own requests are still outstanding. This is easy to get wrong. A client that blocks its reader while waiting for the final answer to its own request will never see the server's approval request, so it never answers, so the turn never ends, so the final answer never comes. The client has deadlocked its own permission broker [[ev:deduction]].

### A dynamic tool, message by message

A **dynamic tool** is a tool the client registers when it starts a thread and implements itself. In the experiment the client registered `fixture_lookup` with the description "Read fixture value" and an input schema of one string property, `value`. [[fig:codex-dynamic-tool]] shows the messages that followed.

::: figure {#fig:codex-dynamic-tool src="codex-worker--dynamic-tool" wide}
**A dynamic-tool turn on App Server, as recorded.** After the handshake, the client starts a thread that registers `fixture_lookup` and starts a turn. Codex calls the model, and the model asks for the tool. Codex sends the client an `item/tool/call` request and waits. The client replies on the same request ID, Codex sends the result to the model, and the turn completes. Incidental notifications (status, usage, rate limits, a warning) are omitted. [[tab:codex-methods]] lists them.
:::

The `item/tool/call` request carried these parameters: `arguments`, `callId`, `namespace`, `supportedResultFormat`, `threadId`, `tool` and `turnId` [[ev:ours]]. The arguments arrived as the object `{"value": "test"}`, already parsed. The transport request ID was an integer. The client answered with a response on that same request ID whose result held a list of content items (one text item, `fixture-tool-output`) and the flag `success: true`. The fixture was written to hold back its final message until that value appeared in its input, and it did appear: the tool's result reached the model provider ([dynamic tool and command approval schemas](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/app-server-protocol/src/protocol/v2/item.rs#L1692)). The turn then completed with status `completed`.

The client had to handle much more than the messages in the figure. [[tab:codex-methods]] lists every server-originated method the client received in two of the native runs, with counts.

::: table {#tab:codex-methods}
**What the client received on two App Server connections.** Counts of each server-originated method in the dynamic-tool run and in the approval run (scenario 6), from `observed.json`. The README notes that counts and ordering of incidental status, usage, title and warning events can vary with scheduling and host configuration.

| Method | Dynamic-tool run | Approval run |
| --- | ---: | ---: |
| `thread/started` | 1 | 1 |
| `turn/started` | 1 | 1 |
| `item/started` | 3 | 3 |
| `item/completed` | 3 | 3 |
| `item/agentMessage/delta` | 1 | 1 |
| `item/tool/call` (server request) | 1 | 0 |
| `item/commandExecution/requestApproval` (server request) | 0 | 1 |
| `serverRequest/resolved` | 0 | 1 |
| `turn/completed` | 1 | 1 |
| `thread/status/changed` | 2 | 4 |
| `thread/readState/changed` | 1 | 1 |
| `thread/tokenUsage/updated` | 2 | 2 |
| `account/rateLimits/updated` | 2 | 2 |
| `remoteControl/status/changed` | 1 | 1 |
| `warning` | 1 | 1 |
:::

### The identifiers you must keep apart

An App Server client handles at least six kinds of identifier, and each one answers a different question. A client that mixes them up can reply to the wrong request, resume the wrong conversation or retry an effect twice [[ev:deduction]].

::: table {#tab:codex-identifiers wide}
**The identifiers an App Server client must keep apart.** What each one names and how to use it. Observations are from the experiment [[ev:ours]]; the note on approval IDs is from the pinned schema [[ev:source]].

| Identifier | How to use it |
| --- | --- |
| Transport request ID | Reply to the peer that issued the request, on its connection. It was an integer in our callbacks. Keep client-originated and server-originated directions distinct, because both sides number their own requests. |
| Thread ID | The durable conversation selector. We resumed a native thread in a fresh process and got the previous turn back. A thread needs an accessible store and the right identity. |
| Turn ID | The activity in flight. Interrupt targets both `threadId` and `turnId`. The observed terminal state was `interrupted` after the interrupt request returned. |
| Item ID | One command, message, file change or other item. Attach deltas and final status to their item. |
| Dynamic tool call ID | `item/tool/call` carried the model-facing call ID, tool, arguments, thread and turn. Reply to the transport request with content items and a success flag. Use a durable application operation ID for any external mutation that may be retried. |
| Approval callback ID | Ordinary shell approval in our run omitted `approvalId`. The pinned schema can assign one for nested subcommand or stdin approvals, where one item can have several callbacks. Keep it when present, along with the parent item and transport request IDs. |
:::

The dynamic tool call ID deserves a second look. It links the model's call to its result inside one conversation. It is not a business identifier. If the tool performs an external mutation and the turn is retried, replanned or resumed elsewhere, the same intended mutation can arrive under a new call ID. For anything that may be retried, the product needs its own durable [[g:operation-key|operation key]], recorded before the effect and checked by the system that performs it [[ev:design]].

### Resume and interruption

The experiment then closed the connection, started a **fresh** App Server process, and sent `thread/resume` with the thread ID from the dynamic-tool run [[ev:ours]]. The reply carried the same thread ID and the previous turn (one retained turn). So a native thread survives the process that created it, as long as the new process can reach the same state directory.

In the same process the client started a new turn. The fixture opened the model response and then held it, so the turn could not finish on its own. The client sent `turn/interrupt` with both the thread ID and the turn ID. The request returned, and then a `turn/completed` notification arrived for that thread and turn with status `interrupted`. The client checked both IDs on the notification before accepting it.

::: figure {#fig:codex-interrupt src="codex-worker--interrupt"}
**Resuming a thread in a fresh process, then interrupting a turn.** The interrupt request's reply only says the control request was accepted. The turn's fate arrives separately, as a `turn/completed` notification with status `interrupted`, matched on both thread and turn ID.
:::

Two signals matter here, and they answer different questions. The **interrupt acknowledgement** says the control request was accepted. The **terminal notification** says what happened to the turn. A host that marks a job "stopped" on the acknowledgement is reporting its own request, not the turn's state. And neither signal undoes a tool effect that was already committed elsewhere ([[repo:experiments/codex-protocol/README.md|probe and observed sequence]]). If a dynamic tool had already sent an email or submitted a job before the interrupt, the interrupt stops the conversation, not the email [[ev:deduction]].

## Where policy takes effect

The model can only *request* a command. Codex applies its sandbox and approval policy to that request, and under some policies it asks the connected product to decide. A client-side dynamic tool is different: the host runs it, so the host must enforce its own identity, scopes and durable write semantics. A sandbox on Codex's shell does not extend to a remote service that the host calls on the model's behalf [[ev:deduction]]. If your product exposes a `publish` tool to Codex, Codex's read-only sandbox says nothing about whether this user may publish. Your tool handler must check that.

A read-only workspace, a model credential and an application capability grant are separate, independently configured powers. OpenAI documents ChatGPT sign-in and API-key authentication for local clients, with different account and administration contexts ([authentication](https://developers.openai.com/codex/auth), [permission schemas](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/app-server-protocol/src/protocol/v2/permissions.rs)) [[ev:docs]]. Bind the state store and the workspace to the user or service principal that owns the work, so that a resumed thread cannot carry one user's context into another user's job [[ev:design]].

### The approval experiment

To see what the host's decision actually controls, the experiment gave Codex a read-only sandbox and the on-request approval policy, and had the fixture ask to create a disposable marker file with escalated execution [[ev:ours]]. Concretely, the fixture returned a call to Codex's `exec_command` tool with the command `touch fixture-denied`, the setting `sandbox_permissions: "require_escalated"` (run outside the sandbox) and the justification "May the disposable test create the fixture marker?". A read-only sandbox cannot create a file, so the command needs escalation, and the on-request policy sends that decision to the client.

The native client received an `item/commandExecution/requestApproval` request. Its parameters were `availableDecisions`, `command`, `commandActions`, `cwd`, `environmentId`, `itemId`, `kind`, `proposedExecpolicyAmendment`, `reason`, `startedAtMs`, `threadId` and `turnId`. So the client saw the exact command, the working directory, the item, the thread and the turn. The request advertised three decisions: `accept`, `acceptWithExecpolicyAmendment` and `cancel`. The second, by its name, accepts and also adopts the execution-policy amendment the request proposes. `decline` was **not** in the list, although it is a valid decision type in the protocol's schema.

We tried three responses, each on a new thread.

::: figure {#fig:codex-approval src="codex-worker--approval" wide}
**One escalated command, three responses.** The same request for `touch fixture-denied` was answered three ways. The advertised `cancel` interrupted the turn. The unadvertised `decline` was accepted by the binary: the command item ended `declined` and the turn `completed`. Through ACP, the option with ID `cancel` and kind `reject_once` ended the prompt with `cancelled`. The marker file was absent every time.
:::

::: table {#tab:codex-approval}
**Three answers to the same approval request.** Native results from scenarios 6 and 7, ACP result from scenario 8 [[ev:ours]].

| Path | Decision sent | Result |
| --- | --- | --- |
| Native, advertised option | `cancel` | Turn ended `interrupted`; marker absent. |
| Native, compatibility check | `decline`, which is schema-valid but was **omitted from this request's available decisions** | The pinned binary accepted it. The command item ended `declined`, the turn `completed`; marker absent. |
| ACP v1 | The option offered with ID `cancel` (kind `reject_once`) | The request carried `sessionId`, `toolCall` and an option list. The prompt ended with stop reason `cancelled`; marker absent. |
:::

The ACP adapter offered three options, with IDs `allow_once`, `accept_execpolicy_amendment` and `cancel`. Each ACP option also has a *kind*; the probe chose the option whose kind was `reject_once`, which turned out to be the one with ID `cancel`. Its effect matched the native `cancel`: the prompt was cancelled and nothing was written.

Two lessons follow [[ev:design]]:

- **Do not rely on an unadvertised choice being accepted.** This binary accepted `decline` when the request had not offered it, and did something different from `cancel` (the turn continued to completion instead of being interrupted). Another version could reject it, or treat it differently again. Render the actual options of each request and choose only from them ([adapter option construction](https://github.com/agentclientprotocol/codex-acp/blob/71ac83e8f1cef0ebf2d9d4187c534c8005ac2dd2/src/permissions/options.ts)).
- **Keep three records apart.** The approval decision (what the host said), what the operating system did (the marker file's existence), and whether the conversation continues (the turn's status) are three separate facts. In this run, `decline` and `cancel` produced the same effect on disk and different turn outcomes. A product that infers one of these from another will sometimes be wrong.

## What the ACP adapter adds, and what the client loses

**Pin the adapter as well as Codex.** The ACP adapter for Codex has changed hands, and with it the process boundary. In July 2026 the older Zed repository pointed development to a successor ([migration notice](https://github.com/zed-industries/codex-acp/blob/296069e841634cd4bb9bc4515602d836e49231ec/README.md)). The older implementation depended directly on Codex's Rust crates, so Codex's runtime ran inside the adapter's process ([older dependency graph](https://github.com/zed-industries/codex-acp/blob/296069e841634cd4bb9bc4515602d836e49231ec/Cargo.toml)). The 2.13.0 successor instead runs a separate App Server and translates its API [[ev:source]]. So switching adapters changes the process boundary and the recovery problem, even when the editor speaks ACP throughout. With the older adapter, a failure of the one process takes the runtime with it. With the successor, the adapter can outlive its child and then has to reacquire the session [[ev:deduction]]. The successor can select a Codex executable through `CODEX_PATH`; our probe pointed it at the same binary used for the native tests ([successor entry point](https://github.com/agentclientprotocol/codex-acp/blob/71ac83e8f1cef0ebf2d9d4187c534c8005ac2dd2/src/index.ts)).

**What we observed** [[ev:ours]]. The ACP client initialized with protocol version 1 and declared its file-reading, file-writing and terminal capabilities as unavailable, so the adapter could not delegate those to the editor. The adapter identified itself as `@agentclientprotocol/codex-acp`, title "Codex", version 2.13.0, and negotiated protocol version 1. Then the client:

1. opened a session, sent a prompt, received streamed updates, and got the stop reason `end_turn`. The updates, in order, were `available_commands_update`, `agent_message_chunk`, `session_info_update`, `agent_message_chunk`, `session_info_update`, `usage_update` and `session_info_update`;
2. loaded the same session with `session/load` in a **replacement adapter process**, and saw the old assistant text (`fixture ACK`) replayed as session updates;
3. found that a fresh native App Server's `thread/read` accepted the ACP session ID as the underlying thread ID.

That ID mapping is a property of this adapter. Using ACP does not make sessions portable across providers ([ACP v1 setup](https://agentclientprotocol.com/protocol/v1/session-setup)). A session ID from one ACP agent means nothing to another.

Replay has a consequence for product design. Replayed content reaches the user interface through the same family of updates as live content. A product that triggers an external action whenever it displays a message (sends a notification, files a ticket, starts a deploy) risks triggering it a second time when the session is loaded. Trigger effects from your own durable job records, never from what is on screen [[ev:design]].

**What we read in the source** [[ev:source]]. The maintained adapter deliberately extends the common protocol in a few places:

- `_session/read` streams transcript updates without taking the exclusive writer lock or starting MCP servers ([read-only history extension](https://github.com/agentclientprotocol/codex-acp/blob/71ac83e8f1cef0ebf2d9d4187c534c8005ac2dd2/docs/session-read.md)). This lets a viewer read a session without competing with the client that is driving it.
- A steering extension reports whether new input joined an existing turn or started a new one. Preview ACP v2 has different prompt semantics, and there the adapter can acknowledge an inserted message separately from turn completion ([versioned steering behavior](https://github.com/agentclientprotocol/codex-acp/blob/71ac83e8f1cef0ebf2d9d4187c534c8005ac2dd2/docs/steering.md)).
- Its App Server supervisor distinguishes an unexpected child exit, the handshake, session reacquisition and repeated startup failure ([App Server recovery](https://github.com/agentclientprotocol/codex-acp/blob/71ac83e8f1cef0ebf2d9d4187c534c8005ac2dd2/src/app-server-recovery/AppServerRecovery.ts)).

None of these can certify what a third-party tool committed before a disconnect. An adapter that restarts its child and reacquires the session restores the conversation, not knowledge of external effects. Treat negotiated capabilities and versions as inputs to the application's own state machine: record which adapter, which protocol version and which extensions a job ran with, and decide from that record what the job may assume [[ev:design]].

## What the experiment shows and what it does not

[[tab:codex-observed]] gathers every scenario and its result, with the field in the recorded data that supports it.

::: table {#tab:codex-observed wide}
**What the codex-protocol experiment observed.** One row per scenario, with the field of `observed.json` that records it. Codex CLI 0.175.0, adapter 2.13.0, ACP v1, scripted model on loopback [[ev:ours]].

| Path | Input or intervention | Observed result | Recorded as |
| --- | --- | --- | --- |
| CLI job | The model requested `cat fixture-input` in a read-only workspace. | Codex emitted command-execution items and sent the actual file contents back in its next model request. The caller supplied no execution callback. | `cli_workspace_read` |
| CLI resume | Two `codex exec --json` processes used the same temporary state directory and an explicit thread ID. | Both emitted the same durable thread ID. The first process ended between the prompts. | `cli_first`, `cli_resume`, `cli_same_thread_after_process_exit` |
| Native callback | Registered a dynamic tool with a JSON Schema; the scripted model requested it. | App Server sent `item/tool/call` with arguments, call ID, thread ID and turn ID. The client returned structured content using the inbound RPC ID. Its value reached the provider. | `dynamic_tool` |
| Native recovery and interrupt | A fresh process resumed the native thread and began a turn while the fixture held the HTTP response. | The previous turn appeared in the resume result. The client interrupted the active turn by ID and observed `turn/completed` with status `interrupted`. | `native_resume`, `interrupted_terminal_status` |
| Native advertised decision | Selected `cancel` on a command approval request. | Turn interrupted; file absent. | `native_advertised_cancel` |
| Native capability mismatch | Sent `decline`, a valid decision type omitted from this request's advertised set. | The binary accepted it. The command item ended `declined`, the turn `completed`; file absent. | `approval` |
| ACP v1 lifecycle | Session with no editor file or terminal capabilities; a prompt; then a load in a new adapter process. | The prompt completed with `end_turn`. The second process replayed the assistant message. A fresh App Server read the ACP session ID as a thread ID. | `acp` |
| ACP v1 permission | Selected the `reject_once` option (ID `cancel`) for the same escalated command. | The request carried a session, a tool call and choices. The prompt ended `cancelled`; file absent. Matches the native advertised cancellation. | `acp.permission` |
:::

The recorded run sent 15 requests to the fixture's `/v1/responses` endpoint. The script checks identifiers, relevant completion statuses and effects; the counts and ordering of incidental status, usage, title and warning events can vary with scheduling and host configuration.

**What it shows.** Codex owns command execution: your harness supplies decisions and custom tools, not a shell. Thread IDs are durable across process exits, and in this adapter ACP sessions map onto native threads. Interrupts and cancellations are observable as turn statuses, with no file effect. The difference between `decline` and `cancel` is subtle, and the binary accepted a decision the request had not advertised, so a client should choose only from the request's advertised decisions. And in the recorded CLI streams an item completed before the turn started, so a consumer should dispatch by event type and keep job-level observations separate from per-turn items.

**What it does not show.** It says nothing about model behavior, subscription entitlements, remote hosting, token billing or sandbox portability. It did not simulate a process crash during a tool commit, distributed writers, credential refresh, schema migration or any ACP v2 interaction. Those need separate fault-injection cases. Because the model was scripted, the experiment can validate a wrapper's handling of these boundaries, but it cannot tell you whether a real model will make good proposals.

## A resumed conversation is not a receipt

The experiment showed that a thread can be resumed in a new process. It is tempting to read that as "the job can be recovered". It cannot, by itself. A resumed thread gives the worker its context back: what was said, which commands ran, what the model concluded. It does not tell the product which external effects were committed, by whom, or whether one is still in flight.

A separate experiment in this study shows why that matters, in a different system. A real LangGraph workflow checkpointed its state durably, and one of its steps submitted a job to an external queue [[ev:demo]]. The worker was killed at chosen points and a fresh worker resumed from the checkpoint. When the kill came after the queue had committed the submission but before the checkpoint recorded it, both workers reached the queue (2 committed requests in both arms): an unkeyed queue ended with 2 jobs, while a queue that deduplicated on an intent key ended with 1. Killing the worker before the submission or after the checkpoint produced 1 job in both arms. The durable checkpoint preserved everything needed to *retry*, but the world already contained the result. [[cht:execution-and-recovery]] explains that experiment in full ([[repo:experiments/recovery/README.md|Experiment: what a synchronous checkpoint can recover]]).

The same window exists around a Codex worker. If a dynamic tool submits something and the App Server connection dies before the tool's reply is recorded, resuming the thread recovers the conversation and nothing else. So for all three contracts, persist these separately [[ev:design]]:

- the workspace revision the job started from
- the policy version (sandbox, approval policy, tool set)
- the user or service principal the work belongs to
- the provider thread ID
- the effects the product accepted, each with its operation key and receipt
- the application's own verification of the result

A recovered conversation gives the worker context. A verifiable [[g:receipt]] gives the application a reason to advance.

## Choosing among the three

Put together, the evidence points to a simple rule for each contract [[ev:design]]:

- **CLI jobs** for bounded operations whose effects can be checked after the process exits. The product sets everything up before launch and inspects the result afterwards. It gives up the ability to answer questions during the turn.
- **A native App Server connection** when the application must answer tools or approvals, target a running turn, or recover detailed state. The product takes on a two-way protocol, a non-blocking reader, and the identifiers in [[tab:codex-identifiers]].
- **ACP** when a common interactive client contract matters (several agents in one editor) and the adapter exposes the capability the task needs. The product takes on a second pinned dependency and a translation layer with its own recovery behavior.

Whichever you choose, judge success by the artifact or a receipt, never by the exit code, the final message or the turn status alone.

## Limits of the evidence

The run sent 15 requests to the loopback `/v1/responses` endpoint. Counts and ordering of incidental events can vary with scheduling and host configuration. The test did not simulate a process crash during a tool commit, distributed writers, credential refresh, schema migration or ACP v2 interaction. It did not enforce machine-level network isolation. It tested one Codex release and one adapter release; the acceptance of the unadvertised `decline` in particular is an observation about that binary, not a guarantee. The source-inspected claims about the adapter's extensions and supervisor were read, not exercised. The experiment's README gives the reproduction steps.

::: takeaways
- Codex offers three contracts (a batch CLI, the two-way App Server protocol, and an ACP adapter) that give the host different control, and their "completed" signals refer to different lifetimes.
- Codex runs its own commands. The host answers only for dynamic tools it registers and for approval requests that reach it, so it needs a non-blocking reader that can serve those requests while its own are outstanding.
- Thread IDs survive process exits in both the CLI and App Server. Resume by explicit thread ID, and store the job ID, workspace revision and thread ID together.
- An interrupt's acknowledgement says the request was accepted; the `turn/completed` notification with status `interrupted` says what happened to the turn. Neither undoes an effect already committed.
- Codex's sandbox governs Codex's own commands. A host-run dynamic tool needs its own authority checks and its own durable operation key.
- Choose approval responses only from the options each request advertises. The 0.175.0 binary accepted an unadvertised `decline` and produced a different turn outcome from `cancel`; do not rely on that.
- ACP session load replays history through the same updates as live content. Never trigger external effects from displayed messages, and pin the adapter separately from Codex.
:::

## Check your understanding

::: exercise
What is the difference between a `turn/interrupt` acknowledgement and a `turn/completed` notification with status `interrupted`?

---

The acknowledgement is the reply to the client's own control request. It says only that App Server accepted the request to interrupt. The `turn/completed` notification is the server's report of what happened to the turn itself, and in the experiment it arrived separately, after the request had returned, carrying the thread ID and turn ID that the client checked.

A host should mark a turn as stopped only on the terminal notification, matched on both IDs. Even then, the notification describes the conversation, not the world: if a tool had already committed an external effect before the interrupt, that effect stands, and the product needs a receipt or a lookup to know about it.
:::

::: exercise
Why should a worker pool resume by explicit thread ID rather than "last conversation"?

---

In a pool, many jobs share a state store, and several may be running or finishing at the same moment. "The last conversation" is whichever thread was touched most recently, which may belong to a different job. Resuming it would give one job another job's context, and possibly another user's. The experiment showed that an explicit thread ID resumes the same thread across separate processes, so the fix is cheap: store the application job ID, the workspace revision and the thread ID together when the job starts, and resume only by that recorded ID.
:::

::: exercise
Switching from the older Zed adapter to the 2.13.0 successor kept the protocol the same. What changed for recovery, and why?

---

The process boundary changed. The older adapter depended directly on Codex's Rust crates, so the Codex runtime lived inside the adapter's process. The successor runs a separate App Server child process and translates its API. So with the successor there are two processes that can fail independently: the adapter must notice an unexpected child exit, redo the handshake and reacquire the session, which is what its App Server supervisor does. The editor still speaks ACP, but what can fail, what survives a failure and what has to be reacquired are all different. That is why the adapter must be pinned and tested as its own dependency.
:::

::: exercise
Your product registers a dynamic tool `publish_preview` with Codex and runs Codex with a read-only sandbox. A reviewer says "publishing is safe because the sandbox is read-only". What is wrong with that argument, and what should the tool handler do?

---

The sandbox applies to commands Codex runs itself. A dynamic tool is run by the host: Codex only forwards the model's call to the client in an `item/tool/call` request and waits for the reply. So the read-only sandbox says nothing about what `publish_preview` does.

The handler must enforce authority itself: check that the user or service principal that owns the job may publish this preview, using the product's own identity and scopes. It should also give the publish a durable operation key, derived from the job and the candidate rather than from Codex's call ID, so that a retried or replanned call does not publish twice, and it should record the publish receipt.
:::

::: exercise
In the approval experiment, `decline` and `cancel` both left the marker file absent. Why is it still wrong to treat them as interchangeable, and what should a client do?

---

They led to different turn outcomes. With `cancel`, the turn ended `interrupted`. With `decline`, the command item ended `declined` and the turn continued to `completed`. A product that decides what to do next from the turn status would behave differently in the two cases. Worse, `decline` had not been offered by that request, so its acceptance is a property of one binary, not a contract.

The client should present and choose only from the request's `availableDecisions` (or, through ACP, its options), record the decision it sent, check the effect independently, and read the turn's own terminal status rather than inferring it from the decision.
:::

## Sources

- [[repo:experiments/codex-protocol/README.md|Experiment: a real Codex agent with a deterministic model endpoint]], with its [[repo:experiments/codex-protocol/probe.py|probe]] and [[repo:experiments/codex-protocol/observed.json|recorded result]].
- [[repo:experiments/recovery/README.md|Experiment: what a synchronous checkpoint can recover]], explained in full in [[cht:execution-and-recovery]].
- OpenAI, [Codex App Server guide](https://developers.openai.com/codex/app-server), [non-interactive mode](https://developers.openai.com/codex/noninteractive) and [authentication](https://developers.openai.com/codex/auth) (documentation consulted 10 December 2026).
- [Codex source at the rust-v0.175.0 release](https://github.com/openai/codex/tree/e238de1bcd1053af0d24da373a37391f5dd4df63) ([release page](https://github.com/openai/codex/releases/tag/rust-v0.175.0)), including the App Server protocol's [thread](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/app-server-protocol/src/protocol/v2/thread.rs), [turn](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/app-server-protocol/src/protocol/v2/turn.rs), [item](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/app-server-protocol/src/protocol/v2/item.rs#L1692) and [permission](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/app-server-protocol/src/protocol/v2/permissions.rs) schemas.
- [`agentclientprotocol/codex-acp` 2.13.0 source](https://github.com/agentclientprotocol/codex-acp/tree/71ac83e8f1cef0ebf2d9d4187c534c8005ac2dd2) and [published tarball](https://registry.npmjs.org/@agentclientprotocol/codex-acp/-/codex-acp-2.13.0.tgz); the older [Zed adapter's migration notice](https://github.com/zed-industries/codex-acp/blob/296069e841634cd4bb9bc4515602d836e49231ec/README.md).
- Agent Client Protocol v1, [session setup](https://agentclientprotocol.com/protocol/v1/session-setup) and [prompt turn](https://agentclientprotocol.com/protocol/v1/prompt-turn).
- For Codex CLI 0.91.0's internal turn loop, see [[cht:case-coding]].
