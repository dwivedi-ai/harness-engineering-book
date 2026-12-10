---
summary: >-
  What a model sees on a call is a view computed from several stores, each with its own authority,
  lifetime and cost. In Google ADK v1.20.0, a receipt held only in a structured tool result never
  reached the compaction summarizer, so no summarizer could have kept it; a later version passes tool
  results but keeps only the first 2,000 characters of a long one. Research on fixed event tapes shows
  the opposite risk: good memory carries a wrong fact into the next action just as faithfully. A
  harness has to test for both loss and staleness, and decide which store is the authority for each fact.
---

Imagine a long agent session in which, early on, the agent submitted a render job. The render tool returned a receipt: a structured result containing the job's ID. Hours later, the session has grown too long for the model's context window, so the harness has replaced the older part of the history with a summary. Now the user asks the agent to check on the render. The agent has no job ID in front of it. It may decide that the render was never submitted, and submit it again.

Where did the receipt go? The session store still holds the original event, byte for byte. An auditor reading the raw session would find the job ID immediately. But the model did not see the raw session. It saw a view built from it, and somewhere between the store and that view, the receipt fell out. To debug this, you have to ask a precise question: **which bytes reached the decision that failed?**

This chapter is a case study of that question. What a model sees on a given call is a *view* assembled from many stores: the application database, the session, retrieved artifacts, generated summaries. Those stores differ in authority (who may change a fact), lifetime, precision and cost. The chapter traces how one framework, Google's Agent Development Kit (ADK), compacts long sessions, and shows by reading its code exactly where a receipt like the one above could disappear. It then looks at research on what good memory can and cannot fix. The surprising lesson is that better retention at one boundary can make an obsolete fact *more* durable, not less. [[cht:context-and-memory]] introduced these ideas in general; this chapter works through the evidence in detail. It continues from [[cht:case-execution]], which was about receipts and intents in durable runs.

## The question

The question has two parts. When an agent makes a wrong decision, which bytes reached that decision? And for each fact the agent relies on, which store is the authority?

The first part is a debugging question. It asks you to reconstruct the exact model input of the failing call, not the session as a whole. The second part is a design question. A fact such as "the render was submitted as job J" may appear in the session log, in a summary, in an operation ledger and at the render service. When these disagree, one of them must win, and the harness has to know which.

## Background

### Compaction

A model can only read a limited amount of input on each call, called its **context window**. Long agent sessions outgrow it. Harnesses respond with [[g:compaction]]: they replace a stretch of old history with a shorter summary, usually written by another model call. Compaction saves tokens, but it loses detail. What it loses depends on exactly what the summarizer is given, and as this chapter shows, that can be decided by ordinary formatting code that runs before any model is involved.

### Google ADK

**Google ADK** (Agent Development Kit) is an open-source Python framework for building agents. In ADK, a session is a list of **events**: user messages, model replies, tool calls and tool results. Each event has an author and one or more *parts*; a part can hold text, or a structured payload such as a tool call or a tool response. Before each model call, ADK builds the model-facing history from those events. The history the model receives is therefore computed from the session, not identical to it.

### Two terms

Two terms are used throughout.

**Provenance** is where a fact came from and which version of the source it reflects. "Job J was accepted" has a provenance: the render service's response, at a particular time, to a particular request.

A [[g:projection]] is a derived view of stored data, shaped for one consumer. The history sent to the model is a projection of the session. So is the text sent to a summarizer. A projection can leave things out, and a leaving-out decision made for one consumer can hurt another.

## How ADK compacts a session

This section traces Python ADK v1.20.0, released 3 December 2025, from its source code [[ev:source]]. Google published a design account of ADK's context architecture the next day [[ev:builder]].

