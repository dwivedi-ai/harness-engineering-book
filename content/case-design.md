---
summary: >-
  A design agent needs three kinds of evidence: a render to see the symptom, native object IDs to
  name what must change, and the user to say what matters. Using tldraw's agent starter, the VFLM
  layout model and the Design2Code and Sketch2Code benchmarks, this chapter shows where each kind of
  evidence comes from and where it runs out. Two experiments make the limits concrete: rejecting an
  agent's label change in tldraw restored the whole shape record, undoing a user's later move, and a
  native title and a flattened copy matched on all 19,200 pixels while only one stayed editable.
---

Suppose a user asks a design agent to "make the signup panel easier to find." Before the agent can do anything useful, it has to see that the panel is hard to find, work out which object in the document is the panel, and decide what "easier to find" means for this user. None of those three steps is the same kind of work, and none of them is solved by a better model alone.

A design agent has to do two things that a coding agent mostly does not. It has to look at a rendered picture, because many design defects (an overlap, weak contrast, a panel pushed out of view) only show up in pixels. And it has to change one specific object inside a structured document, because people will keep editing the design after the agent is done, and a design that only looks right is not enough for them.

This chapter follows three systems that divide that work differently. **tldraw's agent starter kit** puts an agent directly inside a live canvas editor. **VFLM** is a model trained to lay out text on an image and to look at renders of its own drafts. **Design2Code** and **Sketch2Code** are benchmarks in which letting a model critique and revise its own output helped less than expected. Two experiments from this study test the boundaries: the first asks what gets undone when a user rejects an agent's edit in tldraw, and the second asks whether a pixel comparison can tell an editable document from a flattened one. The chapter ends with an edit contract you can test.

Earlier chapters supply the ideas used here. [[cht:actions-and-tools]] introduced [[g:addressability]]: whether the actor can name and change exactly the thing that must change. [[cht:verification]] separated the checks that pick a candidate from the evidence needed to deliver it. [[cht:execution-and-recovery]] treated stopping as a recovery event. This chapter shows all three in a domain where "it looks right" and "it is right" come apart easily. [[cht:case-opendesign]], which follows, looks at a design product built on a different foundation: a coding agent that writes files.

## The question

Go back to the signup panel. "Easier to find" could mean raising its contrast, moving it above the fold (the part of the page visible without scrolling), or changing its place in the visual hierarchy relative to the other elements. To act on the request, the agent needs three kinds of evidence, and they come from three different places.

