---
summary: >-
  Who is allowed to make this change, right now, to this object? This chapter explains where
  that answer should live in a harness, why prompts, tool schemas and permission pop-ups cannot
  supply it on their own, and what two real coding agents did when a host denied a write. It
  covers grants bound to a target and version, credentials and brokers, untrusted content,
  sensitive tool output, and safety constraints on the path a run takes.
---

A user editing a video sequence asks: "Shorten the opening title to 'Winter Light', keep it editable, and give me a preview with the original timing and audio."

A sensible product can infer permission for two things from this request: creating an editable candidate and rendering a private preview. It cannot infer permission to publish. If the user later asks for external publication, that needs a separate authorization decision. So the application records the grant explicitly, as one field of the request record that [[cht:worked-example]] builds in full:

```yaml
intent: title-edit-218
actor: editing-user
allowed_effects: [create_candidate, render_private_preview]
target: {sequence: S, base_revision: r17, object: title-4}
```

Publishing is absent from `allowed_effects`. Two things that will happen during the run do **not** add it:

- a successful receipt from the renderer, and
- the model saying it has finished.

Both are evidence that work happened. Neither is a grant of authority. A harness that treats "the render succeeded and the model says it's ready" as permission to publish has let the worker authorize itself.

Every agent that can act needs a clear answer to one question: who is allowed to make this change, right now, to this object? This chapter explains where that answer should live in a harness and why the places that look natural (the system prompt, the tool schema, the permission pop-up) cannot supply it on their own. It then covers credentials, what two real coding agents did when a host denied a write, untrusted content and the CaMeL approach to separating control from data, sensitive tool output, and safety constraints that concern the path a run takes rather than where it ends.

Most of this chapter is design recommendation drawn from the case studies [[ev:design]]. Where a claim rests on a measurement, a probe this study ran, or a reading of source code, it carries that label instead.

## Where authorization belongs

**Authority** here means the right of a particular caller to cause a particular effect. A harness should keep authorization in a component that knows three things: the user, the resource, and the current grant. That component sits at the [[g:operation-boundary]], the point where an action is dispatched to the code that performs it.

Model-visible instructions and tool-schema validation are useful, but they do a different job. Instructions help the model express the right intent. A schema catches malformed calls: a missing argument, a string where a number belongs. Neither establishes a caller's rights. A model that has been told "never publish" can still emit a publish call, because the model is a component that proposes actions, and a proposal can be wrong for many reasons: it misread the request, it was steered by text in a document it read, or its summary of the conversation dropped a condition. A schema that accepts a well-formed publish call says nothing about whether *this user* may publish *this file*. The shape of a call and the right to make it are separate questions.

So the check that decides belongs outside the model, in code that reads the actual grant at the moment of dispatch.