::: figure {#fig:adk-pipeline src="case-context--adk-pipeline" wide}
**Compaction in ADK v1.20.0.** The top path builds a summary: the runner picks a window of recent events, a formatter turns them into text, a summarizer model writes a summary, and the summary is appended to the session as a compaction event. The bottom path builds the next model call from the session, substituting summaries for the history they cover. An auditor reading the raw session sees something different from what the model receives.
:::

Compaction runs in four steps:

1. **Pick a window.** The runner counts the new invocations since the last compacted interval. (An invocation is one round of user input and the agent's response to it.)
2. **Summarize.** It builds a window of those events, with a configurable overlap with the previous window, and asks the event summarizer for a summary event.
3. **Persist.** It appends that summary event to the session. The original events are not deleted.
4. **Project.** Before the next model call, a separate component, the contents processor, builds the model-facing history. It filters events by branch and type, substitutes the compacted content for the history that the summary covers, and places asynchronous tool responses next to the tool calls they answer.

The consequence is easy to state and easy to forget. **An auditor reading raw events and the model receiving its next request can see different information, even with an intact session store.** Keeping every event does not mean the model can use every event. Whatever the projection substitutes or filters out is gone from the model's point of view.

## What the evidence shows

### A structured receipt could vanish before summarization

The most consequential line in this historical version is not in the summarizer model. It is in the **formatter**, the code that turns the window of events into the text the summarizer reads. The formatter walks each event's parts and appends the author's name and any nonempty text [[ev:source]]. A tool response made only of structured fields has no text, so it never appears in the formatter's output.

Here is a sketch of that logic. It is a simplified illustration of what the source does, not ADK's actual code:

```text
summary_input = []
for event in window:
    for part in event.parts:
        if part.text:                                   # only nonempty text is kept
            summary_input.append(event.author + ": " + part.text)
# A part holding only a structured tool response has no text,
# so nothing from it reaches summary_input.
```

::: example A receipt that never reaches the summarizer
A tool returns a job receipt as a structured field: `{"job_id": "J-4812", "status": "accepted"}`. The agent then writes a short text reply: "The render is submitted." When compaction runs, the formatter produces the user's request and the agent's reply, but nothing from the tool response. The job ID disappears **before** the summarizer model is even called.

No smarter or more verbose summarizer can recover information that was never in its input. A better summarization model would write a better summary of the same text, which still contains no job ID. Another projection, or a later plain-text message that happened to repeat the ID, might still carry the receipt. But compaction alone would not.
:::

This conclusion follows from reading the formatter. How often it happens in real sessions is unknown: the study did not measure it.

::: figure {#fig:formatter src="case-context--formatter" wide}
**What reaches the summarizer, in two versions of ADK (schematic).** The session holds a structured receipt. The v1.20.0 formatter passes only text parts, so the receipt is dropped. The December 2026 formatter passes tool calls and responses as text, so a short receipt survives, but it keeps only the first 2,000 characters of an overlong tool payload, so a receipt near the end of a long result is cut off.
:::

### The implementation changed

ADK did not stay at v1.20.0. The study traced the later history of the same code [[ev:source]]:

::: table {#tab:adk-changes}
**Changes to what ADK's compaction input contains.** From the commit history and the formatter at the 10 December 2026 snapshot.

| Date | Change |
| --- | --- |
| June 2026 | Compaction input includes tool calls and tool responses |
| September 2026 | Credential-request events are excluded from compaction input |
| 10 December 2026 snapshot | The formatter includes tool names, turns arguments and responses into strings, and keeps the first 2,000 characters of each overlong tool payload, followed by a truncation marker |
:::

With the December formatter, the example above behaves differently. A short tool result, such as the two-field receipt, now reaches the summarizer as text. But a receipt at the *tail* of a long result does not. If a render tool returns a 5,000-character log with the job ID on its last line, only the first 2,000 characters are passed on, and the job ID is cut off. A short result and a receipt at the end of a long result now have very different chances of survival.

Passing structured data improves coverage, but it has a cost on the other side. Tool arguments and responses can contain things that should not be copied into a summary, such as credentials or personal data. Once a formatter passes structured data, explicit redaction becomes more important.

There is a limit to what reading this code can show. The code shows what can *reach* the summary call. It cannot show whether the summary actually kept the field, or whether the next action used it correctly. Only an end-to-end task, in which a receipt must survive a compaction and then be used, can show that.

### Good memory can make a wrong action reproducible

The ADK case is about **loss**: a fact the agent needs disappears. A December 2026 preprint, *Remembering Is Not Being Right*, studies the opposite problem: a fact that is kept faithfully but is wrong [[ev:measured]].

The authors built fixed, synthetic **event tapes**. An event tape is a scripted stream of events that the agent reads one after another and must act on. For each case, the correct action can depend on the entire preceding history, and an independent state machine computes what the right answer is. Because the tape is fixed, the researchers can fork a run at any point and compare two continuations, even when the agent behaves differently in each. This makes controlled interventions possible: change one thing in the agent's memory, and see whether the next action changes.

Two findings matter here.

**Edited memory propagates.** In one Sonnet/Codex setup, the researchers changed a counter in a structured memory record in 30 cases. The agent's next action carried the changed value in 23 of them. Without the edit, 3 of 90 matched-sign comparisons showed it. In other words, the agent trusted its structured memory. That is what you want when the memory is right. When the memory is wrong, the same trust carries the error forward into the next action, reproducibly.

**Rechecking can hurt or help.** In another model and harness pair, the researchers advised the agent to rebuild its state from the source instead of trusting its memory. On its own, this advice *reduced* strict accuracy from 42.4% to 22.2%. With daily compaction, the same comparison went the other way, from 75.9% to 84.8%. Rechecking cost attention and context in one condition and helped in the other.

::: figure {#fig:recheck src="case-context--recheck"}
**The same advice moved accuracy in opposite directions.** Strict accuracy without (grey) and with (blue) advice to rebuild state from the source, in one model and harness pair, as reported in the preprint. Without daily compaction the advice cut accuracy roughly in half; with daily compaction it raised accuracy. The second contrast rests on one run per tape across three tapes. [[ev:measured]]
:::

These are early results on scripted event streams whose future does not depend on what the agent does. In real interactive work, the agent's actions change what happens next. The second contrast also used only one run per tape, across three tapes. So the results show that the effect of rechecking depends on the memory policy it is combined with; they do not establish a universal compaction frequency for interactive work.

### Two failure tests: loss and staleness

The ADK case and the preprint together suggest two tests that any memory design should pass. They test different failures, and the study recommends running both [[ev:design]].

1. **Loss.** Put the right receipt in the original event stream, compact, then ask the agent to resume the task *without* resubmitting. If it resubmits, the receipt was lost or ignored somewhere between the store and the action.
2. **Staleness.** Keep the original receipt and the summary perfectly intact, change the artifact afterwards (for example, edit the file the render was made from), then ask the agent to publish. If it publishes the old render, it relied on a fact that was true when recorded and is no longer true.

::: figure {#fig:loss-staleness src="case-context--loss-staleness" wide}
**Two tests for a memory design.** The loss test checks that a needed fact survives compaction. The staleness test checks that a fact which survived perfectly is not used after the world changed. A memory system can pass the first and fail the second.
:::

A memory system can pass the first test and fail the second. Without a freshness check, a system that is very good at retention is more likely to fail the staleness test, because it keeps the old fact so reliably [[ev:deduction]]. Passing the staleness test needs two things memory alone cannot supply: **source precedence** (a rule that a fresh read of the artifact outranks a remembered fact about it) and a **freshness check** at the moment of action (re-reading the artifact's revision right before publishing). To evaluate this, look at the [[g:side-effect|side effect]] the agent produced and the revision it touched. A memory quiz, which asks the agent what it remembers, would never observe this behavior, because the agent remembers correctly. It is the world that changed.

### Long sessions cost compute, not just accuracy

Compaction also changes what a session costs to run. Model providers can cache the processed form of a prompt's beginning and reuse it on the next call, as long as that beginning (the *prefix*) is byte-for-byte the same. An append-only history, or one with a stable leading prefix, keeps that cache useful: each new call reuses everything before the newest events. Rewriting that prefix during compaction can throw away the cache reuse. It can also put a summary call on the critical path, so the user waits for a summarizer before the agent can continue.

How much does this matter? The authors of CompactionBench, at Microsoft Research, report that the 7.8% of sampled Copilot sessions that underwent compaction accounted for 44.2% of tokens [[ev:measured]]. A small share of sessions uses a large share of compute.

::: figure {#fig:compaction-share src="case-context--compaction-share"}
**Sessions that compacted were few but used a large share of tokens.** Share of sampled Copilot sessions, and share of their tokens, by whether the session underwent compaction, as reported by the CompactionBench authors. This is an observational figure from a deployment, where long, hard sessions are already more likely to compact. [[ev:measured]]
:::

Read this figure carefully. It is an observation from a deployment, not an experiment. Long, hard sessions are already more likely to compact, and they use many tokens for that reason alone, so the figure does not say compaction caused the extra tokens. The same authors ran a separate controlled experiment with a method called APEC, which prepares incremental summaries in the background and appends them to a stable prefix. The design aims to keep the cached prefix and to keep the summary call off the critical path [[ev:deduction]]. The controlled evaluation and the production observation have different denominators, so their numbers should not be combined.

If you measure an optimization like this in your own harness, the study recommends recording five things [[ev:design]]:

- the foreground wait, which is the time the user or the agent spends waiting for a summary
- the extra background tokens spent preparing summaries
- cache hits
- the rate at which the agent acts on old facts
- work abandoned before a prepared summary was needed, which is summary work that was paid for and never used

### Learned aids change with the model

Memory aids are not permanent. Anthropic's 2025 harness for long-running coding agents used an initializer, a feature list, progress notes, small increments of work and fresh sessions [[ev:builder]]. Its March 2026 account describes dropping explicit context resets when it moved to a different model, and later simplifying the boundaries between work sprints [[ev:builder]].

These are builder experiments in which both the models and the tasks changed, so they do not isolate the effect of any one aid. They do suggest a practice: when you upgrade the model, test removing each learned aid, because an aid that compensated for an older model's weakness may now cost more than it helps. But some things are not aids. Product invariants, such as authorization and receipt identity, still need an owner in the application, even if a new model usually respects them unaided. "Usually" is not a guarantee.

### Letting the model query its context

A different approach avoids putting everything into the context window at all. **Recursive Language Models (RLMs)**, proposed in a December 2025 paper, store the prompt as an object in an environment that the model can program against [[ev:measured]]. The model can inspect slices of it and make sub-calls to other model instances on those slices. This can make a targeted aggregate (for example, counting how often something appears across a large corpus) cheaper than sending the whole corpus to the model repeatedly. It also hands retrieval planning to the model: the model now decides what to look at.

A reimplementation study from March 2026 distinguishes successful decomposition, where the model splits the work sensibly, from excessive recursive calls, where it spends calls without benefit [[ev:measured]].

A fair comparison for this approach would include three things [[ev:design]]. It would include a baseline with programmatic access but sub-calls disabled, so you can tell how much of the gain comes from the sub-calls. It would count all child inference and tool work, not only the top-level call. And it would test questions whose evidence is spread across the corpus, where a single targeted lookup is not enough. Note also that retrieval from a static corpus does not answer the question this chapter cares most about: how to refresh information in a world that keeps changing.

## Lessons for harness builders

### Project what you need to resume, at the moment it arrives

The ADK case shows that you cannot count on a summary to carry the fields needed to resume an action. The study recommends capturing those fields directly [[ev:design]]:

- When a receipt arrives, copy the few fields needed to resume the action into **typed state**: a structured record with named fields, kept outside the conversation. Attach a reference to the event the fields came from, and the revision of the artifact the action applied to.
- Give the model a narrative summary for orientation, plus a way to inspect the primary observations (the original events and tool results) when it needs exact values.
- Test the projection with the required field at **both ends** of a long tool result. A field at the start and a field at the end can have very different fates, as the December 2026 formatter shows.
- For a screenshot, store a durable, versioned image. If the current pixels matter, request a fresh render rather than reusing the stored one. Keeping every screenshot forever has privacy, storage and stale-observation costs, so choose how long to retain images by task and by who may access them.

### Decide which store is the authority for each kind of information

Different kinds of information need different owners. The table gives a suitable authority for each kind, what to put in a model call, and when to invalidate or discard it [[ev:design]].

::: table {#tab:authority wide}
**Which store should own each kind of information.** The model call gets a small, current extract; the authority holds the full record and decides conflicts.

| Information | Suitable authority | What to put in a model call | Invalidation or retention rule |
| --- | --- | --- | --- |
| User constraints and grants | Application-owned task record, scoped to the user and run | Current constraints plus a pointer to the original instruction | A newer user direction revokes older grants |
| Mutable project facts | Versioned artifact or a live read of the world | Relevant snapshot with revision and observation time | Reread or compare revisions before dependent writes |
| Large evidence | Artifact store holding original bytes and provenance | A small crop, log excerpt or query result, plus a lookup handle | Keep the source while a decision or dispute depends on it |
| Plan, hypothesis, suspected defect | Agent-written working notes | A small active set, marked tentative | Retire when contradicted or when the task changes |
| Tool intent and receipt | Durable operation ledger plus provider identity | Status, input identity, receipt and unresolved effect | Recovery respects provider retention and final status |
| Reusable procedure | Versioned skill with preconditions, dependencies and validation cases | Relevant description and callable interface | Revalidate after tool or environment changes |
:::

This does not mean building six databases. One store can hold several of these. It does mean knowing which writer can change each field, and which store wins a conflict. Three examples of source precedence:

- For a compiler error, the compiler output at the tested revision outranks a summary saying the project builds. The compiler observed the code; the summary observed a conversation about the code.
- For creative intent, the user's latest preference can override an earlier accepted example. The user is the authority on what they want, and they are allowed to change their mind.
- For a publish action, the application's authorization check controls the operation, even if the conversation contains a conflicting instruction. Text in the conversation cannot grant rights the application has not granted.

Two rows of the table connect to other case studies. Intents and receipts are the subject of [[cht:case-execution]], and versioned skills are the subject of [[cht:case-search-skills]].

## Limits of the evidence

The ADK findings come from reading source code at specific versions [[ev:source]]. They show what can reach the summarizer, not how often information is lost in practice.

The *Remembering Is Not Being Right* results are early and use scripted event streams whose future does not depend on the agent. One key contrast used one run per tape across three tapes [[ev:measured]].

The CompactionBench 7.8% and 44.2% figures are observational, and the authors' controlled experiment uses a different denominator [[ev:measured]].

The Anthropic long-running harness accounts are builder reports in which both the models and the tasks changed [[ev:builder]].

::: takeaways
- Debug a context failure by asking which bytes reached the failing decision. The model's input is a projection of other stores, and it can differ from the session an auditor reads.
- A summarizer cannot keep what its formatter never gave it. In ADK v1.20.0, a receipt held only in a structured tool result was dropped before any model ran, so inspect the input to compaction, not just its output.
- Fixes change the failure rather than remove it: the December 2026 formatter passes tool results but keeps only the first 2,000 characters of a long one, so test with the needed field at both ends of a long result.
- Test both loss (a needed fact disappears) and staleness (a fact survives after it stopped being true). Good memory makes a wrong fact reproducible, and only source precedence and a freshness check at the moment of action catch staleness.
- Copy resume-critical fields into typed state with an event reference and an artifact revision, instead of relying on narrative summaries.
- Compaction has compute costs too: lost cache reuse, background tokens and foreground waits. In one deployment, the 7.8% of sampled sessions that compacted accounted for 44.2% of tokens.
- Decide which store is the authority for each kind of information, and which store wins a conflict.
:::

## Check your understanding

::: exercise
A receipt arrives as a structured tool-result field. Under ADK v1.20.0's formatter, why could the next summary miss it no matter which summarization model you use?

---

Because the formatter, which runs before the summarizer, only appends the author's name and nonempty text from each event part. A tool response made only of structured fields has no text, so the formatter emits nothing for it. The summarizer's input therefore contains no receipt. A stronger or more verbose summarization model can only summarize what it is given, so it cannot recover the job ID. The fix has to be upstream: change the formatter, or copy the receipt into typed state when it arrives.
:::

::: exercise
You upgrade to the December 2026 version of ADK. Your render tool returns a long log, and the job ID is printed on its last line. Is the receipt now safe across compaction? How would you test it?

---

Not necessarily. The December formatter passes tool responses as text, but it keeps only the first 2,000 characters of an overlong payload, followed by a truncation marker. A job ID on the last line of a long log is cut off. To test it, run the loss test with the field placed at the start and, separately, at the end of a long result: compact, then ask the agent to resume without resubmitting. Even if the field reaches the summarizer, only this end-to-end test shows whether the summary kept it and the next action used it. The reliable fix is to copy the job ID into typed state as soon as the tool returns.
:::

::: exercise
Describe a memory system that passes the loss test but fails the staleness test.

---

A system that records every receipt and summary faithfully and always trusts them. After compaction it still knows "render R7 was made from revision 12 of the title card and accepted as job J", so it resumes correctly without resubmitting and passes the loss test. But if someone edits the title card to revision 13 and then asks the agent to publish, the system trusts its accurate memory of an old state and publishes render R7, which no longer matches the artifact. It fails the staleness test. Passing it needs source precedence (the artifact's current revision outranks the remembered one) and a freshness check right before the publish action.
:::

::: exercise
A summary says "the project builds", and the latest compiler output shows an error. Which wins, and why?

---

The compiler output at the tested revision wins. It is a direct observation of the code by the authority on whether the code compiles. The summary is a model's description of a conversation, written at some earlier time, and it may describe an older revision. In the authority table, mutable project facts belong to the versioned artifact or a live read of the world, and the rule is to reread or compare revisions before acting on them.
:::

::: exercise
Why can rewriting the start of the prompt during compaction increase latency and cost, even though it makes the prompt shorter?

---

Providers can reuse cached processing of a prompt prefix only if the prefix is unchanged. An append-only history keeps the prefix stable, so each call reuses most of the previous one. Rewriting the prefix with a new summary invalidates that cache, so the next call must process the whole (shorter) prompt from scratch. In addition, if the summary is written synchronously, the summarizer call sits on the critical path, and the user waits for it. This is why approaches such as APEC prepare summaries in the background and append them to a stable prefix, and why you should measure foreground wait and cache hits, not only token counts.
:::

## Sources

- Google, [Architecting an efficient, context-aware multi-agent framework for production](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/) (4 December 2025), the ADK design account.
- Google ADK v1.20.0 source: [window selection and persistence](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/apps/compaction.py#L109-L200), [compaction and event filtering in the contents processor](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/flows/llm_flows/contents.py#L254-L438) and the [historical formatter](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/apps/llm_event_summarizer.py#L73-L135).
- Google ADK later changes: the [June 2026 commit](https://github.com/google/adk-python/commit/bdb558262489) adding tool calls and responses, the [September 2026 commit](https://github.com/google/adk-python/commit/b562ef4de858) excluding credential requests, and the [December 2026 formatter](https://github.com/google/adk-python/blob/e54d6a9d90195aa2d1fd251f4a65b1787e2c821d/src/google/adk/apps/llm_event_summarizer.py#L62-L126).
- [Remembering Is Not Being Right](https://arxiv.org/html/2612.11030v1#S4) (preprint, 7 December 2026), §§2 and 4, on event tapes, memory edits and rechecking.
- Liu et al., [CompactionBench](https://www.microsoft.com/en-us/research/publication/benchmarking-long-horizon-agent-context-compaction-with-compactionbench/) (Microsoft Research, November 2026), with the Copilot token concentration and the APEC experiment.
- Anthropic, [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) (November 2025) and [Harness design for long-running application development](https://www.anthropic.com/research/harness-design-long-running-apps) (March 2026), builder reports.
- [Recursive Language Models](https://arxiv.org/abs/2512.24601) (December 2025) and the [RLM reproduction study](https://arxiv.org/abs/2603.02615) (March 2026).
- Related chapters: [[cht:context-and-memory]] for the general treatment, [[cht:evaluating-harnesses]] for a forked test of a proposed operation ledger, and [[cht:worked-example]] for keeping revision, intent, obligation and receipt small enough to check.
