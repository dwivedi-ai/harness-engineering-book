---
summary: >-
  One small request, to shorten a video's opening title while keeping it editable and keeping
  the original timing and audio, followed through every step of a harness. The request becomes an
  intent record owned by the application, then a candidate edit on a branch, cheap checks, a render
  treated as an external effect, verification of the preview the user will receive,
  reconciliation with a concurrent change, and delivery with evidence. Each step closes a specific
  gap between "the agent said it was done" and "the user got what they asked for".
---

A user is editing an existing video sequence. They write:

> "Shorten the opening title to 'Winter Light', keep it editable, and give me a preview with the original timing and audio."

This chapter follows that one sentence all the way through a harness: to a recorded intent, a candidate edit, a render, verification, a concurrent change, and delivery. Each step exists to close a specific gap between "the agent said it was done" and "the user got what they asked for". Seeing all the steps together shows how the ideas in [[ch:design-method]] through [[ch:observability-and-cost]] fit into one design: the tool contract from [[cht:actions-and-tools]], durable state from [[cht:context-and-memory]], operation identity from [[cht:execution-and-recovery]], end-to-end checks from [[cht:verification]] and authority from [[cht:authority-and-safety]].

The design and the record below are **illustrative** [[ev:design]]. They combine native editability, end-to-end checks and distributed recovery in one place. A real product would adopt only the parts it needs, and the section [[ch:worked-example#when-this-is-worth-it|When this is worth it]] gives a way to decide which.

## The request

The sentence carries four requirements and one implicit permission:

::: table {#tab:request}
**What the user's sentence asks for.** Four requirements the harness must check, and one permission it may infer.

| What the user said | What it means for the harness |
| --- | --- |
| "Winter Light" | Exact text. Close is not good enough. |
| "keep it editable" | The result must remain a native, editable text object, not text flattened into pixels. |
| "original timing" | Timeline ranges must match the current version. |
| "and audio" | The audio track must match the current version. |
| "give me a preview" | Permission to create a candidate and render a **private** preview. Not permission to publish. |
:::

A sensible product can infer permission to create an editable candidate and a private preview, because that is what the user asked to see. External publication, if it is ever requested, needs a separate authorization decision ([[cht:authority-and-safety]]).

## Step 0: Turn the brief into operations and evidence

Before editing anything, the harness resolves what the words refer to.

**Resolve the objects.** Find the title object, its parent sequence, the affected shot interval, the font assets and the audio track. Each of these is something a later step will read, change or compare against.

**Ask only when it matters.** Suppose there are two plausible "opening title" objects, and changing the wrong one would cause rework. Show their thumbnails and ask which one is intended. If the request names an object unambiguously, a routine clarification would only delay the edit. The rule is to ask when a wrong guess is costly and a short answer from the user removes it.

**Separate hard requirements from preferences.** The non-negotiable properties are exact copy, native editability, timing and audio. A preference such as "still feels centered" is different: no test can decide it, but a person can review it against side-by-side renders. Record it as a **judgment**, with the reviewer's identity and scope, not as a pass/fail test. Otherwise one of two things goes wrong: the harness invents a pixel test for "centered" and treats its result as the user's opinion, or the preference is dropped because it has no test.

*Why this step exists:* every later check needs a precise target. "The title" is not checkable. `title-4` at revision `r17` is.

## The intent record

The application, not the model, owns a compact record of what was asked and what counts as proof:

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

Reading it line by line:

::: table {#tab:intent-fields wide}
**The fields of the intent record.** What each field means and the failure it guards against.

| Field | Meaning | Why it is there |
| --- | --- | --- |
| `intent` | A stable ID for this user request | The [[g:operation-key|operation key]] belongs to this intent through retries, so a retry is recognized as the same request ([[cht:execution-and-recovery]]) |
| `actor` | Who asked | Authority is checked against a real user, not the model |
| `allowed_effects` | What the harness may do | Creating a candidate and a private preview. Publishing is absent. |
| `target` | Sequence, base revision, object | A **revision** names the immutable input the operation reads. Later steps compare against `r17`. |
| `requirements` | One entry per hard requirement, each with a check type | These are the acceptance tests. Each says what it compares against. |
| `observations` | Evidence already gathered about the baseline | The object tree and a baseline export of `r17` give later checks something to compare to |
:::

Notice what the record does not contain. There is no requirement for "feels centered", because that is a judgment, not a test. There is no `publish` in `allowed_effects`, because the user did not ask for it. And the record is owned by the application, so the model cannot widen its own permissions by writing a different record.

One rule sits on top of the record: **neither a tool receipt nor the model's completion message authorizes publication.** A receipt says a tool did something. A completion message says the model thinks it is finished. Neither is the user granting a new effect.

## How the tools talk to the harness

The steps below assume a tool interface along the lines described in [[cht:actions-and-tools]]:

- A **read** returns a native ID, revision, [[g:provenance|provenance]], visibility scope, and a handle to the full result.
- A **write** states intent, target, expected version, parameters, permitted scope and expected effect. The executor validates it, then performs a [[g:conditional-update|conditional update]] or enqueues a job.
- Every write returns a [[g:typed-outcome]]: `rejected`, `stale`, `pending`, `applied` or `unknown`. A successful transport response can carry any of those.
- Errors are actionable, for example: "target moved under a new parent, read these two nodes."

The raw response is saved with access controls. Only the relevant fields go into the next model call.

## The six steps from proposal to delivery

[[fig:six-steps]] shows the control flow: two places where the harness loops back, and one place where it stops. [[fig:title-sequence]] then follows the same task message by message, showing which component does what at each step.

::: figure {#fig:six-steps src="worked-example--flow" wide}
**The six steps and their two loops.** A candidate that fails the cheap checks goes back to editing before any render is paid for. If the document's base revision moved while the candidate was being made, the harness reconciles the change and verifies again before delivering. [[ev:design]]
:::

::: figure {#fig:title-sequence src="worked-example--sequence" wide}
**The title edit, message by message.** Each band is one step. The application holds the intent and the operation ID; the model only proposes the edit; the editor and the renderer perform effects and report outcomes. The render's reply is lost to a timeout, and the harness finds the job by its operation ID instead of submitting again. The base moves to r18 before delivery, and the final commit is conditional on the revision. [[ev:design]]
:::

### Step 1: Edit a candidate

**What happens.** The model proposes the new text for `title-4`, and the harness writes it to a **branch** based on `r17`, a separate copy of the document that the user does not see until acceptance. The write carries `r17` as its expected version. The harness records the node that was written, and the read dependencies that affected the decision, including the title's parent layout and its font. These are the candidate's **write set** and **read set** ([[g:read-set]]).

**Why it exists.** The edit happens on a branch so the user's document is untouched until acceptance. If the candidate turns out to be wrong, there is nothing to undo.

Recording *reads* as well as *writes* matters because a change elsewhere can invalidate this edit. A change to the typeface, to the constraints of the group the title sits in, or to the timeline range can require re-evaluation even if the title object's own version never changed. A shorter title in a different font may no longer fit or look centered. A human edit to an unrelated asset, by contrast, can be kept if it **commutes** with this one, that is, if applying the two edits in either order gives the same document. Without a record of the reads, the harness could not tell these two cases apart. It would either redo work for every unrelated change or miss the font change that matters.

### Step 2: Validate structure cheaply

**What happens.** Reopen the persisted candidate. Compare the normalized edit with the requested native change. Inspect timeline ranges. Verify the audio reference and mix settings. Render only once these checks pass. If a check fails, go back to Step 1.

**Why it exists.** Rendering is expensive. Cheap checks catch obvious failures first: a title with the wrong text, a range that shifted, an audio reference that was dropped. Reopening the *persisted* candidate, not the in-memory one, checks what was actually saved. An edit can look right in memory and be saved wrongly, or not at all.

These checks are preliminary. A matching audio reference is useful, but a malformed export can still omit audio. Step 4 catches that. [[cht:verification]] explains when a cheap filter before an expensive check saves money and when it hurts quality.

### Step 3: Treat rendering as an external effect

**What happens.**

1. Persist the operation ID and the input manifest (the exact inputs the render will use) *before* submitting the render.
2. On timeout, use the renderer's lookup or deduplication contract instead of blindly resubmitting.
3. Include the export preset and the font and renderer versions in the job's identity.
4. If the inputs were superseded, archive the old job receipt while the worker chooses a new render.
5. If a remote model cannot be pinned to a version, record the provider response, the generation time and the immutable output bytes.

**Why it exists.** A render request can time out *after* the renderer accepted it. Without a stored operation ID, the harness cannot tell "never started" from "already running", and a retry may create a duplicate job.

This is exactly the window that the recovery experiment ([[ch:execution-and-recovery#the-recovery-experiment]]) reproduces [[ev:demo]]. A real LangGraph workflow submitted a render job to a queue, and the worker process was killed at chosen points. When it was killed after the queue committed the job but before the workflow node returned, a fresh worker resumed from the checkpoint and submitted again. An unkeyed queue ended with two jobs; a queue that deduplicated by intent ended with one ([[repo:experiments/recovery/README.md|recovery experiment]]). A durable checkpoint alone did not prevent the duplicate. The queue's cooperation did. That is why item 1 saves the operation ID before submitting, and item 2 asks the renderer instead of trying again.

Including the preset and the versions in the job identity means a cached render is reused only when its inputs truly match. Without them, a render made with an older font version could be returned for a request that should have used the new one. Item 5 covers a renderer that cannot promise the same output twice: if the output cannot be reproduced, the bytes themselves are the evidence, so they must be kept.

### Step 4: Verify what the user will receive

**What happens.**

- Decode the selected preview.
- Confirm the promised time ranges and audio stream.
- Compare the relevant decoded audio against the baseline, using a comparison appropriate to the codec.
- Render the headline at delivery size. Inspect clipping and overlap over its whole visible interval.
- Test editability in the native document.
- Store every observation against the exact candidate and preview digests.

**Why it exists.** This is the end-to-end check ([[g:end-to-end-argument]]): it examines the artifact the user will actually receive, not an intermediate. Each item closes a gap that an earlier check left open:

- Step 2 confirmed the audio *reference*; decoding the preview confirms the audio is actually *in* the file the user will play.
- A playable preview establishes less than a preview checked at the relevant times. A title can look fine in its first frame and be clipped by a moving element later, which is why the check covers the whole visible interval.
- A comparison "appropriate to the codec" matters because a lossy audio codec does not reproduce its input byte for byte, so the comparison has to allow for that without accepting a missing or shifted track.
- Editability is tested in the native document because pixels cannot show it. [[cht:actions-and-tools]] describes two renders whose 19,200 pixels were identical while only one kept an editable title [[ev:demo]].
- Storing results against digests ties the evidence to one exact artifact, so a later change invalidates it ([[ch:context-and-memory#evidence-has-a-time]]).

### Step 5: Handle concurrent change before delivery

**What happens.** Suppose the document moved to `r18` while the candidate was rendering.

- Compare what changed with the candidate's read and write sets.
- Reapply a permissible independent edit, or recompute the affected observations on the new base.
- Use a conditional final update, so the commit fails if the base moved again.
- If the *user* changed the title meanwhile, preserve both drafts and resolve against the user's current intent.

**Why it exists.** Evidence applies to the revision it was gathered on. The checks in Step 4 were made against a candidate built on `r17`. A preview of the old candidate can be shown, labeled with its revision, but must not silently become the accepted new version.

The read and write sets from Step 1 are what make this comparison possible. If `r18` changed an unrelated asset, the edit commutes: reapply it on `r18` and keep the evidence that the change cannot affect. If `r18` changed the title's font, the read set says the candidate depended on it, so the affected observations must be recomputed and Step 4 run again. If the user changed the title text themselves, neither draft should be thrown away, because only the user knows which one they now want. The conditional final update closes the last gap: a third change arriving during reconciliation makes the commit fail instead of overwriting it.

### Step 6: Report the evidence

**What happens.** Deliver the editable version and its matching preview. State any review criterion that remains subjective or unresolved, such as "still feels centered." If every candidate violates a hard requirement, return an explicit failure with the best diagnostic.

**Why it exists.** The user should know what was verified and what was not. A ranker with a fallback can help find the next thing to try, but the product should still decline to mark a failed candidate ready. "Here is the best we could do, and it clips the title at delivery size" is a useful answer. A candidate marked ready that clips the title is a wrong one.

## When this is worth it

Each step adds code and latency. The complexity is justified only if the application supports these effects and users care about preserving the specified properties. For a disposable one-shot sketch, a render and an explicit preference decision may suffice.

A useful way to decide: for each step, ask which failure it prevents, and whether your users would notice that failure.

::: table {#tab:worth-it}
**Which failure each step prevents.** Keep a step if your users would notice the failure it prevents. [[ev:design]]

| Step | Failure it prevents |
| --- | --- |
| 0. Resolve and record | Editing the wrong object; unverifiable requirements |
| 1. Branch, record reads | Silent invalidation by a change to layout or font |
| 2. Cheap checks | Paying for renders of obviously broken candidates |
| 3. Render as effect | Duplicate jobs or charges after a timeout |
| 4. Verify delivered artifact | Shipping a preview that plays but has missing audio or a clipped title |
| 5. Concurrent change | Overwriting a teammate's edit or delivering a stale candidate |
| 6. Report evidence | Claiming success on unverified or failed work |
:::

Read the table from the user's side. A designer sketching a throwaway storyboard frame will not notice a duplicate render charge or a teammate's edit, because there is no teammate and the render is cheap. An editor delivering a title sequence for a client will notice every row.

## A follow-up: when the user says "continue"

Real sessions are interrupted. The user comes back and types "continue". Which job resumes?

The harness should already have the answer:

1. **Preserve the brief and its outstanding checks** before dispatching the worker, so they survive the interruption.
2. **Give each attempted change a durable identity** and attach its receipt to that job.
3. **Reconcile before replaying.** A stopped worker may have left a valid partial draft, an uncertain operation, or nothing.
4. **Carry the same job across turns** until the user supersedes it, accepts it, or chooses to stop.

If the harness skips the first of these, a resumed session can restore activity and keep editing while the user has to paste the original brief again. The work continues, but the requirements that defined "done" are lost. In this example, the resumed agent might keep the new title text and render a preview without checking the audio, because the requirement to match the audio lived only in the old conversation. [[cht:context-and-memory]] covers how to keep outstanding obligations in durable state, and [[cht:execution-and-recovery]] covers how to reconcile an operation whose outcome is uncertain.

::: takeaways
- Translate a request into named objects, a base revision, hard requirements and an explicit list of [[g:allowed-effect|allowed effects]] before acting, and record preferences as judgments with a reviewer, not as tests.
- Keep the intent record in the application. Receipts and model completion messages do not authorize further effects.
- Edit on a branch and record reads as well as writes, so you can detect when an outside change invalidates the candidate.
- Treat renders and other provider calls as external effects: persist the operation ID first, and reconcile after a timeout instead of resubmitting.
- Verify the artifact the user will receive, bound to its digest and revision. Report unresolved judgments and explicit failures honestly.
- Scale the design to the stakes: a throwaway sketch needs far less than an editable deliverable.
:::

## Check your understanding

::: exercise
The editor has two text objects whose content begins "Opening." Which step handles this, and what does the harness show the user?

---

Step 0, when the harness resolves which object "the opening title" refers to. If both objects are plausible and changing the wrong one would cause rework, the harness shows the user their thumbnails and asks which one is intended. The answer fixes the `target` in the intent record (for example `title-4` at `r17`), which every later check depends on. If the request had named the object unambiguously, the harness should not ask: a routine clarification would only delay the edit.
:::

::: exercise
The render times out. The renderer offers no lookup endpoint and no deduplication key. What should the harness do, and what should it *not* do?

---

It should *not* resubmit blindly. The renderer may have accepted the job before the reply was lost, and without a lookup or a deduplication key, a second submission can create a second job and a second charge. The recovery experiment in [[cht:execution-and-recovery]] showed this with an unkeyed queue: a crash in that window left two jobs.

What it should do is keep the outcome as uncertain. The operation ID and input manifest were saved before submission, so the harness knows exactly what was requested. It can look for independent evidence that the render happened, such as the expected output appearing in the renderer's storage or the account's billing record, or hand the decision to a person to reconcile. Only when the uncertainty is resolved should it submit again, and it should report the situation to the user rather than presenting a preview it cannot account for.
:::

::: exercise
While the preview renders, a teammate changes the font used by the title. Which recorded data tells the harness the candidate needs re-evaluation?

---

The candidate's read set, recorded in Step 1. The title object's own version did not change, so a check on the write set alone would see nothing wrong. But the read set lists the font as a dependency of the edit, so when the document moves to a new revision that changes the font, Step 5 sees that the change touches something the candidate read. The affected observations (for example, the clipping and overlap check at delivery size) must be recomputed on the new base, and Step 4 run again. The evidence already stored against the old preview's digest still describes the old preview, not the new one.
:::

::: exercise
All three candidates clip the title at delivery size. What does Step 6 deliver?

---

An explicit failure, with the best diagnostic, for example which candidate came closest and where and when the clipping occurs. No candidate is marked ready, because each one violates a hard requirement. A ranker can still help choose what to try next, but the product should decline to mark a failed candidate ready. The user learns what was verified, what failed and why, and can decide whether to change the requirement (a shorter title, a smaller size) or ask for another attempt.
:::

::: exercise
The user now asks to publish the preview. Which field in the intent record blocks it, and what would have to change?

---

`allowed_effects`. It lists only `create_candidate` and `render_private_preview`; publishing is absent. The user's new message, a tool receipt or the model saying it is finished cannot add it, because the application owns the record. Publishing needs a separate authorization decision by the application, checked against the actor (the real user) and their rights. If it is granted, the application records the new allowed effect, ideally as part of a new or extended intent, and the harness checks that the preview being published is still the one that was verified, at its digest and revision, before acting.
:::

## Sources

- [[cht:execution-and-recovery]] and [[cht:case-execution]]: operation identity, the ambiguous interval and reconciliation.
- [[cht:case-design]] and [[cht:case-video]]: native editability and render verification.
- [[repo:experiments/recovery/README.md|Experiment: what a synchronous checkpoint can recover]], explained in full in [[cht:execution-and-recovery]].
