---
summary: >-
  This chapter closes Part III by asking what carries over from one domain to another. It matches
  six shapes of work to the control architecture that has a reason to exist for each, and it lists,
  for eight domains, a success signal that looks sufficient but is not: a matching render, a passing
  generated test, two agreeing judges, a matching database, citations on every sentence, a chart
  that runs, a feasible action and a worker that reports success. The common lesson is that a claim
  depends on the world in which it was checked, so a harness should record that dependency or
  recompute at a conservative boundary.
---

The case studies in Part III each took one domain and one question. This chapter puts them side by side. It asks two things: which design choices depend on the shape of the work, and which failure keeps coming back no matter the domain. Two tables do most of the work. The first matches a shape of work to a control architecture. The second lists, per domain, a success signal that looks sufficient but is not, the stronger evidence the case supports, and the cost or limit that remains.

You can read this chapter last, to consolidate, or first, as a map. Every row points to the chapter where the evidence lives, and every number here is explained in full there. The figures in this chapter only bring together results that the domain chapters already report.

## How the investigation widened

The study began with three domains: coding ([[ch:case-coding]]), visual design ([[ch:case-design]]) and video ([[ch:case-video]]). Those cases kept raising the same ambiguity: **who gets to declare that the work is done?** In coding, a ranker picks one patch among several and the benchmark grades it later. In design, an agent can look at a rendered image of its work, but the image does not say which object it changed. In video, a judge compares two takes, and nothing in the comparison says whether either is good enough to deliver.

To probe that question, the study followed it into four more domains. Each one supplies a different, observable way for "done" to be wrong.

**Customer support** ([[ch:case-support]]). τ²-bench is a benchmark in which a service agent helps a simulated customer, and in its telecom domain the two share control of the world: the agent controls the provider's systems through tools, and a simulated customer controls the phone. This is called [[g:dual-control]]. The study replayed the benchmark's own evaluators on one released archive: GPT-4.1, with its policy written as a manual, in the default setting. In that archive, 106 of the 156 successful trials ended with a final database that differed from the reference run, and 2 failed trials matched both database hashes and passed every assertion [[ev:reanalysis]]. Both of those failures were the same locked-SIM task, and both lacked its required transfer to a human agent. A transfer is a process obligation: something that must happen but leaves no distinguishing change in the final database. So a transfer can be mandatory even when both databases match.

**Research writing** ([[ch:case-research]]). Research agents write answers with citations to source documents. ALCE is a benchmark that released human judgments of whether each cited passage actually supports its sentence. The study used those judgments to ask what a simple release rule would let through. On the ASQA questions, the rule "every sentence carries a citation" released 309 answers, and 94 of them had at least one sentence the annotators judged unsupported. On the ELI5 questions it released 183 answers, and 142 had such a sentence [[ev:reanalysis]]. Every sentence can show a citation while its evidence fails human review.

