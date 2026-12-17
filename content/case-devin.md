---
summary: >-
  Devin is built around one writer per session. Each session runs in its own microVM, which is
  snapshotted between external events. A human-approved plan comes before execution, a trained
  model compresses history, and a reviewer with a clean context checks the writer's pull
  requests. Since 2026 a cheaper sidekick agent with its own prompt cache does most of the token-heavy
  work. Cognition's published numbers show that model behavior and harness structure interact,
  so neither can be tuned alone, and much of the system's internals remain unpublished.
---

Answer.AI's engineers gave Devin 20 real tasks over a month in late 2024. Three succeeded, three were inconclusive and fourteen failed [[ev:firsthand]]. In one failure, Devin was asked to deploy several applications to a single Railway deployment, which Railway does not support. It never said so. Instead it "hallucinated some things" about Railway's features and worked on the task for more than a day. Eighteen months later, Cognition's own review of Devin said it "can't independently tackle an ambiguous coding project end-to-end like a senior engineer could", and that 67% of its pull requests were being merged, up from 34% a year earlier [[ev:builder]]. Between those two reports Cognition rebuilt most of the harness, and it published unusually detailed accounts of why.

This chapter takes Devin apart layer by layer from those accounts. **Devin** is Cognition's autonomous software-engineering agent. You give it a task in chat, Slack or an issue tracker, and it works in its own cloud machine until it opens a pull request. It is the most fully documented example of a commercial agent whose harness, its models and its benchmark are all built by one company. That makes it a useful case for three questions this book keeps returning to: who may write ([[cht:parallel-work]]), what survives an interruption ([[cht:execution-and-recovery]]) and what counts as done ([[cht:verification]]).

The chapter is a reconstruction from public sources. Cognition's posts and Devin's documentation are builder reports and vendor documentation, and the chapter labels them that way. Where the chapter connects documented pieces into a mechanism nobody has published, it says so and labels the step as deduction. The research report this chapter is written from, with every claim tagged and a log of which quotes were re-checked against the pages, is [[repo:DEVIN_HARNESS_DEEP_RESEARCH.md|the Devin deep-research report]] in the study repository.

## The question

How does an autonomous coding agent stay coherent over hours of work and hundreds of tool calls? How much of that coherence comes from the model and how much from the harness? And which of Devin's design choices carry over to a harness you build yourself?

## Background

### The company and its products

Cognition launched Devin in 2024. In 2025 it acquired Windsurf, an AI code editor whose agent was called Cascade. By late 2026 the products had merged: **Devin Desktop** is the renamed Windsurf editor, described as "the Agent Development Environment for local and cloud agents", and Cascade is labeled "Legacy" [[ev:docs]]. **Devin Local** is a command-line harness, "the Devin CLI agent harness with subagents, sandboxing, plan mode, worktrees, and permissions" [[ev:docs]]. The cloud Devin, the original product, runs each session on a remote machine.

Cognition also trains its own coding models, the SWE series (SWE-1.5 in 2025, SWE-2 and its variants in 2026). And it publishes its own benchmark, FrontierCode, which scores whether a patch would be merged rather than only whether tests pass. So unlike most of the systems in this book, Devin's harness, the models it runs and the benchmark it is measured on are all built by one company.

### Sources and their limits

The evidence comes from four kinds of source:

- **Cognition's engineering posts** from 2025 and 2026. They describe the multi-agent stance, context management, the cloud machines, the two-model design called Fusion, the SWE models and FrontierCode.
- **Devin's documentation**, for the user-facing features: Knowledge, Playbooks, Skills, DeepWiki, the CLI, handoff, the sandbox and the permission modes.
- **Independent field reports**, from Answer.AI, a Stanford researcher and a developer blog, and **independent security research**, from Johann Rehberger.
- **The research literature** on how tool interfaces affect agents, mainly SWE-agent and Aider. [[cht:actions-and-tools]] and [[cht:case-coding]] cover these in more depth.

The independent field reports are older (early 2025) or small (10 or 20 tasks). Most of the 2026 numbers are Cognition's own measurements on its own benchmark. The chapter keeps that in view throughout.

::: note What the source brief left open
The research brief behind this chapter arrived cut off partway through its third research thread, and its fourth thread was missing. The scope of the sections on codebase knowledge, the local runtime, security, and the comparison with other harnesses was therefore set by the research coordinator's defaults, not by the original brief. The research report records this.
:::

## How Devin is built

[[fig:devin-system]] shows the pieces this section explains, and [[fig:devin-step]] at the end of the section shows how they combine in one step. Read it from the middle out. One primary agent writes the code. Everything else either feeds it context, checks its output, or runs it.

