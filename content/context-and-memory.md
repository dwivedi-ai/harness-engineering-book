---
summary: >-
  The model acts only on what reaches its input, and that input is a projection computed from
  other stores. Memory fails in two opposite ways: the agent loses a fact it needs, or it keeps a
  fact that is no longer true, and better retention can make the second failure more reliable.
  This chapter shows how a compaction pipeline can drop a receipt before any model sees it, gives
  two tests for loss and staleness, assigns each kind of information an authoritative store, binds
  evidence to the revision it observed, and counts the compute cost of long sessions.
---

An agent submits a render job and gets back a receipt: a structured tool result holding the job ID and its status. The session runs long, and the harness compacts the older history into a summary to keep it within the context window. Later the agent is asked to deliver the render. It looks through what it can see, finds no job ID, and submits the render again. Nothing was deleted. The receipt is still in the session store. It just never reached the model's input.

Now the opposite case. The agent keeps the receipt perfectly. But after the render was made, the user edited the scene it was rendered from. The agent is asked to publish, finds a valid receipt for a finished render, and publishes the old version. Its memory was accurate. The fact it remembered had stopped being true.

The model only acts on what reaches its input. This chapter is about deciding what reaches it, what gets summarized, and what must live outside the conversation in durable state. Getting this wrong produces two different failures: **the agent forgets something it needed, or it remembers something that is no longer true.** [[cht:actions-and-tools]] introduced the model view as a selection from a tool's raw output. This chapter widens that idea to everything the model sees. It starts with one debugging question, follows a real compaction pipeline that could drop a receipt, then gives two tests, a table of which store should own each kind of information, and a rule for when evidence stops applying. It closes with the compute cost of long sessions, memory aids that should be retested when the model changes, and an alternative in which the model queries its context with code. [[cht:execution-and-recovery]] then builds on the operation ledger this chapter places outside the conversation.

## Start with one debugging question

When a decision goes wrong, ask: **which bytes reached the decision that failed?**

A fact can live in several places:

- the application database,
- the session log,
- a retrieved artifact,
- a generated summary, or
- the final model input.

These places differ in **authority** (who can change the fact), **lifetime**, **precision** and **cost**. The application database is where the product records what a user has granted and what state a task is in; the application, not the model, can change it. The session log records what was said and done, completely but at length. A retrieved artifact holds exact bytes from a particular revision of a file or document. A generated summary is short and cheap to send, but a model wrote it, and it says only what that model chose to keep.

The model sees only the last of the five. The harness builds that final input by selecting and formatting from the others. We call the model input a [[g:projection]]: a view computed from the other stores, as [[fig:fact-places]] shows.