**Analytics** ([[ch:case-analytics]]). Data Formulator is Microsoft's data-analysis agent. When it decides on a chart, it runs a generated Python [[g:transformation|transformation]], writes the full result to a table, [[g:code-signature|signs the code]] and registers the chart so later steps can refer to it. The study gave it two programs for "which channel converts better": one pooled the counts before dividing, the other averaged the per-cohort rates. On a fixture where one cohort's counts were multiplied by nine, the pooled program named channel A (82%) and the mean-of-rates program named channel B (60% against A's 50%). Both executions produced successful, signed results [[ev:ours]]. A chart can execute, persist, and still compute the wrong aggregation for the question asked.

**Robotics** ([[ch:case-embodied]]). CALVIN is a benchmark that asks a robot to complete a sequence of language instructions and checks each one. The study fed its released checker two artificial traces: turn on an LED, then open a drawer. In trace A the light stays on while the drawer opens. In trace B the drawer opens and the light goes off. Both scored 2/2, because the checker looks for each instruction's transition during its own subtask and never checks the final scene [[ev:ours]]. An observed sequence of passed subgoals can leave the final world in the wrong state.

These four cases led the study to treat **what gets accepted, and on what evidence** as a subject of its own, alongside the action loop itself.

A second revision of the study treated proprietary inference and reusable coding workers as separate design choices; Part IV covers them, starting with [[ch:existing-agents]]. It compared direct API contracts, native and translated protocols, local inference, and the public record left by a real application: a review comment that Anthropic's GitHub Action for Claude Code posted on a pull request. To isolate control behavior, the study ran the actual command-line binaries with deterministic, scripted model responses in private local environments, and recorded the exact boundary each worker reached after authentication. One example: with Claude Code, denying a real permission request prevented a file write while the turn still completed normally [[ev:ours]] ([[ch:claude-code-worker]]). A successful turn or exit code does not prove the artifact exists. The worker chapters ([[ch:codex-worker]], [[ch:antigravity-worker]], [[ch:github-action]] and [[ch:open-weight-serving]]) report the rest. Live commercial model performance is a different study, and Part IV does not measure it.

## Match control topology to the task

**[[g:control-topology|Control topology]]** means how control is arranged in a harness: who decides the next step, how candidate solutions are generated and chosen, and where state lives. A fixed pipeline that runs the same stages every time is one topology. A loop in which the model picks each next action is another. A population of programs that a search process keeps improving is a third.

No single topology fits every task. The table below is a design recommendation drawn from the cases [[ev:design]]. Each row names a shape of work, the architecture that has a reason to exist for it, what makes feedback usable, and where the pattern stops transferring.

::: table {#tab:cross-topology wide}
**Control topology by shape of work.** A design recommendation drawn from the case studies. The last column names the chapter with the evidence.

| Shape of work | Architecture with a reason to exist | What makes feedback usable | Where transfer breaks | Read more |
| --- | --- | --- | --- | --- |
| Bounded issue repair with testable behavior | Localize, branch candidate patches, test, rank, optionally abstain | A clean base, a preserved failing example and a regression signal | Generated tests can embody the same wrong interpretation as the patch | [[ch:case-coding]] (Agentless) |
| Open-ended work in an existing repo or scene | Model-directed loop with typed tools, addressable objects and a reviewable diff | Errors and rendered consequences returned on demand | Interfaces change what the model can notice. Many specialized commands impose search overhead. | [[ch:case-coding]], [[ch:case-design]], [[ch:actions-and-tools]] |
| Program optimization with an inexpensive evaluator | Population search, cheap rejection, more expensive confirmation | Numeric evidence or a certificate can select among many candidates | The optimizer adapts to any blind spot in the objective. Partial success can enter the archive. | [[ch:case-search-skills]] (FunSearch, Voyager) |
| Story-driven multi-shot work | Plan, condition and generate takes, inspect boundaries, edit selected media | Entity and state references, exact ranges, audio and sequence playback | A shot-local judge misses dependencies across cuts. Many independent samples consume a shared render budget. | [[ch:case-video]] |
| Multi-app fulfillment | Interactive execution with scoped authority, a state diff and a receipt ledger | Access-controlled provider results and collateral-change checks | Final state alone can conceal a prohibited intermediate action or an irreversible disclosure | [[ch:verification]], [[ch:authority-and-safety]] (AppWorld) |
| Multi-session implementation | Task authority outside the worker, durable checkpoints, fresh projections and acceptance gates | A recoverable artifact, explicit remaining obligations, reconciliation | Replaying a workflow cannot undo or deduplicate arbitrary provider effects | [[ch:case-execution]] (Symphony, LangGraph) |
:::

::: source-note
The source lists where four of the six rows come from: Agentless for bounded repair, FunSearch and Voyager for program optimization, AppWorld for multi-app fulfillment, and Symphony and LangGraph for multi-session work. It names no system for the open-ended row or the story-driven row. The pointers for those two rows are this book's reading: the story-driven row matches the video case, and the open-ended row matches the model-directed loops in the coding and design cases.
:::

Each row comes from a system with a specific job. Here is what each system is, how it works, and why the row says what it says.

**Bounded issue repair.** Agentless is a fixed pipeline for fixing a reported bug in a repository. It localizes the files and lines that probably matter, samples several candidate patches, runs the repository's [[g:regression-test|regression tests]] and a [[g:reproduction-test|reproduction test]] that a model generated from the issue, and ranks the candidates on those results to choose one. The work is bounded (one issue, one patch) and the behavior is testable, so branching and ranking pay off. Feedback is usable when the base is clean, the failing example is preserved and a regression signal exists. The pattern breaks when the generated test shares the patch's misreading of the issue. In SymPy task 17655, the generated reproduction flag flipped from false to true while the benchmark's two named tests went from passing to failing, and even the official [[g:gold-patch|gold patch]] printed "Issue reproduced" under the generated script [[ev:ours]]. [[ch:case-coding]] tells the full story.

**Open-ended work in an existing repo or scene.** When the task is not one bounded fix but an open-ended change, a model-directed loop fits better: the model reads an observation, chooses the next action from a set of typed tools, and sees the result. SWE-agent in [[ch:case-coding]] works this way in a repository, and the tldraw agent in [[ch:case-design]] works this way on a canvas whose shapes have IDs, so an action can name exactly the object it changes. Feedback is usable when errors and rendered consequences come back when the model asks for them. Transfer breaks at the interface: what a tool shows decides what the model can notice, and a long menu of specialized commands makes the model search for the right one. [[ch:actions-and-tools]] turns these observations into rules for tool design.

**Program optimization with a cheap evaluator.** FunSearch keeps a database of programs organized into separate populations ("[[g:island|islands]]"). A sampler builds a prompt from earlier programs, a language model proposes a new one, an evaluator runs and scores it, and programs that score well enter the database. Voyager, an agent that plays Minecraft, instead sets itself tasks, writes code to accomplish them, and saves the code that works as reusable skills. When evaluation is cheap, a population can explore many candidates, and numeric evidence, or a [[g:certificate]] that anyone can check independently, selects among them. The weakness is the objective itself: the search adapts to any blind spot in the evaluator, and a database entry is evidence of performance on *some* evaluated inputs, so partial success can enter the archive. See [[ch:case-search-skills]].

**Story-driven multi-shot work.** This is the video case. A plan becomes per-shot conditions, a generator produces takes, someone inspects the boundaries between shots, and an editor arranges the chosen media. Feedback is usable when the harness keeps references to entities and their state, exact time ranges, audio, and playback of the whole sequence. A judge that looks at one shot at a time misses dependencies that cross a cut, and generating many independent takes spends a render budget that every shot shares. See [[ch:case-video]].

**Multi-app fulfillment.** AppWorld (August 2024) is a benchmark of tasks that an agent completes across several applications. It evaluates by comparing snapshots of the world before and after the run, and it tests for [[g:collateral-change|collateral changes]], so several valid action sequences can earn credit. The architecture this calls for is interactive execution with scoped authority, a diff of state and a ledger of receipts. The limit is that final state can hide what happened on the way. A later reversal can restore a database row, but it cannot recall a notification that was already delivered. [[ch:verification]] and [[ch:authority-and-safety]] develop this.

**Multi-session implementation.** Symphony is an outer scheduler that assigns coding agents to issues in an issue tracker; the tracker and the filesystem hold the state, so authority over the task lives outside any one worker. LangGraph is a library for building agent workflows as graphs of nodes; it saves [[g:checkpoint|checkpoints]] of the graph's state so a crashed run can resume. Long jobs need this kind of durable, external state and explicit remaining obligations. But replaying a workflow cannot undo or deduplicate whatever an outside provider already did. The study's crash experiment showed a checkpointed graph submitting the same external job twice after a crash, when the queue did not deduplicate submissions by key [[ev:demo]]. In the words of [[ch:case-execution]], a checkpoint records what the workflow knows, not what the world contains.

### Topologies can coexist

These designs are not exclusive. One product can use several of them at different moments. For example, an interactive editor may branch three candidates in private, ask the user which one they prefer, and then commit one through a single serialized authority [[ev:design]].

::: figure {#fig:coexist src="cross-domain--coexist"}
**Two topologies in one product.** The editor uses search (three private branches) to generate options, then hands the choice to the user and commits through a single writer that issues a receipt. Nothing reaches the shared document until the commit.
:::

The branch step borrows from bounded repair. The commit step borrows from multi-app fulfillment. Note also what this example does not need: more model personas. Adding roles that critique each other, as FilmAgent does with its director, screenwriter and cinematographer in [[ch:case-video]], is only one way to add search or critique. Branching candidates and asking the user are others.

## What transfers: success signals that are not enough

The second table is the one that transfers most directly. For each domain it lists a signal that looks like success, the stronger evidence the case supports, and the cost or limit that remains even with that evidence.

::: table {#tab:cross-signals wide}
**A plausible but insufficient success signal in each domain.** The stronger evidence is what the case supports; the last column is what that evidence still costs or cannot settle.

| Domain | Plausible but insufficient signal | Stronger evidence | Distinct cost or limit | Chapter |
| --- | --- | --- | --- | --- |
| Design | A render that matches the target pixel for pixel | Reopened native document with the target ID resolved, exact text and untouched siblings checked, then rendered at delivery size | A flattened, uneditable copy can pass visual comparison: 19,200 of 19,200 pixels matched at the intended size | [[ch:case-design]] |
| Coding | Generated reproduction passed | Paired old and new outcomes on named issue and preservation tests, reconciled with the user's example | A reference patch can itself disagree with a generated reproduction | [[ch:case-coding]] |
| Video | Two visual judges pick the same take | An absolute acceptance category, inspected temporal coverage, human review of uncertain cases | Seeing the same defect-free frames can induce correlated confidence | [[ch:case-video]] |
| Support | World state equals one reference trajectory | Task-relevant predicates, preservation limits and mandatory event receipts | Human-controlled device steps change what the service agent can know | [[ch:case-support]] |
| Research | All statements carry citations | Claim-level support by versioned evidence, then coverage and usefulness of the complete answer | A text revision can change the entailment while keeping links intact | [[ch:case-research]] |
| Analytics | A transformation runs and returns a chart | Aggregation and denominator checks under controlled changes to the data | A plausible preview can omit the only row that changes the decision | [[ch:case-analytics]] |
| Robotics | An action appeared feasible, or a goal transition passed once | Post-action observation, end-state and persistence tests as the task requires | Real sensing and intervention can be costly or unavailable | [[ch:case-embodied]] |
| Nested workers | The worker's turn reached terminal success | The tool's effect, correctly scoped authority and an independently verified product receipt | Resume can replay history, and a provider may keep important state opaque | [[ch:existing-agents]] |
:::

Three of these rows rest on experiments that the study ran and that other chapters explain in full. Here is what each one did and found.

### Design: a pixel match that hides a flattened document

The editability check, owned by [[ch:case-design]], rendered two SVG documents. One held a native text title. The other held only a [[g:flattening|flattened]] image of that same title. At the intended size of 240 by 80 pixels, all 19,200 pixels matched, yet only the native document kept an addressable title that a later edit could change. At double scale, 6,903 of 76,800 pixels differed, but a difference alone does not say which document is editable [[ev:demo]]. So even an exact pixel comparison, the strictest visual test there is, can pass a document that the next edit cannot work with. The stronger evidence is structural: reopen the native document, resolve the target's ID, check its text and its untouched neighbors, and only then render at delivery size.

### Coding: a generated test that answers a different question

The selection-outcomes experiment, owned by [[ch:case-coding]], asks whether Agentless's generated reproduction tests helped it choose better patches. Turning those test results on changed 35 of the 300 selections. Published counts alone narrow those 35 decisions to two possible tables of paired outcomes. The study then ran the real reference tests on all 15 changed SymPy tasks: 8 went from failing to passing, 1 went from passing to failing (17655), and 6 failed both ways. That fits the table in which the new selections made 16 fixes and 1 regression across all 35. The bounds are a re-analysis of published counts [[ev:reanalysis]]; the SymPy test runs are new [[ev:ours]].

Two details matter for harness design. First, the same direction of change in the generated flag carried opposite evidence. In 24909 the flag flipped to true and the benchmark agreed. In 17655 the flag flipped to true while the benchmark's tests went from passing to failing, because the generated script tested a different behavior than the benchmark did. Second, every one of the eight generated-script runs exited with status zero, including those that printed "Issue reproduced". An evaluator that recorded only the exit code would have erased the observation. The broader coding replay shows the same weakness at scale: of 87 submitted patches whose generated reproductions all passed, 38 were unresolved by the benchmark [[ev:reanalysis]].

### Video: two judges that agree on a bad take

The media-judgment experiment, owned by [[ch:case-video]], replayed archived verdicts from two model judges, GPT-4o and Gemini 1.5 Pro, on 1,069 pairs of generated videos from GenAI Arena, where community voters chose the left clip, the right clip, a tie, or "both bad". GPT-4o alone picked a winner on 944 pairs, and humans had voted "both bad" on 198 of them (21.0%). Requiring both judges to pick the same side delivered 725 pairs, and 147 of those (20.3%) were still "both bad" [[ev:reanalysis]]. Agreement lowered the number of bad deliveries mainly by delivering less. It barely moved the rate: a bootstrap that resampled whole prompts gave a 95% interval of −2.00 to +0.58 percentage points for the difference. On the 231 pairs humans voted "both bad", GPT-4o said so 21 times and Gemini 12 times. On most of the rest they picked a side, GPT-4o 198 times and Gemini 218 times. Two [[g:comparative-judgment|comparative judges]] can agree and still lack an absolute quality bar. And if both see the same sampled frames, they share the same blind spots. The frame-sampling experiment in the same chapter shows that six well-spread frames can miss a six-frame defect entirely.

### The other five rows

The remaining rows draw on the domain chapters summarized above.

- **Support.** A final state that equals one reference run is neither necessary nor sufficient: 106 of 156 successes differed from it, and 2 failures matched it but lacked a required transfer. Some obligations are events, and events need receipts rather than state checks. Because the customer controls part of the world, the agent may not know what state the phone is in. See [[ch:case-support]].
- **Research.** Citations on every sentence are a weak [[g:release-gate|release gate]]. On ELI5, the rule released 142 answers with unsupported sentences. An automatic support check cut that to 18, but it also held back 18 answers humans rated fully supported, and it behaved very differently on ASQA [[ev:reanalysis]]. And a later edit to the text can change what a citation supports while the link stays intact. See [[ch:case-research]].
- **Analytics.** A successful, signed transformation proves the code ran, not that it computes the intended quantity. Only a controlled change to the data, such as reweighting one cohort, told the two programs apart. A preview of a few rows can also leave out the one row that changes the decision. See [[ch:case-analytics]].
- **Robotics.** "The action was feasible", "the action had an effect" and "the task is done" are different records. In SayCan, when neither block was detected, the runner's normalized score for "done" was 1 while its unnormalized product was 0.016, and CALVIN's checker passed a trace whose final state was wrong [[ev:ours]]. Stronger evidence requires observing after the action and testing the end state, which can be costly on a real robot. See [[ch:case-embodied]].
- **Nested workers.** When a product drives a coding agent, the agent's turn can end in success while the intended file was never written, as the denied write in the Claude Code experiment showed. Check the tool's effect and get an independently verified receipt from the product's own system. Resuming a worker session can replay history, and a provider may keep important state hidden. See [[ch:existing-agents]]. [[ch:case-opendesign]] shows the host's side of this: a [[g:deliverable-validator|deliverable validator]] in the host caught a worker that edited the wrong file, though it cannot say whether the design is good.

### How often the cheap signal let bad work through

For three of these domains, committed data let us count how often work that passed the cheap signal failed the stronger check [[ev:reanalysis]].

::: figure {#fig:signal-rates src="cross-domain--signal-rates"}
**Work that passed a cheap signal but failed the stronger check.** Each bar is a share within its own population: selected patches in coding, released answers in research, delivered video pairs in video. The stronger checks also differ (benchmark tests, human support ratings, human "both bad" votes). Do not compare bars across domains; read each as evidence that its signal alone is not a delivery gate.
:::

The rates differ widely, from about one in five to more than three in four, and the populations are not comparable. The point is not which domain is worst. The point is that in every domain with data to count, a signal that looks like success let through a substantial share of work that a stronger check rejected.

### What the rows have in common

Look across the second column of the table: a matching render, a passing generated test, agreeing judges, a matching database, citations present, a chart that runs, a feasible action, a worker reporting success. Each one is cheap, automatic and easy to log. And each one is checked against something other than the claim the user cares about [[ev:deduction]]. The pixels are checked, not the document's structure. The generated test is checked, not the issue as the maintainer meant it. Two judges compare takes, but neither decides whether a take is acceptable. The citation's presence is checked, not its support.

The stronger evidence in the third column has the opposite property. It is tied to the specific claim and to the state in which that claim was checked. That is what makes it stronger, and also what makes it more expensive.

## The common abstraction: a claim depends on where it was checked

The useful common idea is the **dependency between a claim and the world in which it was checked** [[ev:design]]. Some examples:

- "The text is readable" depends on its backdrop and size.
- "The chart winner is A" depends on the requested population and denominator. The analytics case changed the cohort weights and the winner flipped.
- "The customer received the change" depends on the published artifact or a recorded service event. The support case's missing transfer is exactly such an event.

::: figure {#fig:claim-world src="cross-domain--claim-world"}
**A claim holds in the world where it was checked.** When the population, the data or the artifact changes, the claim can stop being true even though the check itself did not change. A harness can record what the check depended on, so that a change invalidates the claim, or it can recompute the check at a conservative point such as just before delivery.
:::

A sound product does one of two things. It can record those dependencies explicitly, so that a change to any of them marks the claim as no longer valid. This is [[g:invalidation]], and [[ch:context-and-memory]] develops it as evidence that carries a time. Or it can pick a conservative boundary at which to recompute the claim, such as the moment before publication; [[ch:verification]] discusses where such checks belong. The video chapter's advice to invalidate only the shots that depend on a replaced shot is the first strategy applied to media. The context case ([[ch:case-context]]) shows the cost of ignoring it: a remembered fact is also a claim checked in an earlier world, and better retention can preserve an obsolete fact more effectively.

This is a design interpretation of the cases, not a measured result. It is strongest where state or artifacts can be inspected: a document, a database, a table, a file. Taste, delayed human choices and partially observable physical worlds still need judgment about how much evidence is worth buying.

::: takeaways
- Every domain has a cheap success signal that can be wrong: a matching render, a passing generated test, agreeing judges, a matching database, citations present, a chart that runs, a feasible action, a worker reporting success.
- Where the study could count, the cheap signal let through a substantial share of bad work: 38 of 87 patches whose generated reproductions passed were unresolved, 142 of 183 fully cited ELI5 answers had an unsupported sentence, and 147 of 725 video pairs that two judges agreed on were voted "both bad".
- The stronger evidence is always tied to the specific claim and the state in which it was checked, which is why it costs more.
- Choose the control topology from the shape of the work: branch and rank for bounded repair, a model-directed loop for open-ended edits, population search with a cheap evaluator, scoped authority and receipts for multi-app work, external task authority for multi-session work.
- Several topologies can coexist in one product, for example private branches for search and a single serialized writer for the commit.
- Record what each claim depends on, or recompute at a conservative boundary.
:::

## Check your understanding

::: exercise
Pick two rows of the success-signal table. What do their insufficient signals have in common?

---

Take design and video. The design signal is a pixel match; the video signal is two judges picking the same take. Both check a [[g:proxy|proxy]] instead of the claim the user cares about. A pixel match checks appearance, not whether the title is still an editable object. Two judges agreeing checks a relative preference, not whether either take clears the delivery bar. Both are cheap and automatic, and both can be satisfied by work that fails: a flattened copy matched all 19,200 pixels, and 147 of 725 agreed-on video pairs were ones humans rejected outright. In each case the stronger evidence ties the check to the specific claim: resolve the native object, or ask an absolute question about acceptability.
:::

::: exercise
Why can a final-state check miss a problem in multi-app fulfillment?

---

Because some consequences are not visible in the final state. An agent may take a prohibited intermediate action and then undo it, or disclose something irreversibly, such as sending a notification. A later reversal can restore a database row but cannot recall a delivered notification, so the before-and-after snapshots can look correct. The support case shows the mirror image: a required event (the transfer to a human) can be missing even though both databases match. Events like these need receipts in a ledger, and authority needs to be scoped before the action, not inferred from the final state.
:::

::: exercise
For a domain you work in, what is the plausible but insufficient success signal, and what would stronger evidence cost?

---

Answers vary. A good answer names a signal that is cheap, automatic and easy to log (an exit code, a schema validation, a model's own "done", a screenshot match), then names what it is checked against and what the user actually needs. It then names stronger evidence tied to the claim and the state it was checked in, such as a read-back from the authoritative system, a test under a controlled change to the input, or a human review of a random sample. Finally it estimates the cost: compute, latency, human minutes, or access to a real environment. For example, for a report generator: "the report rendered" is the weak signal; recomputing two headline numbers from the full table under a changed filter is stronger and costs one extra query per claim.
:::

::: exercise
A team builds a multi-shot video tool that generates ten independent takes per shot and keeps the one a model judge prefers. Using the topology table, what would you warn them about?

---

Two things from the story-driven row. First, a shot-local judge misses dependencies across cuts: the best take of shot 4 on its own may not match how shot 3 ended. The judge needs entity and state references and a view of the cut, not one shot. Second, many independent samples consume a shared render budget, so ten takes per shot multiplies cost across the whole sequence. From the success-signal table, a judge's preference is also not an acceptance decision. The tool should ask whether any take is acceptable, and route "none" to another attempt or to a person.
:::

## Sources

- [AppWorld paper](https://aclanthology.org/2024.acl-long.850/) (August 2024), for state-based evaluation with collateral-change checks.
- [[repo:experiments/selection-outcomes/README.md|Experiment: which Agentless selection changes actually helped?]], explained in full in [[cht:case-coding]].
- [[repo:experiments/coding/README.md|Experiment: replaying the Agentless ranker]], the source of the 38-of-87 count, explained in [[cht:case-coding]].
- [[repo:experiments/media-judgment/README.md|Experiment: can two video judges decide when to deliver a take?]], explained in full in [[cht:case-video]].
- [[repo:experiments/visual/editability.md|Experiment: editability check (pixel match versus addressable title)]], explained in full in [[cht:case-design]].
- [[repo:experiments/citation-support/README.md|Experiment: what would an answer-level citation gate release?]], explained in [[cht:case-research]].
- [[repo:experiments/dual-control/README.md|Experiment: dual control in τ²-bench telecom]], explained in [[cht:case-support]].
- [[repo:03-case-studies/README.md|The case-study index]], with one-line lessons for every case.