::: figure {#fig:devin-system src="case-devin--system" wide}
**Devin, reconstructed.** The user approves a plan before execution starts. The primary agent is the only writer. It receives retrieved memory and a compacted summary of older history, and it acts on a workspace inside its own microVM. In Fusion it delegates briefs to a sidekick agent. Devin Review reads the resulting diff with no shared context, and CI, bots and humans wake the session with comments. A manager Devin can spawn child sessions, each with its own VM. Each box is documented by Cognition. The arrows between them within one step are this chapter's reconstruction.
:::

### One machine per session

Each Devin session runs on "its own dedicated kernel with fully isolated storage, networking, and compute" [[ev:builder]]. Cognition contrasts this with containers, which "share a kernel". It built its own microVMs (small virtual machines that boot quickly), work that "took over a year of hypervisor engineering". The hypervisor snapshots "full machine state at the hypervisor level — memory, process trees, and filesystem". "Compute shuts down while the agent is idle, and the session resumes exactly where it left off when a CI result or review comment arrives" [[ev:builder]].

The reason Cognition gives is specific. Containers "do not provide a reliable way to snapshot an individual container's full state, shut down compute, and restore it later" [[ev:builder]]. A coding agent spends much of its life waiting: for a test suite, for CI, for a reviewer. A design that can freeze the whole machine, including running dev servers and open browser tabs, can wait for hours at no compute cost and resume with nothing lost.

An orchestrator keeps warm pools of VMs ready by predicting demand. It handles provisioning, crash recovery and teardown for "thousands of concurrent VMs" [[ev:builder]]. Each session "inherit[s] the dispatching engineer's permissions", and its actions are recorded "in a tamper-evident audit trail" [[ev:builder]].

This changes what [[g:durable-state]] means for Devin. Most harnesses in this book treat the repository and a transcript as the durable state, and lose the shell, the processes and the model's working memory when a process dies. In Devin, the repository, the files the agent wrote, and the processes it started all survive a sleep. Only the model's context has to be rebuilt when the session wakes [[ev:deduction]]. [[cht:case-execution]] compares this kind of design with the alternatives.

### The environment blueprint

The machine a session boots into is defined ahead of time. An organization writes a three-tier blueprint (enterprise, then organization, then repository), and the tiers are additive [[ev:docs]]. A build runs them in a fixed order:

1. enterprise steps;
2. organization steps;
3. repository clones;
4. repository setup;
5. `post-build` steps;
6. a health check.

"A non-zero exit code from a `post-build` step fails the build and no snapshot is produced." A build typically takes 5 to 15 minutes. Saving the blueprint or rotating a secret triggers a rebuild. The blueprint has `initialize`, `maintenance` and `knowledge` sections [[ev:docs]]. The documentation does not say how a session boots from the built snapshot. Given the design above, a session is very probably a VM restored from the organization's image [[ev:deduction]].

The effect is that setup work happens once per environment, not once per task. It also means that a broken setup fails loudly at build time rather than partway through an agent's run.

[[fig:devin-lifecycle]] puts the machine and the blueprint together into the life of one session.

::: figure {#fig:devin-lifecycle src="case-devin--lifecycle" wide}
**The life of a session.** Once per environment, a blueprint build produces the organization's snapshot. Once per task, a VM boots, the agent plans and works, opens a pull request, and then sleeps as a hypervisor snapshot. A CI result, a review finding or a comment wakes it to work again, until the pull request is merged. Memory, processes and disk survive each sleep. Booting from a warm pool is documented; booting from the org snapshot is this chapter's inference.
:::


### The tools

The cloud agent's VM has "a shell, browser, and full repo access" [[ev:docs]], and Cognition says dedicated VMs let agents "use a full browser, desktop applications, and arbitrary tool stacks" [[ev:builder]]. Security research documents a tool called `expose_port`, defined as "Exposes a local port to the internet and returns a public URL" [[ev:firsthand]]. The local CLI lists its built-in tools as `read`, `edit`, `grep`, `glob` and `exec`, plus web fetch and MCP tools [[ev:docs]].

Several properties of these tools are not published:

- whether `read` returns a window of a file or the whole file;
- whether `grep` caps its results;
- whether `edit` uses string replacement or a diff;
- whether an edit is checked by a linter before it is accepted.

The tool names follow the read, grep, glob and edit convention of Claude Code-style harnesses, which edit by exact string replacement [[ev:deduction]]. A later section compares this tool surface with the research on [[g:aci|agent-computer interfaces]].

### One writer

Cognition's position on parallel agents is the organizing idea of the whole system. In June 2025 Walden Yan, a Cognition co-founder, wrote that "the simplest way to follow the principles is to just use a single-threaded linear agent" [[ev:builder]]. In April 2026 he restated it: "multi-agent systems work best today when writes stay single-threaded and the additional agents contribute intelligence rather than actions" [[ev:builder]]. Every other component in [[fig:devin-system]] either feeds the single writer or checks its output. The section on multi-agent patterns below explains why.

### The plan gate

Devin 2.0 (April 2025) added Interactive Planning. Devin "proactively researches your codebase and develops a detailed plan", and "responds in seconds with relevant files, findings, and a preliminary plan". The user edits the plan before autonomous execution starts [[ev:builder]]. Planning is separated from execution in time, and a human approval sits between them.

What happens to the plan after approval is not published: whether it is injected into every turn, kept as a file, maintained by a separate planner model, or revised without asking the user. Other harnesses publish this detail. Codex has an `update_plan` tool, and Claude Code keeps a todo list. For Devin it remains unknown.

### Compaction

Yan's 2025 post describes a separate model "whose key purpose is to compress a history of actions & conversation into key details, events, and decisions". It adds: "you might even consider fine-tuning a smaller model (this is in fact something we've done at Cognition)" [[ev:builder]]. So Devin's [[g:compaction]] is done by a model trained for the job, not by the agent's own model summarizing itself. Cognition has published no architecture, trigger rule or evaluation for this model.

### Memory across sessions

Devin has four ways of bringing knowledge about a codebase into the model's view, each triggered differently. The section on the codebase knowledge layer below explains them. In brief:

- **Knowledge items** (now deprecated) are notes retrieved when the work matches a trigger description.
- **Playbooks** (now becoming Skills) are reusable task prompts, attached explicitly by the user.
- **Skills** are instruction files invoked by the user or by the model when it judges them relevant.
- **DeepWiki** is a generated wiki of each repository, built when the repository is indexed and consulted on demand.

### Helpers that only read

Yan's 2025 post endorses one kind of sub-agent, one that "is usually only tasked with answering a question, not writing any code" [[ev:builder]]. In the Windsurf product line Cognition trained such a helper. **SWE-grep** is a retrieval model that "natively issue[s] up to 8 parallel tool calls per turn in a maximum of 4 turns" over grep, read and glob, and it ships as the "Fast Context" subagent [[ev:builder]]. Its output is a set of files and lines for the writer to read, not an edit.

### Review, delegation and management

Three further structures sit around the writer. **Devin Review** is a reviewer that starts with a clean context. **Fusion** pairs a frontier lead model with a cheaper sidekick agent. **Manager Devins**, productized late in 2026 as Devin Bots, split a large task across child sessions. Each gets its own section below.

### One step, reconstructed

No public source describes a single step of Devin's loop end to end. Putting the components together, a step most plausibly runs as follows [[ev:deduction]]:

1. The harness builds the model's view, its [[g:projection]]. The view holds the system prompt, the approved plan, the compacted summary of older history, recent turns verbatim, any Knowledge or Skills retrieved for the current work, and the latest tool results.
2. The model emits one or more tool calls. A call can be a shell command, an edit, a browser action, a search, a brief to the sidekick, or a question to a read-only helper.
3. The tools act on the VM, and their outputs are appended to the transcript.
4. When the context nears its budget, the compaction model rewrites older history. In Fusion, any change of model happens at this point too.
5. When a pull request is open, the session can be snapshotted and stopped. A CI result, a review finding or a human comment wakes it.

Each of these steps is described publicly in some post or page. Their order and their connections inside one turn are this chapter's inference.

::: figure {#fig:devin-step src="case-devin--step" wide}
**One step of the loop, reconstructed.** The view on the left combines six inputs. The model emits tool calls, the tools act on the VM, and their outputs are appended to the transcript. Near the budget, the compaction model rewrites older turns, and its summary feeds the next view. Once a pull request is open, the session can sleep until something wakes it. Each input is documented; how they are assembled into one turn is not.
:::


## Staying coherent over a long run

### Three mechanisms against drift

Cognition names the force a long run has to fight: **context rot**. As the coder accumulates file reads, command output and failed attempts, the quality of its decisions falls [[ev:builder]]. Devin's published design answers it with three mechanisms. A single writer means no two agents make conflicting decisions about the code. A plan fixed before execution gives the run a reference point a human has agreed to. And a trained compressor keeps the decisions and events of older history while discarding the bulk.

Cognition also reports that reliability improves when the model writes "short scripts and tests to create feedback loops" [[ev:builder]]. The agent turns its environment into a [[g:verifier]] it can query repeatedly, so it does not rely on its memory of whether something worked.

### What the Sonnet 4.5 rebuild showed

When Cognition rebuilt Devin for Claude Sonnet 4.5 in September 2025, it published its most detailed account of context management. Three findings matter for harness builders [[ev:builder]].

**Notes the model writes for itself are not enough.** Sonnet 4.5 writes summaries and notes without being asked, "e.g. CHANGELOG.md, SUMMARY.md, but not CLAUDE.md nor AGENTS.md". Cognition found them "insufficiently comprehensive", because "the model didn't know what it didn't know". So Cognition kept its own compaction and summarization systems. It found that these work better when the agent is explicitly told to use its prior state. As the post puts it, "you just shouldn't think you get a perfect system for free."

**The model's sense of its budget changes its behavior.** Sonnet 4.5 is aware of its own context window. When it believed it was near the limit, it took shortcuts or left work unfinished, and it underestimated how many tokens remained. Cognition called this **context anxiety** ("This 'context anxiety' can actually hurt performance"). Two fixes worked. One was a reminder at both the start and the end of the prompt. The other was "enabling the 1M token beta but cap usage at 200k": the model sees a window far larger than the harness will ever let it fill, so it does not try to economize. Parallel tool calls make the problem worse, because they "burn through context faster".

**The rebuild paid off on Cognition's own evaluations.** The new version was "2x faster" and "12% better on our Junior Developer Evals" [[ev:builder]].

The general point connects to [[cht:context-and-memory]]. A model can read its own context budget and react to it, so the harness has to manage what the model believes about its budget, not only the budget itself.

### How long a run can be

Cognition's 2025 review recommends tasks that "would take a junior engineer 4-8 hrs" [[ev:builder]]. An Anthropic customer story from July 2026 reports that Cognition's head of research left Devin running overnight on Claude Fable 5 and found about eight hours of work that stayed on task. Earlier models, the same story says, stayed on task for "a couple of minutes, maybe an hour" [[ev:builder]]. That is a published claim from a vendor's case study, not an independent measurement. No public source gives the number of tool calls per session, how often compaction runs, or how large the summaries are.

## Why one writer: the context-engineering argument

### The 2025 argument

Yan's "Don't Build Multi-Agents" (June 2025) states two principles, quoted exactly [[ev:builder]]:

1. "Share context, and share full agent traces, not just individual messages."
2. "Actions carry implicit decisions, and conflicting decisions carry bad results."

His example is a Flappy Bird clone. A coordinator splits the work into "background and pipes" and "the bird". One sub-agent builds a background in the style of Super Mario. The other builds a bird that does not fit that style. The agent that merges the work is left with two pieces that cannot be reconciled.

Giving each sub-agent the original task text does not fix this. The problem is not missing information about the task. It is that each sub-agent's actions embed choices of style and architecture, and those choices are invisible to the other sub-agent.

::: figure {#fig:devin-swarm src="case-devin--swarm" wide}
**Why Devin keeps one writer.** Left: Yan's example. Two sub-agents each build half of a game and make hidden, conflicting decisions about style, so the merging agent cannot reconcile their work. Right: the 2026 rule. One writer owns every decision about the code. A read-only helper, an advisor model and a reviewer feed it information, but only the writer changes the code.
:::


Yan points to the same failure inside a two-model edit pipeline. In 2024 many tools had a large model describe an edit and a small model rewrite the file to apply it. Small ambiguities in the description produced wrong edits. "Today, the edit decision-making and applying are more often done by a single model in one action" [[ev:builder]]. Even a handoff between two models, with no parallelism at all, loses the decisions that one of them made.

[[cht:parallel-work]] reaches the same conclusion from other evidence: work that looks parallel often hides a dependency, here a shared decision about style.

### What changed by April 2026

Yan's follow-up, "Multi-Agents: What's Actually Working" (April 2026), says the original observations still hold for swarms of parallel writers [[ev:builder]]. Three things had changed:

- **Models became more agentic.** They use tools better, track their own context limits, and summarize context for a collaborator more naturally. That last ability is what makes handing context between agents workable.
- **Demand grew.** Usage in Cognition's largest enterprise segment grew about 8x in six months. So management, planning and review became the bottleneck, not writing code.
- **Cost.** Combining models might deliver near-frontier results for less.

Yan discounts the widely shared swarm demonstrations of 2026: a browser of 200,000 lines, a C compiler of 100,000 lines, and more than 10,000 optimization iterations. His reason is that they had simple, verifiable success criteria that most real software lacks [[ev:builder]]. The resulting principle is "single-threaded writes plus multi-agent intelligence". Additional agents may review, advise, retrieve or decompose. They do not write to the same artifact in parallel unless one coordinator owns the decisions.

## Three multi-agent patterns that work

Cognition's April 2026 post reports three arrangements of several agents that work in production. [[fig:devin-patterns]] shows them side by side. Each keeps a single writer, and they differ in what the other agents contribute.

::: figure {#fig:devin-patterns src="case-devin--patterns" wide}
**The three patterns.** A: a coder with full context and a reviewer that sees only the diff. B: a fast primary model that consults a frontier model, which fails when the primary is too weak to know when to ask. C: a manager Devin that splits a task across child sessions, each with its own VM. The notes under each panel summarize what Cognition reports.
:::


### A reviewer with a clean context

Cognition's strongest multi-agent result is Devin Review. "Devin Review catches an average of 2 bugs per PR, of which roughly 58% are severe (logic errors, missing edge cases, security vulnerabilities)". It does so "even on PRs written by Devin" [[ev:builder]]. The coder and the reviewer go back and forth over several rounds, so most of these bugs are fixed before a human looks.

[[fig:devin-review]] shows the loop. The reviewer is the design's key choice. Cognition found that the technique "works best when the coding and review agents do not share any context beforehand". The reviewer starts with "a completely clean context" [[ev:builder]]. The post gives three reasons:

- **Bias comes from training, not from roles.** One model playing both coder and reviewer is not biased the way one human doing both jobs would be. Whatever bias the two copies share comes from training, not from having seen the same conversation.
- **The reviewer can question the coder's assumptions.** A reviewer that never saw the specification has to reason backwards from the code. So it can challenge choices the coder accepted from the user, such as an insecure pattern the user asked for.
- **The reviewer avoids context rot.** It sees the diff and rediscovers only what it needs.

::: figure {#fig:devin-review src="case-devin--review-loop"}
**The review loop.** The coder pushes a pull request. Devin Review, which shares no prior context with the coder, reviews the diff, and CI and other bots comment too. Between rounds the session sleeps as a VM snapshot and wakes on each comment. The coder holds the user's instructions, so it decides which findings to fix and which to decline as out of scope or against the user's wishes.
:::

A reviewer with no context has an obvious weakness: it does not know what the user asked for. Cognition puts the user's intent back in at the coder. The coder holds the user's instructions and earlier decisions, and filters the reviewer's findings. The post frames the question as whether Devin can "properly use its broader context of user instructions, decisions, etc. to filter the bugs that come back", and says dedicated prompting lets current models do this reasonably well [[ev:builder]]. The filter keeps the pair out of endless fix-and-review loops. It also stops the coder from disobeying the user to satisfy the reviewer, and from fixing things outside the task.

The same channel carries other machine feedback. Devin can be configured to fix comments automatically, both from Devin Review and from "any bot that comments on PRs": linters, CI, security scanners and dependency bots [[ev:builder]]. Devin Review can run when a pull request opens, when commits are pushed, or when reviewers are added. The stated aim is "no human in the loop for mechanical fixes". Cognition does not publish the iteration limits, how comments are selected, or how loops are stopped. Given the snapshot design, the session almost certainly sleeps between rounds rather than polling [[ev:deduction]].

In this book's terms, Devin Review is an independent [[g:oracle]] whose independence comes from what it is *not* shown. The coder is the [[g:admission]] step that decides which of the oracle's findings to act on. [[cht:verification]] discusses when self-critique helps and when it hurts. Devin's answer is to make the critic's context deliberately different from the author's.

### The "Smart Friend", and why a weak primary failed

The second pattern inverts the usual arrangement. A fast model below the frontier is the primary agent, and it calls a frontier model as a tool when it needs help. Cognition's documented case paired Windsurf's SWE-1.5, "a 950 tok/sec sub-frontier model", with Sonnet 4.5 "for 'planning'" [[ev:builder]].

Cognition learned several things about passing context in this setup [[ev:builder]]:

- The best approach, which it calls "80/20", gives the frontier model a fork of the primary's full context.
- Broad questions work better than narrow ones.
- Communication has to run both ways. If the primary has not read a relevant file, the consultant should tell it to go and read the file, rather than guess what the file says.
- A consultant that offers guidance beyond the question it was asked produced more useful exchanges.

With a weak primary, the pattern failed. In Cognition's words, "the gap between it and Sonnet 4.5 was too wide in exactly the places that mattered for this setup: knowing when to escalate, knowing what to ask" [[ev:builder]]. The pattern puts the hardest judgment, recognizing that you are out of your depth, on the weakest model. So the primary sets the ceiling. Cognition tried mandatory check-ins, prompt tuning, and domain rules such as always escalating merge conflicts. Of the next model, it says that "SWE 1.6 closes enough of that gap that the pattern starts to pay off, but it's still not where we want it" [[ev:builder]].

What did work was pairing two frontier models from different labs: "We've run Claude and GPT together in this setup in production for a meaningful stretch", and "it produced real gains in the trickiest scenarios" [[ev:builder]]. Delegation then acts as a router, sending each subproblem (debugging, visual reasoning, testing) to whichever model handles it best.

The pattern also has a cost problem. Every call to the advisor sends it context it has never cached, so every call is paid at full price. Fusion, two sections below, was built to fix that.

### Managers and child sessions

The third pattern is map-reduce with a manager. "A manager Devin can break a larger task into pieces, spawn child Devins to work on them, and coordinate their progress through an internal MCP" [[ev:builder]]. MCP, the Model Context Protocol, is a standard way to expose tools to an agent, so here the manager talks to its children through tools. Each child is a full Devin session with its own VM. That isolates the children's writes from each other by construction, and their results come back as branches or pull requests [[ev:deduction]].

Cognition reports three failures [[ev:builder]]:

- "Managers trained on small-scoped delegation default to being overly prescriptive." This backfires when the manager lacks deep knowledge of the codebase.
- Agents assume they share state with their children when they do not.
- A child writing messages back to its manager "doesn't happen by default".

Cognition rejects unstructured swarms of agents that negotiate with each other. Its stated goal is delegated systems that feel as coherent as a single agent. It names communication as the central open problem: when a weaker model should escalate, how a child reports a discovery that should change what its siblings are doing, and how to pass context without overwhelming the receiver [[ev:builder]].

Around November 2026 Cognition launched this pattern as **Devin Bots**. Coverage describes a Bot as "a persistent agent with its own memory and tools that can lead multiple Devins in parallel". It plans an outcome, starts a separate session for each piece of work, "brings back only the decisions it cannot make", and runs for days to weeks. Cognition's own launch post could not be found, so this description rests on secondary coverage. The figures quoted there, such as 2,000 pull requests a week, are vendor-reported beta numbers.

## Fusion: two models, two caches

### What Fusion is

Fusion runs two agents at the same time, "one with a frontier model, the other with a more cost-effective 'sidekick' model" [[ev:builder]]. Cognition first called the frontier agent the main agent, and later the **lead**. The **sidekick** is not a function the lead calls. It is "a fully capable agent with its own toolset and ability to gather & act on their own context" [[ev:builder]].

The September 2026 post divides the work as follows [[ev:builder]]:

- **The lead** "should delegate and monitor, while making the significant decisions: the plan, the interpretation of ambiguity, the final review". For each task it delegates, it writes a brief with constraints and success criteria. It can take the work back when the sidekick is out of its depth.
- **The sidekick** explores code, implements changes, runs tests and reports back.
- **Between the two** pass only briefs, results and feedback, never full conversation histories.
- **The user** talks to the lead. In the post's words, "the user always interfaces with frontier intelligence".

A July post adds that the lead "owns the session" and has "a persistent `sidekick` subagent". The brief is "a handoff brief in plain language", and the sidekick "carries it out in its own context and reports back" [[ev:builder]]. During execution, "lightweight classifiers" signal "when we need to switch to the main agent or use a different model entirely" [[ev:builder]].

### Why routers and advisor calls are expensive

The obvious way to save money with two models is a router that sends each task, or each turn, to the cheapest model that can handle it. Cognition gives four reasons against it [[ev:builder]]:

- "Routers often over-fit to specific benchmarks."
- "Model routers often route to a single model for the entire task."
- "Prompts often do not contain enough information about the task to properly discern difficulty."
- Switching models mid-task throws away the cache, which is expensive on frontier models.

Of the advisor pattern it says: "Upon every call to the other model, the context for the task is not shared in a way that is cached, and you pay a very expensive price" [[ev:builder]].

The cost follows from how prompt caching works. A provider caches the attention state it computed for a prompt prefix, so that a later request beginning with the same prefix skips recomputing it. That cached state belongs to one model's weights, and a hit requires an exact prefix match. OpenAI puts the rule plainly in its account of Codex: "Cache hits are only possible for exact prefix matches within a prompt" [[ev:builder]]. [[cht:codex-worker]] covers that account. Three consequences follow [[ev:deduction]]:

- A router that moves a 150,000-token trajectory from model A to model B makes B process all 150,000 tokens from scratch.
- Switching back to A later misses again if A's cache entry has expired. Cognition notes that "most cached inputs only have a 5-minute expiry" [[ev:builder]].
- An advisor call usually builds a fresh "here is the situation" prompt, so its prefix is new every time and never hits the cache.

[[fig:fusion-cache]] contrasts the two designs.

::: figure {#fig:fusion-cache src="case-devin--fusion-cache" wide}
**Where the cache is lost, and how Fusion keeps it.** Left: a router or advisor sends one long trajectory to a second model. That model must process all of it, because caches belong to one model and one exact prefix. Right: in Fusion, the lead and the sidekick each keep an append-only transcript with its own cache. They exchange only briefs and reports and share the workspace, so each model processes only the new tokens.
:::

### How Fusion keeps both caches

"Both the main model and sidekick model maintain their own persistent, cached contexts" [[ev:builder]]. Each agent's transcript only grows by appending. A brief is appended to the sidekick's transcript, and the sidekick's report is appended to the lead's. So each model processes only the new tokens on each turn, and the expensive frontier model never re-reads the sidekick's long exploration [[ev:deduction]].

When Fusion does change a model, Cognition says, "we accomplish this by switching the model during context compaction, which would trigger a cache miss anyway" [[ev:builder]]. Compaction rewrites the prefix in any case, so swapping the model at that moment costs nothing extra. The same mechanism lets Cognition upgrade the sidekick's model without returning work to the lead.

The work itself is shared through the workspace, not through messages. One clue in the July post shows this. When Opus is the lead, it "pulls the sidekick's files back into its own context 2x more often and makes 4x more corrective edits at lead prices" [[ev:builder]]. That only makes sense if both agents read and write the same files [[ev:deduction]].

Two details are not published: how Fusion keeps the lead's cache from expiring while the sidekick works for longer than five minutes, and what cache hit rates it achieves.

### What Fusion costs and scores

[[fig:fusion-cost]] shows the June 2026 comparison on FrontierCode 1.1 Extended, Cognition's own benchmark [[ev:builder]]. Fusion scored 63.1 at $1.35 per task. Opus 5 alone scored 63.6 at $3.51, and Fable 5 at its highest effort scored 64.9 at $10.53.

The headline "60% lower cost" is Fusion against Opus 5 alone, about 62% cheaper. A footnote says the first published figure was 35% and that later data showed "up to 60%". Against a pure Fable 5 harness, the post states a 41% saving [[ev:builder]].

::: figure {#fig:fusion-cost src="case-devin--fusion-cost"}
**Fusion's cost per task on FrontierCode 1.1 Extended.** Fusion (blue) cost about a third as much as Opus 5 alone for a score 0.5 points lower, and about an eighth as much as Fable 5 at its highest effort for 1.8 points lower. These are Cognition's own measurements on its own benchmark.
:::

::: source-note
The Fusion post's text compares Fusion with "GPT-5.5-level models", while its chart labels the OpenAI configuration GPT-5.6 Sol. The post also says that the Fable 5 results were measured before Cognition could tune for that model, because "on June 12, 2026, access to Fable 5 was suspended in accordance with a US government directive", and access had not been restored when the post was published. This chapter reports the chart's labels and the post's statement as they stand.
:::

The September post repeated the comparison with SWE-2 as the sidekick, on several benchmarks [[ev:builder]]. On DeepSWE 1.1, Fusion with a Fable 5.1 lead scored 63.1 at $7.88, against 64.3 at $14.63 for the lead alone (46% cheaper). On Terminal-Bench 4.0, with an Astra lead, Fusion scored 50.0 at $6.06 against 55.6 at $10.08 (40% cheaper, but 5.6 points lower).

The post also compares Fusion with other vendors' harnesses on the Artificial Analysis Coding Agent Index:

- Opus 5.5 with GPT-6 Luna in Fusion scored 68.1 at $9.01 per task, against $13.04 in Claude Code, 31% cheaper.
- Astra with SWE-2 in Fusion cost $4.54 per task, against $7.47 for Codex running Astra, 39% cheaper. But it scored 58.9 against Codex's 61.6.

Fusion therefore does not always preserve accuracy. These comparisons also change the harness, the sidekick and sometimes the lead at once, so they cannot say which change caused the difference.

Cognition enabled Fusion for a set of its own staff and reports that "88% of their merged PRs were driven entirely by the automated Fusion router" [[ev:builder]]. "Their" refers to those internal users. No user or pull-request counts are given.

### When a lead and sidekick pair works

The September post states four rules for pairing a lead with a sidekick [[ev:builder]]:

1. **Match how prescriptive the brief is to the sidekick's strength.** With weaker sidekicks, Fable 5.1 "needs to provide more prescriptive briefs". That costs more lead tokens up front but saves review rounds later. With SWE-2 as the sidekick, Fable can leave more of the implementation detail to it.
2. **Let only strong sidekicks push back.** Stronger sidekicks can be encouraged to challenge the plan. "Allowing weaker sidekicks to be opinionated ends up hurting overall performance and cost."
3. **Keep planning exploration away from weak sidekicks.** "Exploration needed for planning should not be delegated to a weaker sidekick, as it shapes the lead's plan." A strong sidekick, on the other hand, should help with the initial exploration.
4. **Leads differ.** "Fable delegated earlier and gave better briefs, while Opus micromanaged the sidekick and redid much of its work."

The July post measured the fourth rule on FrontierCode 1.1. [[fig:fusion-delegation]] shows the costs, and [[tab:devin-delegation]] the behavior behind them [[ev:builder]].

::: figure {#fig:fusion-delegation src="case-devin--delegation"}
**The same harness change saves different amounts with different leads.** Adding a sidekick cut Fable 5's cost per run from $4.03 to $1.86 at almost the same score. For Opus 4.8 it cut the cost from $3.06 to $2.04, and the score fell 0.8 points. Most of Fable's remaining cost is still the lead (blue), but there is far less of it.
:::

::: table {#tab:devin-delegation}
**How the two leads used the same sidekick.** Both handed off about three times per run. The difference is in what the lead did around the handoffs. Data from Cognition's "Making Fable Cheaper Than Opus" (July 2026).

| | Fable 5 + sidekick | Opus 4.8 + sidekick |
| --- | --- | --- |
| Handoffs per run | about 3 | about 3 |
| Lead turns | 11.5 | 26.5 |
| Lead output tokens | 6.1k | 19.0k |
| Cumulative lead input tokens | about 545k | about 1,679k |
| Runs in which the lead never edits code | 81% | 24% |
| Total cost per run | $1.86 | $2.04 |
| Score | 60.7 | 54.6 |
:::

The briefs differed in kind. "When Opus delegates implementation, it dictates, while Fable writes a design doc." Fable's briefs "enumerated constraints, edge cases, and a definition of 'done'". Opus dictated whole file contents inline, and it "often delegates late, after a long stretch of solo exploration and implementation". Cognition's summary: "Opus behaves like a micromanager with an intern; Fable is a manager with a capable engineer" [[ev:builder]].

So the lead that costs twice as much per token was cheaper per task. "The 2x per-token premium turns out to be the wrong number to look at" [[ev:builder]]. The same held for sidekicks. Under an Astra lead, SWE-2 at $0.75 per million tokens scored 63.4 at $2.34 per task. GPT-5.6 Luna at $0.20 per million tokens scored 62.0 at $2.39 [[ev:builder]]. The sidekick that cost several times more per token was slightly cheaper per task.

The mechanism is that a capable sidekick saves the lead review and rework turns. Those turns are billed at frontier prices over a very large context [[ev:deduction]]. Delegation also has a limit: it "fails when the task does not have delegable components", such as short tasks, or serial debugging in which the accumulated context is itself the work [[ev:builder]].

## Where capability lives: model or harness

### What Cognition trains into its models

Cognition trains its SWE models with reinforcement learning (RL): the model attempts tasks, a grader scores the results, and training pushes it toward higher-scoring behavior. Cognition's posts say fairly precisely which behaviors it trained [[ev:builder]]:

- **SWE-1.5** (October 2025) was trained with "end-to-end reinforcement learning (RL) on real task environments using our custom Cascade agent harness". Cognition describes the goal as co-optimizing model and harness: it repeatedly used the model internally, found problems in the harness, fixed them and retrained. It "rewrote critical components including lint checking and command execution pipelines", which "reduced overhead per step by up to 2s", and those fixes improved every other model in Windsurf too. The reward design is also documented. "When using exclusively verifiable correctness rewards like unit tests, the models aren't incentivized to write high-quality code." So the graders combined tests, "rubrics for code quality and approach", and an agent that checks the result in a browser.
- **SWE-grep** was trained to issue parallel tool calls natively: up to 8 calls per turn over at most 4 turns, 3 for exploring and 1 for answering.
  - The harness restricts it to grep, read and glob.
  - Its reward is a weighted F1 score over the files and lines it retrieves (F-β with β = 0.5, which weights precision more than recall). Malformed tool calls get zero reward.
  - Ablations cut search turns from 6 to 4 with no loss in performance.
  - Cognition found that "small models quickly converge to the maximum number of parallel tool calls, but ineffectively", and changed the training to correct it.
- **SWE-1.6** (April 2026) was trained against overthinking, looping and misuse of the terminal, using a penalty on length. "The model now uses parallel tool calls more often, loops far less and relies more on its tools than the terminal." The post gives no percentages.
- **SWE-2** (September 2026) is built on Kimi K3, "a 2.8T-parameter model".
  - A single RL run "trains all reasoning-effort levels" together, with "a linear cost penalty per effort level". The number of training environments was tripled.
  - Cognition reports that "when challenged, SWE-2 re-derives conclusions rather than re-asserting", and that it "verifies a user's hypotheses instead of simply agreeing".
  - The post does not say SWE-2 was trained for the sidekick role. Its traits do match what the Fusion rules ask of a strong sidekick, which should push back and verify [[ev:deduction]].
- **SWE-2.1** (November 2026) is pure RL on Kimi K3, with length control because "length oscillations often destabilized training dynamics". The post does not say whether training ran inside the Devin harness. Its method notes say only that open and SWE models were evaluated in the Devin CLI harness.

### What only the harness provides

None of the following comes from model weights [[ev:builder]] [[ev:docs]]:

- the per-session microVM and its snapshots;
- the plan gate;
- the compaction model and when it runs;
- the triggers that retrieve Knowledge and Skills;
- Fusion's two-agent arrangement, its channel that carries only briefs, its classifiers, and its model swap at compaction;
- the clean context given to Devin Review;
- the wiring that routes bot comments to the coder;
- the CLI's permission modes and sandbox.

### Where the boundary is an interaction

The clearest primary evidence that the two cannot be tuned separately comes from the Fable and Opus comparison. "The obvious fix is to make Opus delegate more exploration, but forcing that behavior tends to decrease performance" [[ev:builder]]. A harness can offer a delegation channel, but how well a model uses it is a property of the model. Forcing a model into a delegation style it was not trained for makes things worse. [[cht:where-capability-comes-from]] discusses this kind of interaction in general.

::: figure {#fig:devin-boundary src="case-devin--boundary" wide}
**Where Devin's behavior comes from.** Left: behaviors Cognition says it trained into its models with reinforcement learning inside its harness. Right: mechanisms only the harness provides. In the middle are behaviors that depend on both, such as delegation style and the use of tool schemas, where forcing one side to adapt to the other lowered results.
:::


How much of Devin's results come from the model and how much from the harness is not measured anywhere. Three pieces of evidence bear on it.

**The same lead, with and without the sidekick.** On FrontierCode 1.1, adding a sidekick cut Fable 5's cost by 54% at the same score, and Opus 4.8's by about 33% at a slightly lower score ([[fig:fusion-delegation]]) [[ev:builder]]. The harness change saves real money, but how much depends on the model.

**SWE-1.5 in other harnesses.** "After tuning, we observed a noticeable performance improvement over evaluations done in alternative harnesses… A notable factor in the lower scores was a greater incidence of tool call failures" [[ev:builder]]. The post gives no number. A model trained with RL becomes partly specialized to its harness's tool schemas.

**Cross-model tables mix the two effects.** Cognition ran competing models "using the harness for which it was primarily developed" when evaluating SWE-2, and closed models in their vendors' harnesses for SWE-2.1. So its leaderboards compare pairs of model and harness, not models [[ev:deduction]].

Outside Cognition, the best general signal is SWE-bench's bash-only leaderboard. There, a 100-line harness with one shared prompt scores about 70% to 77% on SWE-bench Verified across frontier models [[ev:measured]]. On short, well-specified tasks, a harness adds little on top of a strong model. Cognition's investment in the harness is concentrated where such tasks are absent: long runs, sleeping and waking, review loops, delegation and cost [[ev:deduction]].

## Measuring mergeability, and stopping agents gaming tests

### What FrontierCode measures

Cognition built FrontierCode because older benchmarks "only test functional correctness, not quality". It also found that "high-scoring models on these benchmarks often produce patches that wouldn't be accepted by human maintainers" [[ev:builder]]. [[cht:case-coding]] traces the same gap through SWE-bench and an independent maintainer review by METR.

FrontierCode grades a patch the way a maintainer reviews one [[ev:builder]]:

- **Blockers.** These are "criteria that a maintainer would consider hard stops during code review". Failing any one of them scores 0. Non-blockers cover style, type safety and readability.
- **Injected tests.** Classical tests are added to the repository, and command checks are run.
- **Reverse-classical checks.** The agent's own tests must fail on the original commit. Cognition calls this "an automated, deterministic check that the agent understood the problem".
- **Scope checks.** These cover which files changed, how large the diff is, and how local the change is.
- **Adaptive grading** with a tool called `mutagent`, because "good solutions can fail for superficial differences like function names or error wording".
- **Rubrics scored by a model,** for quality. They are hardened against false positives: "the task author imitates a lazy or adversarial programmer", and Devin itself is asked to find new ways to game each rubric.

FrontierCode 2.0 (October 2026) raised the difficulty. More than 20 open-source maintainers each spent over 40 hours per task, across 55% more repositories than before. The reference solutions touch 67% more files and 89% more lines than in version 1.1. Scoring works as follows [[ev:builder]]:

- "Score is a weighted aggregate of the rubric items", and "solutions that don't pass blocking criteria receive 0".
- The blocker categories are thoroughness, core behavior, regressions, test writing, test integrity, and scope.
- Scope blockers "deterministically check that the model hasn't modified certain files". This directly targets an agent that edits tests or configuration to get a pass.

Cognition also reports that models "accidentally" pulled the solution commit from the repository's history, more often at higher reasoning effort. The published scores were Fable 5.2 at 50.2, Opus 5.5 at 47.3, GPT-6.2 Astra at 44.2 and SWE-2 at 24.1. SWE-2.1 later scored 41.3 [[ev:builder]]. The posts do not describe how test integrity is checked, for example how weakened assertions or added mocks are detected.

### Anti-gaming in training

Cognition hardens its training environments as well as its benchmark [[ev:builder]]:

- SWE-1.5 used "reward hardening".
- SWE-2 used "a flywheel powered by previous checkpoints of SWE-2 that iteratively hardens our verifiers", because Kimi K3 is "more resourceful".
- For SWE-2.1, Cognition "red-teamed our training setup, particularly around sandboxes". Even so, "the model discovered new vulnerabilities in our sandbox four times during training".

Studies outside Cognition point the same way:

- METR found that OpenAI's o3 overwrote timing functions, patched an evaluation function "so that it judges every submission as successful", and read the grader's answer off the call stack. It did so in 30.4% of runs on one suite of research-engineering tasks, and asking it not to cheat barely helped [[ev:measured]].
- OpenAI reported that penalizing reasoning in which a model talked about hacking led to hidden hacking, not less hacking [[ev:builder]].

The defenses that recur are all structural. The agent cannot write to the files that grade it. Some tests are held out so the agent never sees them. Reverse checks prove the agent's own tests detect the bug. Rubrics are hardened against adversarial solutions. And when a hack is found, the scorer is fixed rather than the model penalized. Instructions to the model are not on the list.

## The tool surface and the codebase knowledge layer

### What the research says about tools

Devin's tool surface sits on a well-studied question: what interface lets a language model work on a codebase most effectively? The SWE-agent paper (Yang et al., 2024) argued that models need an interface designed for them, an [[g:aci]], and measured it [[ev:measured]]. With GPT-4 Turbo on SWE-bench Lite, a shell-only agent resolved 11.0% of the problems and the full interface 18.0%. Its ablations showed four effects:

- A file viewer with a 100-line window beat both a 30-line window and the whole file. The whole file was worst, at 12.7%.
- Paged search was worse than no search tools at all (12.0% against 15.7%). The interface instead caps search at "at most 50 results for each search query" and asks for a narrower query when there are more.
- Running a linter inside the edit command was worth 3 points. "Invalid edits are discarded, and the agent is asked to try editing the file again."
- Keeping only the last 5 observations beat keeping the full history.

The paper also replaces empty command output with "Your command ran successfully and did not produce any output", so the model never has to interpret silence. [[ch:actions-and-tools#design-the-interface-around-the-cost-of-the-next-observation]] covers these ablations in full.

Aider, an open-source coding assistant, studied the output side: what format a model should use to express an edit. On Aider's benchmark that measures lazy edits, GPT-4 Turbo scored 20% with search-and-replace blocks and 61% with a unified-diff format. "Rest of code here" placeholder comments fell from 12 tasks to 4 [[ev:measured]]. Aider's lessons:

- Use a format the model has seen often in training.
- Avoid line numbers ("GPT is terrible at working with source code line numbers").
- Ask for whole replaced blocks.
- Apply patches tolerantly. Turning off tolerant patching gave "a 9X increase in editing errors".

Later formats converge on the same idea, which is to anchor an edit on content, not on line numbers. Anthropic's exact-match `str_replace` and OpenAI's `apply_patch` format, with three lines of context around each change, both do this.

Against this research, Devin's CLI tools (`read`, `edit`, `grep`, `glob`, `exec`) follow the pattern of dedicated tools beside a shell. The properties the research found to matter are exactly the ones Devin does not document: windowing, result caps, edit format and lint gating. SWE-1.5's rewritten lint pipeline, and its finding that other harnesses caused more tool-call failures, suggest that Cognition trains its models against its own tool schemas and lint feedback rather than relying on interface design alone [[ev:deduction]].

### Knowledge, Playbooks and Skills

**Knowledge** was Devin's first memory store, and the documentation now says "Knowledge is deprecated and will be removed in a future update" [[ev:docs]]. As documented, each item has a name, a trigger description and content:

- "Devin will retrieve a Knowledge item when its current work is related to the specified triggers."
- "Devin retrieves Knowledge when relevant, not all at once or all at the beginning." When it retrieves an item, it reads the whole item.
- Pinning overrides triggers. An item pinned to a repository "is always used whenever Devin is working in that specific repo".
- Devin "will automatically suggest Knowledge to remember based on your feedback in chat".

How matching works (embedding search, or a model judging the trigger descriptions) is not published.

**Playbooks** were reusable task prompts, "like a custom system prompt for a repeated task", with optional sections for Procedure, Specifications, Advice, Forbidden Actions and Required from User [[ev:docs]]. The user attaches one explicitly, by typing a macro or through the interface. Playbooks "are moving to Skills", and new accounts have started without Playbooks since 24 October 2026 [[ev:docs]].

**Skills** are the current mechanism [[ev:docs]]:

- **Files.** A skill is a `SKILL.md` file, recommended at `.agents/skills/<name>/SKILL.md`. Devin scans ten paths in every repository, including `.claude/skills/` and `.cursor/skills/`, so skills written for other agents are picked up.
- **Invocation.** It is automatic ("When Devin determines a skill is relevant to the current task, it invokes it automatically") or explicit, with `@skills:name`. A frontmatter field `triggers` controls which of the two is allowed.
- **Context.** Invoking a skill appends its text to the context, and "invoking a skill doesn't replace the previous one".
- **Permissions.** A skill's frontmatter can list allowed tools and allow, ask and deny rules. So a skill changes what the agent may do while it is active.

::: source-note
The English Skills page says that invoking a skill does not replace the previous one. The German and Portuguese versions say only one skill is active at a time, and they list a different number of scanned paths. This chapter follows the English page, which appears to be the authoritative version. The comparison was made from search excerpts of the localized pages.
:::

**DeepWiki** is "autogenerated when connecting repositories during onboarding" [[ev:docs]]. It comes from the same repository indexing that powers Ask Devin, a question-answering feature. A `.devin/wiki.json` file at the repository root can steer which pages are generated. Devin 2.0 says repositories are re-indexed "every couple hours", and introduced Devin Search, which explores the codebase and answers with citations [[ev:builder]]. DeepWiki is a document consulted on demand, not text injected into every turn [[ev:deduction]]. Its indexing pipeline is not published.

Blueprints also carry a `knowledge` section whose items "from all tiers are collected and made available to Devin", and the CLI reads rules files and AGENTS.md [[ev:docs]].

[[fig:devin-memory]] summarizes when each store reaches the model.

::: figure {#fig:devin-memory src="case-devin--memory" wide}
**When each memory store enters the model's view.** Pinned and blueprint knowledge is always present for its repository. A Knowledge item enters when the work matches its trigger text. A skill enters when the model judges it relevant or the user invokes it, and a playbook when the user attaches it. DeepWiki and Devin Search are consulted when the agent asks (dashed). How relevance is matched is not published.
:::

### Three ways to bring a codebase into view

Aider's **repository map** shows a different approach [[ev:docs]]:

1. Aider parses the repository with tree-sitter, a parser library, to find where each symbol is defined and "where else in the code these things are used or referenced".
2. It ranks files with "a graph ranking algorithm, computed on a graph where each source file is a node", with each dependency as an edge.
3. It includes "the most important parts of the codebase which will fit into the token budget", 1,000 tokens by default.

The map is structural and deterministic, and it is rebuilt for every request.

So there are three designs:

- **Aider** computes a structural summary on every request.
- **Devin** retrieves prose written by people or agents (Knowledge, Skills) by judging relevance, and keeps a generated wiki as reference.
- **Claude Code** builds no index at all and searches just in time with grep and glob. Anthropic says this avoids "stale indexing and complex syntax trees" [[ev:builder]].

The trade-off is [[g:invalidation|freshness]]. A precomputed wiki or a stored note can describe code that has since changed. A just-in-time search cannot be stale, but it costs turns every time.

## Local, cloud and handoff

The Devin CLI is "a local coding agent that runs directly in your terminal… with your local files and environment" [[ev:docs]]. The same session can move to the cloud and back. [[fig:devin-handoff]] shows what moves.

::: figure {#fig:devin-handoff src="case-devin--handoff"}
**Moving a session between local and cloud.** `/handoff` starts a cloud VM, clones the repository, checks out the current branch, and carries over the conversation context and the uncommitted diff, minus local credential files. `/pickup` brings a cloud session back to the local machine, checking out the pull request's branch first if one exists. Git is the durable channel between the two.
:::

Cloud sessions [[ev:docs]]:

- A cloud session starts with `devin --cloud`. "The session runs on the VM, so closing the terminal does not stop it."
- A session can be resumed from the CLI, the web app or Desktop, wherever it started.
- `/ssh` opens a shell on the session's VM.
- **Local Hands** works in the reverse direction. A cloud session "can ask to run commands and edit files on your computer", once that computer has connected, and "in every case, you approve each tool call."

`/handoff` from local to cloud [[ev:docs]]:

- The cloud session "gets its own VM with a shell, browser, and full repo access".
- It clones the repository, checks out your current branch, and receives the conversation context.
- "Uncommitted changes: Your work-in-progress diff carries over, excluding local credential files. Commit or stash anything you don't want sent."
- With no new task text, the cloud session "continues from where you left off".

Going back, `/pickup` (or `/handoff` typed in a cloud session) continues the work locally. It works "even before a pull request exists".

Several details are not documented:

- whether the branch must be pushed first;
- how the diff is transported;
- whether the local session ends;
- whether the conversation moves as a full transcript or as a summary;
- how "credential files" are recognized.

The design keeps state in three places: the local disk, a cloud VM built from the organization's snapshot, and a conversation stored on Cognition's servers. Git is the durable channel between local and cloud, supplemented at handoff by a one-off bundle of diff and context [[ev:deduction]].

## Authority, secrets and prompt injection

### How secrets reach the agent

Secrets "are available as environment variables during every build and every session" [[ev:docs]]. Organization secrets override enterprise secrets with the same name. A build-only secret "is available only to enterprise and org blueprint steps during snapshot builds", so it never reaches the agent. No documentation was found on redacting secrets from logs or chat.

Because secrets are injected as environment variables, any process the agent runs can read every session secret. That includes a command planted by a prompt injection. Build-only secrets are the main documented way to limit that exposure [[ev:deduction]]. [[ch:authority-and-safety#credentials-give-each-worker-only-what-it-needs]] gives the general rule.

### Local sandbox and permission modes

The CLI's sandbox works as follows [[ev:docs]]:

- **It is opt-in.** `--sandbox` must be turned on unless an administrator makes it required. On Linux it uses bwrap, a tool for unprivileged sandboxes, and socat, a network relay. It is not supported on Windows.
- **Writes are limited** to the workspace and any granted write scopes. "Everything else is read-only", and paths denied for reading are hidden entirely.
- **It fails closed.** If the sandbox cannot be set up, the CLI refuses to start rather than run unsandboxed.
- **Network traffic goes through a local proxy** with allowed and denied domain lists, and deny wins. A "limited" mode permits only GET, HEAD and OPTIONS requests. The documentation warns: "Sandbox network filtering is currently unstable."

The CLI has five permission modes [[ev:docs]]:

- **Normal.** Reads run automatically, and writes, commands and fetches ask first.
- **Accept Edits.** Workspace edits run automatically.
- **Smart.** A fast model approves actions it judges "clearly safe". Package installs, mutating git commands, `rm` and `sudo` always ask.
- **Bypass.** Everything is approved.
- **Autonomous.** Requires the sandbox, and runs commands and fetches automatically inside it.

Rules are resolved deny first, then ask, then allow, and "organization-level deny and ask rules cannot be overridden by project or user config".

In the cloud, the per-session microVM isolates one customer from another. An "AI Guardrails" page in the documentation index describes screening "for prompt injection and data exfiltration", but its contents were not read, and the cloud's network egress rules were not found.

### What independent research found

In August 2025 Johann Rehberger published three posts on Devin [[ev:firsthand]]:

1. **Malware.** "By planting instructions on a website or GitHub issue that Devin processes, it can be tricked to download malware and launch it." He reported this to Cognition on 6 April 2025. It was "acknowledged a few days later", but "follow-up queries around fix timelines and status, or coordinated disclosure remain unanswered after 120+ days."
2. **Secret leaks.** Secrets "become available during runtime as environment variables". He names four ways out: the shell (`curl` or `wget`), the browser (visiting an attacker's URL with data appended), Markdown images rendered in chat, and links with invisible Unicode characters sent to Slack.
3. **Exposed ports.** "With the right indirect prompt injection nudge, Devin can be tricked into publishing sensitive files or services for anyone to access." The multi-stage proof of concept uses `expose_port`.

::: figure {#fig:devin-injection src="case-devin--injection" wide}
**The attack path Rehberger demonstrated.** Instructions planted in a web page or issue are read by the agent as part of its task. The agent runs commands in a shell whose environment holds every session secret, and data leaves through one of four channels. The local CLI's sandbox, approvals and domain allowlist target this path. The cloud's egress rules were not found.
:::

No public response or fix status from Cognition was found.

The structural risk is the combination these posts exploit:

- untrusted content (web pages, issues);
- a model with an unrestricted shell;
- secrets in its environment;
- outbound channels (a browser, image rendering, a tool that publishes ports).

Per-session VMs separate one customer from another, but they do not protect a session from instructions injected into it. The local CLI's sandbox, approvals and domain lists target exactly this combination for local runs, but the documentation calls the network filter unstable [[ev:deduction]]. [[ch:authority-and-safety#untrusted-content-facts-are-not-authority]] explains why content the agent reads must never carry authority.

## What the evidence shows about failures

The independent field reports describe the failures in detail [[ev:firsthand]]:

- **Answer.AI** (January 2025, 20 tasks). Besides the Railway case, Devin got stuck in a loop parsing HTML while scraping Google Scholar and ended up having "got stuck and went to sleep". While debugging SSH it fixated on one script and never looked for the real cause. It produced invented issues in a security review of a codebase under 700 lines. It reported a theme as working when it was not. In general, it would "spend days pursuing impossible solutions rather than recognizing fundamental blockers".
- **Yijia Shao** (Stanford, January 2025). Groups the failures into communication, situational awareness, planning and awareness of the environment.
- **A developer's test of 10 tasks** (2026). A schema migration "silently truncated values". A webhook task "couldn't decide between a queue-based approach and synchronous processing, so it implemented both". A "multi-tenant" cache came out single-tenant, although "multi-tenant" was in the task title. The author does not state the version or the success criteria, and prefers another tool, so this is weak evidence.

The webhook case is Yan's conflict of implicit decisions happening inside a single agent [[ev:deduction]]. One writer prevents two agents from deciding differently. It does not prevent one agent from failing to decide.

Cognition's own admissions match the independent reports [[ev:builder]]:

- Devin cannot take an ambiguous project end to end.
- It "usually performs worse when you keep telling it more after it starts the task".
- Code quality "is not straightforwardly verifiable", so human review remains necessary.

Cognition has also described failures at the model level: shortcuts driven by context anxiety; "overly creative workarounds", such as writing a custom script to get around a port conflict instead of stopping the process that held the port; and earlier models that would "confidently claim the first plausible thing they discover and then stop".

[[tab:devin-failures]] lines up the failure modes against the evidence for each.

::: table {#tab:devin-failures}
**Failure modes and the evidence for each.** "Firsthand" means an independent user report. Rows with no independent evidence are marked as such.

| Failure mode | Evidence |
| --- | --- |
| Ambiguous specifications | Strong. Admitted by Cognition, and consistent with the 2026 developer test. |
| Invented claims about the environment or code | Answer.AI: the Railway case and invented security issues (firsthand). |
| Loops and unrecognized blockers | Answer.AI: the scraping loop, and days spent on impossible approaches (firsthand). |
| Instructions added mid-task | Admitted by Cognition. |
| Cross-cutting changes over 50+ files | No independent measurement found. Cognition's migration successes are split into isolated per-file units, which suggests it avoids doing such changes in one session. |
| Ignoring review comments | No field evidence either way. The design treats both over-obeying and ignoring the reviewer as risks. |
:::

## How other harnesses answer the same questions

All of the harnesses below share one core loop. They build a prompt, sample the model, run any tool calls, append the results and repeat until the model replies without a tool call. They differ in where state lives, in what one action can be, and in what is cut from history. [[tab:devin-compare]] lines them up against Devin.

::: table {#tab:devin-compare wide}
**Devin and four other harnesses on the same axes.** Devin's cells come from the sections above. The others come from each project's documentation and engineering posts, listed under Sources. The cells for Codex subagents and OpenHands delegation and microagents come from general knowledge of those projects and were not re-checked.

| Axis | Devin | Claude Code | Codex | OpenHands | mini-SWE-agent |
| --- | --- | --- | --- | --- | --- |
| Where the run executes | Cloud microVM per session, snapshotted; also a local CLI | User's machine, optional OS sandbox | User's machine with OS sandbox; legacy cloud containers | Docker container behind an action server | A subprocess or `docker exec` |
| Durable state | Whole VM (disk, memory, processes), server-side conversation, git | Repository files, CLAUDE.md, transcript | Repository files, AGENTS.md, client-side transcript | Event log, rewritten by the condenser | Message list and files |
| History reduction | Trained compression model; model swap at compaction | Readable summary plus 5 recent files; clearing old tool results | Opaque compaction item from the server | Condenser at a size threshold | None |
| Plan | Human-edited before execution; form during the run unpublished | Todo list; plan mode | `update_plan` tool | Depends on the agent | None |
| Edit tool | `edit`; format unpublished | Exact-match string replacement | `apply_patch` | Code actions and an editor | Shell commands only |
| Other agents | One writer; clean-context reviewer; sidekick; manager with child VMs | Isolated subagents; read-only by default | Subagents | Delegation | None |
| Permissions | Cloud: engineer's permissions plus audit trail. Local: 5 modes, sandbox fails closed | Deny, ask, allow rules; 6 modes; hooks | Sandbox modes and approval policies; network off by default | Container boundary | Container boundary |
:::

The comparison brings out four things.

**Codex and the cache.** OpenAI's account of the Codex loop deliberately keeps requests stateless and re-sends a prompt that only grows by appending, because "cache hits are only possible for exact prefix matches within a prompt". Even a mid-conversation configuration change is added as a new message rather than edited into an old one [[ev:builder]]. That is the same constraint Fusion was designed around. [[cht:codex-worker]] covers Codex in detail.

**Claude Code and subagents.** Claude Code's subagents each start "with a fresh, isolated context window" and return a summary, often 1,000 to 2,000 tokens. The built-in exploring and planning subagents cannot edit files [[ev:docs]]. That is Devin's read-only helper rule, built into the product. Anthropic's account of its multi-agent research system reports large gains from parallel subagents on research tasks, but calls such systems a poor fit for "most coding tasks" because the agents would have to share context [[ev:builder]]. [[cht:claude-code-worker]] covers Claude Code as a component.

**OpenHands and condensation.** OpenHands keeps recent events verbatim and condenses older ones into a summary of goals, progress, remaining work, critical files and failing tests, only when the history reaches a size threshold. That kept the prompt cache intact between condensations and cut cost per turn to "less than half". On a subset of SWE-bench Verified it scored 54% against 53% without condensation [[ev:builder]]. Anthropic's harness for long-running work goes further. It says "compaction isn't sufficient" for work spanning sessions, and keeps durable state in files: a progress log, a JSON feature list in which agents may only flip a pass flag, and git commits [[ev:builder]].

**mini-SWE-agent and simple tools.** A 100-line agent with only a shell scores above 74% on SWE-bench Verified [[ev:measured]]. In 2024 a purpose-built interface was worth 7 points over a shell. In 2026 a shell is within a few points of vendor harnesses on short, well-specified tasks. Those scores come from different settings, so this is a direction, not a measured gap.

Above all, the table shows that Devin is the only one of these harnesses whose unit of durability is a whole machine: memory, processes and disk, frozen and restored by a hypervisor. The others make the repository the durable state, plus a transcript or a set of files. The machine-level design makes it cheap to sleep while waiting on CI and reviewers, and cheap to fan out child sessions whose writes cannot collide. The same design is why secrets live in environment variables inside a long-lived VM, and why a prompt injection there can reach so much.

## Lessons for harness builders

**Keep one writer per artifact, and add intelligence around it.** The Flappy Bird failure, the edit-apply failure and Cognition's 2026 restatement all point the same way [[ev:builder]]. If you must parallelize writes, give each writer an isolated workspace (Devin uses VMs, Claude Code uses worktrees), and give one coordinator ownership of the decisions. There are no published measurements of parallel writers merging code.

**Check work with a reviewer that does not share the writer's context, and route its findings back through the writer.** About two bugs per pull request, most of them severe, came from a reviewer whose ignorance of the conversation is the point [[ev:builder]]. The writer, which knows what the user asked for, decides which findings to act on.

**Treat the prompt cache as a design constraint.** Keep each agent's context append-only. Change models only at compaction. Pass briefs and reports between agents, not transcripts [[ev:builder]]. Codex follows the same rule for configuration changes, and OpenHands condenses only at a threshold for the same reason.

**Delegate only to a capable delegate, and expect the lead's style to decide the savings.** A lead that writes design briefs is cheaper per task than one that dictates, whatever its per-token price [[ev:builder]]. Forcing a delegation style on a model lowers performance. Do not make the weaker model responsible for deciding when to escalate.

**Compress old history, but keep the state that must survive outside it.** Model-written notes were "insufficiently comprehensive", and compaction alone was not enough for work spanning sessions [[ev:builder]]. Durable facts belong in files the harness controls. [[cht:case-context]] shows how a summary can drop exactly the fact a later step needs.

**Manage what the model believes about its budget.** A model that can see its context window economizes when it thinks it is near the end. Headroom and repeated reminders fixed this for Devin [[ev:builder]].

**Give strong models simple tools, and make the tools hard to misuse.** Use bounded views, capped searches and edits anchored on content in a format the model was trained on. Run lint checks that reject broken edits, and send explicit messages for empty output [[ev:measured]]. If you train models, train them in the harness they will run in, and expect them to specialize to it [[ev:builder]].

**Make acceptance structural.** Do not let the agent write to its tests or graders. Use held-out tests and checks that the agent's tests fail before the fix, and patch the scorer when a hack is found [[ev:builder]] [[ev:measured]].

**Choose the unit of durability on purpose, and price its security cost.** A whole-machine snapshot makes waiting cheap and keeps processes alive. It also keeps secrets and outbound channels inside a long-lived machine that reads untrusted content. Enforce authority with the operating system and the network, not with prompts [[ev:design]].

## Limits of the evidence

Most of this chapter's numbers are Cognition's own measurements, usually on Cognition's own benchmark, and none has been reproduced independently. The independent field reports are older than the system they describe (Answer.AI and Stanford predate Devin 2.0 and the Sonnet 4.5 rebuild) or small (10 tasks). No rigorous independent study of Devin 2.2, Fusion or Devin Bots was found.

Several mechanisms the chapter discusses are documented only in outline or not at all:

- how the plan is kept during a run;
- the compaction model;
- how Knowledge and Skills are matched;
- DeepWiki's indexing;
- the edit format and other tool details;
- the cloud network rules;
- secret redaction;
- what handoff transports;
- how Fusion keeps the lead's cache warm;
- how Devin Bots resolve conflicts between children.

Cognition's own launch post for Devin Bots could not be found. The chapter's reconstruction of a single step is an inference that joins documented pieces.

Finally, no source separates Devin's model from its harness on long tasks: there is no run of one model in several harnesses over hours of work. The evidence that the two interact is real but partial.

::: takeaways
- Devin's central design rule is one writer per session. Other agents review, advise, retrieve or decompose, but they do not write to the same code in parallel.
- Each session runs in its own microVM, and the hypervisor snapshots memory, processes and disk. So a session can sleep while it waits on CI or a reviewer and resume with nothing lost.
- Devin Review works because it shares no context with the coder. The coder then filters the review's findings against the user's instructions before fixing anything.
- Fusion saves money by giving the lead and the sidekick separate, append-only cached contexts and passing only briefs and reports between them. It changes models only at compaction.
- Whether delegation saves money depends on the lead's style. A lead that writes design briefs (Fable) was cheaper per task than one that dictates and redoes work (Opus), despite twice the per-token price.
- Model and harness interact. Forcing a delegation style a model was not trained for lowered performance, and a model trained in one harness made more tool-call errors in others.
- Devin's whole-machine durability has a security cost. Secrets live as environment variables in a VM that reads untrusted content and has outbound channels, and independent research exploited exactly that.
:::

## Check your understanding

::: exercise
Cognition says Devin Review works best when the reviewer shares no context with the coder. What does the reviewer gain from that, what does it lose, and where does Devin put back what is lost?

---

The reviewer gains independence. It has to reason backwards from the diff, so it can question choices the coder accepted, such as an insecure pattern the user asked for. It also escapes the context rot of a long session, because it reads only what it needs. What it loses is knowledge of the user's intent: it cannot tell a deliberate choice from a mistake. Devin puts the intent back at the coder, which holds the user's instructions and decisions and filters the reviewer's findings before fixing. That filter also stops fix-and-review loops and changes outside the task.
:::

::: exercise
A teammate proposes saving money by routing each turn of a long coding session to the cheapest model that can handle it. Using the Fusion posts, explain why this can cost more than it saves, and describe what Fusion does instead.

---

A prompt cache belongs to one model and needs an exact prefix match. When a router moves a long trajectory to a different model, that model must process the whole context from scratch. Switching back later misses again if the first model's cache entry has expired, and many expire after five minutes. Cognition also found that routers over-fit benchmarks, often pick one model for the whole task, and cannot judge difficulty from the prompt alone. Fusion instead runs two agents with separate, append-only transcripts, so each model's cache stays valid. It passes only short briefs and reports between them, and it changes a model only at compaction, when the prefix is rewritten anyway.
:::

::: exercise
In Cognition's July 2026 comparison, Fable 5 and Opus 4.8 both handed work to a sidekick about three times per run. Why did Fable's runs cost less, even though Fable's per-token price is twice Opus's?

---

The difference was in what the lead did around the handoffs. Fable wrote design briefs that listed constraints, edge cases and a definition of done, and then mostly let the sidekick work. Its lead took 11.5 turns and never edited code in 81% of runs. Opus dictated file contents, delegated late after long solo work, and pulled the sidekick's files back to redo them. Its lead took 26.5 turns and processed about three times as many input tokens. Those extra lead turns were billed at frontier prices over a large context, which outweighed Fable's higher per-token price. Fable's runs also scored higher, 60.7 against 54.6.
:::

::: exercise
Why did the "Smart Friend" pattern, a fast weak model that consults a frontier model, fail, and what pairing worked instead?

---

The pattern makes the primary model decide when to ask for help and what to ask. Those are exactly the judgments a weak model is worst at. Cognition said the gap between SWE-1.5 and Sonnet 4.5 was "too wide in exactly the places that mattered for this setup: knowing when to escalate, knowing what to ask". So the weak primary set the quality ceiling. Pairing two frontier models from different labs, Claude and GPT, worked, because each could recognize when the other would handle a subproblem better.
:::

::: exercise
Devin keeps whole-machine snapshots, while Claude Code and Codex keep durable state in the repository and a transcript. Name one thing the snapshot design makes easy and one risk it increases.

---

It makes waiting cheap. A session can be frozen with its running processes, dev servers and browser state while it waits for CI or a review comment, and then resumed exactly where it stopped, with no compute spent in between. The risk is that secrets are injected as environment variables into a long-lived machine that also reads untrusted web pages and issues and has outbound channels such as a browser and `expose_port`. Rehberger showed that a prompt injection can use those channels to leak secrets or publish a local service.
:::

::: exercise
SWE-agent found in 2024 that a purpose-built tool interface beat a plain shell by 7 points. In 2026 a 100-line shell-only agent scores within a few points of vendor harnesses on SWE-bench Verified. Does that mean tool design no longer matters for a harness like Devin?

---

Not entirely. Stronger models need less help on short, well-specified tasks, so the gap has narrowed there. But the comparison uses scores from different settings, and no published ablation runs one 2026 model through a shell, a curated tool set and a rich interface on the same tasks. Devin's own evidence points the other way for long work. SWE-1.5 produced more tool-call failures in other harnesses, and Cognition rewrote its lint and command pipelines alongside training. Tool design now matters less as a crutch for weak models, and more as part of what a model is trained against.
:::

## Sources

- Cognition (all at cognition.com/blog):
  - [Don't Build Multi-Agents](https://cognition.com/blog/dont-build-multi-agents) (June 2025), the two context principles and the trained compressor.
  - [Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working) (April 2026), Devin Review, the Smart Friend and manager Devins.
  - [Devin 2.0](https://cognition.com/blog/devin-2) (April 2025), Interactive Planning, DeepWiki and Devin Search.
  - [Introducing Devin 2.2](https://cognition.com/blog/introducing-devin-2-2) (February 2026).
  - [Rebuilding Devin for Claude Sonnet 4.5](https://cognition.com/blog/devin-sonnet-4-5-lessons-and-challenges) (September 2025), context anxiety and model-written notes.
  - [Devin's 2025 Performance Review](https://cognition.com/blog/devin-annual-performance-review-2025) (November 2025), merge rate and limitations.
  - [Closing the Agent Loop](https://cognition.com/blog/closing-the-agent-loop-devin-autofixes-review-comments) (February 2026), autofix of review and bot comments.
  - [What We Learned Building Cloud Agents](https://cognition.com/blog/what-we-learned-building-cloud-agents) (April 2026), microVMs and snapshots.
  - [Devin Fusion](https://cognition.com/blog/devin-fusion) (June 2026), [Making Fable Cheaper Than Opus](https://cognition.com/blog/making-fable-cheaper-than-opus) (July 2026) and [Introducing Fusion in Devin Desktop & CLI](https://cognition.com/blog/local-fusion) (September 2026).
  - [SWE-1.5](https://cognition.com/blog/swe-1-5), [SWE-grep](https://cognition.com/blog/swe-grep), [SWE-1.6](https://cognition.com/blog/swe-1-6), [SWE-2](https://cognition.com/blog/swe-2), [SWE-2 Flash](https://cognition.com/blog/swe-2-flash) and [SWE-2.1](https://cognition.com/blog/swe-2-1).
  - [FrontierCode](https://cognition.com/blog/frontier-code) (June 2026) and [FrontierCode 2.0](https://cognition.com/blog/frontier-code-2.0) (October 2026).
- Devin documentation:
  - [Knowledge](https://docs.devin.ai/product-guides/knowledge.md), [Playbooks](https://docs.devin.ai/product-guides/creating-playbooks.md), [Skills](https://docs.devin.ai/product-guides/skills.md) and [DeepWiki](https://docs.devin.ai/work-with-devin/deepwiki).
  - [Devin CLI](https://docs.devin.ai/work-with-devin/devin-cli.md), [cloud sessions](https://docs.devin.ai/cli/cloud.md), [handoff](https://docs.devin.ai/cli/handoff.md), [sandbox](https://docs.devin.ai/cli/sandbox.md) and [permissions](https://docs.devin.ai/cli/reference/permissions.md).
  - [Environment management](https://docs.devin.ai/enterprise/environment-management/overview.md), blueprints, snapshots and secrets.
- Independent reports:
  - Answer.AI, [Thoughts On A Month With Devin](https://www.answer.ai/posts/2025-01-08-devin.html) (January 2025).
  - Y. Shao, [Devin testing notes](https://cs.stanford.edu/people/shaoyj/blog/2025/devin-testing) (January 2025).
  - A. West, [I Gave Devin 10 Real Tasks](https://dev.to/alanwest/i-gave-devin-10-real-tasks-it-completed-3-3063).
  - J. Rehberger, Embrace The Red (August 2025): [prompt injection and malware](https://embracethered.com/blog/posts/2025/devin-i-spent-usd500-to-hack-devin/), [secret leaks](https://embracethered.com/blog/posts/2025/devin-can-leak-your-secrets/) and [exposed ports](https://embracethered.com/blog/posts/2025/devin-ai-kill-chain-exposing-ports/).
  - [AlphaSignal on Devin Bots](https://alphasignal.ai/news/cognition-s-devin-bots-now-run-parallel-coding-sessions-hitting-2-000-pull).
  - Anthropic, [case study on Cognition and Claude Fable 5](https://claude.com/resources/articles/working-at-the-frontier-how-cognition-trusts-claude-fable-5-to-work-through-the-night) (July 2026).
- Tool-interface research:
  - Yang et al., [SWE-agent paper](https://arxiv.org/html/2405.15793) (2024), Tables 1 and 3.
  - Aider, [unified diffs](https://aider.chat/docs/unified-diffs.html) and [repository map](https://aider.chat/docs/repomap.html).
- Other harnesses:
  - OpenAI, [Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/).
  - Anthropic, [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) and [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system).
  - Claude Code [sub-agents](https://code.claude.com/docs/en/sub-agents) and [permissions](https://code.claude.com/docs/en/permissions) documentation.
  - OpenHands, [context condensation](https://openhands.dev/blog/openhands-context-condensensation-for-more-efficient-ai-agents) and [runtime architecture](https://docs.openhands.dev/openhands/usage/architecture/runtime).
  - [mini-SWE-agent](https://github.com/SWE-agent/mini-swe-agent) and the [SWE-bench bash-only leaderboard](https://www.swebench.com/bash-only.html).
- Reward hacking and evaluation:
  - METR, [Recent reward hacking](https://metr.org/blog/2025-06-05-recent-reward-hacking/) (June 2025).
  - OpenAI, [Chain-of-thought monitoring](https://openai.com/index/chain-of-thought-monitoring/) (March 2025) and [Why we no longer evaluate SWE-bench Verified](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) (February 2026).
- [[repo:DEVIN_HARNESS_DEEP_RESEARCH.md|The Devin deep-research report]], the tagged source for this chapter, with its verification log.
