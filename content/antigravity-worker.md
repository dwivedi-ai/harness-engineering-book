---
summary: >-
  Google's Antigravity coding agent can be driven through a native ACP server, a headless CLI with
  a one-shot and a continuous mode, or a separate Python SDK, and these are not interchangeable.
  With no credentials, agy 1.5.17 negotiated ACP version 1 and described its capabilities, then
  refused to open a session with "Authentication required", while Claude Code behind its ACP
  adapter opened one at the same step. A handshake proves what a worker can describe, not what it
  is allowed to do.
---

Picture an editor that lets its users choose a coding agent from a menu. A user picks Antigravity. The editor starts `agy acp`, sends an initialization message and receives a well-formed answer: protocol version 1, support for images in prompts, the ability to list, load, resume and close sessions, and four ways to sign in. The editor marks the worker "ready". The next request, to open a session in the user's workspace, fails with "Authentication required".

That is what happened when we sent this exchange to a real Antigravity binary that had no credentials [[ev:ours]]. Nothing was wrong with the worker. The handshake did its job, which is to describe what the worker can do. It said nothing about whether this installation, this account or this workspace was allowed to do any of it.

This chapter looks at Antigravity, Google's coding agent, as an [[g:embedded-worker|embedded worker]] behind a product's own interface. Our evidence is narrower than for Claude Code ([[cht:claude-code-worker]]) and Codex ([[cht:codex-worker]]): we observed only the capability handshake and the authentication boundary. The case is still useful because it shows exactly what a successful handshake does and does not prove. The chapter first sets out the three documented ways to drive Antigravity and the two parser traps in its continuous [[g:headless-mode|headless mode]]. It then explains the Antigravity part of the closed-workers experiment, whose shared setup is described in [[ch:claude-code-worker#setup]], and compares the result with Claude Code behind its ACP adapter. It ends with what [[g:session-load|session loading]] means for a product, and why the SDK has to be judged as a separate contract.

[[cht:existing-agents]] introduced the general choice between running the agent loop yourself and embedding an existing agent, and explained the Agent Client Protocol (ACP). This chapter makes that choice concrete for the one worker in this study that speaks ACP natively.

## The question

On the studied release, the coding agent's executable is `agy`. Google documents three ways for another program to drive it ([native ACP](https://antigravity.google/docs/cli/acp/), [headless contracts](https://antigravity.google/docs/cli/headless/), [Python SDK quickstart](https://antigravity.google/docs/sdk/quickstart/)) [[ev:docs]]:

1. a native ACP server, `agy acp`;
2. a headless CLI with structured output formats;
3. a separate Python SDK.

These are three different integration choices, not three spellings of one interface. According to Google's quickstart, installing the Python SDK does not install the standalone CLI [[ev:docs]], so the SDK and the CLI are separate installations. A fourth route, launching the Antigravity IDE and scraping its terminal, would add a dependency on a user interface that the documented interfaces already avoid. We checked the interface descriptions on 10 December 2026; they may have changed since.

So this chapter asks two questions. Which interface fits which product? And what can a product conclude from talking to the worker?

::: table {#tab:agy-interfaces wide}
**Three documented ways to drive Antigravity.** What each interface accepts and returns according to Google's documentation, and what this study observed through it. The headless CLI has two modes, so it takes two rows. Only the native ACP server was exercised.

| Interface | How a program drives it | What this study observed |
| --- | --- | --- |
| Native ACP server, `agy acp` | ACP messages on standard input and output: requests, responses and notifications with protocol-defined roles and IDs | Initialization negotiated version 1 and listed capabilities; the next request, `session/new`, returned "Authentication required" |
| Headless CLI, one-shot print | One prompt per invocation; returns text, one JSON envelope, or newline-delimited events | Not exercised |
| Headless CLI, continuous standard input | One process accepts successive prompts and emits one result per turn; input and output must both use `stream-json` | Not exercised |
| Python SDK | A separate package with its own session and tool abstractions; the quickstart covers multi-turn conversations, streaming and a scoped project workspace | Not exercised |
:::

## Three ways to drive Antigravity

### The native ACP server

The **Agent Client Protocol (ACP)** is a common protocol between an editor, which ACP calls the *client*, and a coding agent. It covers initialization, capability negotiation, sessions, prompt turns, streamed updates and permission requests [[ev:spec]]. *Capability negotiation* means that at the start of a connection each side declares which optional features it supports, so the other side knows what it may ask for. ACP's messages are JSON-RPC 2.0 messages: a request carries a method name and an `id`, and the reply carries the same `id`, so either side can match answers to questions even when other messages arrive in between.

Claude Code and Codex need an adapter to speak ACP ([[ch:claude-code-worker]], [[ch:codex-worker]]). Antigravity speaks it natively: `agy acp` is part of the product. For an editor that already speaks ACP, this removes one component from the chain. There is no third-party translation layer to pin, upgrade and test alongside the worker [[ev:deduction]]. Google's ACP documentation also describes how to set up an editor, how the server reuses cached credentials, and an ACP login option [[ev:docs]]. We return to credentials below, because they turned out to be the boundary this study reached.

### The headless CLI: one-shot print and continuous input

"Headless" means the agent runs without its interactive interface: you pass a prompt on the command line or on standard input and read text or JSON from standard output, while the agent runs its own loop of model calls and tool calls. Antigravity's headless CLI has two modes ([headless input, results, permissions and exit behavior](https://antigravity.google/docs/cli/headless/)) [[ev:docs]]:

- **One-shot print.** One invocation handles one prompt. It returns text, one JSON envelope, or newline-delimited events.
- **Continuous standard input.** One process accepts successive prompts and emits one result per turn. Input and output must both use `stream-json`. The conversation ID is meaningful to Antigravity: it names the conversation inside the worker. Google's examples separate a turn's status and error from its intermediate activity, so a parser can tell "the turn ended, and here is how" apart from "the agent is still working".

Because the conversation ID belongs to Antigravity, a product should record it next to its own job ID rather than use it as one. [[ch:existing-agents]] explains why every worker-owned identifier needs its own slot in the product's records [[ev:design]].

### Two kinds of JSON on the same pipe

Both the headless stream and ACP carry JSON, one object per line, over the same standard input and output. They are still different protocols. The headless stream carries events that the CLI defines. ACP gives requests, responses and notifications protocol-defined roles and IDs ([CLI reference](https://antigravity.google/docs/cli/reference/), [ACP session and turn semantics](https://agentclientprotocol.com/protocol/prompt-turn)) [[ev:docs]] [[ev:spec]]. A headless event is a record that the CLI chooses to print; an ACP request is a question whose `id` the answer must echo.

Because the two look alike on the wire, they are easy to confuse. Feeding an ACP initialization packet to the CLI's headless prompt reader selects the wrong interpreter: the packet reaches code that expects CLI input, not a protocol handshake. Which interpreter reads standard input is decided by how the process was started, `agy acp` or the headless flags, not by what you write to it afterwards [[ev:deduction]]. A wrapper should therefore treat "which protocol is this process speaking" as part of its configuration, checked at startup, and not something to sniff from the traffic.

## Parsing a continuous stream by turn

The continuous headless mode has two parser traps [[ev:deduction]]. Both come from confusing the end of a turn with the end of the process.

- **A parser that waits only for process exit** delays every completion in a persistent worker. In continuous mode the process is meant to stay alive between turns, so it may not exit until the product closes its input. A parser that treats exit as "done" reports nothing for turn 1, nothing for turn 2, and then everything at once, possibly hours later.
- **A parser that treats every result as the end of the process** closes the worker after the first turn. It sees the first result, assumes the run is over and shuts the process down, so the second prompt never runs.

[[fig:agy-parser-traps]] shows both on one timeline.

::: figure {#fig:agy-parser-traps src="antigravity-worker--parser-traps" wide}
**Two ways to misparse a continuous stream.** One long-lived worker emits the events of turn 1, the result of turn 1, the events of turn 2 and the result of turn 2, and exits much later. A parser that waits for exit reports both turns late. A parser that treats a result as the end of the process closes the worker after turn 1. Parsing by turn completes each turn when its own result arrives.
:::

The fix is to parse by turn. Keep one reader running on standard output for the life of the process. Treat each result event as the end of the turn it belongs to, and read the turn's status and error from that result rather than from the intermediate activity. Treat process exit as a separate event with its own meaning [[ev:design]]. If the process exits while a turn is in flight, that turn's outcome is not known: it is an [[g:indeterminate-outcome]], not a failure and not a success, and the product has to look at the workspace to find out what happened. [[ch:claude-code-worker#why-the-read-loop-must-never-stop]] makes the same point for Claude Code's control channel, where a reader that stops also stalls permission requests.

## When to use which interface

A private, bounded analysis can use a print invocation with an explicit workspace and a constrained runtime [[ev:design]]. One prompt goes in, one result comes out, and the process ends. The product's failure handling stays simple: the exit status and the single JSON envelope are the outcome, and the sandbox around the process limits what the agent could touch.

An editor that must resolve permissions interactively, keep a persistent session and show incremental changes has a stronger reason to use ACP [[ev:design]]. Each of those needs maps onto something ACP defines. Permission requests arrive as protocol requests with IDs that the client answers. Sessions are named objects with a lifecycle. Progress arrives as streamed updates that the client can render as they come.

The continuous headless mode sits between the two. It keeps one process across several turns without requiring the product to implement a protocol client, at the price of parsing CLI-defined events by turn, as described above [[ev:deduction]]. The Python SDK is a different kind of choice again: it fits a product that wants Google's programmable agent behavior inside its own code, and it has to be evaluated on its own terms (see the section on the SDK below).

## The closed-workers experiment: the Antigravity part

[[ch:claude-code-worker]] explains the closed-workers experiment in full. This section explains the part that concerns Antigravity and refers back to that chapter for everything the two workers share.

### What it asks

When you build a harness around a closed coding agent, two questions get mixed up if a live model is in the loop. First, which control surface actually answers, and what does it report? Second, what does the worker do when its model asks for a particular operation? The experiment separates the two by talking to the real binaries with no real model [[ev:ours]].

For Antigravity, the experiment asks only the first question, and then goes one step further: after the handshake, it asks the worker to open a session. The second question, about tool requests from a scripted model, was asked only of Claude Code ([[ch:claude-code-worker#what-the-binary-did]]).

### Setup

The isolation is the same as for every path of the experiment ([[ch:claude-code-worker#setup]]). A launcher script, `run.py`, uses Linux Bubblewrap to start each probe in fresh namespaces. Inside, the probe sees an empty workspace at `/work`, an empty home directory and a network namespace with only loopback. The only things mounted are the system runtime under `/usr` (read-only), the user and group lookup files `/etc/passwd` and `/etc/group`, the probe script and the worker binary. There is no paid key, no saved session and no live model. For Antigravity there is no [[g:scripted-endpoint|scripted model endpoint]] either: nothing inside the namespace plays the model, and nothing outside it can be reached.

The Antigravity-specific steps, from the committed probe `fixture.py`, are these [[ev:ours]]:

1. The launcher finds `agy` on the path, mounts the resolved binary read-only at `/worker`, and runs the probe inside the namespace with a 75-second limit for the whole invocation.
2. The probe records the version by running `/worker --version`. It then starts `/worker acp --stdio` with pipes for standard input, output and error. A separate task drains standard error, so a worker that writes a lot of diagnostics cannot block on a full pipe.
3. It writes one JSON message per line. The first is the initialization request:

   ```json
   {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": 1, "clientCapabilities": {}, "clientInfo": {"name": "probe", "version": "1"}}}
   ```

   The probe asks for ACP version 1. Its empty `clientCapabilities` object means it offers none of ACP's optional client features, such as letting the agent read files or run terminals through the editor.
4. It waits up to 12 seconds for the message whose `id` is 1, skipping any other message. If that message is a result, the probe records the negotiated protocol version, the agent's capabilities, the agent's name and version, and the IDs of the authentication methods it lists. It keeps only the IDs; method names and descriptions are not stored.
5. It then asks for a session:

   ```json
   {"jsonrpc": "2.0", "method": "session/new", "id": 2, "params": {"cwd": "/work", "mcpServers": []}}
   ```

   The working directory is the empty workspace, and the list of [[g:mcp|MCP]] servers (external tool servers the agent could connect to) is empty.
6. It waits up to 16 seconds for the message whose `id` is 2. If a session ID came back, it records `session_id_returned`. Otherwise it records the error code and the error message, cut to 350 characters, with any mention of the home directory's path replaced by `[empty home]`.
7. It terminates the worker, allowing 3 seconds before killing it, and counts the lines written to standard error.

The stored record omits runtime IDs, private state and model content. It keeps error codes, semantic outcomes and exact worker versions. Since the namespace held no credentials, the record cannot contain any.

### What Antigravity reported

[[fig:agy-handshake]] shows the exchange, and [[tab:agy-record]] lists every field of the committed record, `experiments/closed-workers/agy.json` [[ev:ours]].

::: figure {#fig:agy-handshake src="antigravity-worker--handshake"}
**The Antigravity handshake, message by message.** The probe sent two requests to `agy` 1.5.17. Initialization succeeded and returned version 1, the agent's capabilities and four authentication methods. The request to open a session returned error −32000, "Authentication required". Everything a product would need next, from sign-in to a verified effect, lay beyond this point.
:::

::: table {#tab:agy-record wide}
**The committed record of the Antigravity run.** Every field of `agy.json`, with its value and what it tells a client. The probe asked for nothing beyond these two requests.

| Field | Recorded value | What it tells a client |
| --- | --- | --- |
| `worker`, `version` | `agy`, `1.5.17` | The output of `agy --version` inside the namespace |
| `agent` | name `Antigravity ACP Server`, version `1.5.17` | The agent's own description in the initialization result; it matches the binary's version |
| `protocol` | `1` | ACP version 1 was negotiated, the version the probe asked for |
| `capabilities.promptCapabilities` | `image: true`, `embeddedContext: true`, `audio: false` | Prompts may carry images and embedded context; audio is explicitly reported as unsupported |
| `capabilities.loadSession` and `capabilities.load_session` | `true` and `true` | The agent can load a stored session; the same flag appears under two spellings |
| `capabilities.sessionCapabilities` and `capabilities.session_capabilities` | `additionalDirectories`, `close`, `list`, `load`, `resume` in both | Session lifecycle operations the agent offers; the same set appears under two spellings |
| `capabilities.auth` | `logout` | An authentication operation the agent supports |
| `capabilities._meta.antigravity` | `systemPrompt: {append: true}`, `tier: true` | Antigravity-specific metadata in an extension area; the study does not document its meaning |
| `auth_methods` | `oauth-personal`, `oauth-business`, `gemini-api-key`, `agent-platform` | The IDs of four sign-in methods the agent offers |
| `new_session` | `-32000` | `session/new` returned a JSON-RPC error with this code |
| `error_message` | `Authentication required` | The error's message, complete |
| `stderr_lines` | `0` | The worker wrote nothing to standard error |
:::

In words, five things came back. The agent negotiated version 1. It advertised image and embedded-context prompt input, and reported audio input as false. It advertised session list, load, resume and close, and also support for additional directories. It listed four authentication methods. And the next request, `session/new` with the empty workspace and no MCP servers, returned error **−32000, "Authentication required"**.

This is the boundary between an available control surface and an authorized worker. Antigravity was willing to describe itself without credentials. It was not willing to open a session. The transcript records the capability metadata and the error, and contains no credentials ([[repo:experiments/closed-workers/agy.json|recorded result]]).

Three details of the record are worth a closer look.

**The error code.** In JSON-RPC 2.0, codes from −32000 to −32099 are reserved for implementation-defined server errors. So −32000 alone tells a client only that the server reported an error of its own kind; the message, "Authentication required", carries the meaning. A client that wants to offer a sign-in flow at this point has to recognize the condition from the message or from documented error data, not from the code, and should pin the worker version it tested against [[ev:deduction]].

**Two spellings of the same capability.** The reply carried the load flag as both `loadSession` and `load_session`, and the session capabilities as both `sessionCapabilities` and `session_capabilities`, with identical contents. The Claude ACP adapter's reply, from the same probe, used only the first spelling of each ([[repo:experiments/closed-workers/adapter.json|adapter record]]). This does no harm to a client that reads one spelling. It is a reminder to parse capability replies defensively, ignore keys you do not understand, and not assume that two workers that both speak ACP format their replies the same way [[ev:deduction]].

**Additional directories.** Besides list, load, resume and close, the reply advertises `additionalDirectories`, which concerns extra workspace roots beyond the session's working directory. It matters for the reconnection rules later in this chapter.

The committed checker, `verify.py`, asserts the parts of this record that the conclusions rest on: protocol version 1, a true `loadSession`, the code −32000 and the exact message "Authentication required". It deliberately lets other fields vary, so that a reproduction with a slightly different capability list still checks the boundary [[ev:ours]].

### Side by side with Claude Code behind the adapter

The same probe sent the same two requests to Claude Code 2.1.340 behind the Claude ACP adapter 0.116.0, with no real provider key ([[ch:claude-code-worker#measured-at-the-adapter-boundary]]) [[ev:ours]]. [[fig:agy-capabilities]] lines up the two replies.

::: figure {#fig:agy-capabilities src="antigravity-worker--capabilities"}
**Two ACP agents answering the same credential-free probe.** Each row is a capability or outcome; each column is one worker. Both negotiated version 1 and both advertise similar session lifecycles. They differ in audio, fork and MCP entries and in authentication methods, and decisively in the last row: Antigravity refused to open a session, while the adapter returned a session ID without any credentials.
:::

The two replies agree on much. Both negotiated version 1. Both advertise images and embedded context in prompts, loading a session, and listing, resuming and closing sessions, plus additional directories. They differ in details. Antigravity reported audio as false, while the adapter did not mention audio. The adapter also advertised forking a session and MCP servers over HTTP and SSE, while Antigravity's reply had no `mcpCapabilities` entry. Antigravity listed four authentication methods, and the adapter's list was empty.

The decisive difference is the last row. At the same step, `session/new`, Antigravity refused with "Authentication required", and the adapter returned a session ID even though no provider key existed. The namespace held no provider key and no outside network, so no prompt on that session could have reached a working model (and none was sent). A product that uses "a session opened" as its readiness check would therefore mark Claude Code ready when no model could answer, and mark Antigravity not ready at an earlier step for a reason a sign-in might fix. "Session opened" is too weak a readiness check across workers [[ev:ours]].

### What the experiment shows and does not show

**It shows** that Antigravity's native ACP surface answers without a model and without credentials, and reports capabilities a client can check before starting work. It shows where the authentication boundary sat in this run: describing the worker needed no credentials, opening a session did. And, together with the adapter run, it shows that two ACP agents can give different answers at the same protocol step, so readiness has to be judged per worker.

**It does not show** anything that happens after login: execution, permission routing, tool behavior, cloud routing, effective quotas, or recovery of an interrupted Antigravity tool call. It does not separate a missing credential from a missing network. Both were absent inside the namespace, and while the error message names authentication, the run cannot say what the worker would have done with credentials but no network, or the reverse [[ev:deduction]]. It covers one version, 1.5.17; the experiment's own notes warn that version changes can alter capability lists. And it exercised neither the headless CLI nor the SDK.

### Reproducing it

The experiment needs Linux, Bubblewrap with working user namespaces, a merged `/usr` layout with `/usr/lib64`, Python 3.10 or later, and `agy` 1.5.17 on the path. From `experiments/closed-workers`, the Antigravity part is one line of the full procedure in [[ch:claude-code-worker#reproducing-it]]:

```bash
evidence=$(mktemp -d)
python run.py agy > "$evidence/agy.json"
```

Running `verify.py` from the evidence directory after the other paths checks the record against the conclusions above. Compare your output with the published `agy.json` rather than overwriting it.

## What a product can conclude from a handshake

Go back to the editor from the opening. What may it conclude from this run?

It can offer a sign-in flow, because the agent listed its authentication methods. It can decide whether to send image or text context after checking the connected worker's capabilities, because the agent reported image and embedded-context support and reported audio as unsupported [[ev:ours]]. That is all. It has no successful session, no turn and no verified permission routing from this run. A help flag or a successful handshake says little about whether a given workspace, account or client version can perform a specific operation [[ev:design]].

It helps to think of readiness as a ladder in which each step needs its own evidence ([[fig:agy-readiness]]). A process that starts proves the binary exists. A handshake proves the worker can describe itself. An open session proves a session record exists. Only a completed turn, signed in, with a working model, shows that inference works. Only an answered permission request shows that permission routing works. And only an inspected workspace shows that the requested effect happened; [[ch:claude-code-worker]] showed a turn that reported `success` while the requested file never appeared. A product should check the highest step its next action depends on [[ev:deduction]].

::: figure {#fig:agy-readiness src="antigravity-worker--readiness" wide}
**How far each credential-free ACP run got.** Readiness as six steps, each needing its own evidence. Marker A shows that Antigravity 1.5.17 reached the handshake and was refused at the session step. Marker C shows that Claude Code behind the adapter reached an open session without credentials, but no prompt was sent. Neither ACP run exercised the top three steps.
:::

## Credentials are part of the product's design

Google describes the reuse of cached credentials and an ACP login option ([authentication and editor setup](https://antigravity.google/docs/cli/acp/)) [[ev:docs]]. On a developer's own machine that is convenient: the developer signs in once and the editor's worker inherits the identity.

In a hosted product, tenant identity, credential acquisition and isolation need explicit design [[ev:design]]. The product has to decide whose identity each worker runs as, how the product obtains that credential and through which of the offered methods, and how one tenant's cached credential is kept away from another tenant's worker. The experiment's empty home directory is a small example of the isolation involved: with nothing cached there, the worker had nothing to reuse. A locally cached developer identity is evidence about one installation only. A worker that works on your laptop tells you nothing about whether it will work for a customer whose account, plan and workspace are different.

## Session loading has observable consequences

This section is a reading of the ACP specification, not a measurement ([ACP session setup](https://agentclientprotocol.com/protocol/session-setup)) [[ev:spec]].

ACP distinguishes **loading** a session, which replays historical updates, from **resuming** one, which does not. When a client loads a session, the agent sends the conversation's earlier messages and tool updates again, through the same kind of updates it uses for live activity. When a client resumes a session, the agent continues it without sending the history ([[fig:agy-load-resume]]).

::: figure {#fig:agy-load-resume src="antigravity-worker--load-resume" wide}
**Loading replays history; resuming does not.** After a load, a reconnecting client first receives the earlier messages and tool updates again, then the new turn's updates. After a resume it receives only the new updates, so any history it wants to show must come from its own records.
:::

Each behavior has consequences a product can observe:

- A UI that appends history on every reconnect can show duplicate messages after a load.
- A job runner that treats replayed tool updates as fresh dispatches could duplicate effects, such as running a deployment or filing a ticket a second time.
- After a resume, a fresh UI has no history to show unless the product stored it [[ev:deduction]].
- For clients that support extra workspace roots, the protocol describes supplying the intended roots again on lifecycle requests. So persist the authorized root set with the application job, and recheck it on reconnection. A file tree shown earlier proves little about present authority.

The last point deserves a sentence of explanation. Between the original session and the reconnection, the customer may have revoked access to a repository, or the job may have been reassigned. If the client resends whatever roots it showed last time, the worker regains access the product no longer intends to give. The authorized root set is the product's decision, so it belongs in the product's job record, and the product should check it again before supplying it [[ev:design]].

These rules apply to Antigravity directly, because agy 1.5.17 advertised `loadSession`, `load`, `resume` and `additionalDirectories` in its handshake [[ev:ours]]. This study did not open an Antigravity session, so neither loading nor resuming was exercised for it. Replay was measured for a different worker: through the Codex ACP adapter, a replacement adapter process that loaded an earlier session replayed the old assistant text as session updates ([[ch:codex-worker]]) [[ev:ours]]. The safe design is the same for every worker. Trigger effects from the product's own durable records, keyed by an [[g:operation-key]] in an [[g:effect-ledger]], never from what arrives on the update stream [[ev:design]].

## The SDK is a separate contract

A product that needs Google's programmable agent behavior should examine the SDK's session and tool abstractions directly [[ev:design]]. The current quickstart covers multi-turn conversations, streaming and a scoped project workspace ([Antigravity SDK](https://antigravity.google/docs/sdk/quickstart/)) [[ev:docs]]. Those words overlap with ACP's vocabulary, but overlapping words do not make the contracts equal. Where an SDK session is stored, what resuming it means, how tools are declared and how permission is decided are questions to answer from the SDK itself.

Measure the semantics you plan to rely on, on the actual deployment surface. Nothing in our local probe justifies treating the SDK's lifecycle or storage contract as equal to the CLI's ACP session. The probe talked only to `agy acp`, and, as noted above, installing the SDK does not even install that CLI.

## Limits of the evidence

We observed initialization and the authentication error only. Execution after authentication, cloud routing, effective quotas and recovery of an interrupted Antigravity tool call were not measured. The run had no credentials and no external network, and it covers one version, 1.5.17. The headless CLI and the Python SDK were not exercised; what this chapter says about them comes from Google's documentation as checked on 10 December 2026. The rules about loading and resuming come from the ACP specification and were not observed on Antigravity. The study lists authenticated Antigravity turns among its open questions ([[ch:open-questions]]).

::: takeaways
- Antigravity offers a native ACP server, a headless CLI with a one-shot and a continuous mode, and a separate Python SDK. Pick one deliberately; they are not interchangeable, and installing the SDK does not install the CLI.
- A continuous headless stream emits one result per turn. Parse by turn, not by process exit, and do not close the worker on its first result.
- The headless stream and ACP both carry JSON lines but are different protocols; which one a process speaks is fixed when it starts.
- A successful ACP handshake proved capabilities, not authorization: agy 1.5.17 negotiated version 1 and listed its capabilities, then `session/new` failed with "Authentication required".
- "Session opened" is too weak a readiness check across workers. Claude Code behind its ACP adapter opened a session with no credentials at the step where Antigravity refused.
- ACP load replays history and resume does not. Do not treat replayed updates as new work, and recheck the authorized workspace roots on every reconnection.
:::

## Check your understanding

::: exercise
An editor connects to `agy acp`, gets a capability list, and marks the worker "ready". What is missing?

---

Everything after the description. The capability list shows that the worker can describe itself and which optional features it supports. It does not show that the worker is authorized: in our run, the very next request, `session/new`, failed with "Authentication required". Even a successful session would not be enough, because a session ID shows only that a session record exists. The editor has no completed turn with a working model, no verified permission routing and no checked effect.

What the editor can honestly do with the handshake is narrower: offer a sign-in flow using the listed authentication methods, and choose image or text context based on the reported prompt capabilities. "Ready" should mean the highest readiness step the editor's next action depends on, checked for this workspace and this account.
:::

::: exercise
Why does continuous `stream-json` mode break a parser that waits for process exit?

---

Because in continuous mode the process is designed to stay alive across turns. It emits one result per turn and keeps reading the next prompt. A parser that only treats process exit as completion reports nothing when turn 1 ends, nothing when turn 2 ends, and everything at once when the process finally exits, which in a persistent worker may be much later or only when the product shuts it down. Every completion is delayed.

The opposite mistake, treating the first result as the end of the process, closes the worker after one turn. The correct parser keeps one reader running, completes each turn when that turn's result arrives, reads the turn's status and error from the result, and handles process exit as a separate event.
:::

::: exercise
A job runner crashes and, on restart, loads the ACP session it was using. The updates that arrive include a tool update for a file write and an assistant message announcing a deployment. Which of these should the runner act on?

---

None of them, as new work. After a load, ACP replays historical updates through the same kind of messages used for live activity, so these updates may describe things that already happened before the crash. Acting on them could write the file again or start a second deployment.

The runner should decide what to do from its own durable records: which operations it dispatched, under which operation keys, and which receipts it holds. For anything whose outcome is unknown, it should inspect the real system before acting. The replayed updates are useful for display and for reconciliation, not as triggers.
:::

::: exercise
Your continuous-integration check starts `agy acp` in a clean container, asserts that it negotiates protocol version 1 and advertises `loadSession`, and passes. What does a pass tell you about a customer's deployment?

---

Very little beyond the worker's ability to describe itself in that version. The check runs with no credentials, so it cannot reach the authentication boundary: in our run, `session/new` failed with "Authentication required" right after an identical handshake. It says nothing about the customer's account, plan, workspace roots, network access or quotas, and it does not exercise a turn, a permission request or an effect.

It is still worth keeping as a version guard. Capability lists change with versions, so a failing check tells you early that the worker you depend on has changed. To learn whether a deployment works, you need a check that signs in as the deployment's identity, runs a harmless turn in its workspace and inspects the result.
:::

::: exercise
A team wants to build a product on Antigravity's Python SDK and reasons that, since the ACP server's sessions can be loaded and resumed, SDK sessions will behave the same way. What is wrong with that reasoning?

---

The SDK is a separate contract. It is a different package, installing it does not install the CLI, and its session and tool abstractions are defined by the SDK, not by ACP. The study's evidence about Antigravity comes only from the ACP server's handshake, and even there loading and resuming were advertised, not exercised.

The team should read the SDK's own documentation for where sessions are stored and what resuming means, and then measure the behavior they plan to rely on, on the surface they will actually deploy.
:::

## Sources

- Google Antigravity CLI 1.5.17 documentation, consulted 10 December 2026: [native ACP, authentication and editor setup](https://antigravity.google/docs/cli/acp/), [headless input, results, permissions and exit behavior](https://antigravity.google/docs/cli/headless/) and [CLI reference](https://antigravity.google/docs/cli/reference/).
- Google Antigravity [SDK quickstart](https://antigravity.google/docs/sdk/quickstart/), consulted 10 December 2026: multi-turn conversations, streaming, scoped project workspace, and the note that the SDK does not install the CLI.
- Agent Client Protocol v1 specification, checked 10 December 2026: [session setup, load and resume](https://agentclientprotocol.com/protocol/session-setup) and [prompt turn](https://agentclientprotocol.com/protocol/prompt-turn).
- [[repo:experiments/closed-workers/README.md|Experiment: observing a closed-model worker without a live model]], explained in full in [[ch:claude-code-worker]]. The Antigravity record is [[repo:experiments/closed-workers/agy.json|agy.json]], produced by [[repo:experiments/closed-workers/fixture.py|fixture.py]] under [[repo:experiments/closed-workers/run.py|run.py]] and checked by [[repo:experiments/closed-workers/verify.py|verify.py]]. The adapter record used for comparison is [[repo:experiments/closed-workers/adapter.json|adapter.json]].
- [[repo:experiments/codex-protocol/README.md|Experiment: Codex and ACP]], explained in [[ch:codex-worker]], for the measured replay of a loaded ACP session.
