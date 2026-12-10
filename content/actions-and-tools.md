---
summary: >-
  A tool interface decides what the model can change and what it gets to see about the result,
  and those two choices often matter as much as the model. This chapter shows how to test whether
  the model can address the object that must change, gives a tool contract with typed outcomes
  (rejected, stale, pending, applied, unknown), shows how error text and observation size change
  what the model does next, and explains why every action path needs one test that goes through
  the real client, provider and dispatcher.
---

A user looks at a slide and asks an agent to "move the caption obscured by the large image." Suppose the agent can see only pixels and can act only with coordinates. It has to find the caption by its appearance, guess where its edges are, drag something, take another screenshot and check whether the right thing moved. Now suppose the design tool gives every shape a stable ID, and the agent can read a list of shapes with their IDs and bounds. The same request becomes one direct edit: move this shape, by ID, to a place the image does not cover.

The model is the same in both cases. What changed is the tool interface, and it changed which problem the model had to solve. A tool interface decides two things: **what the model can change**, and **what it gets to see about the result**. These choices often matter as much as the model itself.

This chapter turns that idea into design rules. [[cht:the-harness-loop]] introduced [[g:addressability]] as one of three questions to ask of any loop. Here we start from that question and look at a live editor that answers it well. We then give a recommended [[g:tool-contract]]: what a read should return, what a write should describe, and which outcomes the executor should report back. The middle of the chapter covers errors and observation size, where the evidence from SWE-agent shows how much the shape of a tool's output changes the model's search. The chapter ends with two costs that are easy to miss: an action path that never reaches the dispatcher, and the tokens, trust boundaries and choice overhead that come with every tool you add. [[cht:context-and-memory]] then asks what should happen to observations after they arrive, and [[cht:execution-and-recovery]] resolves the hardest outcome introduced here, `unknown`.

## Can the model address the thing that must change?

Different interfaces expose different controls. Shell commands, a patch to a program's syntax tree, a native object edit in a design tool and a request to a text-to-video generator each let the model reach different things. The test from [[ch:the-harness-loop#can-the-actor-address-the-thing-that-must-change]] is the place to start: **do two different intended edits collapse into the same action?** If they do, the interface cannot express the difference between them, and no amount of model skill can recover it.

Go back to the caption. With only pixels and coordinates, "move the caption that the image covers" and "move the caption next to it" may both turn into "drag near point (x, y)". The model has to search and guess. With a stable shape ID, the two requests become two different actions, because they name two different shapes. That is the gain.

The ID also brings a new risk. Once edits are expressed as IDs plus coordinates in the document's own space, the harness has to convert between the model's view and the editor's coordinates. A bug in a global transform (an offset or scale applied to every position) makes every coordinate wrong in the same direction. Each edit looks precise in the object graph and lands in the wrong place on the page. A model that only reads back the object list will not notice, because the list agrees with what it wrote. So an ID-based interface still needs a render of the result to catch errors that the graph cannot show [[ev:deduction]].

Two more examples show the limits of each kind of control:

- **A generator without timing control.** If a video generator accepts a subject reference but offers no timing control, every request to move an audio cue earlier collapses into the same request. The precise edit belongs in the timeline editor, which can address the cue directly. Retrying the generator to fix timing may destroy a take the user had already approved ([[cht:case-video]]).
- **A native object graph without the visible result.** A design tool's object graph exposes relationships hidden behind the pixels: which shape is the caption, which group it belongs to. But it can omit the exact font treatment or clipping that a viewer will see. You still need a render to check those.

The design rule that follows: **give each kind of change to the control that can express it, and check the result with an observation that can see it.** The failure it prevents is the model retrying an action that can never produce the intended change, and spending budget, or an approved result, on each retry.

### What crosses the boundary in a live editor

The tldraw agent starter kit is an open template in which an agent works inside tldraw's canvas editor, editing native shapes rather than pixels. It is a useful example to inspect, because every boundary between the model and the editor is visible in its code. [[tab:tldraw-boundaries]] describes the starter kit at its 9 December 2026 snapshot [[ev:source]] ([starter kit at the inspected commit](https://github.com/tldraw/tldraw/tree/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent)). [[cht:case-design]] walks through the whole system.

