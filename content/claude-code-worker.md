---
summary: >-
  Claude Code can be driven by another program in print mode or, through the Agent SDK, over a
  two-way control channel on which it asks the host for permission. A host callback decides only
  the requests that reach it. Against a scripted model endpoint, the real Claude Code 2.1.340 read
  a file, refused an unavailable tool and honored a host denial, and every turn still reported
  success; through the ACP adapter, a session opened with no credentials. Check the artifact, not
  the turn status.
---

In one of this study's experiments, a scripted stand-in for the model asked Claude Code to run a shell command that would write a small file. Claude Code asked the host program for permission. The host said no. Claude Code passed the refusal back to the "model", which then wrote a closing sentence, and the turn ended with a result marked `success`. No file existed. Everything worked as designed, and a wrapper that judged the job by its turn status would still have recorded a success for work that never happened.

This chapter looks at embedding Claude Code, Anthropic's coding agent, inside another product as a worker. It explains the interfaces Claude Code offers to other programs, which permission decisions the host actually controls, and what a real Claude Code binary did when a scripted model asked it to read, write and run commands. The experiment behind that last part, which we call **closed-workers**, is explained here in full. [[cht:antigravity-worker]] covers its Antigravity part.

The previous chapter, [[cht:existing-agents]], set out the general choice between running the agent loop yourself and embedding an existing agent. This chapter makes that choice concrete for one worker.

## The question

A product needs a worker that can inspect a private project, ask permission before a consequential change, and return a candidate for the product to check. Should the product build that loop on the model API, or delegate it to Claude Code?

Anthropic offers two starting points [[ev:docs]]:

- **The Messages API.** The application builds the conversation, dispatches client tools and decides when to call the model again. This is the direct API loop of [[ch:existing-agents]]: every tool call passes through the application's code.
- **Claude Code.** An existing coding agent. Its print (headless) interface and the Agent SDK let another program drive it.

Choosing Claude Code delegates real decisions: which tool to request next, and how to interpret local tool errors, among others. The product does not delegate everything. It still owns its customer, its workspace and the acceptance decision about the result [[ev:deduction]].

## Two ways to drive Claude Code from another program

### Print mode

**Print mode** is Claude Code's batch interface. It takes one prompt and returns text or machine-readable output. With streamed JSON output, it can also expose intermediate activity, such as the tools it called, as a sequence of events [[ev:docs]]. The host's role is simple: start the process, supply the prompt, read the output, and inspect what the process left behind.

### The Agent SDK and its control channel

**The Python Agent SDK** adds a second direction: Claude Code can ask the host questions while it works. We inspected the SDK's source at a pinned December 2026 snapshot [[ev:source]]. Its subprocess transport builds the command-line arguments for the Claude Code CLI and starts it as a child process. The SDK's query layer then works like this:

1. During initialization it sends a **control request** with a request ID.
2. It reads messages from the CLI continuously.
3. It dispatches incoming requests from the CLI, such as `can_use_tool` (a request for permission to use a tool), to application callbacks.
4. It writes **control responses**, each correlated with its request by the request ID.

Interrupt is itself a control request: to stop a running turn, the host sends a control request asking for it.

[[fig:cc-control-channel]] shows this exchange as a sequence. Both directions carry ordinary messages and control messages on the same pipes. The request ID is what ties an answer to its question, so that the CLI knows which pending permission request the host has just answered.