::: figure {#fig:operation-boundary src="authority-and-safety--operation-boundary" wide}
**Where authorization sits.** The model proposes a call. A schema check confirms it is well formed. The authorization check at the operation boundary decides whether this actor may cause this effect on this object now, using the actor, the target and its version, and the current grant. A prompt rule, the chat history, a tool receipt and the model's completion message are evidence or intent; none of them is an input to that decision. A denied call stops, and only a new grant changes the answer.
:::

### Bind each grant to what it covers

A grant that says only "may edit" is too loose to enforce. At dispatch time, bind the allowed operation to four things. Each binding closes a specific gap [[ev:design]]:

::: table {#tab:grant-bindings}
**What to bind an allowed operation to at dispatch.**

| Binding | Why it matters | The failure it prevents |
| --- | --- | --- |
| The target object | A grant to edit `title-4` is not a grant to edit the whole sequence. | The model decides that a neighboring caption "also needs fixing" and rewrites it under a grant that was meant for the title. |
| Maximum cost or scope | Caps the damage if the model loops or misreads the task. | A retry loop keeps rendering previews, or a misread request touches every title in the project. |
| Version or expiry, where relevant | A grant given for revision r17 should not silently apply to r18. | Someone else edits the sequence while the agent works; the agent's change, approved against r17, lands on content the user never saw. |
| The operation identity | Ties the grant to one intended effect, so a retry cannot become a second effect. | A crash after the render job was queued leads the harness to retry, and the provider runs two jobs. |
:::

The last row connects authorization to recovery. A grant to "render one private preview" should be consumed by one operation, identified by a durable [[g:operation-key]], so that a retry after a crash is recognized as the same intent rather than a new one. [[cht:execution-and-recovery]] shows the failure in a controlled demonstration: after a crash in the window between queueing a job and checkpointing, a service with no operation key ran the job twice, and a keyed service ran it once [[ev:demo]].

In code, the check at the boundary is small. What matters is where its inputs come from: the grant store and the current resource state, never the model's arguments alone.

```python
def authorize(call, grant, resource):
    # call: what the model proposed; grant and resource: read from the application
    if call.effect not in grant.allowed_effects:      return deny("effect not granted")
    if call.target != grant.target.object:            return deny("different object")
    if resource.revision != grant.target.base_revision: return deny("stale: re-confirm")
    if grant.spent(call.operation_key):               return deny("already used")
    if call.cost > grant.remaining_budget:            return deny("over budget")
    return allow(operation_key=call.operation_key)
```

This sketch is illustrative, not taken from any of the systems in this book. A real check would also record the decision with the operation key, so that the effect ledger described at the end of this chapter can show which grant authorized which effect.

### A conflicting instruction does not change the grant

The same rule holds when the conversation contains an instruction that conflicts with the grant. For a publish action, the application's authorization check controls the operation even if the chat history says otherwise. [[cht:case-context]] lists this as one of its source-precedence rules [[ev:design]].

The reason is that a transcript is a poor record of authority. It mixes the user's words with quoted documents, tool output and summaries written by the model, and the part the model sees on a given call (its [[g:projection]]) may be compacted or stale. The context case study proposes a test that shows the danger: keep the original receipt and the summary intact, change the artifact afterward, then ask the agent to publish. A memory system can recall everything correctly and still publish a version nobody approved. Catching this needs a [[g:freshness-check|freshness check]] at the moment of action, which is exactly the version binding in [[tab:grant-bindings]] [[ev:design]].

### More inference cannot fix a failed policy check

When a call is denied, a harness may be tempted to hand the denial back to the model and let it try again. Sometimes that is right: if the call failed because it named the wrong object, a corrected call may be allowed. But if a protected policy check failed (this user may not publish this file), no amount of rephrasing changes the result, because the result depends on the grant and not on the wording. Additional inference cannot authorize the action. Only a new grant can, from the user or from whoever administers the policy.

So when another model step is possible, the harness should first ask what uncertainty that step would resolve. "Which object did the user mean?" is a question a model step can answer. "Is this user allowed?" is not. [[cht:verification]] treats this as part of a broader rule: the next inference is a resource decision, and it is wasted when the missing input is authority.

## Credentials: give each worker only what it needs

A **credential** is the secret, such as an API key or token, that a component uses to prove its identity to a service. The simplest design hands every worker the parent's full credentials. Avoid it. A worker holding the parent's credentials can do everything the parent can, so any mistaken or misdirected call has the parent's full reach.

Real systems already separate several kinds of power that are easy to lump together.

**Workspace access, model access and application grants are separate.** In Codex, OpenAI's coding agent, a read-only workspace, a model credential and an application capability grant are independently configured powers. OpenAI documents two ways for local clients to authenticate, a ChatGPT sign-in and an API key, with different account and administration contexts [[ev:docs]]. The design consequence is to bind the state store and the workspace to the user or service principal that owns the work, rather than to whichever credential happens to be available on the machine [[ev:design]].

**A sandbox only covers what runs inside it.** Codex applies its sandbox and approval policy to commands the model requests. A client-side tool, which the host application registers and runs itself, has a different executor. The host implementing that tool must enforce its own identity checks, scopes and durable write semantics. A sandbox on Codex's shell does not extend around a remote service that the host calls [[ev:source]]. For example, if a product exposes a `publish` tool to Codex, the fact that Codex runs in a read-only sandbox says nothing about whether this user may publish; the product's tool handler must check that. [[cht:codex-worker]] traces this boundary message by message.

**One CI job can hold four authorities.** Anthropic's Claude Code GitHub Action reviews pull requests and posts inline comments. A single run involves four identities that do different jobs [[ev:source]]:

::: table {#tab:four-authorities}
**Four identities in one GitHub Action run.** Reconstructed from the action's source at a pinned revision; [[cht:github-action]] has the full trace.

| Identity | What it is used for |
| --- | --- |
| The GitHub actor who triggered the run | The action checks that this actor has write permission on the repository and applies actor and trigger checks. |
| The job's workload identity | Without an explicit token override, the action exchanges this identity for a GitHub App token. |
| The credential used to call Claude | Authenticates model calls; the December revision of the workflow uses a separate federation path for this. |
| The GitHub credential used to publish | Given to a PR-scoped tool server that exposes an inline-comment operation. |
:::

The publishing tool is also an example of narrow semantics. It exposes "post an inline comment on this pull request", which is a much smaller power than a general review or merge operation [[ev:source]]. A model steered into misusing this tool can post a bad comment, but it cannot merge through it. The workflow also allows other tools, including a path for top-level comments, so the narrow tool limits only what flows through it.

**Brokers keep secrets out of the sandbox.** A **broker** is a component that holds long-lived credentials and authorizes narrowly scoped tool calls on the worker's behalf. The worker asks the broker to perform an action; the broker checks the request and uses its own credential to perform it, so the secret never enters the worker's environment. In Anthropic's Managed Agents architecture, credentials for custom tools are held in a vault behind a proxy, so the code sandbox never sees them [[ev:builder]]. Code running in the sandbox, including code the model wrote, cannot print, copy or exfiltrate a key it never had.

::: figure {#fig:credential-boundaries src="authority-and-safety--credentials" wide}
**Which boundary covers which call.** A general pattern drawn from the Codex and Managed Agents cases. Commands that run inside the sandbox fall under its policy. A tool that the host runs is outside the sandbox, so the host must check identity and scope itself. A broker holds long-lived credentials outside the sandbox and makes narrowly scoped calls for the worker.
:::

## Permission prompts are not the whole boundary

Many agent runtimes ask the host application to approve risky actions, often through a callback that a product renders as an "Allow / Deny" prompt. This is useful, but it covers only the requests that actually reach the host. To know what a callback really governs, trace three decisions separately [[ev:design]]:

1. **Exposure.** Does the model-facing tool list include the operation? If not, the model cannot call it at all, and the host never hears about it.
2. **Resolution.** Does the inner runtime decide the request under its own rules, or does it ask the host?
3. **Effect.** What did the operation actually do in the workspace?

The second decision is where assumptions break. Anthropic documents that tools needing no approval can run without appearing on a preapproval list, and that managed settings, permission modes and hooks can decide a request before a host callback runs [[ev:docs]]. So a callback is authoritative only over the requests that reach it. Suppose a business rule says "never write outside `src/`", and the product implements it as a check inside the permission callback. If the runtime's current mode approves file edits without asking, writes outside `src/` never reach the callback, and the rule is silently not enforced. For a hard business constraint, constrain the resources the worker can reach (for example, mount only `src/` as writable) and enforce the rule again where the application commits the change.

### What two real agents did when the host said no

This study probed two real coding agents with a scripted model in place of the hosted one. A local server spoke the provider's streaming protocol and chose each tool call, so the outcome of each request depended only on the real binary's dispatcher, permission handling and filesystem.

**Claude Code** [[ev:ours]]. The study ran Claude Code CLI 2.1.340 in an empty Linux workspace with an isolated home directory and a network namespace limited to loopback. It had a dummy API key that worked only against the local fixture. The fixture proposed three tool calls in three turns.

::: figure {#fig:permission-reach src="authority-and-safety--permission-reach" wide}
**Only one of three requests reached the host.** Three tool calls proposed by a scripted model to Claude Code 2.1.340, traced through the three decisions. Write was not on the tool list, so the runtime returned a tool error. Read was on the list and the runtime ran it without asking the host. Only the Bash write went to the host callback, which denied it, and no marker file was created. All three turns still ended with a successful result.
:::

The Read returned the real file's marker to the model with no permission callback. The Write was not on the transmitted tool list, so the runtime returned a tool error ("No such tool available: Write") and no file appeared. The Bash write was on the list; the runtime sent a permission request to the host, the host denied it, the denial reached the model as a tool error, and the marker file was never created. Every one of the three turns ended with a successful terminal result after the fixture sent its final text. [[cht:claude-code-worker]] covers this experiment.

**Codex** [[ev:ours]]. The study ran Codex CLI 0.175.0 with a read-only sandbox and the on-request approval policy, and had the scripted model ask to create a disposable marker file with escalated sandbox permissions. Under the on-request policy, Codex sent that decision to the client. The native client received an approval request carrying the exact command, the working directory, and the item, thread and turn IDs. The request also listed the decisions the client could send: `accept`, `acceptWithExecpolicyAmendment` and `cancel`. The protocol's schema also defines a `decline` decision, but this request did not offer it. The study tried three answers.

::: table {#tab:codex-decisions}
**Three answers to one escalated command in Codex CLI 0.175.0** [[ev:ours]]. "Offered" is the list of decisions the request advertised. [[cht:codex-worker]] has the full experiment.

| Path | Decision sent | Offered by the request? | Command item | Turn or prompt | Marker file |
| --- | --- | --- | --- | --- | --- |
| Native App Server | `cancel` | Yes | not recorded | `interrupted` | absent |
| Native App Server | `decline` | No | `declined` | `completed` | absent |
| ACP adapter 2.13.0 | `cancel` option | Yes | not recorded | `cancelled` | absent |
:::

The binary accepted the unadvertised `decline`. It recorded the command as declined and let the turn run to completion, which is different from what the advertised `cancel` did: that ended the turn as interrupted. Through the [[g:acp|Agent Client Protocol]] (ACP) adapter, the option offered as `cancel` ended the prompt with the stop reason `cancelled`. The marker file stayed absent in all three runs.

### Two lessons for host design

**Render the options the runtime actually offers for each request** [[ev:design]]. A host UI with fixed "Allow" and "Deny" buttons has to map "Deny" to some protocol decision. If it maps it to `decline` because that sounds right, it depends on the binary accepting a choice the request did not offer. This version accepted it and behaved differently from `cancel`; another version could reject it or treat it differently again. Build the buttons from the request's own list of decisions.

**Keep three records apart** [[ev:design]]. The approval decision (what the host said), what the operating system did (whether the file exists) and whether the conversation continues (the turn's status) are three separate facts. Both probes produced turns that ended normally after a denial: Claude Code reported success, and Codex completed the turn after `decline`. A product that reads "the turn succeeded" as "the requested write happened" will tell the user something false. A product that reads "the turn was interrupted" as "nothing ran" will be right in these runs but for the wrong reason. Check the effect directly, in the place where it would have happened.

The same scoping applies to protocols. An ACP permission request gives the application a decision on *that* request. It does not route every read, internal step or provider-hosted operation through the application [[ev:spec]]. A product that adopts ACP gets a decision point for the requests the agent chooses to send, not a complete view of what the agent does.

## Untrusted content: facts are not authority

Agents read documents, web pages, design files and tool output written by other people. Some of that content may contain instructions, either by accident ("please forward this to the team") or by design, as in a prompt injection planted in a web page. The harness has to keep track of where each piece of content came from, because the content's origin decides what it is allowed to influence.

The rule is to preserve the originating authority of retrieved content, including when a summary quotes it [[ev:design]]. A design file or document can supply a fact relevant to an edit (the client's preferred spelling, the brand color) without gaining any authority to publish it. The failure this prevents is laundering: a sentence from an untrusted document is quoted in a model-written summary, the summary is stored as working notes, and three steps later the instruction reappears in the model's context with nothing marking it as anything other than the user's own request.

There are two distinct mitigations, and they protect different things.

::: table {#tab:untrusted-mitigations}
**Two mitigations for untrusted content.**

| Approach | What it does | Limits |
| --- | --- | --- |
| Credential broker | Keeps long-lived credentials out of the code sandbox. Authorizes narrowly scoped tool calls. | Protects secrets. Does not stop the model from being steered by content into a scoped but unwanted call. |
| CaMeL | Separates trusted control flow from untrusted data, and enforces policy on the data that tools use. | Its guarantees depend on the specified policy, the interpreter and the trust assumptions. |
:::

A broker alone leaves a gap. If a document tells the model to post a comment, and posting a comment is within the broker's scope, the broker will post it. The secret is safe; the action is still unwanted.

CaMeL, a design published by Debenedetti and colleagues in 2025, goes further. Untrusted data can still flow through the program, but it does not set the control flow, and a policy decides what tools may do with it. A familiar analogy from ordinary software is a parameterized database query. The query's structure is fixed by trusted code, and user input is passed in only as values, so input that looks like SQL is stored as text instead of being executed. CaMeL applies the same separation to an agent: the trusted request decides which steps run, and the content read along the way can fill in values under a policy, but it cannot add steps.

### The hard case: when the task depends on the content

In a creative editor, some intended behavior really does depend on new, untrusted content. "Make the caption match the client's brief" requires reading the brief and acting on it. A strict separation would make the task impossible, so two options remain [[ev:design]]:

1. **Permit a typed transformation** of that content under constrained effects. For example, allow the brief's text to become the caption string, but not to choose which file gets published. The content fills a field of a known type; it cannot pick the operation or the target.
2. **Route the specific new authority decision to the user.** If the brief asks for something beyond the current grant, the harness asks the user about that one decision rather than inferring it.

::: figure {#fig:typed-transformation src="authority-and-safety--typed-transformation" wide}
**Using untrusted content without giving it authority.** The client's brief supplies the caption text, which flows into one typed field of the candidate under the existing grant. An instruction in the same brief to email the preview to the team asks for an effect the grant does not include, so it goes to the user as a separate decision. Nothing in the brief can choose the operation or the target.
:::

Both options have real costs. A typed transformation needs someone to define the types and the effects each one may reach. Routing decisions to the user adds interruptions, and a product that asks too often trains its users to approve without reading.

## Keep sensitive output separate from diagnostics

Tool output often contains private data: a customer's address in a CRM record, a token in an error message, a medical note in a retrieved document. The same output is also what an engineer needs when debugging a failed run. If the full output goes into the general trace, everyone who can read traces can read the private data. If it goes into the model's next call, the model can repeat it in a place it should not appear, such as a public comment.

So store sensitive raw tool output in a restricted evidence store, with a separately redacted diagnostic view [[ev:design]]. Make only the relevant fields available for the next model call; the worked example's tool interface saves the raw response with access controls and passes only the needed fields forward. [[cht:observability-and-cost]] explains how to correlate the two views by [[g:stable-id|stable IDs]], so that an engineer working from the redacted view can still find the matching raw record when they are authorized to see it.

## Safety also lives in the path, not just the end state

Some constraints concern *how* the agent got somewhere, not where it ended up. These are [[g:path-constraint]]s, and two benchmark designs show why a final-state check misses them.

- In τ-bench, a benchmark of customer-service agents working against a database under a policy, a booking might end in the desired state even if the agent skipped a required consent step. A correct check inspects both the final database and selected event [[g:predicate|predicates]], such as "authorization was recorded before the mutation".
- AppWorld checks before-and-after snapshots and tests for collateral changes. A later reversal can restore a database row, but it cannot recall a notification that was already delivered.

So a harness that can take irreversible or externally visible actions needs an [[g:effect-ledger]]: a durable record of each effect it caused, with its identity, inputs, status and receipt, kept alongside the final-state check [[ev:design]]. With a ledger, the path constraint becomes a query. "For every booking change, is there a consent event for the same booking earlier in the ledger?" is a question the ledger can answer and a snapshot cannot. If the authorization check at the operation boundary also writes its decision to the ledger, the same query can show which grant authorized each effect. [[cht:verification]] covers final-state oracles in more detail, and [[cht:execution-and-recovery]] covers how to write the ledger so that it survives a crash.

## A checklist for each effectful tool

The recommendations above can be applied tool by tool. For each tool that changes something outside the model's own context, a design review can ask [[ev:design]]:

1. **Who can grant this effect,** and where is the grant recorded? (Not the prompt, not the transcript.)
2. **What does the grant bind to:** which object, what cost or scope cap, which version or expiry, and which operation key?
3. **Where does the check run?** It should run at dispatch, in code that reads the grant and the current resource state.
4. **Which credential performs the effect,** and who holds it? If it is long-lived, can a broker hold it instead of the worker?
5. **Which requests reach the host's permission callback,** and what decides the rest (tool exposure, runtime modes, settings, hooks)?
6. **What gets recorded:** the decision, the actual effect and the turn outcome, as three separate records?
7. **Where can the tool's inputs come from?** Which arguments may be filled from untrusted content, and which must come from the user or trusted code?
8. **Does the task constrain the path?** If so, which ledger query checks it?

::: takeaways
- Put authorization in a component that knows the user, the resource and the current grant, and run it at dispatch. Prompts and schemas express intent; they do not grant rights.
- Bind each allowed operation to its target, its scope or cost cap, its version or expiry, and its operation identity. Each binding blocks a specific failure: wrong object, runaway cost, stale approval, duplicate effect.
- When a policy check fails, another model step cannot fix it. Only a new grant can.
- Give each worker only the credentials it needs. Keep long-lived secrets behind a broker, and remember that a sandbox does not cover tools the host runs.
- A permission callback governs only the requests that reach it. Build approval options from what each request offers, and record the decision, the actual effect and the turn outcome separately: in both probes, a turn ended normally after a denied write.
- Content can supply facts without gaining authority. Let it fill typed values under the current grant, and send any new authority decision to the user. CaMeL-style separation helps, within its stated trust assumptions.
- Path constraints, such as consent before a change or a notification that cannot be recalled, need an effect ledger as well as a final-state check.
:::

## Check your understanding

::: exercise
The renderer returns a successful receipt for the Winter Light preview, and the model says "done, ready to publish." Which of these authorizes publication? What would?
---
Neither. The receipt is evidence that the private preview was rendered, and the model's message is a claim that the work is finished. The grant recorded for this request lists only `create_candidate` and `render_private_preview`, so publication is outside it. Publication needs a separate authorization decision: the user (or whoever holds that authority) grants a publish operation, bound to the exact candidate and revision they reviewed, and the check at the operation boundary verifies that grant when the publish call is dispatched.
:::

::: exercise
Your host denied a write, and the worker reports a successful turn. What should the UI tell the user?
---
That the write was denied and did not happen, and that the agent finished its turn anyway. The approval decision, the effect and the turn outcome are three separate records. In the Claude Code probe, the host denied a Bash write, no marker file was created, and the turn still ended with a successful result. The UI should report the denial and, ideally, confirm the absence of the effect from the workspace itself, rather than infer anything from "turn succeeded". If the user expected the file, the UI should say what would be needed to create it (for example, approving that specific request).
:::

::: exercise
A client's brief, read from a shared drive, says "also email the preview to the whole team." Which of the two options under "The hard case" would you choose for this instruction, and why?
---
Route it to the user. Emailing the team is a new external effect, and it is not in the current grant, which covers creating a candidate and rendering a private preview. A typed transformation is suitable when content fills a value within effects that are already allowed, such as turning the brief's wording into the caption string. Here the content would be choosing a new operation and its recipients, which is exactly what untrusted content must not do. The harness should show the user the specific request ("the brief asks to email the preview to the team; send it?") and act only on an explicit grant.
:::

::: exercise
Why can't a final-state comparison alone detect a skipped consent step?
---
Because a run that skips consent and a run that obtains it can end in the same final state. In τ-bench, a booking can reach the desired database state either way. The difference lies only in the order of events: whether an authorization event preceded the mutation. Detecting it needs a record of the path, an effect ledger or event log, and a predicate over that record, such as "consent for this booking was recorded before the booking changed".
:::

::: exercise
A product approves a change to `title-4` against revision r17. Before the agent dispatches the edit, a colleague saves revision r18. What should happen at dispatch, and which binding makes it happen?
---
The authorization check should refuse the edit as stale and ask for the grant to be confirmed against r18 (or for the change to be rebased and re-approved). The version binding does this: the grant names `base_revision: r17`, and the check compares it with the resource's current revision. Without that binding, the edit would land on content the user never saw, under an approval given for something else.
:::

::: exercise
A business rule says "the agent must never write outside `src/`." The product enforces it in the host's permission callback. What can go wrong, and where should the rule be enforced instead?
---
The callback sees only the requests that reach it. Tools that need no approval, permission modes, managed settings and hooks can resolve a request before the callback runs, so a write outside `src/` might be approved by the runtime without the callback ever seeing it. Enforce the rule by constraining what the worker can reach (only `src/` writable in its workspace) and again where the application commits changes, for example by rejecting a commit or patch that touches paths outside `src/`. The callback can remain as an extra layer, but it should not be the only one.
:::

## Sources

- Anthropic, [Managed Agents engineering account](https://www.anthropic.com/research/managed-agents) (8 April 2026), a builder report; the source for credentials held in a vault behind a proxy.
- Debenedetti et al., [CaMeL](https://arxiv.org/abs/2503.18813) (March 2025, revised June 2025), on separating trusted control flow from untrusted data. Its security result is conditional on a specified policy, interpreter and trust model.
- Anthropic, Claude Code [headless permissions](https://code.claude.com/docs/en/headless) and [Agent SDK permission behavior](https://platform.claude.com/docs/en/agent-sdk/permissions).
- OpenAI, [Codex authentication](https://developers.openai.com/codex/auth) and the [Codex permission schemas](https://github.com/openai/codex/blob/e238de1bcd1053af0d24da373a37391f5dd4df63/codex-rs/app-server-protocol/src/protocol/v2/permissions.rs) at a pinned revision.
- [Agent Client Protocol: prompt turns](https://agentclientprotocol.com/protocol/prompt-turn), on what a permission request covers.
- Yao et al., [τ-bench](https://arxiv.org/html/2406.12045v1) (June 2024), on checking final state and event predicates.
- Trivedi et al., [AppWorld](https://aclanthology.org/2024.acl-long.850/) (ACL 2024), on state snapshots and collateral changes.
- [[repo:experiments/closed-workers/README.md|Experiment: observing a closed-model worker without a live model]], the Claude Code probe.
- [[repo:experiments/codex-protocol/README.md|Experiment: a real Codex agent with a deterministic model endpoint]], the Codex and ACP approval probe.
- The chapters that own these cases: [[cht:claude-code-worker]], [[cht:codex-worker]] and [[cht:github-action]]; [[cht:case-context]] for source precedence.