::: table {#tab:tldraw-boundaries wide}
**What crosses each boundary in the tldraw agent starter kit.** Four boundaries, at the 9 December 2026 snapshot. The last column says why each crossing is designed the way it is. [[ev:source]]

| Boundary | What crosses it | Why it matters |
| --- | --- | --- |
| Editor to model | The agent's region as an image, a compact shape list with IDs and bounds, richer detail for selected shapes, and a coarse map of what lies beyond the region | A screenshot can reveal an overlap. An ID lets an edit address the label hidden beneath it. Peripheral clusters support navigation with limited detail. |
| Model to editor | Actions such as creating or updating a shape. The adapter converts model-relative coordinates to editor coordinates, normalizes IDs and builds native records. | Rounding and filtering simplify what the model proposes. The underlying document keeps native precision, shape types and arrow bindings. |
| Streaming to committed state | An incomplete action produces a provisional editor diff. Before the next update, the client reverses that diff, sanitizes the new action and applies it again. | Progressive display needs a replacement protocol. Treating each fragment as a new command could create several shapes from one streamed proposal. |
| Editor to next turn | Validation errors, action results, a changing viewport, lints, recent user actions, and the ability to schedule another observation | The model can recover from a failed reference or move its view. Follow-up requests have an explicit limit. |
:::

Read the rows as four design decisions, each of which prevents a specific failure.

**The model sees the same scene at several levels of detail.** The image shows what a viewer sees, including overlaps. The shape list gives the IDs that make edits addressable. Selected shapes get more detail because they are the likely targets. The coarse map beyond the region lets the model know something exists elsewhere without paying for its full description. Without the image, the model could not notice that the image covers the caption. Without the IDs, it could not name the caption once it had noticed.

**The adapter keeps native precision on its side.** The model proposes simplified actions in its own coordinates. The adapter translates them into native records. The model never has to reproduce the document's full precision, and the document never loses it. This is also where the global-transform risk from the previous section lives.

**Streaming needs a replacement protocol.** A model's output arrives in fragments. The starter kit shows each partial action as a provisional change, then reverses it and applies the updated version when the next fragment arrives. The failure this prevents is concrete: if each fragment were treated as a new command, one streamed proposal to create a shape could create several shapes.

**The next turn hears what happened.** Validation errors and action results let the model recover from a reference that failed. Recent user actions tell it what changed while it was working. The model can also ask for another observation, but follow-up requests are capped, so a confused agent cannot loop forever.

There is one gap. The screenshot builder exports scene shapes only; it does not capture the surrounding browser UI. A defect introduced by the host interface, rather than by the scene, will not appear in what the model sees. It needs a separate inspector ([[ch:case-design#how-the-tldraw-starter-works]]).

### Pixels can match while the artifact differs

Addressability is also an **acceptance** property: a result can look right and still fail the user, because the thing they need to edit is no longer there to edit.

This study built a small check to show it [[ev:demo]]. It made an SVG with a native text title, and a second SVG containing only a [[g:flattening|flattened]] image of the first one's rendering. At the intended size (240 by 80 pixels), all 19,200 pixels of the two renders were identical. Only one document kept an addressable title node: 1 in the native file, 0 in the flattened one. At double scale, 6,903 of 76,800 pixels differed, a count that depends on fonts and renderer versions ([[repo:experiments/visual/editability.md|editability check]]).

So a screenshot-only acceptance test at the intended size would pass the uneditable version. A pixel difference at another scale tells the files apart but does not prove which one is editable. A cheap structural query (does a native text element with this ID exist?) separates the two at every scale. The check does not show full editability, which would also require opening, editing, saving and reopening the element in a real editor, and it says nothing about how often models flatten documents. [[ch:case-design#experiment-two-identical-previews-one-editable-title]] explains the experiment in full.

The rule: **if the user needs to edit the result, check for the editable structure directly.** Pixels cannot certify it.

::: source-note
The source chapter labels both the editability check and the HAL trace inspection (later in this chapter) "our reproduction". The experiments index classifies the editability check as a [[g:demonstration-by-construction|demonstration by construction]] and the HAL inspection as a re-analysis of released data. This chapter uses those two labels.
:::

## A useful tool contract

A **tool contract** is the agreement between the model-facing tool and the executor that performs it. It says what the model gets when it reads, what it must say when it writes, and what it hears back. The shape below is a design recommendation from the study's playbook [[ev:design]]. [[fig:tool-contract]] shows it whole.

::: figure {#fig:tool-contract src="actions-and-tools--tool-contract" wide}
**The recommended tool contract.** A write names its intent, target, expected version, parameters, permitted scope and expected effect. The executor checks them, then applies a conditional update or queues a job, and answers with one of five typed outcomes. A read gives the model five things it needs to write safely later. [[ev:design]]
:::

### What a read returns

A read returns:

- **a native ID**, the editor's or system's own name for the object;
- **a revision**, which version of the object this read saw;
- **provenance**, where the data came from;
- **a visibility scope**, who is allowed to see it; and
- **an addressable handle for the full result**, so the model can ask for more without receiving everything now.

Each field exists so that a later step can work. The native ID is what lets a later write name its target instead of describing it, as in the caption example. The revision is what lets a later write say which version it was based on; without it, the executor cannot tell that someone else changed the object after the model looked. Provenance lets the model, and anyone auditing the run, tell a fact read from the authoritative source apart from one read from a cache or a summary. [[cht:context-and-memory]] builds its rules for which store wins on this. The visibility scope keeps data from flowing to a place it should not go. The handle keeps the context small: the model gets a summary now and can fetch the full record only if it needs it [[ev:deduction]].

### What a write describes

A write describes:

- **the intent**, what the change is for;
- **the target**, by native ID;
- **the expected version** of the target;
- **the parameters** of the change;
- **the permitted scope**, what the write may touch; and
- **the expected effect**, what should be different afterward.

The expected version is the field that prevents a common silent failure. Suppose the model reads the caption at revision 41, and while it is thinking, the user drags the caption into a group. If the write just says "move the caption to (120, 680)", the executor applies it and undoes the user's work without anyone noticing. If the write says "move the caption, which I saw at revision 41", the executor can refuse because the caption is now at revision 42. The permitted scope lets the executor reject a write that reaches beyond what the task allows. The intent and the expected effect give a later check something to compare against: did the change do what it was for? They also give a retry something to match, which [[cht:execution-and-recovery]] uses to recognize a repeated request as the same operation [[ev:deduction]].

### What the executor does

**The executor** validates these fields, then performs a **conditional update** or enqueues a job. A conditional update is a write that takes effect only if the target is still at the expected version; otherwise nothing changes. Databases call the same idea compare-and-set or optimistic concurrency. A job is the right shape for work that takes a long time, such as a render.

Then the executor returns a [[g:typed-outcome]]:

::: table {#tab:typed-outcomes}
**Five typed outcomes.** What the caller learns from each, and a reasonable next step. [[ev:design]]

| Outcome | What the caller learns | A reasonable next step |
| --- | --- | --- |
| `rejected` | The executor refused the request | Read the reason; fix the request or stop |
| `stale` | The target was not at the expected version | Read the target again, then decide whether the write still makes sense |
| `pending` | The work was accepted but has not finished | Keep the job's handle and check on it later |
| `applied` | The change took effect | Verify the result if the task needs it |
| `unknown` | The executor cannot tell whether the effect happened | Do not repeat blindly; reconcile first |
:::

**A successful transport response can carry any of these outcomes.** An HTTP 200 means the request arrived and a reply came back. It does not mean "applied". The body might say the job is queued (`pending`), or that the version did not match (`stale`). A 200 that arrives after a timeout and a retry might even describe a second copy of the job. A harness that reads "200" as "done" will report success for work that has not happened.

The `unknown` case matters most for recovery. It is the honest answer when a request timed out or a worker died after sending it: the effect may or may not exist. [[cht:execution-and-recovery]] explains how to resolve it without doing the work twice.

::: example An illustrative contract for the caption edit
This is a sketch of what the contract could look like for the opening example. It is not the API of any real system.

A read of the shapes in the agent's region returns, for the caption:

```yaml
id: shape:caption-3
type: text
revision: 41
source: editor document          # provenance
visible_to: [editing-user]       # visibility scope
bounds: {x: 120, y: 610, w: 300, h: 40}
detail: handle:shape/caption-3   # fetch the full record only if needed
```

The model proposes a write:

```yaml
intent: move the caption so the large image no longer covers it
target: shape:caption-3
expected_revision: 41
parameters: {move_to: {x: 120, y: 680}}
scope: [shape:caption-3]
expected_effect: caption bounds no longer overlap shape:image-1
```

If the user grouped the caption in the meantime, the executor answers:

```yaml
outcome: stale
reason: shape:caption-3 is at revision 42; it moved into group:footer
next: read shape:caption-3 and group:footer
```

The model learns that its view is out of date, why, and exactly what to read next.
:::

### Raw output and the model view

Save the raw response from every tool, with access controls. Make only the relevant fields available for the next model call. The part the model sees is its **model view** (a [[g:projection]] of the raw record). Two failures are prevented at once: sensitive data that the task does not need never enters the context, and the context stays small enough for the model to find what matters. The raw record is still there for audit, for debugging and for reconciliation later. [[cht:context-and-memory]] treats the model view in depth, and [[cht:authority-and-safety]] treats what the model may see.

## Errors the model can act on

An error is useful only if it tells the model what to do next. "Edit failed" is not enough. Compare it with: "target moved under a new parent, read these two nodes." The second names the cause and the next observation to make.

The difference shows up in the model's next step. After "edit failed", the cheapest thing to do is to send the same edit again, which fails again, or to guess at a different edit. After "target moved under a new parent, read these two nodes", the cheapest thing to do is the right thing: read the two nodes, then write again against the new structure. A good error message changes which action is cheapest.

SWE-agent shows the pattern in a coding interface [[ev:measured]]. Its file viewer shows line numbers, and its edit command replaces a range of lines by number, so what the model reads lines up with what it writes. When an edit to a Python file is rejected, the model receives three things: the diagnostic, the attempted edit shown in context, and the original view of the file ([SWE-agent paper, §5.1](https://arxiv.org/html/2405.15793v3#S5.SS1)). Each one answers a question the model would otherwise have to spend a step on. The diagnostic says what was wrong. The attempted edit in context shows where the mistake landed. The original view shows the file as it still is, since the edit was not applied. With all three, the model can correct the edit on the same turn.

There is a tradeoff. Rejecting invalid intermediate edits early can block a legitimate change that has to pass through broken states, such as renaming a function across several files: after the first file is edited, the code does not parse or import correctly until the last one is. A useful follow-up experiment would compare an atomic multi-file edit against per-file rejection on incomplete renames [[ev:proposed]].

## Design the interface around the cost of the next observation

How much the model sees per call changes how it searches. SWE-agent's published experiment is the clearest evidence [[ev:measured]]. With GPT-4 Turbo on the same 300 SWE-bench Lite problems:

- a shell-only agent resolved 33 issues (11%, at a reported mean cost of $1.46 per task);
- the full SWE-agent interface resolved 54 (18%, at $1.67).

That comparison changed both the commands and their output at once, so it shows an effect of the whole bundle, not of any single part. The paper's ablations, which change one component of the published configuration at a time, are better guides to individual components. [[fig:swe-agent-ablations]] plots them.

::: figure {#fig:swe-agent-ablations src="actions-and-tools--swe-agent-ablations"}
**Each tested change to SWE-agent's interface lowered the resolve rate.** Each row starts from the published GPT-4 Turbo configuration (18.0% of 300 SWE-bench Lite problems) and changes one component: how search results are presented, how much of a file one view shows, or how much history the model keeps. The last row is the shell-only comparison, which changes the whole interface at once. [[ev:measured]]
:::

The three ablations, with the authors' explanations ([interface ablation table and trajectory analysis](https://arxiv.org/html/2405.15793v3#S5.SS1)):

- **Search presentation.** Summarizing all search results at once resolved 18.0%. Stepping through matches one at a time resolved 12.0%, and removing the specialized search altogether resolved 15.7%. A cursor invites another step even when a different query would be more informative. The authors observed agents exhausting matches one by one.
- **File window.** Showing 100 lines per view resolved 18.0%, 30 lines resolved 14.3%, and the entire file resolved 12.7%. A larger observation may hide the relevant line among many others. A smaller window may need a second read to see the enclosing definition.
- **History.** Keeping only the last five full observations resolved 18.0%; keeping the full history resolved 15.0%. Older shell output competes with the current working set. The result concerns this history policy and this model.

The common thread is that each choice changes the cost of the *next* step, and the model tends to take the cheapest one. A cursor makes "show the next match" cheap, so the agent takes it even when a new query would be better. A 30-line window makes another read likely. A whole-file view makes another read unnecessary but buries the line that matters. A long history makes every later step carry old output [[ev:deduction]].

**A later, shell-centric design.** mini-SWE-agent v2.4.6 uses a small controller and puts policy in configuration [[ev:source]]. For long command output, it returns the first and last 5,000 characters, a count of the characters left out, and advice to read more narrowly ([[cht:case-coding]]). Two consequences follow:

- **Limiting what the model sees does not limit collection cost.** The tool adapter still captures the full output before formatting it.
- **The signal can vanish while the verdict survives.** A failing assertion in the middle of a noisy test log can disappear from the model's view, even though the nonzero exit code survives. The model learns that something failed but not what.

If you truncate, decide which parts of the output must survive, and test that they do [[ev:deduction]].

**How to read these results together.** The two designs are compatible. A model trained on shell use may do its own searching, slicing and patching cheaply. A model that keeps losing its place may benefit from a cursor. The studies use different models, policies and benchmark splits, so neither score identifies the best tool vocabulary for a new model. A fair trial would change only the search presentation, keep the same command budget and the same hidden tests, and trace repeated queries, exhausted budgets and the edits that came after [[ev:proposed]]. The practical advice is to **test window size, search presentation and history policy one at a time**, on your model, rather than adopting another system's settings.

## Make sure actions survive the whole stack

A tool schema can be valid and still never reach the dispatcher. A run on HAL, Princeton's public leaderboard for agents, is a concrete case, and [[cht:design-method]] also uses it. This study inspected its released trace archive [[ev:reanalysis]] ([[repo:experiments/evaluation/README.md|HAL trace inspection]]):

- SWE-Agent with DeepSeek R1 on SWE-bench Verified Mini (a 50-task subset of the SWE-bench Verified coding benchmark), run on 21 April 2025 through the Together AI provider route, was labeled 0% on 50 submitted tasks.
- All 147 provider requests in the archive (three for each of 49 tasks) offered bash, a string-replacement editor and a submit action.
- No response contained a structured tool call. Of the requests, 98 ended with the adapter's correction for a missing tool call. Of the responses, 77 ended with finish reason `stop` and 70 with `length`, meaning they hit the length limit.
- The grading record shows 49 empty patches, one error (a task with no provider record in the archive) and no task graded to completion.

The failure is in the **action protocol**, the agreement between model, provider and harness about what a tool call looks like. It is not a failure of repository-repair reasoning: no repair was ever attempted, because no action ever reached the repository. The records do not show whether the model's weights, the provider's serving, serialization, the prompt format or the length limits caused it. [[ch:evaluating-harnesses#the-row-that-reversed-the-ordering]] explains the full inspection.

::: figure {#fig:stack-fixture src="actions-and-tools--stack-fixture" wide}
**A valid schema is not a working action path.** An action passes through six layers before it changes anything. In the HAL run, no structured tool call ever reached the adapter. The cause lies somewhere upstream of it, in the client, the provider or the model, which a schema check or a replayed tool call never exercises. Only a request that goes through every layer, followed by a check that the effect happened, tests the whole path. [[ev:reanalysis]]
:::

The design lesson: **add a fixture that sends a real request through the real client, provider path and dispatcher, and checks that an effect happens** [[ev:design]]. Call it a through-stack fixture. It is deliberately small: one disposable task, one expected tool call, one observable effect such as a changed file. Its value comes from what it does not skip. A schema check validates the tool definitions. A replayed tool call checks that the dispatcher runs a well-formed call. Neither sends a real request through the client and the provider to the model, and the HAL run broke somewhere along that path [[ev:deduction]]. Run the fixture whenever any layer changes: a new model, a new provider route, a new client version, a new tool.

## Tool menus have costs beyond behavior

Each tool you add changes more than what the model can do.

- **Tokens and caching.** Tool declarations are sent with every request, usually at the start of the prompt, where providers can cache the processed prefix and reuse it. OpenAI describes cache misses caused by tool declarations arriving in a nondeterministic order [[ev:builder]] ([builder's account](https://openai.com/index/unrolling-the-codex-agent-loop/)). The pinned Codex source sorts its [[g:mcp|MCP]] tools (tools offered by outside servers through the Model Context Protocol) and tests their order [[ev:source]]. So adding ten tools might change reachable behavior, token overhead and cache hit rate at the same time [[ev:deduction]]. If you measure the effect of new tools, record all three ([[cht:observability-and-cost]], [[ch:case-coding#codex-tool-order-and-prompt-caching]]).
- **Trust domains.** A single tool menu can span tools whose permissions are enforced in different places. A tool that the host runs itself and a tool served by an outside MCP server may look identical to the model, but different software decides what each may do. Each adapter needs its own account of identity, [[g:allowed-effect|allowed effects]] and auditability ([[cht:authority-and-safety]]).
- **Search overhead.** Many specialized commands add overhead for the model choosing among them ([[cht:design-method]]).

## A checklist for a new tool

[[tab:tool-checklist]] gathers the chapter's rules into questions to ask of any tool before a model uses it. Each row names the failure it prevents.

::: table {#tab:tool-checklist wide}
**Questions to ask of a new tool.** The rules of this chapter as a checklist, with the failure each one prevents and the example it comes from. [[ev:design]]

| Question | Failure it prevents | Example from this chapter |
| --- | --- | --- |
| Do two different intended edits become two different actions? | The model retries an action that can never produce the change | Moving an audio cue through a generator with no timing control |
| Does a read return a native ID and a revision? | Edits by description land on the wrong object; writes overwrite changes made since the read | Moving the caption by ID; the caption regrouped by the user |
| Does a write carry its expected version, scope and expected effect? | Lost updates, writes outside the task, no way to check the result | The stale caption write |
| Does the executor return a typed outcome, not just transport status? | Treating HTTP 200 as "applied"; repeating work whose outcome is unknown | A queued render reported as done |
| Does an error name the cause and the next observation? | The model repeats the failed action or guesses | "Target moved under a new parent, read these two nodes" |
| Is the raw output stored, and only the relevant part shown? | Sensitive data in the context; a context too large to search | The model view |
| Does the observation keep the signal that matters? | A failure the model cannot see | The assertion lost from the middle of a truncated log |
| Does acceptance check the structure the user needs, not just pixels? | An uneditable result passes review | The flattened title |
| Has one real request gone through the whole stack? | An action path that never reaches the dispatcher | The HAL DeepSeek R1 run |
:::

::: takeaways
- Check whether the interface can express the edit you need. If two different intents map to one action, the model cannot tell them apart, and retrying will not help.
- A read should return a native ID, a revision, provenance, a visibility scope and a handle to the full result; a write should name its intent, target, expected version, parameters, permitted scope and expected effect.
- Return typed outcomes (`rejected`, `stale`, `pending`, `applied`, `unknown`). Transport success is not business success, and `unknown` must be reconciled, not retried blindly.
- Write errors that name the cause and the next observation to make, so the right next step is also the cheapest one.
- Observation size changes search behavior. Test window size, search presentation and history policy one at a time, on your model.
- Test actions end to end through the real client and provider. A valid schema does not prove that actions arrive.
- Every tool you add also changes token cost, cache behavior, trust boundaries and the model's choice overhead.
:::

## Check your understanding

::: exercise
A write tool returns HTTP 200 after a timeout and retry. Which typed outcomes are still possible?

---

All five. The 200 says only that the second request arrived and a reply came back. The body might report `rejected` (the executor refused the retry), `stale` (the first attempt already changed the target, so the retry's expected version no longer matches), `pending` (a job was queued but has not finished), or `applied`. It might also leave the result `unknown`, and there is a further question the 200 cannot answer by itself: whether the first, timed-out request also took effect, so that the work now exists twice. Only the body, read against an operation identity that both attempts share, can say which case you are in. [[cht:execution-and-recovery]] covers how to settle it.
:::

::: exercise
Why might showing the entire file reduce success compared with a 100-line window?

---

A larger observation can hide the relevant line among many irrelevant ones, and it makes every later step carry more text. In SWE-agent's ablations with GPT-4 Turbo, showing the entire file resolved 12.7% of SWE-bench Lite problems against 18.0% for the 100-line window. A smaller window has the opposite cost: at 30 lines (14.3%), the model may need a second read to see the enclosing definition. The best size depends on the model, so the result is a reason to test window size on your own model rather than a universal setting.
:::

::: exercise
Two pixel-identical title renders differ in one important way. What is it, and which observation would catch it?

---

One document keeps the title as a native, addressable text node; the other contains only a flattened image of the same text, so the user cannot edit it. At the intended size, all 19,200 pixels matched, so a screenshot comparison passes both. A structural query on the document, asking whether a native text element with the title's ID exists, catches the difference at every scale. A full check would also open, edit, save and reopen the element in the real editor.
:::

::: exercise
What would a through-stack fixture have revealed in the HAL R1 run before any benchmark was scored?

---

That no action ever arrived. One disposable task sent through the real client and the Together AI provider route would have come back with text but no structured tool call, so the dispatcher would never have run a command and no file would have changed. The fixture's final check, that an effect happened, would have failed immediately. That would have exposed the action-protocol problem on one task, instead of recording 49 empty patches and a 0% score that looks like a failure of repository-repair reasoning. The fixture would not by itself have explained *why* the calls were missing; the possible causes (weights, serving, serialization, prompt format, length limits) would still need separating.
:::

::: exercise
A design agent can update a shape's text with `update_text(shape_id, text)`. The tool returns `{"ok": true}` on success and `{"ok": false}` on any failure. List what you would change, using this chapter's contract.

---

On the write side, add the expected revision of the shape, so the executor can refuse a stale write instead of overwriting a user's edit, and add the intent and the expected effect, so a later check can compare the result to its purpose. If the tool could affect more than one shape, add the permitted scope.

On the result side, replace the boolean with a typed outcome: `rejected`, `stale`, `pending`, `applied` or `unknown`. `{"ok": false}` cannot tell the model whether to read again (`stale`), fix its request (`rejected`) or wait (`pending`), and `{"ok": true}` does not say the text actually changed. For failures, add a reason that names the cause and the next observation, such as "shape moved into group G at revision 42; read the shape and G". Finally, make sure reads return the shape's native ID and revision, so the model has what it needs to fill in those fields.
:::

## Sources

- [tldraw agent starter kit at the inspected commit](https://github.com/tldraw/tldraw/tree/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent), 9 December 2026 snapshot: the four boundaries.
- [tldraw builders' account, 22 September 2026](https://tldraw.dev/blog/harnessing-the-agents).
- [SWE-agent paper](https://arxiv.org/html/2405.15793v3) (Yang et al., 2024), Tables 2–3 and §5.1: the shell-only comparison, the interface ablations and the edit linter.
- [mini-SWE-agent benchmark configuration](https://github.com/SWE-agent/mini-SWE-agent/blob/a83fcae82d2a08f0ee0c688f9d137b3566c097f8/src/minisweagent/config/benchmarks/swebench.yaml#L75-L161): output formatting and truncation.
- [mini-SWE-agent execution and capture](https://github.com/SWE-agent/mini-SWE-agent/blob/a83fcae82d2a08f0ee0c688f9d137b3566c097f8/src/minisweagent/environments/docker.py#L101-L138): full output captured before formatting.
- [Codex tool sorting in the client](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/tools/spec.rs#L1367-L1387), and OpenAI's [account of the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/): tool order and prompt caching.
- [[repo:experiments/visual/editability.md|Experiment: two identical previews, one editable title]], explained in full in [[cht:case-design]].
- [[repo:experiments/evaluation/README.md|Experiment: HAL leaderboard re-analysis and trace inspection]], explained in full in [[cht:evaluating-harnesses]].
