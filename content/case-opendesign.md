---
summary: >-
  OpenDesign does not build its own design agent. It turns a coding agent the user already has,
  such as Claude Code or Codex, into a design workspace by adding skills, a brand file, a local
  daemon and a host-side deliverable validator. The validator's check that the entry file was
  touched by this run catches a realistic failure on revision requests, when yesterday's page
  still opens. But structural checks say nothing about visual quality, which is what early users
  judged the product on.
---

Suppose your team already pays for a coding agent such as Claude Code or Codex, and it has a brand guide. Now it wants an agent that produces branded launch pages, slide decks and short motion pieces. You could build a design agent from scratch: a model loop, tools for editing, a renderer, a review interface. Or you could take the coding agent you already have, which can already read and write files and run commands, and build a design product around it.

OpenDesign takes the second route. It wraps an existing coding agent in a workspace that supplies design instructions, brand guidance and a check on what the agent delivered. That makes it a compact example of a pattern that appears throughout this book: building a domain product as a harness around a general-purpose worker. This chapter explains how OpenDesign does that, which design choices it makes, and what those choices cost.

It is a useful contrast with [[cht:case-design]]. There, the tldraw agent worked inside a native editor, where every shape has an ID that an edit can address. Here, the worker writes files, and the deliverable is whatever those files contain. The question shifts from "did the agent change the right object?" to a more basic one: "did the agent deliver anything, and is it the thing we asked for?" [[cht:verification]] argued that a "task complete" event does not show that the delivered work is usable; this chapter shows one host acting on that. The book's part on building on existing agents, starting with [[cht:existing-agents]], covers the general choice of embedding an agent such as Claude Code ([[ch:claude-code-worker]]) or Codex ([[ch:codex-worker]]) as a worker.

::: note Scope of this case study
This is a quick case study dated December 10, 2026. It draws on OpenDesign's documentation, its source code at one pinned revision, and firsthand user reports. It did not include a live generation or a matched product trial.
:::

## The question

If you already have a capable coding agent, what does a host need to add to turn it into a design tool? And once the agent says "done," how does the host know it delivered the right thing?

The second question is the harder one. A coding agent's turn ends when the model stops calling tools and reports a result. That report is a claim by the worker. The host, the application around the worker, has to decide whether to believe it.

## Background

### What OpenDesign is