::: table {#tab:design-three-evidence}
**Three kinds of evidence behind one design request.** Pixels and the design tree come from software the harness controls. Intent comes only from the user.

| Need | Where the evidence comes from |
| --- | --- |
| See the symptom | A screenshot or render shows that the panel is hard to find. |
| Name the object to change | A design tree (the document's structured objects, each with an ID) says which shape is the panel. |
| Know what the user values | Neither source says whether to preserve the composition or maximize prominence. Only the user can. |
:::

The first two kinds of evidence are complementary. A render shows a problem but cannot name the object that causes it: two overlapping shapes are just colored pixels. A design tree names every object but does not show what the viewer sees, such as how fonts are drawn or what is clipped. The third kind cannot be computed at all. Looking harder at the picture will not tell the agent whether this user cares more about the existing layout or about the panel.

So the question for this chapter is: **how should a design harness combine pixels, structured objects and user intent, so that the agent changes the right thing and can show that it did?**

## Background

### Four terms

The rest of the chapter uses four terms.

A **native editable scene** is the editor's own document format. Every shape is a record with an ID, a type, a position and properties such as its text or color. An agent that edits this scene leaves the design editable for the next person, who can select the shape and change it as usual.

**Flattening** means replacing editable objects with a picture of them. A flattened poster can look identical to the original and still be impossible to edit, because its title is no longer text, only pixels inside an image.

An **adapter** is code that sits between the model and the editor. It translates the actions the model proposes into native editor operations.

A **provisional diff** is a temporary change shown on screen while a model's action is still streaming in. It may later be reversed or replaced. Streaming matters because a model produces its output a few tokens at a time. A product that wants the user to watch a shape appear while the model is still writing has to apply half-finished actions and then correct them as more arrives.

### The systems

**The tldraw agent starter kit.** tldraw is a canvas editor that runs in the browser, of the kind used for whiteboards and diagrams. Its document is a store of shape records. The agent starter kit is an open template from the tldraw team in which an agent works directly inside that editor: it looks at the canvas, proposes actions such as creating or updating shapes, and the editor applies them. This chapter examines the starter at its December 9, 2026 snapshot ([starter kit at the inspected commit](https://github.com/tldraw/tldraw/tree/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent)). We chose it because its source exposes three things: how partially executed actions are handled, how errors are reported, and how the model's view of the scene is converted to and from the editor's native scene. A separate builder account from the team ([Max Drake, September 22, 2026](https://tldraw.dev/blog/harnessing-the-agents)) describes the team's offline product, which takes a different approach; it appears later in the chapter.

**VFLM.** VFLM is a research model trained to place text on a background image. It receives the image and the text that must appear, and it emits an SVG (an XML format for vector graphics, in which text stays text). While it works, it can ask for a render of its own draft and look at the result before continuing.

**Design2Code and Sketch2Code.** These are benchmarks that ask models to turn a screenshot (Design2Code) or a hand-drawn sketch (Sketch2Code) into a web page. Both also test what happens when a model gets extra feedback: Design2Code lets a model revise its own page after seeing it rendered, and Sketch2Code lets it ask a simulated user questions.

## How the tldraw starter works

### Four boundaries

The starter kit's harness is easiest to understand as four boundaries that information crosses during one turn. Follow a single request through them. The harness first builds what the model will see from the editor's scene. The model replies with a stream of actions. The adapter turns those actions into changes to the editor's records, first provisionally and then for good. Finally, whatever happened (errors, results, the user's own edits) becomes input to the next turn.

::: figure {#fig:tldraw-loop src="case-design--tldraw-loop"}
**The tldraw starter's loop, as four boundaries.** (1) The harness sends the model an image of its region, a shape list with IDs and a coarse map of what lies beyond. (2) The model streams actions. (3) The adapter applies them as a provisional diff, then as native records. (4) Errors, results, lints and user actions feed the next turn.
:::

::: table {#tab:design-tldraw-boundaries wide}
**What crosses each boundary in the tldraw starter, and why it matters.** Read each row as one hand-off in the loop of [[fig:tldraw-loop]]. [[ev:source]]

| Boundary | What crosses it | Why it matters |
| --- | --- | --- |
| 1. Editor to model | The agent's region as an image. A compact shape list with IDs and bounds. Richer detail for selected shapes. A coarse map of what lies beyond the region. | A screenshot can reveal an overlap. An ID lets an edit address the label hidden beneath it. Peripheral clusters support navigation with limited detail. |
| 2. Model to editor | Actions such as creating or updating a shape. The adapter converts model-relative coordinates to editor coordinates, normalizes IDs and builds native records. | Rounding and filtering simplify what the model has to propose. The document keeps native precision, shape types and arrow bindings. |
| 3. Streaming to committed state | An incomplete action produces a provisional editor diff. Before the next update, the client reverses that diff, sanitizes the new action and applies it again. | Progressive display needs a replacement protocol. If each streamed fragment were treated as a new command, one proposal could create several shapes. |
| 4. Editor to next turn | Validation errors, action results, a changing viewport, lints, recent user actions, and the option to schedule another observation. | The model can recover from a bad reference or move its view. Follow-up requests have an explicit limit. |
:::

Each boundary is worth taking slowly.

**Editor to model.** The model never reads the editor's store directly. The harness builds a [[g:projection]] for it, made of four parts. The first is an image of the agent's region, the part of the canvas the agent is working on. The second is a compact list of the shapes in that region, each with its ID and bounding box. The third is richer detail for any shapes the user has selected. The fourth is a coarse map of what lies outside the region, grouped into clusters. Each part does a job the others cannot. The image can reveal that a label is hidden under another shape, which a list of coordinates does not make obvious. The ID lets the agent's edit address that hidden label precisely, which the image cannot do because pixels have no names. The coarse map tells the agent that there is more content off to the side, so it can move its view there, without paying for full detail on everything.

**Model to editor.** The model proposes actions such as "create a rectangle here" or "update this shape's text." The adapter converts the model's coordinates, which are relative to its region, into editor coordinates. It normalizes IDs and builds complete native records. This split lets the model work with rounded numbers and a filtered set of options, which makes its proposals simpler to write, while the document keeps full native precision, the real shape types and arrow bindings (an arrow attached to two shapes stays attached when they move).

**Streaming to committed state.** Actions arrive in pieces. When an action is still incomplete, the client applies it as a provisional diff so the user can see it forming. When the next piece arrives, the client first reverses the provisional diff, then sanitizes the new, longer version of the action and applies it again. This is a replacement protocol. Without it, consider a single proposal to create one rectangle that arrives in three fragments: if each fragment were treated as a new command, the canvas could end up with three rectangles.

**Editor to next turn.** After the actions run, the harness collects what the model needs to continue: validation errors (for example, a reference to a shape ID that does not exist), the results of actions, the changed viewport, lints (automatic warnings about the scene), recent actions by the user, and an option for the agent to schedule another look at the canvas. This lets the model recover from a bad reference or move its view. Follow-up requests have an explicit limit ([follow-up policy](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/agent/TldrawAgent.ts#L324-L402)), so the agent cannot keep scheduling new observations forever.

All of this is visible in the source: the [screenshot builder](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/parts/ScreenshotPartUtil.ts#L10-L42), the [peripheral context builder](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/parts/PeripheralShapesPartUtil.ts#L12-L45), and the [create action](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/actions/CreateActionUtil.ts#L23-L103), which handles coordinate conversion, bindings and provisional shapes. The [shape types and input context](https://tldraw.dev/starter-kits/agent) are documented separately [[ev:docs]].

### What the screenshot does not show

One detail of the screenshot builder matters for verification [[ev:source]]. It exports only selected scene shapes inside the requested bounds, as a JPEG. If no shapes qualify, it returns an empty screenshot. It does not capture the browser interface around the canvas.

So the agent's picture is a picture of the document, not of the product the user is looking at. If the host page introduces a defect, for example a panel of the surrounding application drawn over part of the canvas, the agent's screenshot will not show it. Defects introduced by the host page need a separate inspector that looks at the real page.

## How VFLM works

VFLM does a narrower job than the tldraw agent. It receives a background image and the text that must appear on it, and it emits an SVG that places the text. At the June 9, 2026 source revision, the inference driver (the program that runs the model and handles its requests) works like this ([inference driver](https://github.com/FolSpark/VFLM/blob/79cd0e5877fb2180d7064ec5e57b6b13177f0acc/infer_mymodel_format_v3.py#L148-L275), [rendering code](https://github.com/FolSpark/VFLM/blob/79cd0e5877fb2180d7064ec5e57b6b13177f0acc/svg_preprocess/utils.py#L139-L204)) [[ev:source]]:

1. The driver sends the image, its dimensions and the text strings to a chat endpoint that serves the model.
2. When the model issues an intermediate render request, the request contains a complete candidate SVG. The driver saves it.
3. The driver composites the supplied background into the SVG by substituting its image reference, then renders the result with Chromium.
4. The rendered image and the model's previous action go back into the conversation, and the model continues.
5. When the model gives a final answer, the driver extracts the SVG from it and renders that separately.

::: figure {#fig:vflm-loop src="case-design--vflm-loop"}
**VFLM's draft, render, look, revise loop.** Intermediate drafts are rendered and shown to the model. The final answer is extracted and rendered on a separate path. It can differ from the last draft the model looked at, and the driver does not require a judgment on that exact render.
:::

The weak point is between steps 4 and 5. The final SVG can differ from the last candidate the model inspected. The last saved render shows what the model *wrote* at that point, not what it delivered. The driver does not require the model to make a quality judgment on the exact render of the final answer. So a harness that says "the model looked at its work" is only right about the intermediate drafts. [[cht:the-harness-loop]] uses this case as its example of a failure at the last boundary: everything can look fine for the inspected candidate, and the delivered artifact is a different one.

The driver also has conveniences for running large batches ([batch behavior and failure paths](https://github.com/FolSpark/VFLM/blob/79cd0e5877fb2180d7064ec5e57b6b13177f0acc/infer_mymodel_format_v3.py#L148-L292)) [[ev:source]]. It writes every intermediate SVG, PNG and turn response to disk. It skips an input if a PNG with that input's answer filename already exists. And it bounds the number of model calls: a fifth intermediate tool action raises an error, and the exception path returns no successful result for that input.

The skip rule is convenient for batches but weak as evidence. A file's name cannot show which background image, which model or which font installation produced it. If you change the font set and rerun the batch, the old files stay and look current. A revisioned editor, one that keeps a history of document versions, would need more than that: it would need to bind those dependencies to each render, and keep the author's own edits when an output is regenerated.

## Evidence from the tldraw starter: stopping and authority

### Four ways a turn can end

The starter kit handles the end of a turn in more than one way [[ev:source]]:

- During a stream, if a domain action fails (for example, it refers to a shape that does not exist), the failure is recorded as an error that the model can read on its next turn ([action results](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/agent/managers/AgentActionManager.ts#L95-L155)).
- If a completed action has invalid input, the starter records a result with an empty diff: the action is in the history, but it changed nothing.
- When a stream ends normally, the client reverses any provisional diff that is still outstanding, so a half-written action does not stay on the canvas.
- Explicit cancellation by the user takes a different path ([editor transaction and cleanup](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/agent/TldrawAgent.ts#L646-L727), [diff handling](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/agent/TldrawAgent.ts#L629-L727)).

The last two bullets look like the same event to a user: the agent stops. In our browser run they left different things behind. Cancelling after a partial create left an **unlocked shape** on the canvas and a pending, incomplete item in the chat history [[ev:ours]]. The experiment in the next section explains how.

### Locks and atomicity

Two further points come from reading the source [[ev:source]].

First, the code provides no evidence of atomicity across two collaborators, an external service call and the editor store. Atomicity here means that a group of changes either all happen or none do. If an agent's turn calls an outside service and writes to the shared document while another person is editing it, the study found nothing in the starter that makes those effects succeed or fail together.

Second, the editor transaction the agent runs in uses `ignoreShapeLock: true`. tldraw lets a user lock a shape so that it cannot be moved or changed by accident. The agent's changes skip that lock. So a lock on screen is not evidence of authorization. A product that lets humans reserve layers, saying "the agent must not touch these," has to enforce that rule at the [[g:operation-boundary]], the point where each mutation is applied, not rely on the visible lock. [[cht:authority-and-safety]] develops this principle in general.

### Which layer should own the loop?

The tldraw builders describe moving their offline product toward a local coding agent. That agent requests canvas context when it needs it and operates the editor by writing code, instead of choosing from a fixed menu of actions ([builder account](https://tldraw.dev/blog/harnessing-the-agents)) [[ev:builder]].

::: table {#tab:tldraw-who-owns-loop}
**Two ways to let an agent operate a canvas editor.** The starter kit's discrete actions against an existing coding harness that drives the editor through code. [[ev:builder]]

| Approach | Strength | Cost |
| --- | --- | --- |
| Discrete actions (the starter kit) | The available operations are legible. | Special cases need extra adapter work. |
| An existing coding harness driving the editor | A larger tool surface. Repeated geometric operations fit in one program. | A larger execution and permissions boundary. |
:::

The trade-off is a familiar one. With discrete actions, anyone can read the list of things the agent can do, and the adapter checks each one. But every new kind of edit needs new adapter code. With a coding agent, one short program can, for example, align forty shapes in a loop, but that program runs with whatever access the execution environment gives it, which is a much larger surface to secure. This is an architectural account from the team. A matched comparison of the two approaches on accuracy, latency and cost remains open. [[cht:existing-agents]] discusses the general choice of building on an existing coding agent.

## Experiment: who owns a shape after an agent edits it

The starter kit has a review feature. After the agent acts, the chat shows its actions with **Accept** and **Reject** buttons, so a user can keep or undo what the agent did. This is a common design for any product in which people review agent edits in a live, shared document. This experiment asks what such a review actually undoes [[ev:ours]].

### The question

An agent edits a document that a human is also editing. The human can accept or reject the agent's change. When the human rejects it, what exactly gets undone? Only the property the agent changed, or everything about that object, including edits the human made afterwards?

The short answer, in tldraw's agent starter: rejecting a label change restored the old label **and moved the card back to where it had been**, even though the user had moved it after the agent finished. Moving a *different* card survived the same review. The agent meant to edit one property. The review handler restored an entire shape record.

### Setup

**Software.** We ran the original starter client from December 9, 2026 against the December 2 release of the tldraw 5.7.0 SDK, in Chrome ([starter source](https://github.com/tldraw/tldraw/tree/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent), [SDK release source](https://github.com/tldraw/tldraw/tree/0cb9ccd1bb3b4a17d45e41278813254b02d01f18/packages/store)). The recorded run used Chrome 158.0.8127.107 and Node v22.23.1. The results apply to this version pairing and to this client's review feature. tldraw's ordinary interactive undo and its multiplayer synchronization protocol are separate mechanisms, and we did not test them.

**What the probe does.** The probe (`probe.mjs`) runs the starter's real client code in a real browser, with the model replaced by a script. It bundles the upstream starter at the inspected commit, serves it from a local HTTP server, opens it in headless Chrome and asserts every final outcome. Where the starter would build a prompt for a model, the probe substitutes an empty prepared prompt. Where a model provider would stream back actions, a local endpoint replies with a fixed sequence of server-sent events, the streaming format the starter's client already reads. Everything downstream of the stream is loaded from the starter's source or the pinned SDK: the native editor, the stream reader, the action utilities, the mode lifecycle (how the client enters and leaves the working mode it uses while the agent acts), the review components and the store. The probe bypasses model generation, the provider's schema validation and remote asset loading. No model, collaboration server or credentials are needed.

**Schedules.** Each run, called a schedule, starts in a fresh browser context and follows the same five steps:

1. Two cards are created. The target card is labeled **Draft** and sits at x = 10. A second card sits at x = 20.
2. The local endpoint streams deterministic events into the starter. Unless noted, the first event is a complete, real agent label action that changes the target card's label to **Approved**.
3. The simulated user changes a shape through the native editor API. Where a schedule says "remote", the change goes through the SDK's remote-change ingress on the same client. In a multiplayer document, changes made by other people arrive from the network and enter the local store through this separate entry point, so using it simulates an edit made by someone else that has already been delivered.
4. The review step clicks the actual rendered **Accept** or **Reject** button.
5. The probe reads the shape records and the chat status independently.

**Reproducing it.** The README gives a short shell script: a sparse checkout of the starter at the pinned commit, `npm ci` with the committed lock file, then `node probe.mjs` with the checkout's path as its argument and the Chrome binary named in the `CHROME_BIN` environment variable. It needs Git, Node 22, npm and Chrome. The package lock pins the browser driver and the SDK's dependency tree, and the host supplies the browser executable, so the output records the installed Chrome and Node versions. Because the probe asserts the expected final state of every schedule, a change in behavior makes the run fail rather than print a different number. A second run with a fresh dependency install produced byte-identical observed states.

### Rejecting a label after concurrent edits

[[tab:tldraw-review-schedules]] lists what each schedule left behind. Every value in it was checked against the committed `observed.json`.

::: table {#tab:tldraw-review-schedules wide}
**What Accept and Reject did after concurrent edits.** In every schedule except the last, the agent first changed the target card's label from Draft to Approved, at x = 10. "Other card" is the second card, which starts at x = 20. [[ev:ours]]

| What happened after the agent acted | Target card afterwards | Other card | Chat status |
| --- | --- | --- | --- |
| User moves the *other* card to x = 90, then Reject | Draft, x = 10 | x = 90 (move kept) | rejected |
| User moves the *target* card to x = 90, then Reject | Draft, x = 10 (move lost) | x = 20 | rejected |
| The same move arrives through remote-change ingress, then Reject | Draft, x = 10 (move lost) | x = 20 | rejected |
| Target deleted through remote ingress, then Reject | Reappears as Draft, x = 10 | x = 20 | rejected |
| User renames target to Human, then Reject | Draft, x = 10 | x = 20 | rejected |
| User renames target to Human, then Accept | Human, x = 10 | x = 20 | accepted |
| Reject, then user moves target to x = 90, then Accept again | Approved, x = 10 | x = 20 | accepted |
| Agent streams two labels, Draft to First to Final; one Reject for the group | First, x = 10 | x = 20 | rejected, rejected |
:::

Take the rows a few at a time.

The first two rows are the core result. Moving the *other* card and then rejecting the label left the other card where the user put it, at x = 90. Moving the *target* card and then rejecting the label sent the target back to x = 10. The user's move was lost, even though the agent never touched the card's position. The third row shows that it makes no difference whether the move was made locally or arrived as a remote change.

The fourth row is worse. Someone deleted the card, the deletion reached this client, and then this user rejected the agent's label. The deleted card came back, labeled Draft, at its old position. Rejecting a label change recreated an object that another person had removed.

The fifth and sixth rows show the two review buttons when the user has already changed the same property. After the user renamed the card to Human, Reject set it to Draft, overwriting the user's rename. Accept left it as Human and recorded "accepted" in the history. So Accept records a decision without checking the current state: the history now says the user accepted the agent's label Approved, while the card shows a different label.

The seventh row shows that accepting again after a rejection is not the same as accepting the first time. A first Accept leaves the record alone, because the agent's change is already in the document; that is why the renamed card stayed Human. After a Reject and a user move to x = 90, Accept wrote the agent's complete "after" record back: the card became Approved, at x = 10, and the move was lost again. Reacceptance has different write effects from initial acceptance.

The last row needs no concurrent edit at all, and it gets its own explanation below.

::: figure {#fig:tldraw-reject-record src="case-design--reject-record" wide}
**What Reject restores.** The agent changed one property, the label. The starter captured the whole record before and after. When the user later moved the card and then rejected the label, the starter wrote the whole "before" record back, so the card returned to x = 10. A label-only compensation (top right, our candidate policy) restores the label and keeps the move. Values are read from the experiment's `observed.json`.
:::

### Why rejection restores the whole record

The cause is in how the starter captures and reverses an edit. It takes four steps:

1. The label action calls the editor with a narrow property update: change this shape's text ([label action](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/actions/LabelActionUtil.ts)).
2. The action manager captures the store's resulting diff. That diff holds complete before and after *record* pairs: the entire card as it was, and the entire card as it became ([action capture](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/agent/managers/AgentActionManager.ts#L95-L150)).
3. Rejection swaps each pair, so "before" becomes the destination, and the store's default apply path writes the destination record ([SDK record reversal](https://github.com/tldraw/tldraw/blob/0cb9ccd1bb3b4a17d45e41278813254b02d01f18/packages/store/src/lib/RecordsDiff.ts#L80-L91), [SDK diff application](https://github.com/tldraw/tldraw/blob/0cb9ccd1bb3b4a17d45e41278813254b02d01f18/packages/store/src/lib/Store.ts#L1121-L1168)).
4. The agent's "after" record, which becomes the "before" side of the swapped pair, supplies history, but it is not checked as a precondition on this path. Nothing asks whether the card still looks like the agent left it before writing the old record over it.

Put together: the agent changed one field, the starter remembered the whole record, and rejection wrote the whole record back. Any change anyone made to that record after the agent, whether a move, a rename or a deletion, was overwritten. The [[g:write-set]] of the agent's action was one property. The write set of its inverse was the entire shape.

### Rejecting two edits as one group

The last row of [[tab:tldraw-review-schedules]] fails without any concurrent edit. The agent streamed two completed label actions, Draft to First and then First to Final. The chat shows them as one group with a single Reject button. After one click, the card read **First**, not Draft. Both chat actions said "rejected."

::: figure {#fig:tldraw-group-reject src="case-design--group-reject"}
**Why rejecting a group left the intermediate label.** The two actions were reversed in their original order. Reversing the first writes Draft, then reversing the second writes First, and the last write wins. Reversing in the opposite order would have ended at Draft.
:::

Reversing First to Final yields First. Reversing Draft to First yields Draft. The interface undoes the actions in their *original* order, so it writes Draft first and First second, and the last write leaves First on the canvas. The group's preview uses a squashed diff that goes straight from Draft to Final, but Reject iterates over the individual diffs ([grouping and chronology](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/components/chat-history/ChatHistoryGroup.tsx#L26-L80), [preview and review handlers](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/components/chat-history/ChatHistoryGroupWithDiff.tsx#L10-L60)). A test that only counted rejected actions would pass, because both actions are marked rejected. Only a test that reads the resulting label sees the failure.

The general rule is old: to undo a sequence of changes, undo them in reverse order. Here, because each reversal writes a complete record, even the right order would only be safe if nothing else had touched the record in between [[ev:deduction]].

### Two ways to stop a stream

The second part of the experiment tests stopping. We sent one incomplete rectangle-create event and held the HTTP response open until the editor contained the locked preview shape. This barrier makes both runs stop after the same observable effect: a provisional rectangle at x = 50, locked, with one incomplete action pending in the chat. Then we stopped the stream in two ways.

::: table {#tab:tldraw-stop-outcomes}
**Two ways to stop the same partial action.** Before the stop, both runs showed a locked preview at x = 50 and one incomplete, pending action. [[ev:ours]]

| Next event | Shape after the prompt settles | Chat after the prompt settles |
| --- | --- | --- |
| The server cleanly closes the stream | Preview disappears | Incomplete action removed |
| The user cancels through the starter's agent, then the stream closes | Preview survives at x = 50 and becomes **unlocked** | Incomplete action remains pending |
:::

::: figure {#fig:tldraw-stop-two-ways src="case-design--stop-two-ways"}
**Two stop events, two different leftovers.** A clean end of stream reverts the unfinished action. An explicit cancel skips the revert, and leaving working mode then unlocks the shape, so a half-made rectangle becomes an ordinary, editable shape.
:::

The mechanism is in the client's cleanup code ([request cleanup and cancellation](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/agent/TldrawAgent.ts#L706-L737), [mode exit](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/modes/AgentModeChart.ts#L49-L56), [partial create semantics](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/actions/CreateActionUtil.ts#L67-L104)). On ordinary stream termination, the client reverts an unfinished action if an incomplete diff exists and the request was not explicitly cancelled. Cancelling sets that flag, so the revert is skipped. Then, leaving working mode unlocks the shapes the agent created and tracked, including the preview.

Either behavior could be a reasonable product decision: perhaps a user who presses Stop wants to keep what they can see. But the cancelled path leaves an unlocked shape that can enter later edits, by the user or the agent, even though the stream that was creating it never completed. And the chat still shows the action as pending, so the history does not say what happened to it. The point is not that one behavior is right. It is that "Stop" has two meanings here with different outcomes, and a product has to say which one it promises.

### A narrower compensating edit, and its counterexample

If whole-record reversal is too coarse, what would a narrower undo look like? The probe also implements one candidate policy of our own for a single label. It does not touch the starter's review interface or its chat status. It works in three steps:

1. Read the saved label from the starter's captured diff, before and after the agent's change.
2. Check that the target card still exists and that its current rich text equals the recorded "after" value.
3. If both hold, call the native editor to restore **only the label**. Otherwise, report a conflict and change nothing.

::: table {#tab:tldraw-guard-results}
**Results of the label-only guard.** The guard keeps unrelated changes and refuses to overwrite a conflicting one, but it cannot tell a user's deliberate restoration from the agent's original value. [[ev:ours]]

| Schedule | Guard result |
| --- | --- |
| User moved the target | Restored Draft, kept x = 90 |
| User renamed the target | Conflict; rename left intact |
| User deleted the target | Conflict; deletion left intact |
| User changed Approved to Human, then back to Approved | Restored Draft, overwriting the user's deliberate restoration of Approved |
:::

The first three rows are what you would want. The move survives. A rename by the user is a conflict, so the guard leaves it alone instead of silently overwriting it. A deleted card stays deleted.

The last row is the counterexample. The user changed the label to Human, then deliberately changed it back to Approved. The guard compared values, found that the current label equaled the agent's "after" value, and restored Draft. It could not tell that the current Approved was now the user's choice, not the agent's. Value equality loses authorship: two histories that end in the same value can mean different things about who owns that value.

### What the experiment shows and does not show

The experiment shows three things about this starter. First, Reject restores whole records, not the property the agent edited. It loses later user moves and recreates deleted objects, and Accept records a decision without checking the current state. Second, group rejection needs a defined composition order; here it leaves an intermediate value. Third, "stop" has two meanings with different outcomes, so a product that promises to discard unfinished work must say which stop events keep that promise.

From these schedules, we draw five design recommendations [[ev:design]]:

- **Define the promise at the command boundary.** Label rejection can compensate a label operation, using that operation's own base value and observed effect, instead of restoring a stored copy of the whole object.
- **Check identity before resurrecting anything.** Deletion needs object identity and generation checks. A generation is a counter that goes up every time an object changes, so a stored copy can tell whether the object it describes still exists in the same form.
- **Choose the granularity of conflict on purpose.** To tell apart histories like Approved to Human to Approved, use a per-field edit-log generation or causal operation IDs in the backing collaboration system. A generation that increments on any change to the whole shape would also reject the harmless move. This is a choice of conflict granularity.
- **Decide where previews live.** A preview can live in an overlay outside the shared document until it is committed, or it can be a shared object with a recoverable owner and an explicit keep-or-discard policy. A shared preview gives collaborators live visibility, but it introduces contested edits that an overlay avoids.
- **Record what the review did.** A reproducible review record should hold the user's decision, what the editor actually changed, and the document revision observed after that decision.

The experiment does not show how often these interleavings happen in real use. It says nothing about geometry rendering, networking fidelity or what users intend when they click Reject. It did not test browser crashes, reconnection or server-side commits. It does not test distributed behavior: a "remote" edit here is an *already-delivered* change applied at the receiving store, so ordering, delivery, remote undo and synchronization between distinct clients remain untested. Nested rich-text operations, group transforms and delete-then-recreate cycles also need separate tests.

## Evidence from visual revision

The tldraw evidence is about changing the right object. The next three results are about the other half of a design agent's job: looking at a render and improving the picture. Each says something different about when looking again helps.

### VFLM: what improved after the first draft

Guo et al. trained VFLM on iterative trajectories, recordings of the model drafting, viewing renders and revising, with an outcome reward that combined a layout judgment and text signals. They report results on the 1,000-example TextLayout test set ([March 23, 2026 preprint, Tables 2 and 3](https://arxiv.org/html/2603.22187v1#S4)) [[ev:measured]]:

::: table {#tab:vflm-first-final}
**The same trained VFLM, at its first generation and at its final answer.** Character OCR F1 measures how much of the required text a text-recognition system can read back from the render. Overlap and alignment errors measure layout defects. [[ev:measured]]

| Metric (same trained VFLM) | First generation | Final answer |
| --- | ---: | ---: |
| Character OCR F1 (higher is better) | 0.9071 | 0.9376 |
| Overlap error (lower is better) | 0.0059 | 0.0009 |
| Alignment error (lower is better) | 0.0035 | 0.0039 |
:::

Two of the three metrics improved between the first draft and the final answer: text legibility rose, and overlap error fell sharply. Alignment error rose slightly, from 0.0035 to 0.0039. The authors' direct-output variant, trained with supervised fine-tuning and reinforcement learning (SFT+RL) to answer without the draft-and-render loop, scored 0.9237 on character F1.

Be careful about what these numbers separate. Comparing the first generation with the final answer of the same model shows the gain made after the first draft. Comparing VFLM with the direct-output variant shows a difference between training recipes. Neither comparison isolates the value of the *image channel* from the value of the extra model calls and tokens that revision costs. A model given the same extra budget but no render might improve too.

The authors also observe that deleting text can improve some geometric metrics. Less text means fewer chances to overlap. So any preference for "more whitespace" needs a content-preservation check alongside it, or a layout score will reward a design that dropped the words it was supposed to show. The work also appeared as a [June 2026 CVPR paper](https://openaccess.thecvf.com/content/CVPR2026/papers/Guo_Seeing_is_Improving_Visual_Feedback_for_Iterative_Text_Layout_Refinement_CVPR_2026_paper.pdf).

### Design2Code: revision can make the result worse

Design2Code scored GPT-4o under three conditions ([Si et al., NAACL April 2025, Tables 1 and 3](https://aclanthology.org/2025.naacl-long.199.pdf)) [[ev:measured]]. In direct generation, the model sees the reference screenshot and writes the page. In text augmentation, it also receives the text extracted from the reference. In self-revision, it is shown its own rendered page and asked to improve it. The score below is the block-match score, which compares the blocks of content found in the rendered candidate with those in the reference page.

::: table {#tab:d2c-scores}
**GPT-4o's block-match score on Design2Code under three conditions.** On the full set, self-revision did not beat direct generation. On the hard set it added 4.4 points over text augmentation. [[ev:measured]]

| Page set | Direct generation | Text augmentation | Self-revision |
| --- | ---: | ---: | ---: |
| 484 reference pages | 93.0 | 92.4 | 92.7 |
| 80 hard pages | 56.6 | 67.7 | 72.1 |
:::

On the hard set, Claude 3.5 Sonnet went the other way: from 75.1 with text augmentation to 71.9 after self-revision.

::: figure {#fig:d2c-revision src="case-design--d2c-revision"}
**Self-revision is not a reliable improvement.** Block-match score with text augmentation (gray) and after self-revision (blue). The same procedure added 4.4 points for GPT-4o on the hard pages and took 3.2 points away from Claude 3.5 Sonnet. On all 484 pages, GPT-4o's self-revised score (92.7) stayed below its direct-generation score (93.0).
:::

The lesson is about conditions. Self-revision only helps when a defect is visible in the render, and correctable given the model, the representation it edits and the budget it has. When those conditions do not hold, more turns only add more chances to introduce regressions: each revision can break something that was fine.

The revision setup also deserves care [[ev:source]]. In the released GPT-4V revision path, the prompt includes the reference HTML, which supplies the target text, alongside the reference and candidate images and the candidate HTML. That is privileged information: an agent given only a screenshot of the target would not have the reference HTML. Formatting also differs between conditions. In the pinned source, the revision function joins the extracted strings into one string, then inserts newlines between that string's characters when it assembles the prompt ([GPT-4V input construction at the November 1, 2024 code revision](https://github.com/NoviScl/Design2Code/blob/7a575e4c33f417c4be5c64072b8f5798de0d0f99/Design2Code/prompting/gpt4v.py#L166-L196)). We cannot establish whether the published runs used that exact version, or how much any formatting difference affected the scores.

::: source-note
The scores above are for GPT-4o and Claude 3.5 Sonnet, but the inspected prompt code is the released GPT-4V revision path at one code revision. The source study's own exercise states flatly that the self-revision condition "included reference HTML." This chapter keeps the finding but treats it as established only for that code path, since the source cannot confirm which code produced the published runs.
:::

### Sketch2Code: some gaps need the user

Sketch2Code evaluates a simulated user who can answer clarification questions, or give feedback on a prototype built from a sketch. The authors report that models found it hard to ask effective questions, and that UI/UX experts preferred assistants that asked questions proactively ([Li et al., NAACL April 2025](https://aclanthology.org/2025.naacl-long.198/)) [[ev:measured]].

A caution about simulators. A simulated user that knows the target page can resolve an ambiguity instantly. A real stakeholder might still be deciding. So a benchmark simulator can make asking look easier, and more decisive, than it is.

The broader point is that some discrepancies cannot be fixed by looking harder. In a real editor, asking which panel to emphasize, or showing the user two alternatives, produces a different kind of evidence from re-inspecting pixels. That evidence is about intent. So a harness should track whether the decision resolved the brief, not only whether the picture converged.

### A valid image can be the failure handler's output

Design2Code's scoring code also contains an operational trap [[ev:source]]. When taking a screenshot raises an exception, the scoring helper writes a white 1280 × 960 PNG instead ([screenshot fallback](https://github.com/NoviScl/Design2Code/blob/7a575e4c33f417c4be5c64072b8f5798de0d0f99/Design2Code/metrics/screenshot_single.py#L7-L34)). The evaluator can still compute a partial score when it detects no blocks in an image ([scoring fallback](https://github.com/NoviScl/Design2Code/blob/7a575e4c33f417c4be5c64072b8f5798de0d0f99/Design2Code/metrics/visual_score.py#L434-L462)). So a perfectly valid image file can be the output of the failure handler, and it can still earn points.

The fix has three parts [[ev:design]]:

- Record the renderer's status separately from the image, so "the renderer crashed" is never stored as a picture.
- Count infrastructure failures in the denominator, so a run with many crashes cannot look better than it is.
- Pin the browser, font set, viewport, scale and asset availability on both sides of a comparison, so two renders differ only because the designs differ.

## Experiment: two identical previews, one editable title

The second experiment asks a question that sits underneath every visual check in this chapter [[ev:demo]].

### The question

A design agent returns a document. The harness checks it by rendering a preview and comparing pixels against what was expected. Can that check tell a document with real, editable text apart from one where the text was flattened into an image?

This matters because users expect to edit what an agent produces. A pixel-perfect but flattened result fails that expectation, and the user discovers it only when they click the title and nothing happens.

### Setup

This is a [[g:demonstration-by-construction|demonstration by construction]]: we built the two documents so that they would look the same, and then checked whether the measurements could tell them apart. The probe (`editability_probe.py`) does five things, holding all SVG and image bytes in memory:

1. It builds an SVG, 240 × 80, with a white background and one native title element: a text node with ID `title`, reading "Winter Light" in 28-pixel type.
2. It renders that SVG to a PNG at its intended size, and places the PNG into an otherwise empty SVG of the same size, as an embedded image. Both sources are valid SVGs.
3. It renders each source independently, at two scales (1× and 2×), with librsvg, a standard SVG rendering library.
4. It decodes each PNG to raw RGB values with FFmpeg and compares every pixel, counting the pixels that differ in any color channel.
5. It queries each source with an XML parser for a native text element with ID `title`.

The document requests the DejaVu Sans font. On the recording machine, the system's font matcher resolved it to Noto Sans. The recorded versions were librsvg 2.63.4, Cairo 1.18.6, Pango 1.58.2 and FFmpeg 9.0.2. To reproduce, run `python3 editability_probe.py` in the experiment's folder with FFmpeg and `rsvg-convert` on the path. The probe asserts the two invariants it tests: that the 1× renders are identical in every RGB value, and that the native and flattened documents contain one and zero title elements. The exact count of differing pixels at 2× depends on fonts and renderer versions.

::: figure {#fig:editability-pair src="case-design--editability" wide}
**Two identical previews, one editable title.** The flattened document is the native document's own 1× render, embedded as an image. A pixel comparison at 1× cannot tell them apart. At 2× it can, but a difference does not prove which one is editable. A query for the native title element separates them at every scale.
:::

### Results

::: table {#tab:editability-pixels}
**Pixel comparison and structural query for the native and flattened documents.** At the intended size the two renders are identical. Only the structural query says which document kept its title. [[ev:demo]]

| Scale | Compared pixels | Pixels differing in any RGB channel | Addressable title nodes, native / flattened |
| --- | ---: | ---: | ---: |
| 1×, 240 × 80 | 19,200 | 0 | 1 / 0 |
| 2×, 480 × 160 | 76,800 | 6,903 | 1 / 0 |
:::

At 1×, all 19,200 pixels matched. Even an exact pixel comparison, the strictest visual test there is, could not tell which document kept native text. At 2×, 6,903 of 76,800 pixels differed, about 9 percent. The likely reason is that at 2× the renderer draws the native text again from its glyph outlines at the higher resolution, while the flattened document can only enlarge its fixed 240 × 80 bitmap [[ev:deduction]]. So the image comparison did tell the files apart at 2×. But a difference alone does not certify editability: it says the two documents differ, not which one has a title a person can edit. Meanwhile, the structural query, a cheap check of whether an identified native text element exists, separated the two cases at every scale.

::: source-note
The experiment has no committed output file. The pixel counts in [[tab:editability-pixels]] come only from the experiment's README, and the README says the 2× count depends on fonts and renderer versions. The 1× equality and the 1 / 0 structural result are asserted by the probe itself, so a rerun that disagreed with them would fail.
:::

### What it shows and does not show

The pair is a [[g:negative-control|negative control]]: a test case built so that a correct check must reject one side. Any screenshot-based acceptance test that passes the flattened document has a blind spot. In the terms of [[cht:the-harness-loop]], the two documents are an [[g:observationally-equivalent-pair]] for a pixel check at delivery size: they produce the same observation but need opposite decisions.

The experiment does not show full editability. A real editor integration would also need to open the document, edit that element, save it and reopen it. And it does not show how often models actually flatten documents. It shows only that a pixel check cannot be trusted to notice when they do.

::: note A related structural audit, in video
The same experiments folder holds a separate audit, owned by [[cht:case-video]]. It checks released FilmAgent shooting scripts for staging errors before anything is rendered: a speaker with no position in the scene, two characters on the same position, and an empty action list. Across 15 scripts per arm, the collaborative pipeline's 402 dialogue entries triggered none of these checks. The solo pipeline's 373 dialogue entries had 1 speaker without a position, 6 shared positions and 2 empty action lists [[ev:reanalysis]]. It is the same idea as the title query above: some properties are cheaper and more reliable to check in the structured source than in the rendered picture.
:::

## Lessons for harness builders

**Give the model both pixels and IDs.** Pixels show symptoms such as an overlap. IDs let the edit target the right object. A model with only a screenshot can see the problem but must guess which object to change. A model with only a shape list can name every object but cannot see that two of them collide. The tldraw starter sends both, plus a coarse map of off-screen content.

**Define what stopping means.** A normal end of stream and an explicit cancellation behave differently in the starter kit: one removes the unfinished shape, the other leaves it unlocked. A product that promises to discard unfinished work must say which stop events keep that promise, and test each one.

**Undo at the same granularity as the edit.** If the agent changed one property, rejection should compensate that property, not restore a whole record over later human edits. And because value checks lose authorship, a precise undo needs edit history or operation IDs from the collaboration system, not only a comparison of values.

**Separate "the renderer ran" from "the design is right."** Record renderer status, pin the render environment, and do not treat a saved file as proof of which inputs produced it. VFLM's skip rule and Design2Code's white fallback image both turn a file's existence into false evidence.

**Ask when the gap is intent, not pixels.** Some briefs cannot be resolved by looking harder. When the question is which panel matters more, ask the user or show alternatives, and record the answer.

### A testable edit contract

Here is how a harness could enforce a common request, "replace the subtitle and preserve the rest of this poster," as a contract with checks at each step [[ev:design]]:

1. **Before editing, capture** the subtitle's native ID, the base document revision, its old bounds, the required copy and the intended export size.
2. **Permit** changes to that text and its agreed layout properties only.
3. **After editing, reopen** the persisted document and resolve the ID.
4. **Check** the exact text, and check that untouched siblings are unchanged.
5. **Render** the affected region and the full page at delivery size.
6. **If the subtitle is in a layout container,** inspect dependent siblings for clipping or reflow, even if their stored records did not change.
7. **If a human changed the subtitle during inference,** recompute the patch against the current revision.

Each step closes a gap this chapter found. Capturing the ID and revision first (step 1) gives later checks something precise to compare against. Limiting the permitted changes (step 2) keeps the agent's write set as small as its task, the opposite of tldraw's whole-record reversal. Reopening the persisted document (step 3) checks what was saved, not what the agent believes it wrote, which is the VFLM lesson. The structural check (step 4) catches flattening, which a render cannot. The render at delivery size (step 5) catches visual defects, which a structural check cannot. Step 6 covers effects that do not appear in any changed record: a longer subtitle can push its neighbors out of a container. Step 7 handles the concurrent edit that broke the starter's review.

Compare this with a simpler check: hash the screenshot and compare it with an expected hash. A hash would reject harmless rendering changes, such as a different anti-aliasing in a new browser version. And it could accept an entire flattened, uneditable poster, as the editability experiment showed.

### A fair experiment

The evidence in this chapter does not settle how much each kind of evidence (pixels, object descriptions, or both) actually helps a design agent. A fair experiment would do the following [[ev:proposed]]:

- Give each variant the same initial document, model, render pipeline and interaction budget.
- Randomize whether it receives pixels, object descriptions, or both.
- Include confusable objects, off-screen content, live human edits, wrapped text, and one request where flattening would pass visual comparison.
- Score separately: target selection, survival of protected objects, rendered defects, editability after export, blind preference and latency.
- Keep the files, screenshots and tool results, so that any disputed score can be inspected.

For stochastic visual media such as video, the unit of correction can span several shots rather than one object. [[cht:case-video]] takes up that case.

## Limits of the evidence

- The tldraw findings describe the starter kit at one commit. The builders' move to a coding-agent architecture is their own account, with no matched comparison.
- The interruption and review experiments used a deterministic local stream in one browser. They did not test crashes, reconnection, server-side commits or synchronization between separate clients.
- The VFLM and Design2Code numbers are reported by their authors. Neither isolates the value of seeing the image from the value of extra calls.
- The editability probe shows that a blind spot exists. It does not estimate how often models flatten documents.
- The edit contract and the fair experiment above are proposals, not tested designs.

::: takeaways
- A design request needs three kinds of evidence: pixels to see the symptom, object IDs to name the target, and the user to supply intent.
- In tldraw's agent starter, rejecting a one-property label change restored the whole shape record. It undid a user's later move, recreated a deleted card, and a two-step group rejection left the intermediate label.
- Streaming edits need an explicit replacement protocol, and different stop events can leave different state behind: a clean end of stream removed an unfinished shape, while an explicit cancel left it unlocked on the canvas.
- More revision turns are not free. In Design2Code, self-revision added 4.4 points for GPT-4o on hard pages but cost Claude 3.5 Sonnet 3.2 points, and VFLM's final answer can differ from the draft it inspected.
- A pixel-perfect render can hide a flattened, uneditable document: a native title and its flattened copy matched on all 19,200 pixels at delivery size. Check structure as well as appearance.
- Record renderer failures as failures. A white fallback image can otherwise earn a score.
:::

## Check your understanding

::: exercise
Why does the tldraw starter send both a screenshot and a shape list with IDs? What would go wrong with only one?

---

The two carry different evidence. The screenshot shows symptoms that depend on how the scene is drawn, such as a label hidden under another shape or text that overlaps a border. The shape list names each object with an ID and bounds, so an edit can address one exact shape.

With only the screenshot, the model could see the overlap but would have to guess which object to change, and pixels give it no way to refer to the hidden label at all. With only the shape list, the model could name every object but could miss problems that only appear in the render, because a list of bounding boxes does not show how shapes actually look on top of each other. The starter also adds a coarse map of off-screen content so the model knows where else to look.
:::

::: exercise
In VFLM, why is the last saved render not proof that the final answer was checked?

---

Because the intermediate renders and the final answer travel different paths. During the loop, the model sends a complete candidate SVG in a render request, the driver saves and renders it, and the model sees the image. The final answer is extracted from the model's last reply and rendered separately. The model can write a different SVG in its final answer from the last one it inspected, and the driver does not require a quality judgment on the exact render of the final answer. So the last saved render shows what the model wrote at that point, not what was delivered. To make "the model looked at its work" true, the harness must check that the delivered SVG is the inspected one, or render and inspect the delivered SVG itself.
:::

::: exercise
In the released code, Design2Code's GPT-4V self-revision path included the reference HTML in the prompt. Why does that matter when judging whether self-critique helps?

---

The reference HTML supplies the target text, which an agent given only a screenshot of the target would not have. If the revision condition gets this extra information, any improvement after revision mixes two causes: the model seeing and critiquing its own render, and the model receiving privileged information about the answer. You cannot credit the gain to self-critique alone. The formatting of the prompt also differs between conditions, which is another uncontrolled difference. And since the study could not confirm that the published runs used this exact code, the safe reading is that the published self-revision scores do not cleanly measure self-critique from pixels.
:::

::: exercise
Write an acceptance check for "make this button blue" that a flattened page would fail.

---

Do the check in two parts, structure first. Before the edit, record the button's native ID and the document revision. After the edit, reopen the saved document, resolve the ID and confirm that it still refers to a native button element (not an image), that its fill or background property now has the required blue value, and that the button's label is still text with the exact original copy. Then confirm that siblings you did not ask to change are unchanged. Only then render the page at delivery size and check that the button appears blue and nothing around it is clipped or moved.

A flattened page fails the first part immediately: the ID either does not resolve or resolves to an image, and there is no fill property or label text to read. A screenshot comparison alone could pass it, because a flattened page can match the expected pixels exactly, as the editability experiment showed with 0 of 19,200 pixels different.
:::

::: exercise
In the tldraw experiment, a user moved the card after the agent changed its label, then pressed Reject. Explain why the move disappeared, and say what a label-only compensation must check and where even that check falls short.

---

The label action made a narrow update, but the action manager stored the store's diff, which holds the complete card record before and after the change. Reject swapped that pair and wrote the complete "before" record, which still had x = 10. Nothing checked whether the card had changed since the agent acted, so the user's move to x = 90 was overwritten along with the label.

A label-only compensation must check that the card still exists and that its current label equals the agent's "after" value, and then restore only the label. In the experiment, that kept the move, and it reported a conflict when the user had renamed or deleted the card. It falls short when the user changes the label away and then back to the agent's value: the guard sees an equal value and restores Draft, overwriting the user's deliberate choice. Telling those histories apart needs per-field edit generations or causal operation IDs, not value comparison.
:::

::: exercise
A product's documentation says "Stop discards anything the agent has not finished." Using the starter kit's behavior, which stop events would you test, and what would you check after each?

---

Test at least the two stop events the experiment found, starting from the same observable state: one partial action applied as a locked provisional shape. First, let the server close the stream cleanly. Second, cancel explicitly from the interface, then let the stream close. After each, check the document (does the partial shape still exist, and is it locked?) and the history (is the incomplete action removed, or still pending?).

In the starter, only the clean end of stream keeps the promise: the preview disappears and the incomplete action is removed. The explicit cancel leaves the preview at x = 50, unlocked, with the action still pending, so the documented promise would be false for the event users most associate with "Stop." The source also lists other endings worth testing: a domain action failure recorded as an error, and invalid completed input that produces an empty diff.
:::

## Sources

- tldraw [agent starter kit at the inspected commit](https://github.com/tldraw/tldraw/tree/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent) (December 9, 2026 snapshot), its [documentation](https://tldraw.dev/starter-kits/agent), and its [follow-up policy](https://github.com/tldraw/tldraw/blob/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent/client/agent/TldrawAgent.ts#L324-L402).
- tldraw SDK store at the [5.7.0 release source](https://github.com/tldraw/tldraw/tree/0cb9ccd1bb3b4a17d45e41278813254b02d01f18/packages/store), for record reversal and diff application.
- Max Drake, [Harnessing the agents](https://tldraw.dev/blog/harnessing-the-agents) (September 22, 2026), the tldraw builders' account of moving toward a coding agent.
- VFLM [inference driver](https://github.com/FolSpark/VFLM/blob/79cd0e5877fb2180d7064ec5e57b6b13177f0acc/infer_mymodel_format_v3.py#L148-L275) and [rendering code](https://github.com/FolSpark/VFLM/blob/79cd0e5877fb2180d7064ec5e57b6b13177f0acc/svg_preprocess/utils.py#L139-L204) at the June 9, 2026 revision.
- Guo et al., [Seeing is Improving: Visual Feedback for Iterative Text Layout Refinement](https://arxiv.org/html/2603.22187v1#S4) (March 23, 2026 preprint, Tables 2 and 3), and the [June 2026 CVPR paper](https://openaccess.thecvf.com/content/CVPR2026/papers/Guo_Seeing_is_Improving_Visual_Feedback_for_Iterative_Text_Layout_Refinement_CVPR_2026_paper.pdf).
- Si et al., [Design2Code](https://aclanthology.org/2025.naacl-long.199.pdf) (NAACL, April 2025, Tables 1 and 3), with the pinned [GPT-4V prompt construction](https://github.com/NoviScl/Design2Code/blob/7a575e4c33f417c4be5c64072b8f5798de0d0f99/Design2Code/prompting/gpt4v.py#L166-L196), [screenshot fallback](https://github.com/NoviScl/Design2Code/blob/7a575e4c33f417c4be5c64072b8f5798de0d0f99/Design2Code/metrics/screenshot_single.py#L7-L34) and [scoring fallback](https://github.com/NoviScl/Design2Code/blob/7a575e4c33f417c4be5c64072b8f5798de0d0f99/Design2Code/metrics/visual_score.py#L434-L462).
- Li et al., [Sketch2Code](https://aclanthology.org/2025.naacl-long.198/) (NAACL, April 2025).
- [[repo:experiments/native-editing/README.md|Experiment: who owns a shape after an agent edits it]], with its [[repo:experiments/native-editing/probe.mjs|probe]] and [[repo:experiments/native-editing/observed.json|observed states]].
- [[repo:experiments/visual/editability.md|Experiment: two identical previews, one editable title]], with its [[repo:experiments/visual/editability_probe.py|probe]].
- [[repo:experiments/visual/README.md|Experiment: audit of released FilmAgent shooting scripts]], explained in full in [[cht:case-video]].