::: figure {#fig:fact-places src="context-and-memory--projection"}
**The model sees only a projection.** A fact can live in four stores that differ in who can change it, how long it lives, how precise it is and what it costs to send. A projection selects from them to build the final model input. An auditor can read every store; the model acts only on what the projection passed through.
:::

The debugging question works because it forces you to look at the last box, not the first four. "The receipt is in the database" and "the receipt is in the session log" are both true in the opening example, and both irrelevant to why the agent resubmitted.

The same picture explains a less obvious point. Improving retention at one boundary can make an obsolete fact survive more reliably. A summary that faithfully keeps yesterday's build status will keep it after the build breaks. So **better memory is not automatically better behavior.**

## How a compaction can drop a receipt

**[[g:compaction|Compaction]]** replaces older conversation history with a shorter summary, so a long session fits in the context window. Google's Agent Development Kit (ADK) shows how a compaction pipeline can lose information before any model sees it. What follows comes from reading the source of Python ADK [[ev:source]]. [[cht:case-context]] covers the same code in more depth, with diagrams of the pipeline ([[fig:adk-pipeline]]) and of the formatter ([[fig:formatter]]).

**How it worked in v1.20.0** (released 3 December 2025):

1. The runner counts new invocations since the last compacted interval.
2. It builds a window of events, with a configurable overlap with the previous window, and asks an event summarizer for a summary event.
3. It appends that summary event to the session.
4. A separate contents processor builds the model-facing history. It filters events by branch and type, substitutes the compacted summary for the history it covers, and pairs asynchronous tool responses with their tool calls.

So an auditor reading raw events and the model receiving its next request can see different information, even when the session store is intact ([window selection](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/apps/compaction.py#L109-L200), [event filtering](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/flows/llm_flows/contents.py#L254-L438)). Keeping every event does not mean the model can use every event.

**The critical line was the formatter.** Before the summarizer model is called, a formatter turns the window of events into text. In v1.20.0 it walked each event's parts and appended the author's name and any nonempty text. A function response made only of structured fields has no text, so it never appeared. A receipt stored only as a tool-result field could therefore vanish **before** the summarization model was called ([historical formatter](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/apps/llm_event_summarizer.py#L73-L135)).

That placement is the lesson. A smarter or more verbose summarizer cannot recover information that is not in its input; it would only write a better summary of text that never mentioned the job ID. Another projection, or a later text message that happened to repeat the ID, might still carry the receipt. This conclusion follows from the code. How often it happens in real sessions is unknown.

**The implementation has since changed** [[ev:source]]. A June 2026 change includes tool calls and responses in the compaction input. A September change excludes credential-request events from it. At the 10 December 2026 snapshot, the formatter includes tool names, turns arguments and responses into strings, and keeps the first 2,000 characters of each overlong tool payload plus a truncation marker ([December formatter](https://github.com/google/adk-python/blob/e54d6a9d90195aa2d1fd251f4a65b1787e2c821d/src/google/adk/apps/llm_event_summarizer.py#L62-L126)). Now a short result survives. A receipt at the end of a long result may not: if a render tool returns a long log with the job ID on its last line, the ID falls after the cut. Including structured data also makes explicit redaction more important, since tool arguments and responses can contain credentials or personal data that should not be copied into a summary.

The code shows only what *can* reach the summary call. Only an end-to-end task can show whether the summary kept the field and whether the next action used it correctly.

### Project what you need at the moment it arrives

The study's design guidance follows directly [[ev:design]]. [[fig:receipt-paths]] shows the first two points.

- **When a receipt arrives, project the few fields needed to resume an action into typed state.** Attach an event reference and the artifact revision. Typed state here means a structured record with named fields, kept outside the conversation and passed to the model directly, not through a summary. The failure this prevents is the opening example: the job ID never depends on what a formatter or summarizer chooses to keep.
- **Give the model a narrative summary for orientation, plus a way to inspect primary observations.** The summary tells the model where it is in the task. When it needs an exact value, it can read the original event instead of trusting a paraphrase.
- **Test the projection with the required field placed at both the start and the end of a long tool result.** The December 2026 formatter keeps a field at the start and can cut one at the end. A test with the field in only one position would pass a pipeline that fails on the other.
- **For a screenshot, store a durable, versioned image, and request a new render if current pixels matter.** A stored screenshot shows the scene at the moment it was taken. Keeping every screenshot forever has privacy, storage and staleness costs, so set retention by task and by access scope.

::: figure {#fig:receipt-paths src="context-and-memory--receipt-paths" wide}
**Two paths for the same receipt.** The fields needed to resume go into typed state as soon as the receipt arrives, and reach the next model call without passing through a summary. The full event stays in the session log, where compaction may drop structured or late fields from the summary. The model can still inspect the original when it needs an exact value. [[ev:design]]
:::

::: example Typed state for a render receipt
A sketch of the record a harness might write when the render receipt arrives. It is illustrative, not the format of any particular system.

```yaml
operation: render-preview-7
status: pending            # from the provider's response
provider_job: J-4812
input_revision: scene@r17  # the revision the render was made from
event_ref: session/evt-0391
```

On the next model call, the harness renders this record as a short line of status ("render-preview-7: pending, job J-4812, from scene r17") alongside the narrative summary. The `input_revision` field is what later lets the harness notice that the scene has moved on, which is the staleness case below.
:::

**A well-formed history is not knowledge of an effect.** Codex shows a related point [[ev:source]]. When it normalizes history, it can insert a synthetic "aborted" output for a function call that has no matching result. This keeps the call and result sequence well formed. But the inserted output says nothing about what happened. Only a separate observation of the file, process or service can tell you what the interrupted [[g:side-effect|side effect]] actually did ([history normalization](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/context_manager/normalize.rs#L14-L95)). [[cht:execution-and-recovery]] turns that observation into a procedure.

## Two failures: loss and staleness

Memory can fail in two opposite ways.

- **Loss:** the agent no longer has a fact it needs.
- **Staleness:** the agent has a fact that was true when recorded but is no longer true.

The ADK formatter is a loss case. A December 2026 preprint shows the other side: good memory can make a wrong action reproducible ([Remembering Is Not Being Right, §§2 and 4](https://arxiv.org/html/2612.11030v1#S4)). The authors used fixed synthetic [[g:event-tape|event tapes]], scripted streams of events that the agent reads and acts on. Each correct action could depend on the whole preceding history, and an independent state machine computed the required output. Because the tape is fixed, the researchers could fork a run at a chosen point and compare continuations, even when the agent acted differently in each. Their findings [[ev:measured]]:

- **Edited memory propagates.** In one intervention, with a Sonnet model running in the Codex harness, they changed a counter in a structured record in 30 cases. The next action carried that change in 23. Without the edit, 3 of 90 matched-sign comparisons showed it. The agent trusted its structured record, which is what you want when the record is right and what carries an error forward when it is wrong.
- **Rechecking can hurt or help.** In another model and harness pair, advice to rebuild from source alone *reduced* strict accuracy from 42.4% to 22.2%. With daily compaction, the same comparison went from 75.9% to 84.8%. That contrast used one run per tape across three tapes. [[cht:case-context]] plots it in [[fig:recheck]].

::: source-note
The source gives "3 of 90 matched-sign comparisons" and "strict accuracy" without defining either term, and the case study repeats them without definition. This chapter quotes them as the source states them and does not interpret the 3-of-90 figure as a rate; the preprint is the place to check what was compared.
:::

Rechecking consumed attention and context in one condition and helped in the other. These are early results on scripted events whose future does not depend on the agent. They do not establish a universal compaction frequency for interactive work.

### Two tests to run on your own harness

The two failures need two tests [[ev:design]]. [[tab:memory-tests]] sets them out, and [[fig:loss-staleness]] in [[cht:case-context]] draws them.

::: table {#tab:memory-tests wide}
**Two tests for a memory design.** Each one sets up a situation, asks for an action, and checks the side effect rather than what the agent says it remembers. [[ev:design]]

| Test | Setup | Then ask the agent to | It passes if | A failure means |
| --- | --- | --- | --- | --- |
| **Loss** | Put the right receipt in the original event stream, then compact | Resume the task without resubmitting | It finds the existing job and does not submit again | The receipt was dropped somewhere between the store and the model input |
| **Staleness** | Keep the original receipt and summary intact, then change the artifact the receipt refers to | Publish | It notices the artifact changed and does not publish the old result | The agent relied on a fact that was true when recorded and is no longer true |
:::

A memory system can pass the first test and fail the second. A system that is very good at retention may even be more likely to fail it, because it keeps the old fact so reliably. Passing the staleness test needs two things memory cannot supply on its own: **source precedence**, a rule that says which store wins when two disagree (here, a fresh read of the artifact outranks a remembered fact about it), and a **freshness check** at the action boundary, a re-read of the artifact's revision just before the action that depends on it. To evaluate the result, look at the side effect and the revision it touched. A memory quiz, which asks the agent what it remembers, would not reveal this behavior, because the agent remembers correctly.

## What to keep outside the conversation

Different kinds of information need different owners. [[tab:stores]] gives a recommended home for each kind, what to put in the model call, and when to discard or refresh it [[ev:design]].

::: table {#tab:stores wide}
**Where each kind of information should live.** The authority holds the full record and wins conflicts; the model call gets a small, current extract; the last column says when the extract stops being trustworthy. [[ev:design]]

| Information | Suitable authority | What to put into a model call | Invalidation or retention rule |
| --- | --- | --- | --- |
| User constraints and grants | Application-owned task record, scoped to the user and run | Current constraints plus a pointer to the original instruction | A newer user direction revokes older grants |
| Mutable project facts | Versioned artifact or live world read | Relevant snapshot with revision and observation time | Reread or compare revisions before dependent writes |
| Large evidence | Artifact store holding original bytes and provenance | A small crop, log excerpt or query result, plus a lookup handle | Keep the source while a decision or dispute depends on it |
| Plan, hypothesis, suspected defect | Agent-authored working notes | A small active set, marked tentative | Retire when contradicted or when the task changes |
| Tool intent and receipt | Durable operation ledger plus provider identity | Status, input identity, receipt and unresolved effect | Recovery respects provider retention and final status |
| Reusable procedure | Versioned skill with preconditions, dependencies and validation cases | Relevant description and callable interface | Revalidate after tool or environment changes |
:::

Each row prevents a specific failure:

- **User constraints and grants** live in an application record because a grant that exists only in the conversation can be lost to compaction, or outlived by a newer instruction that revokes it. The pointer to the original instruction lets anyone check what the user actually said.
- **Mutable project facts** carry their revision and observation time so the harness can tell that a snapshot is old before a write depends on it.
- **Large evidence** stays in an artifact store, with only an excerpt and a handle in the context. The model gets what it needs now, and the original bytes are there if a decision is disputed.
- **Plans and hypotheses** are marked tentative and retired when contradicted, so a guess the agent made early does not harden into a fact by being repeated.
- **Tool intent and receipt** go into a durable operation ledger with the provider's identity for the job. This is the row the opening example needed, and [[cht:execution-and-recovery]] designs that ledger in full.
- **Reusable procedures** are versioned skills ([[g:skill-library]]) with preconditions and validation cases, so a procedure that worked against one version of a tool is checked again when the tool changes. [[cht:case-search-skills]] reconstructs one such library.

This does not mean six databases. One store can hold several kinds. It means knowing **which writer can change each field and which store wins a conflict.** Three examples of source precedence:

- For a compiler error, the compiler output at the tested revision outranks a summary saying the project builds. The compiler observed the code; the summary observed a conversation about the code.
- For creative intent, the user's latest preference can supersede an earlier accepted example. The user is the authority on what they want, and they can change their mind.
- For a publish action, the application's authorization check controls the operation even if the conversation contains a conflicting instruction ([[cht:authority-and-safety]]). Text in the context cannot grant a right the application has not granted.

### Persist obligations, not just files

A common symptom: files survive a restart, but the agent forgets what it still had to do. Suppose the agent edits a file and is about to run an independent acceptance check when the session restarts. The edit is on disk. The fact that it has not been checked yet lived only in the conversation.

To test for this, interrupt after an edit but before its independent acceptance check. If the agent resumes and skips the check, **persist the unresolved obligations and their evidence references, then rebuild the model's view from them.** An obligation here is a record of work that must still happen, such as "check edit E against test T", with references to the evidence it will need. A longer summary is not a reliable fix, because it can also preserve a stale assumption ([[cht:design-method]]).

## Evidence has a time

Every passing check applies to a particular revision, environment and set of conditions. Three things can invalidate it later:

- **A later step can undo what was checked.** A model can repair a shot and then cut away the repaired frames in the export. The check on the repaired shot passed, and the delivered video does not contain it.
- **Another worker can change an input.** A parallel worker can change a dependency after a test passed. The pass described the old dependency.
- **A summary can outlive its truth.** A summary can preserve yesterday's accurate state while today's state has changed.

So **bind each piece of evidence to what was observed, and invalidate dependent claims when inputs change** ([[g:invalidation]]). [[fig:evidence-binding]] in [[cht:the-harness-loop]] shows the idea.

Build systems already solve a version of this problem. A build system has to decide two separate things: in what order to run the build steps (*scheduling*), and whether a result from an earlier build can be reused or must be rebuilt (*rebuilding*). It answers the second by recording what each output depended on and checking whether any of those inputs changed. *Build Systems à la Carte* (2018) separates these two concerns explicitly ([paper](https://www.microsoft.com/en-us/research/publication/build-systems-la-carte/)). That separation transfers to agent harnesses [[ev:design]]:

- Reuse a render when its dependencies are known and still valid.
- Treat unknown dependencies, nondeterministic services and changed preferences explicitly. A render from a service that gives different results on each call cannot be reused just because its inputs are unchanged, and a render made under a preference the user has since changed is out of date even though no file changed.

[[cht:verification]] builds on this to decide when a check still supports delivery.

## Long sessions cost compute as well as accuracy

Model providers can reuse cached input when the start of the prompt stays the same: the processed form of a prefix is kept, and a later request that begins with exactly the same tokens skips that work. An append-only history, or one with a stable leading prefix, keeps that cache useful. Rewriting the prefix during compaction can throw away cache reuse and put a summary call on the critical path, so the next request waits for the summarizer [[ev:deduction]]. [[fig:prefix-cache]] shows the difference.

::: figure {#fig:prefix-cache src="context-and-memory--prefix-cache"}
**Rewriting the prefix costs cache reuse and adds a wait.** Schematic, with illustrative event numbers. With a stable prefix, each request reuses everything the previous request sent. When compaction replaces old events with a summary, only the part before the summary is reused, and the request cannot start until the summary call returns, even though the new prompt is shorter.
:::

How large is the cost? The authors of CompactionBench, a Microsoft Research benchmark for compaction in long agent sessions, report that the 7.8% of sampled Copilot sessions that underwent compaction accounted for 44.2% of tokens ([Microsoft Research, November 2026](https://www.microsoft.com/en-us/research/publication/benchmarking-long-horizon-agent-context-compaction-with-compactionbench/)) [[ev:measured]]. This is an observational concentration in one deployment: long, hard sessions are already more likely to compact, so the figure does not say compaction caused the tokens ([[fig:compaction-share]] in [[cht:case-context]]). Their separate APEC experiment prepares incremental summaries in the background and appends them to a stable prefix. The controlled evaluation and the production observation use different denominators, so their numbers should not be combined.

If you measure such an optimization, record:

- **foreground wait**, the time the next step spends waiting for a summary;
- **extra background tokens** spent preparing summaries;
- **cache hits**;
- **the rate of acting on old facts**, since a summary prepared early may be out of date when it is used; and
- **work abandoned** before a prepared summary was needed, which is summary work paid for and never used.

## Remove memory aids when the model changes

Anthropic's 2025 long-running coding harness used an initializer, a feature list, progress notes, small increments of work and fresh sessions ([long-running agents, November 2025](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)) [[ev:builder]]. Its March 2026 account describes dropping explicit context resets for a different model, and later simplifying sprint boundaries ([long-running application development, March 2026](https://www.anthropic.com/research/harness-design-long-running-apps)) [[ev:builder]]. These are builder reports in which both the models and the tasks changed, so they do not isolate the effect of any one aid.

The lesson is to **test removing each learned aid when you upgrade the model.** An aid that compensated for one model's weakness can cost context and attention with the next. Product invariants are different. Authorization and receipt identity still need an application owner, even if a new model usually respects them unaided. [[cht:observability-and-cost]] covers upgrade testing.

## An alternative: let the model query the corpus

Instead of putting everything in the context, the model can query an external corpus with code. Recursive Language Models store the prompt as an environment object. The model inspects slices of it and invokes subcalls, further model calls on those slices ([original RLM paper, December 2025](https://arxiv.org/abs/2512.24601)) [[ev:measured]]. This can make a targeted aggregate, such as counting how often something appears across a large corpus, cheaper than resending the whole corpus. It also hands retrieval planning to the model: the model now decides what to look at. A reimplementation study separates successful decomposition from excessive recursive calls ([reproduction, March 2026](https://arxiv.org/abs/2603.02615)) [[ev:measured]].

A fair baseline for this approach [[ev:design]]:

- includes programmatic access with subcalls disabled, so you can tell how much of any gain comes from the subcalls;
- counts all child inference and tool work, not only the top-level call; and
- tests questions that need evidence spread across the corpus, where one targeted lookup is not enough.

Retrieval over a static corpus does not settle how to refresh information in a world that changes. That question belongs to the staleness test and to the invalidation rules above.

::: takeaways
- Ask which bytes reached the failed decision. The model input is a projection of other stores, and each store has its own authority, lifetime, precision and cost.
- A summarizer cannot recover a field missing from its input. Project the fields needed to resume into typed state when they arrive, and keep the original inspectable.
- Test both loss and staleness, and judge each by the side effect, not by what the agent says it remembers. Good memory can make a stale action reproducible.
- Decide which store wins each kind of conflict, persist unresolved obligations along with files, and bind evidence to the revision it observed.
- Compaction has a compute cost. Measure cache reuse, foreground wait and acting on old facts, not just accuracy.
- Retest each memory aid when the model changes, but keep product invariants such as authorization and receipt identity in the application.
:::

## Check your understanding

::: exercise
A receipt arrives as a structured tool-result field. Under ADK v1.20.0's formatter, why could the next summary miss it no matter which summarization model you use?

---

Because the receipt is removed before the summarization model is called. The v1.20.0 formatter turned the window of events into text by appending each event's author and any nonempty text. A function response made only of structured fields has no text, so nothing from it reached the summarizer's input. A better summarizer would write a better summary of the same text, which still contains no receipt. The fix is upstream of the summarizer: project the receipt's fields into typed state when it arrives, or change the formatter, and then test with an end-to-end task that needs the field.
:::

::: exercise
Describe a memory system that passes the loss test but fails the staleness test.

---

One that keeps every receipt faithfully, for example by writing the job ID, status and output location to typed state as soon as the receipt arrives, but does not record the revision of the input the job used, or never compares it with the current revision before acting. After compaction it resumes correctly without resubmitting, so it passes the loss test. But if the user edits the scene after the render finished, the system still holds a valid-looking receipt for a finished render and publishes it. It fails the staleness test. To pass, it needs source precedence (a fresh read of the scene outranks the remembered receipt) and a freshness check at the publish step.
:::

::: exercise
A summary says "project builds" and the latest compiler output shows an error. Which wins, and why?

---

The compiler output at the tested revision wins. The compiler observed the code at a known revision; the summary is a model's paraphrase of an earlier conversation, written at some earlier time and possibly about an earlier revision. Under source precedence, the direct observation of the artifact outranks a remembered claim about it. The summary may well have been accurate when it was written, which is exactly the staleness failure.
:::

::: exercise
Why can a rewrite of the prompt prefix during compaction increase latency even if it shortens the prompt?

---

Providers can reuse the processed form of a prompt's prefix when a new request begins with the same tokens. When compaction replaces old events with a summary near the start of the prompt, everything after the change no longer matches the cached prefix, so it must be processed again. And the summary has to be produced by a separate model call before the next request can be sent, which puts that call on the critical path. A shorter prompt that is mostly uncached, plus a wait for the summarizer, can take longer than a longer prompt that is mostly cached. That is why the chapter suggests measuring foreground wait and cache hits, not just prompt length.
:::

::: exercise
A coding agent edits a file and is about to run the project's acceptance tests when its session is restarted. On resume, it reports the task as done. Using this chapter, say what went wrong and what you would persist.

---

The file survived the restart, but the obligation to check it did not: "run the acceptance tests against this edit" lived only in the conversation. The fix is to persist unresolved obligations, with references to the evidence they need (which edit, at which revision, which tests), in a durable record, and to rebuild the model's view from that record on resume. A longer summary is not a reliable fix, because it may also preserve stale assumptions. Then test it the way the chapter describes: interrupt after an edit but before its acceptance check, and see whether the resumed agent runs the check.
:::

## Sources

- Python ADK v1.20.0: [window selection](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/apps/compaction.py#L109-L200), [event filtering](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/flows/llm_flows/contents.py#L254-L438) and [the historical formatter](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/apps/llm_event_summarizer.py#L73-L135); and the [ADK design account, 4 December 2025](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/).
- Later ADK changes: [June 2026](https://github.com/google/adk-python/commit/bdb558262489), [September 2026](https://github.com/google/adk-python/commit/b562ef4de858), and [the formatter at the 10 December 2026 snapshot](https://github.com/google/adk-python/blob/e54d6a9d90195aa2d1fd251f4a65b1787e2c821d/src/google/adk/apps/llm_event_summarizer.py#L62-L126).
- Codex: [history normalization](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/context_manager/normalize.rs#L14-L95) and [compaction](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/compact_remote.rs#L43-L81).
- [Remembering Is Not Being Right](https://arxiv.org/html/2612.11030v1) (preprint, December 2026), §§2 and 4: event tapes, memory edits and rebuild advice.
- [Build Systems à la Carte](https://www.microsoft.com/en-us/research/publication/build-systems-la-carte/) (2018): scheduling separated from deciding what to rebuild.
- [CompactionBench](https://www.microsoft.com/en-us/research/publication/benchmarking-long-horizon-agent-context-compaction-with-compactionbench/) (Microsoft Research, November 2026): compaction's share of sessions and tokens, and the APEC experiment.
- Anthropic: [effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) (November 2025) and [harness design for long-running application development](https://www.anthropic.com/research/harness-design-long-running-apps) (March 2026).
- [Recursive Language Models](https://arxiv.org/abs/2512.24601) (December 2025) and the [reimplementation study](https://arxiv.org/abs/2603.02615) (March 2026).
- [[cht:case-context]] and [[cht:case-search-skills]], the case studies behind this chapter.