OpenDesign is an open-source, local-first design workspace from nexu-io ([official FAQ](https://open-design.ai/faq/), [project repository and workflow demonstrations](https://github.com/nexu-io/open-design)) [[ev:docs]]. Local-first means it runs on the user's own machine, and the project lives there as ordinary files.

It does not generate designs itself. The generation is done by a coding agent that the user chooses. A coding agent, in this sense, is a program that runs a language model in a loop with tools for reading files, editing files and running commands inside a project directory. Claude Code (from Anthropic) and Codex (from OpenAI) are two such agents. They were built for software work, but OpenDesign's deliverables, including web prototypes, decks and motion work, are stored as project files, and writing project files is what a coding agent does.

### Terms

Five terms are used in the rest of the chapter.

- **Worker.** The coding agent that does the actual generation, for example Claude Code or Codex. The user picks it.
- **Skills.** Task-specific instructions that OpenDesign supplies to the worker for a given kind of deliverable, such as a web prototype or a deck.
- **`DESIGN.md`.** A project file that carries reusable brand guidance across tasks.
- **Daemon.** A local background process that connects the workspace to the worker and processes the results the worker produces.
- **Deliverable.** The output the user asked for, such as a web prototype, a deck or motion work, stored as project files. One file is the deliverable's **entry file**: the main file that opens the deliverable, such as the page a browser loads first.

## How it works

Follow one brief to its deliverable. Imagine a designer asking for a branded launch page. The steps are these [[ev:source]]:

1. The designer chooses a coding agent as the worker.
2. OpenDesign supplies task-specific instructions through skills, and reusable brand guidance through `DESIGN.md`.
3. The local daemon connects the workspace to the worker.
4. The worker writes a prototype into project files.
5. When the run succeeds, the daemon's [[g:finalizer|finalizer]] calls a separate deliverable validator ([successful-run finalizer](https://github.com/nexu-io/open-design/blob/5898d2fe6b4fe3696dac5b813a52a2ddeabbff45/apps/daemon/src/artifacts/successful-run-deliverable-finalization.ts)).
6. Outputs that the validator finds eligible go through syntax finalization.
7. The designer previews, shares and revises the files. Asking the worker for a change is a second design request, and that is where the validator's last check matters (see below).

::: figure {#fig:opendesign-flow src="case-opendesign--flow" wide}
**How OpenDesign builds a design workspace on a coding agent.** The worker, chosen by the designer, only generates: it reads the brief, the skills and `DESIGN.md`, and writes project files. Everything else belongs to the host. After a successful run, the daemon's validator checks the deliverable, eligible output is finalized, and the designer previews, shares and revises.
:::

Look at how the work is divided. The worker owns one thing: generation, turning a brief and some instructions into files. The host owns everything around it: which worker runs, what instructions and brand context it receives, how the workspace talks to it, what happens to its output, and how the designer sees and revises the result. In the terms of [[cht:what-is-a-harness]], OpenDesign is the [[g:agentic-application|agentic application]]: it defines the task, the format of the artifact and what counts as done. The coding agent brings its own loop of model calls and tool calls, but the host decides what goes into that loop and which of its outputs count as a deliverable [[ev:deduction]].

The same division of labor supports other deliverables, including decks and motion work.

::: source-note
The source describes step 6 only as "syntax finalization" of "eligible outputs." It does not say what syntax finalization does, or what makes an output eligible beyond passing the validator. It also does not say how the validator decides that the entry file was touched in the current run. This chapter reports these steps by name and does not guess at their mechanism.
:::

### What the validator checks

The validator can return distinct results for four problems ([deliverable validator, pinned revision](https://github.com/nexu-io/open-design/blob/5898d2fe6b4fe3696dac5b813a52a2ddeabbff45/apps/daemon/src/run-deliverable-validation.ts#L227-L365)) [[ev:source]]:

::: table {#tab:opendesign-validator}
**The four distinct results of OpenDesign's deliverable validator.** Each names a different way a worker can report success without delivering what was asked. [[ev:source]]

| Result | What went wrong |
| --- | --- |
| Missing output | The worker produced no deliverable. |
| Unreadable entry file | The main file exists but cannot be read. |
| Wrong artifact type | The output is not the kind of deliverable requested. |
| Entry untouched by the run | The designated entry file was not changed in this run. |
:::

Each result corresponds to a failure that a "done" message would hide. A worker can end its turn having produced nothing. It can produce a main file that cannot be opened. It can produce something, but of the wrong kind, for example a document when a web prototype was requested. And it can finish without having changed the entry file at all.

Distinct results matter as much as the checks themselves. A validator that returned a single "failed" would tell the designer and the host that something went wrong, but not what. Four separate results let the host respond to each differently and let anyone reading the run history see which failure happened [[ev:deduction]]. [[cht:actions-and-tools]] makes a related argument for tool writes, which should return [[g:typed-outcome|typed outcomes]] such as rejected, stale or applied rather than a bare success.

## What the evidence shows

### The "untouched entry" check matters on the second request

The last of the four checks is the most interesting, and it matters on the *second* design request, not the first [[ev:source]].

Suppose yesterday's run produced a working launch page. Today the designer asks for a change, and the worker edits an unrelated file instead of the page. Yesterday's page still opens. So a check that only asks "does a readable page exist?" would pass. The deliverable is present, readable and of the right type. It is just not today's work. Checking which entry the worker touched in this run exposes that mistake.

::: figure {#fig:opendesign-second-request src="case-opendesign--second-request"}
**Why freshness matters on a revision.** Yesterday's run left a working page. Today's run edited an unrelated file. A check for a readable page passes, because the old page still opens. Only the check that the entry was touched by this run catches the mistake.
:::

On the first request, the "missing output" check already covers most of this failure: if the worker writes nothing, there is no page [[ev:deduction]]. On a repeat request, the old artifact is still there, so existence stops being evidence of anything. The old page is the most likely false positive. This is a [[g:freshness]] problem: the evidence (a readable page exists) was true, but it was produced by an earlier run and says nothing about the current one. A related problem appeared in [[cht:case-design]], where VFLM's batch driver skipped any input whose answer image already existed, although a filename cannot show which model or font installation produced the file.

The study does not describe how OpenDesign decides that a file was touched. In general, a host can record something about the entry file before the run, such as a hash of its contents or its modification time, and compare it afterwards [[ev:deduction]]. A content hash is the stronger of the two, because a modification time can change without any change in content.

### What the validator cannot see

The check has a clear limit. A valid edit to the correct file can still leave a glass effect unconvincing, or change the wrong section of the page. The validator confirms that the worker touched the right deliverable. It does not confirm that the design is good, or that the change landed where the designer wanted it [[ev:source]].

This is not a flaw in the validator. It checks what can be checked cheaply from the files: presence, readability, type and freshness [[ev:deduction]]. Whether a glass effect is convincing is a question about the rendered result. Whether the change landed in the right section is a question about what the designer meant. In the terms of [[cht:case-design]], those need the evidence of pixels and of intent, and checks on files supply neither.

### What users reported

Two early firsthand accounts give a sense of what users judged the product on [[ev:firsthand]]:

- In a May 2026 [Hacker News discussion](https://news.ycombinator.com/item?id=48140859), the original poster used GPT-5.5 and found the output less polished and less consistent than Claude Design. Two respondents reported similar impressions.
- In another early account, a user trying to create an Android design system with Claude Code reported exhausting a five-hour usage allowance in ten minutes, after one of nine steps ([Reddit user account](https://www.reddit.com/r/SideProject/comments/1t1ziem/has_anyone_tried_open_design_yet/)).

These are firsthand accounts of particular tasks and configurations. Neither provides matched briefs, cost traces or measurements on the current version. They cannot tell you whether OpenDesign produces better or worse designs than an alternative. The clearest signal in them is *what* users judged the product on: visual consistency across outputs, and how much of a brief gets delivered within their budget. Neither of those is something the validator checks, and both depend on the worker.

## Lessons for harness builders

### Design choices and their trade-offs

Each of OpenDesign's main design choices buys something and leaves something open [[ev:deduction]].

::: table {#tab:opendesign-tradeoffs wide}
**OpenDesign's design choices, what each buys, and what each costs or leaves open.** The study's analysis from the source and the user reports. [[ev:deduction]]

| Choice | What it buys | What it costs or leaves open |
| --- | --- | --- |
| Bring your own coding agent as the worker | A team can use an existing subscription and switch workers while keeping the brief, brand guidance and prior artifacts. | Output quality and consistency depend on the chosen worker. Consistency across workers is still an empirical question. Users judged the product on exactly this. |
| Brand guidance in a project file (`DESIGN.md`) plus skills | Guidance is reusable and travels with the project, independent of the worker. | Guidance in a file is advice to the worker. It does not by itself verify the result. |
| Deliverables as project files | Files are easy to preview, share, revise and hand to another worker. | Revising one element means editing files. Approving individual edits on a canvas, or preserving local overrides on a shared component, needs addressable objects, as in a canvas-native editor. |
| A host-side validator after the worker reports success | The host does not take "done" on trust. It distinguishes missing, unreadable, wrong-type and untouched output. | It checks the deliverable's presence and freshness, not its visual quality or whether the right section changed. |
| Delegate generation entirely to the worker | The host supplies instructions, context and checks rather than its own generator. | Budget use depends on the worker and the task. One early user reported exhausting a five-hour allowance in ten minutes. |
:::

Two rows connect directly to earlier chapters.

The "deliverables as project files" row is the files-first counterpart of [[cht:case-design]]. In tldraw's native editor, each shape has an ID, so a review can approve or reject one edit to one object (and the tldraw experiment showed how hard even that is to get right). In a files-first workspace, the unit of change is a file. Approving one element's change, or keeping a local override on a shared component while the component itself is updated, needs the host to be able to address that element. Files make the deliverable easy to move around. They make fine-grained review harder.

The "brand guidance in a project file" row separates two things that are easy to conflate: putting guidance in front of a model, and checking that the result follows it. `DESIGN.md` does the first. None of the four validator results described above concerns the second; they cover whether the deliverable exists, can be read, has the right type and was touched in this run.

### Where a files-first workspace fits

For a team commissioning a working web prototype, with an existing coding-agent subscription and a brand guide, OpenDesign is a credible choice. For precise, object-level revision on a shared canvas, a native editor with addressable objects has more directly relevant primitives [[ev:deduction]].

Architecture gives grounds to prefer one workflow over another. It gives little basis for predicting which product will produce the better-looking first draft. That depends on the worker, the brief and the budget, and it can only be settled by a comparison like the one proposed below.

### General lessons

These four lessons carry over to any product built around a general-purpose worker [[ev:design]]:

- **Check the deliverable after the worker reports success.** A host-side validator is cheap, and it catches whole classes of silent failure: no output, an unreadable output, the wrong kind of output, and stale output.
- **Check freshness, not just existence.** On repeat requests, the old artifact is the most likely false positive. Tie each check to the current run.
- **Keep project context outside the worker.** Briefs, brand guidance and prior artifacts that live in the project make the worker replaceable. You can switch from one coding agent to another without losing the project.
- **Remember what the validator cannot see.** Structural checks do not judge design quality. If quality matters, and for a design product it is the main thing users judge, you need a separate check for it: a render inspected by a person, or a judged comparison.

## Limits of the evidence

- No live generation or matched product trial was run.
- The validator analysis comes from the source at one pinned revision. Later versions may check more, or differently.
- The user reports are a handful of firsthand accounts, with no matched briefs or cost traces.

### A comparison worth running

A fair comparison between OpenDesign and an alternative, such as a canvas-native design agent, would use a branded screen followed by a precise revision [[ev:proposed]]:

1. Give each product the same references, the same worker family and the same time budget.
2. Blind-rate the first render, so raters do not know which product made it.
3. Then ask for a change to one element that must preserve that element's two states (for example, normal and hover) and one intentional exception.
4. Measure whether the right artifact changed, whether a designer can make the next edit by hand, and how many times the designer had to intervene.

The first render measures the quality users judged in the early reports. The revision measures what the architecture should predict: whether the product can make a precise change without breaking what should stay the same.

::: takeaways
- OpenDesign turns a coding agent into a design workspace by adding skills, a brand file (`DESIGN.md`), a local daemon and a deliverable validator. The worker only generates; the host owns everything around it.
- The worker is replaceable because the brief, brand guidance and artifacts live in the project, not in the worker.
- After a successful run, the validator distinguishes four failures: missing output, an unreadable entry file, the wrong artifact type, and an entry file untouched by the run.
- The "entry untouched" result catches a realistic failure on revision requests: the worker edits the wrong file, and yesterday's page still opens, so a check for a readable page would pass.
- Structural validation says nothing about visual quality or whether the right section changed, which is what early users judged.
- Cost follows the chosen worker's loop. One early user reported exhausting a five-hour allowance in ten minutes.
:::

## Check your understanding

::: exercise
Why is "the entry file was untouched by this run" more useful on the second request than on the first?

---

On the first request there is no earlier deliverable, so if the worker fails to write the entry file, the "missing output" check already catches it: there is nothing to open. On the second request, yesterday's deliverable is still in the project. If the worker edits an unrelated file instead of the page, the old page still opens, is readable and has the right type, so every check about existence passes. Only a check tied to the current run, asking whether this run changed the entry, can tell today's work from yesterday's. On repeat requests, the old artifact is the most likely false positive.
:::

::: exercise
Name one design failure that would pass all four validator checks.

---

The worker edits the correct entry file, but changes the wrong section of the page: asked to update the hero headline, it rewrites the footer. The output exists, the entry file is readable, the artifact type is right, and the entry was touched in this run, so all four checks pass. Another example from the source is a visual effect, such as a glass effect, that is technically present but unconvincing. The validator confirms that the worker touched the right deliverable, not that the design is good or that the change landed where the designer wanted it.
:::

::: exercise
What would you need to log to compare OpenDesign's consistency across two different workers?

---

Enough to make the runs comparable and the outputs inspectable. For each run, log the worker and its version, the exact brief, the skills and the `DESIGN.md` content supplied (or their hashes), the project state before the run, the files the worker changed, the validator's result, the rendered output at a fixed size and in a pinned browser, and the cost (time, tokens or the worker's usage allowance consumed). Run the same briefs with the same project context on both workers, several times each, since generation varies from run to run. Then have raters judge visual consistency blind to the worker. The user reports in this chapter lacked exactly these things: matched briefs, cost traces and current-version measurements.
:::

::: exercise
A worker reports success, the validator passes, and the designer says the page still shows the old headline. Which of the validator's checks passed, why did none of them catch the problem, and what check would?

---

All four passed: there was output, the entry file was readable, it was the right type, and it was touched in this run, presumably because the worker changed some other part of the same file. None of them caught the problem because they check the deliverable's presence and freshness, not its content. A check that would catch it has to look at the content the designer asked about: before the run, record the requested change (here, the new headline text); after the run, look up the headline in the delivered page and compare it with the required text, then render the page and confirm the headline is visible. That is a content check tied to the brief, of the kind [[cht:case-design]] proposes in its edit contract.
:::

## Sources

- OpenDesign [official FAQ](https://open-design.ai/faq/) and the [nexu-io/open-design repository](https://github.com/nexu-io/open-design), with workflow demonstrations.
- OpenDesign [deliverable validator](https://github.com/nexu-io/open-design/blob/5898d2fe6b4fe3696dac5b813a52a2ddeabbff45/apps/daemon/src/run-deliverable-validation.ts#L227-L365) and [successful-run finalizer](https://github.com/nexu-io/open-design/blob/5898d2fe6b4fe3696dac5b813a52a2ddeabbff45/apps/daemon/src/artifacts/successful-run-deliverable-finalization.ts), at pinned revision `5898d2f`.
- [Hacker News discussion](https://news.ycombinator.com/item?id=48140859) (May 2026), firsthand accounts comparing output quality.
- [Reddit user account](https://www.reddit.com/r/SideProject/comments/1t1ziem/has_anyone_tried_open_design_yet/), a firsthand account of budget use with Claude Code.
- [[cht:case-design]], for the canvas-native alternative with addressable objects.