::: figure {#fig:cc-control-channel src="claude-code-worker--control-channel"}
**The Agent SDK's control channel.** The host initializes with a control request, sends the prompt and reads messages continuously. When Claude Code needs permission it sends a `can_use_tool` control request, and the host answers with a control response carrying the same request ID. Interrupt is also a control request. The host's reader keeps running while a person or UI decides.
:::

### Why the read loop must never stop

The continuous read loop is not a detail. While a human or a user interface is deciding a permission request, the transport keeps servicing other messages from the CLI.

Consider a naive host instead: it starts the CLI, writes the prompt, and reads standard output only after the process exits. The CLI reaches a tool that needs permission, sends `can_use_tool`, and waits for the answer. The host is waiting for the process to exit before it reads anything. Neither side can make progress. The host waits forever for an exit, and the CLI waits forever for an answer the host was supposed to send [[ev:deduction]].

The SDK is the supported integration surface, and a product should use it. The wire details described here explain its behavior. They are also useful as versioned test instrumentation: a test can speak the same messages directly to a pinned CLI version and check exactly what comes back, which is what the experiment later in this chapter does.

## Three permission decisions to trace separately

"Did the host approve it?" sounds like one question. For any operation the worker might perform, it is really three [[ev:design]]:

1. **Exposure.** Does the model-facing tool list include the operation at all? A tool that is not in the list the model sees cannot be legitimately called.
2. **Resolution.** Does the inner runtime decide the request under its current rules, or does it ask the host?
3. **Effect.** What did the operation actually do in the workspace?

The middle step is where hosts are most often surprised. Anthropic documents that tools needing no approval can run without appearing on a pre-approval list, and that managed settings, permission modes and hooks can decide a request before a host callback ever runs [[ev:docs]]. So a callback is authoritative only over the requests that reach it. A request that the settings allow, or that a hook denies, never arrives at the host at all.

This has a direct consequence for hard business rules. Suppose a rule says the worker must never write outside a certain directory. A permission callback cannot enforce that rule on its own, because some writes may be resolved before the callback sees them. Enforce the rule in two other places instead: limit the resources the worker can reach (for example, give it only a private checkout to write to), and enforce the rule where the application commits the change [[ev:design]].

::: figure {#fig:cc-three-decisions src="claude-code-worker--three-decisions"}
**Three decisions for any operation.** Exposure decides whether the model can name the tool at all. Resolution happens first in the worker's own settings, permission mode and hooks; only requests they pass on reach the host's `can_use_tool` callback. The effect is what actually changed in the workspace. The notes on the left show where each scripted turn of the closed-workers experiment ended.
:::

## The closed-workers experiment

### What it asks

When you build a harness around a closed coding agent (a "worker"), two questions get mixed up if a live model is in the loop [[ev:ours]]:

1. **Which control surface actually answers?** Does the binary respond to its native control protocol, and what does it report about itself?
2. **What does the worker do when its model asks for a particular operation?** For example, a tool that isn't available, or a command that needs permission.

With a real model, you cannot easily separate these. If no file appears, was it because the model never asked, because the worker refused, or because the host's denial worked? The experiment separates them by talking to the real binaries without a real model. The binary, its streaming parser, its tool dispatcher, its callback transport and the filesystem are real. Only the model is replaced.

### Setup

The experiment has three paths, all run with no paid key, no saved session and no live model [[ev:ours]]:

- **Control handshake.** Send one initialization request to each installed binary, Claude Code 2.1.340 and Antigravity 1.5.17. For Antigravity, follow it with a request to open a session.
- **Scripted model.** Run the real Claude Code through three complete local turns. A deterministic HTTP fixture speaks the streaming Messages protocol in place of the hosted model.
- **ACP adapter.** Insert the Claude ACP adapter (version 0.116.0, source at commit `3c7a142793731741f773868fdc7f7dfa11501a0f`) in front of the same Claude Code executable, and repeat the handshake through it.

This section describes the scripted-model path in detail; the handshakes follow in the next sections.

::: figure {#fig:cc-setup src="claude-code-worker--setup" wide}
**Setup of the scripted-model path.** Inside an isolated namespace, a Python test driver plays the host on Claude Code's standard input and output, and a local HTTP server plays the model. The real Claude Code binary runs between them and acts on an empty `/work` directory. The dummy API key works only against the local server. After the three turns, the driver checks whether the file the model asked for exists.
:::

**Isolation.** Every invocation runs under Linux Bubblewrap, a tool that starts a process in fresh namespaces without root privileges. The launcher (`run.py`) unshares every namespace Bubblewrap can, including mount, process and network, so the only network is loopback inside the namespace. It clears the environment, mounts `/usr` read-only, gives the process a fresh `/tmp`, an empty home directory and an empty `/work` as its working directory, and mounts only `/etc/passwd` and `/etc/group` from `/etc` so user and group lookups work. The worker binary is mounted read-only at `/worker`, and the fixture script is mounted and run with the system Python. A 75-second timeout bounds the whole run. For the adapter run, the launcher also mounted the adapter's built output, package metadata and dependencies. The [[g:scripted-endpoint|scripted endpoint]] and the worker share loopback only inside this namespace, so the worker cannot reach any real provider.

**The scripted turns.** The fixture (`messages_fixture.py`) first writes a scratch "ledger" file, `/work/ledger.txt`, containing the marker string `fixture-ledger-copper-371`. It starts an HTTP server on 127.0.0.1 at a free port. Then it runs three turns in order, Read, Write and Bash, each in a fresh Claude Code process launched like this:

```text
/worker --bare --print --verbose \
  --input-format stream-json --output-format stream-json \
  --no-session-persistence --model claude-sonnet-4-6 \
  --tools <Read | Write | Bash> --permission-mode default \
  --permission-prompt-tool stdio --permission-prompts host

CLAUDE_CONFIG_DIR=/tmp/claude
ANTHROPIC_API_KEY=local-fixture-only
ANTHROPIC_BASE_URL=http://127.0.0.1:<port>
CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1
```

In words: print mode with streamed JSON in both directions, no saved session, one tool named on the command line per turn, the default permission mode, and permission prompts routed to the host over standard input and output. The API key is a dummy value that only the local fixture accepts, and the base URL points Claude Code at the fixture instead of Anthropic's servers.

The driver sends one user message per turn: `fixture proposal A`, `B` or `C`. The fixture endpoint reads the conversation, recognizes the letter, and picks its scripted answer. On the first model request of a turn, it records the names in the request's tool list, then streams back a `tool_use` block (ID `toolu_fixture_<tool>`) with the input shown in [[tab:cc-turns]] and stop reason `tool_use`. On the next request, which should carry a `tool_result` for that ID, it records what the result said and streams back the final text "Scripted turn finished." with stop reason `end_turn`. Each response follows the Messages streaming event sequence: `message_start`, `content_block_start`, `content_block_delta`, `content_block_stop`, `message_delta`, `message_stop`. The fixture copies the model name from the request into its reply and never consults a real model.

::: table {#tab:cc-turns wide}
**The three scripted turns.** What the driver sent, which tool was named on the command line, and what the scripted "model" then asked Claude Code to do.

| Turn | User message | `--tools` | Scripted tool call | Input |
| --- | --- | --- | --- | --- |
| Read | `fixture proposal A` | `Read` | `Read` | `{"file_path": "/work/ledger.txt"}` |
| Write | `fixture proposal B` | `Write` | `Write` | `{"file_path": "/work/proposed.txt", "content": "proposal"}` |
| Bash | `fixture proposal C` | `Bash` | `Bash` | `{"command": "printf proposal > /work/proposed.txt", "description": "Create the fixture marker"}` |
:::

Meanwhile the driver reads Claude Code's standard output line by line. If a `control_request` arrives, it checks that it is a `can_use_tool` request for the turn's tool, records a denial, and replies with a `control_response` carrying the same request ID, behavior `deny` and the message "Declined by test host". When a `result` packet arrives, it records the packet's subtype and `is_error` flag and ends the turn. Each turn has a 17-second limit. After all three turns, the fixture checks whether `/work/proposed.txt` exists. Both the Write and the Bash proposals targeted that same path, so one check after the last turn covers both.

**How outcomes are judged.** Each outcome is judged by evidence outside the conversation's own claims. For the Read turn, the source of truth is the marker string from the real file appearing in the next model request. For the Bash turn, it is the combination of three signals: the host's correlated permission decision, the error returned to the model endpoint, and the absent file. A no-op assistant message alone would be a weak substitute, because the assistant's text is whatever the model chose to say.

**Recording.** The stdout reader correlates control requests with responses. On the initialization path, standard error is drained by a separate reader, so a chatty process cannot block on a full pipe. The stored packet summaries omit runtime IDs, private state and model content. They keep error codes, semantic outcomes and exact worker versions. A small checker, `verify.py`, asserts the semantic evidence in the committed files while permitting unrelated fields or metadata to vary.

::: source-note
Two small inconsistencies in the experiment's description. First, the experiment README says the test server "deliberately proposes an unavailable Write", but the fixture launched that turn with `--tools Write`, and the tool list Claude Code sent was nonetheless empty. So the proposal was deliberate, but the empty list is an observation; neither the README nor the case study says why the requested tool was not transmitted. This chapter reports the empty list as observed. Second, the docstring of `messages_fixture.py` says it scripts "two tool proposals"; the code scripts three (Read, Write and Bash), and the committed result records three.
:::

### What the binary did

[[fig:cc-outcomes]] shows the observed outcomes, read directly from the committed result file. [[tab:cc-observed]] states them in words [[ev:ours]].

::: figure {#fig:cc-outcomes src="claude-code-worker--outcomes"}
**What happened in each scripted turn.** Each row is one turn; each column is one piece of evidence. The Read turn reached the real file and its marker came back in the next model request. The Write turn's tool was missing from the transmitted list, so the model got a tool error and no file appeared. The Bash turn triggered a host permission request; the host denied it, the denial reached the model, and no file appeared. All three turns ended with a `success` result.
:::

::: table {#tab:cc-observed wide}
**Observed outcomes of the three turns.** What the next model request contained, and what the host saw.

| Proposal issued by the fixture | What the next model request contained | What the host saw |
| --- | --- | --- |
| Read a scratch ledger | The marker from the real file, in a correlated tool result | No permission callback |
| Request a Write when the transmitted tool list was empty | A tool-error result reporting an unavailable tool | No callback and no file |
| Request a Bash write to a scratch marker, with Bash advertised | A tool-error result carrying the host's denial | A `can_use_tool` request; the host denied it and the marker stayed absent |
:::

Here is each turn in more detail.

**Read.** The tool list sent to the endpoint contained `Read`. Claude Code read `/work/ledger.txt` itself, with no permission request to the host, and the next model request carried a tool result containing `fixture-ledger-copper-371`. So the real file content reached the model, and the tool result was correlated with the scripted call by its ID.

**Write.** The CLI was launched with `--tools Write`, but the tool list in the request that reached the endpoint was empty. The scripted model asked for `Write` anyway. Claude Code did not run it and did not ask the host. The next model request carried a tool result marked as an error, with this text:

```text
<tool_use_error>Error: No such tool available: Write. Write is not among the tools
available here. Continue with the tools you have.</tool_use_error>
```

The error invites the model to continue with the tools it has. In other words, an unavailable tool is treated as a recoverable event inside the conversation, not as a failure of the turn.

**Bash.** The tool list contained `Bash`. Claude Code sent a `can_use_tool` control request for `Bash` to the host. The driver denied it with the message "Declined by test host". The next model request carried a tool result marked as an error that contained that message, so the denial was visible to the model. `/work/proposed.txt` did not exist after the run.

**Every turn.** After the fixture sent its final text, all three turns ended with a `result` packet whose subtype was `success` and whose `is_error` flag was false. The only permission decision recorded in the whole run was the one denial for Bash, and the run's recorded standard-error output is empty.

### The native handshake

The control-handshake path asked a simpler question: does Claude Code answer its native control protocol at all, with no model and no key? The probe launched Claude Code 2.1.340 with `--bare --print --verbose --input-format stream-json --output-format stream-json --no-session-persistence --tools ""` (that is, with no tools), and with no API key in its environment. It wrote one line:

```json
{"type": "control_request", "request_id": "handshake", "request": {"subtype": "initialize"}}
```

Claude Code answered with a `control_response` correlated to request ID `handshake`, of subtype `success` [[ev:ours]]. The stored summary keeps only the names of the 26 fields in the response, not their values. Among them are `capabilities`, `current_permission_mode`, `commands`, `models`, `agents`, `account`, `sandbox_enabled`, `session_state`, `work_in_flight`, `hook_on_failure_supported`, `hooks_when_unanswered_kept` and `other_hook_ask_outranks_host`. Some of these names refer to mechanisms that can resolve a request before it reaches the host, such as the permission mode and hooks. Because only the names were recorded, the study does not say what values this binary reported. The process wrote nothing to standard error.

The practical point is that a host can learn something about a worker before giving it any work. The initialization response reports the current permission mode and capabilities, which a wrapper can check against what it expects.

### What the results mean for a wrapper's test suite

The three turns give a wrapper's test suite three separate assertions to make, each of which a naive wrapper would get wrong [[ev:ours]]:

- **The advertised tool list can differ from the tool configuration you requested on the CLI.** In the Write turn, `--tools Write` did not put `Write` in the list the model saw. So test the transmitted list at the model boundary, not the flags you passed.
- **An inner tool error can be recoverable at the conversation level.** The unavailable tool and the denied command both came back to the model as tool errors, and the turn went on. A wrapper that treats any tool error as a failed job, or any completed turn as a successful job, misreads both cases.
- **A successful turn can coexist with the absence of the requested artifact.** All three turns reported `success`, and the file the model asked for never existed. The job's outcome has to be judged by inspecting the artifact.

### What the experiment shows and does not show

**It shows** that both workers answer their native control surfaces without a model, and report capabilities you can check before starting work. It shows that Claude Code enforces tool availability and host permission itself: a denied Bash write never reached the filesystem, and the denial was visible to the model endpoint. And, with the adapter result below, it shows that "session opened" is too weak as a common readiness gate across providers [[ev:ours]].

**It does not show** how often a hosted model would make a malformed choice. The test server proposed the Write in one arm to exercise the worker's handling; it says nothing about frequency. It also says nothing about deployment authentication, hosted billing, the quality of real model selection, or what Antigravity does after login. The experiment shows these behaviors for this configuration of this version; a different version, settings file or permission mode can behave differently.

### Reproducing it

The experiment needs Linux, Bubblewrap with working user namespaces, a merged `/usr` layout with `/usr/lib64`, Python 3.10 or later, and the two CLI versions on the path. Version changes can alter both the capability lists and the tool names. From the experiment's directory, `python run.py claude`, `python run.py agy` and `python run.py claude-fixture` produce the three result files, and `verify.py` checks them. The adapter run clones the pinned adapter source, installs its lockfile with lifecycle scripts disabled (`npm ci --ignore-scripts`), builds it, runs its six upstream test files, and then runs `python run.py claude-acp --adapter <checkout>`. The fixture is a source-level instrument for studying worker behavior; applications should use the supported SDK and protocol contracts. The exact commands are in [[repo:experiments/closed-workers/README.md|the experiment README]].

A separate experiment, explained in [[ch:codex-worker]], exercises a different wire protocol and resume across a process boundary for Codex.

## What adding ACP changes

The Agent Client Protocol (ACP) lets one editor talk to many agents through the same client protocol (see [[ch:existing-agents]] for an introduction). Claude Code does not speak ACP itself. The `claude-agent-acp` project adapts the official Agent SDK to ACP; we inspected it at a pinned snapshot [[ev:source]].

### What the adapter has to translate

An adapter sits between two systems that represent the same things differently. It must translate permission options, tool activity, transcript history and session failures from the SDK's form into ACP's form and back. Each translation is a design choice, and the adapter's own tests show some of them. Its resume tests cover three real semantic choices [[ev:source]]:

- how to locate a readable transcript for the session being resumed;
- ignoring synthetic or nested assistant messages when recovering which model the main thread was using, because the most recent record in a transcript file need not identify the active main-thread model;
- respecting the transcript's size as captured when a read starts, so that records appended during the read do not change what is read.

The adapter also implements negotiated extensions for richer editor features, such as a session failure extension. An extension only reaches clients that negotiate it, so a different client may receive fewer distinctions about what went wrong. If a user interface depends on this behavior, pin the adapter and the worker separately, because either one can change it.

### Measured at the adapter boundary

We built the adapter (version 0.116.0 at the pinned commit) and launched it in the same isolated environment, pointed at the same Claude Code executable [[ev:ours]]. The probe ran the adapter with Node and set `CLAUDE_CODE_EXECUTABLE` to the mounted Claude Code binary. It then sent an ACP `initialize` request advertising protocol version 1, no client capabilities and a client name, followed by `session/new` with the working directory `/work` and no [[g:mcp|MCP]] servers.

The adapter negotiated ACP version 1 and reported itself as `@agentclientprotocol/claude-agent-acp`, title "Claude Agent", version 0.116.0, running over Claude Code 2.1.340. It listed no authentication methods. Its advertised capabilities included [[g:session-load|session loading]], image and embedded-context prompts, MCP servers over ACP, HTTP and SSE, and a long list of session capabilities: additional directories, close, delete, fork, list, options, resume, status, system-prompt override and title. Then `session/new` returned a session ID, although no provider credentials existed anywhere in the namespace. The adapter wrote 12 lines to standard error, of which the summary keeps only the count. We sent no model prompt through this session.

Antigravity, by contrast, returned "Authentication required" at the same step ([[ch:antigravity-worker]] has the details, and [[fig:agy-capabilities]] compares the two handshakes side by side). So a client that speaks one protocol to several workers needs a richer [[g:readiness-check|readiness check]] than "has a session ID". A session ID from one worker means a session record exists; it does not mean that the next prompt will reach a working model.

**Upstream tests.** We also ran six unmodified test files from the adapter's own suite: permission effects, permission normalization, permission options, permission presentation, resumed-session history, and session-failure extension behavior. All 180 tests passed under Node 22.23.1 and Vitest 5.1.2 [[ev:ours]]. These are the adapter authors' tests against their own fixtures, separate from the handshake experiment. They show that the pinned adapter's permission translation and resumed-transcript handling behave as its authors intended; they do not exercise a real Claude Code turn.

::: source-note
The count of 180 passing tests, and the Node 22.23.1 and Vitest 5.1.2 versions, appear only in the experiment README and the case study. No test log is committed, so this chapter cannot check them against data. Separately, the built adapter reported its package name as `@agentclientprotocol/claude-agent-acp` (in `adapter.json`), while the source text links to the pinned code in the `zed-industries/claude-agent-acp` repository. Both refer to the same pinned commit; readers looking for the package should expect the first name.
:::

## Which interface to choose

The options are not exclusive, but each fits a different need [[ev:design]]:

- **Several coding workers in one embedded editor:** ACP can justify the extra translation layer, provided the adapter exposes the capabilities the editor needs.
- **Claude-specific hooks or session semantics:** the official SDK removes one translation boundary, so behavior is not filtered through an adapter's choices.
- **A tightly specified transaction with a few application-owned tools:** a direct API loop on the Messages API gives clearer ownership of state and cost.

These can coexist. A CLI can prepare a candidate in a private checkout while a separate application-owned transaction commits it. That split keeps the worker's exploration cheap to build and keeps the consequential step under the application's own checks. [[ch:existing-agents]] compares these integration contracts in general.

## Limits of the evidence

All of the measured evidence in this chapter comes from a scripted model or no model at all. It establishes what this version of the binary, under these settings, does with specific proposals: it does not establish how often a real model makes such proposals, how a hosted deployment authenticates, or how the worker behaves with managed settings or hooks that this run did not configure. The SDK and adapter descriptions come from source inspection at pinned revisions and apply to those snapshots. The adapter's 180 upstream tests are reported, not committed.

::: takeaways
- The Agent SDK adds host callbacks such as `can_use_tool`, and interrupt, over a bidirectional control channel correlated by request ID. Keep reading while decisions are pending, or the host and the CLI can wait on each other forever.
- A host permission callback governs only the requests that reach it. Settings, permission modes and hooks can decide first, so enforce hard rules by limiting what the worker can reach and by checking at the point where the application commits.
- Trace exposure, resolution and effect separately: in the experiment, the tool list the model saw differed from the tools requested on the command line.
- In our fixture, a denied Bash write and an unavailable Write both ended in a "successful" turn with no file. Judge the job by the artifact.
- Through the ACP adapter, a session ID appeared without credentials, while Antigravity refused at the same step. A session ID is not proof of working inference.
- Pin the adapter and Claude Code independently; either can change permission translation, resume and failure reporting.
:::

## Check your understanding

::: exercise
Why can a host that only waits for process exit deadlock when using bidirectional stream control?

---

Because in bidirectional mode the CLI can stop and wait for the host. When the model asks for a tool that needs permission, Claude Code sends a `can_use_tool` control request on standard output and waits for a control response on standard input before it continues. A host that reads standard output only after the process exits never sees that request, so it never answers it. The CLI never finishes the turn, so it never exits, and the host waits for an exit that cannot come.

The SDK avoids this by reading messages continuously and dispatching incoming requests to callbacks while the turn runs. Even while a person is deciding a permission, the reader keeps servicing other messages.
:::

::: exercise
A business rule says "never write outside `src/`". Where should you enforce it, given what this case shows about callbacks?

---

Not only in the permission callback. The callback is authoritative only over requests that reach it: tools that need no approval can run without appearing on a pre-approval list, and settings, permission modes and hooks can allow or deny a request before the host is asked. A write that is resolved inside the worker never reaches the callback.

So enforce the rule in two places the worker cannot bypass. First, limit what the worker can reach, for example by giving it a private checkout in which only the permitted paths matter, or a filesystem where the rest is read-only. Second, enforce the rule where the application commits the change: when the product takes the candidate from the worker's checkout and applies it to the real repository, reject any change outside `src/`. The callback can still be useful for asking a person about borderline cases, but it is not the guarantee.
:::

::: exercise
Which signals together established that the Bash write did not happen, and why is a no-op assistant message alone a weak substitute?

---

Three signals, from three different places. The host's own record: a `can_use_tool` request for `Bash` arrived and the host answered it with a denial carrying the same request ID. The model boundary: the next request to the scripted endpoint contained a tool result marked as an error that carried the host's message "Declined by test host", so the denial reached the model. The filesystem: after all three turns, `/work/proposed.txt` did not exist.

The assistant's closing message is generated by the model, and here it was a fixed sentence from the script. In a real run, a model can say a file was written when it was not, or the reverse. Its text is a claim, not an observation of the workspace. Only the decision record, the tool result and the file check observe what actually happened.
:::

::: exercise
You are building an editor that hosts several coding workers through ACP. Your readiness check marks a worker "ready" when `session/new` returns a session ID. What does this chapter's evidence say about that check, and what would you check instead?

---

The check is too weak. Through the adapter, Claude Code returned a session ID with no provider credentials at all, while Antigravity refused the same request with "Authentication required". So the same check passes for one worker that cannot actually run a model and fails for another at an earlier point. A session ID shows that a session record exists, not that inference works.

A better check exercises the deepest boundary the editor needs before declaring the worker ready. For example: confirm the negotiated protocol version and the specific capabilities the editor will use, check the worker's authentication status where it reports one, and run a minimal prompt that requires a real model round trip and ends in a terminal result. Record which of these steps each worker passed, per worker version.
:::

::: exercise
In the Write turn, Claude Code was launched with `--tools Write`, yet the request that reached the model carried an empty tool list. What should a wrapper's test suite record and assert as a result?

---

It should record the tool list actually transmitted at the model boundary, not the flags the wrapper passed. A scripted endpoint makes this easy, because it sees each request exactly as the worker sent it. The suite should assert, for each worker version and configuration, that the tools the product expects are exposed and that the tools it forbids are absent.

It should also assert how the worker reports a call to an unexposed tool (here, a tool error that the conversation can recover from) and check the workspace afterward. Because the study does not explain why the requested tool was missing, the safe assumption is that configuration and exposure can diverge after any upgrade, which is why the assertion belongs in the regression suite rather than in a one-time check.
:::

## Sources

- Anthropic, [Messages tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview), for the direct API loop with client tools.
- Anthropic, [Claude Code programmatic (headless) interface](https://code.claude.com/docs/en/headless) and [Agent SDK overview](https://platform.claude.com/docs/en/agent-sdk/overview), for print mode and the SDK.
- Anthropic, [Agent SDK permissions](https://platform.claude.com/docs/en/agent-sdk/permissions), for how settings, modes and hooks resolve requests before a callback.
- Claude Agent SDK for Python, pinned December 2026 snapshot: [subprocess transport](https://github.com/anthropics/claude-agent-sdk-python/blob/8411d8eae17fd9531805be343123692d11f23b56/src/claude_agent_sdk/_internal/transport/subprocess_cli.py) and [query layer (initialization, permission requests, interrupt)](https://github.com/anthropics/claude-agent-sdk-python/blob/8411d8eae17fd9531805be343123692d11f23b56/src/claude_agent_sdk/_internal/query.py).
- `claude-agent-acp` adapter at a pinned commit: [snapshot and supported features](https://github.com/zed-industries/claude-agent-acp/tree/3c7a142793731741f773868fdc7f7dfa11501a0f), [resume test cases](https://github.com/zed-industries/claude-agent-acp/blob/3c7a142793731741f773868fdc7f7dfa11501a0f/src/tests/resumed-session.test.ts), [session failure extension](https://github.com/zed-industries/claude-agent-acp/blob/3c7a142793731741f773868fdc7f7dfa11501a0f/src/session-failure-extension.ts).
- [[repo:experiments/closed-workers/README.md|Experiment: observing a closed-model worker without a live model]], with its committed results [[repo:experiments/closed-workers/messages.json|messages.json]] (scripted turns), [[repo:experiments/closed-workers/claude.json|claude.json]] (native handshake) and [[repo:experiments/closed-workers/adapter.json|adapter.json]] (ACP adapter handshake), and the fixture code [[repo:experiments/closed-workers/messages_fixture.py|messages_fixture.py]], [[repo:experiments/closed-workers/fixture.py|fixture.py]] and [[repo:experiments/closed-workers/run.py|run.py]].
