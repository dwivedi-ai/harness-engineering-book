---
summary: >-
  How the study behind this book was done: what it treated as a harness, which questions it set
  out to answer, how it chose sources, domains and experiments, how its evidence labels map to the
  ones used in the chapters, how its focus changed along the way, and where its biases lie. Read
  it to judge how far a conclusion can be trusted, or to extend the study yourself.
---

This appendix explains how the study was done. It covers what the study treats as a harness, which questions it set out to answer, how sources and experiments were chosen, and how to read the evidence labels used throughout the book. Read it if you want to judge how far a conclusion in the main chapters can be trusted, or if you want to extend the study yourself.

The study opened on 10 December 2026. "Today" in the book means that date.

## What the study examined

The unit of investigation is a **consequential decision in a running system**: a point where the system chooses what to do next, and that choice matters. A turn count, a product name or a diagram of collaborating roles says little until we know what each decision can observe, change and verify.

### Three senses of "harness"

Practitioners use the word *harness* at different scales. [[tab:method-senses]] shows the three that the study kept apart.

::: table {#tab:method-senses}
**Three senses of "harness" in the sources.** The same word names a repository and its tooling shaped for an agent, a control process and a measurement rig.

| Source | What "harness" refers to |
| --- | --- |
| OpenAI's engineering account of [harness engineering](https://openai.com/index/harness-engineering/) | Engineers redesigning a repository, its tests and the observability of a running application |
| Anthropic's [Managed Agents](https://www.anthropic.com/research/managed-agents) architecture | A replaceable process that calls tools and derives a model's context from a durable session |
| Princeton's [HAL](https://arxiv.org/abs/2510.11977) | An evaluation harness: it sets up the starting world, runs an agent and measures the result |
:::

The same test can be feedback inside the first kind of system and a protected measurement in the third. Which side of that boundary a test sits on determines what a pass lets you conclude. [[cht:what-is-a-harness]] develops this.

### Working definition

::: definition Agent harness
The engineered control loop that maps a task and observations into model inputs, turns model outputs into permitted changes to a world, and decides what evidence warrants another step, a handoff or termination.
:::

The loop can run once, branch over candidate artifacts, or persist across processes. The study also examined the engineering of the loop's surroundings whenever changing them changes the loop the model experiences, such as a repository redesigned so that an agent can work in it.

### Six layers, and how to tell them apart

The study separated six layers that are often bundled together under the word "agent". Each has a boundary test, a question that tells you which layer you are looking at ([[tab:method-layers]]).

::: table {#tab:method-layers wide}
**Six layers and the question that locates each one.** These are analytical boundaries, not deployment units. A single binary can implement all six roles.

| Layer | Boundary test |
| --- | --- |
| Model | With weights and inference settings fixed, which proposals can this inference call generate from these inputs? |
| Runtime | Which calls, messages, checkpoints and tool invocations can be scheduled or resumed? The same runtime can host different harness policies. |
| Execution environment | Where does work take effect, what is isolated, and what state can change without a model call? A local checkout, a simulated world and a remote renderer give different answers. |
| Orchestrator | Who owns routing, fan-out, cancellation and resource allocation? It may be part of a harness, or it may schedule many independent harness instances. |
| Agentic application | Who defines the task, the user's identity and rights, the artifact schema and the acceptance decision? One application can own several of the other layers. |
| Evaluation harness | Who resets the world, provisions the agent, holds the grader and reports results? Tools available to the investigator may be unavailable to the acting agent. |
:::

## Six questions that matter to a builder

The study set out to answer questions a builder faces, not questions about agents in general:

1. Which change actually moves achievable performance with the model and the budget held fixed? Where a causal comparison is not available, what smaller claim survives?
2. What is the smallest editable artifact, and what observation can tell a correct edit from a superficially plausible one? How costly is that observation, and how long does it stay valid?
3. After an interruption, which facts live in the model input, the durable history, the artifact or a separate service? Which operations can be repeated, reconstructed or reconciled?
4. When does another sample, reviewer or agent buy independent information, and when does it spend compute rediscovering the same error?
5. Which invariants can a machine check, which decisions need human taste or authority, and what evidence crosses that boundary?
6. Which optimizations survive a new model, an unseen environment, a concurrent edit or a changed acceptance rule?

[[cht:design-method]] gives the study's starting procedure for building or changing a harness.

## How the investigation proceeded

The working method had six steps:

1. **Start with comparable mechanisms.** Read the original cases, then follow their references into implementations and adjacent fields.
2. **Read both sides of an interface.** For any interesting interface, read the code that calls it and the code that consumes its output.
3. **Pin what you read.** Record revision identifiers. Keep released code apart from a hosted product, and both apart from an article's historical experiment.
4. **Compare explanations.** For any surprising outcome, compare at least two explanations.
5. **Probe cheaply.** Use affordable, reproducible probes for specific claims about control flow. These are the experiments described in [[cht:experiments]].
6. **Look for counterexamples.** Include one wherever a plausible rule has a visible exception.

### Why these domains

Each domain studied exposes a different part of the problem ([[tab:method-domains]]). The choices favor cases where the operative loop can be read or tested, so most cases rest on released code or released data. The case studies begin with [[cht:case-coding]].

::: table {#tab:method-domains}
**What each domain exposes.**

| Domain | What it exposes |
| --- | --- |
| Coding | Executable feedback and candidate selection |
| Design | The distance between editable structure, rendered appearance and human preference |
| Video | Dependency through time, and costly partial observation |
| Evaluator-driven search and embodied play | Whether conclusions about chat-like agents survive in worlds with different action and reward structures |
| Distributed execution and incremental builds | Precise concepts for recovery and invalidation |
:::

## How the evidence labels map to the book

Every claim in the study carries an evidence type, and each type has a different reach. The research notes use six types. The book splits some of them more finely, so that a reader can tell, for example, a re-analysis of someone else's data from a fixture the study built itself. [[tab:method-labels]] shows how the two sets correspond. The full list of the book's labels is in [[ch:preface#evidence-labels|the preface]].

::: table {#tab:method-labels wide}
**The study's six evidence types and the book's labels.** The reach in the last column is the study's own statement of how far each type applies.

| Type in the research notes | Label in the book | How far it reaches |
| --- | --- | --- |
| Code observation | [[ev:source]] | The linked snapshot only |
| Measured by the authors | [[ev:measured]] | The authors' reported workload and controls |
| Builder report | [[ev:builder]] | Deployed or internal decisions, with limited independent observability |
| Our reproduction | [[ev:ours]], [[ev:reanalysis]], [[ev:demo]] | A local observation; the experiment states its fixtures and commands |
| Engineering deduction or design recommendation | [[ev:deduction]], [[ev:design]] | It explains its assumptions |
| Proposed test or open question | [[ev:proposed]] | Labeled as such; not yet evidence |
:::

::: source-note
The research notes name six evidence types and call the first one "code observation". The chapters use twelve labels: "source inspection" for code observation, three labels ([[ev:ours]], [[ev:reanalysis]] and [[ev:demo]]) for what the notes call "our reproduction", following the three kinds of experiment in [[cht:experiments]], and three labels the notes do not list ([[ev:spec]], [[ev:docs]] and [[ev:firsthand]]) for specifications, vendor documentation and user reports. The book uses its twelve labels throughout; the table above shows the correspondence.
:::

Publication dates and revision dates answer different questions. A paper's date says when a claim was made; a commit says which code a claim describes; a product's current behavior may differ from both. The book gives the date or revision each claim refers to, and documentation that carries no publication date is labeled as undated.

## How the investigation changed

The study did not end where it began. Recording how its focus shifted helps a reader see why the book is organized the way it is.

### Revision record

- **From frameworks to evidence and authority.** The initial survey suggested organizing the study around agent frameworks. Comparing OpenAI's account of redesigning a repository with Anthropic's split between session and execution environment shifted the organizing question to *where evidence and authority live*.
- **The grader as a subject.** HAL's corrections to its own evaluations, research on closed-loop program search, and the gap between a generated artifact and its render led the study to treat the grader explicitly: how independent it is, and how far its observations reach. A success label alone loses these distinctions. See [[cht:verification]] and [[cht:evaluating-harnesses]].
- **Criteria for follow-up work.** Follow-ups were chosen for recoverable execution, for the actual policies that admit candidate artifacts, and for evidence that a feedback mechanism can make performance worse. The case studies record the results.
- **From disagreement to property.** The exact replay of Agentless's patch selection and an upstream Matplotlib regression test took the study from a binary disagreement between two checks to the specific property each check observed. The study then added the native-versus-flattened SVG probe and the decoded-frame sampling probe to test the same kind of observation failure in other domains. See the entries for [[ch:experiments#what-a-selected-patch-says-about-verification|`coding`]], [[ch:experiments#two-identical-previews-one-editable-title|`visual/editability`]] and [[ch:experiments#which-defects-can-a-frame-sampler-see|`temporal`]].
- **Version-specific claims.** The formatter in Google ADK's compaction summarizer differed between the release described in the historical article and the December 2026 source. The study traced the change history and narrowed its claim to particular revisions ([[cht:case-context]]). The [[ch:experiments#what-a-synchronous-checkpoint-can-recover|`recovery` experiment]] similarly varied the receiving service's contract while holding the graph constant.

### Who declares completion?

The first coding, design and video cases raised a question: who gets to declare that work is complete? The study followed that question into four more domains, because each supplies a different observable failure:

- **Customer support.** A transfer to a human can be mandatory even when the final databases match ([[cht:case-support]]).
- **Research writing.** Every sentence can display a citation while its evidence fails human review ([[cht:case-research]]).
- **Analytics.** A chart can execute and persist an incorrect aggregation ([[cht:case-analytics]]).
- **Robotics.** An observed sequence of subgoals can leave the final world in the wrong state ([[cht:case-embodied]]).

These cases led the study to examine *what exactly must be checked before work counts as done*, alongside the action loop itself.

### Closed models and existing workers

A second revision treated proprietary inference and reusable coding workers as separate design choices. The study compared direct API contracts, native and translated protocols, local inference and a real public receipt from a deployed application ([[cht:github-action]]). To isolate control behavior, it ran actual CLI binaries against deterministic model responses in private, local environments, and recorded, for each worker, exactly how far it got before it needed real credentials. How well live commercial models perform remains a separate study. [[cht:existing-agents]] introduces this part of the book.

## Boundaries and biases

The sources the study could use are not a neutral sample:

- Open repositories favor inspectable control flow.
- Vendor accounts favor successful deployments.
- Model APIs, prompts and inference budgets change.
- Simulators can supply information that an agent doing real work would not have.
- Visual quality, end-user utility and organizational costs often lack independent labels.

The study weights testable failure mechanisms above unsupported deployment claims. A controlled demonstration of a mechanism establishes that something is possible, or what a component's semantics are. Frequency and business value need their own measurements, and the book does not infer them from a demonstration.

## When this edition stops

This edition stops when it reaches a navigable, source-traceable body of decisions, with reproducible checks and explicit counterevidence. A funding decision, a new oracle, an independent replication or a change of deployment domain can reopen any conclusion. [[cht:open-questions]] lists the questions the study left open and the evidence that would settle them.

Related appendices: [[cht:sources]] maps the primary sources, and [[cht:experiments]] describes every experiment and how to rerun it.
