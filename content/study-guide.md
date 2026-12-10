---
summary: >-
  A self-study course through this book in six lessons and a capstone. Each lesson pairs a reading
  list with one exercise built on a real failed result from the case studies or experiments, and
  each has a worked answer. One question runs through all of them: what observation would convince
  you that the user actually received the result they asked for? By the end you should be able to
  trace an edit to the artifact the user receives, decide which loop you own, evaluate an
  improvement task by task, test a verifier, locate state and authority, design for an unknown
  outcome, and write an architecture decision and then attack it.
---

Two SVG files of a title card, rendered at their normal size, produce the same 19,200 pixels [[ev:demo]]. In one file the title is a real text element that a designer can still edit. In the other it was flattened into an embedded image. A harness that accepts work by comparing rendered pixels cannot tell them apart, so it would deliver the flattened file as readily as the native one. The check is exact, and it looks at the wrong representation.

Most of the failures in this book have that shape. A test passed while the user's problem remained. A turn ended "successfully" after the write it was supposed to perform had been denied. A crash left a job submitted twice. In each case the harness took its evidence of success at a point where the evidence could not show what the user needed. This course trains the habit of finding the observation that would have caught the failure.

The course runs on top of the book's chapters. Each lesson pairs a reading list with one exercise built on a real failed result from the case studies or the experiments. Try each exercise before reading the worked answer. Writing your own answer first is the point of the exercise: you are practicing the search for the right observation, not memorizing ours.

For each lesson, this chapter names the chapters to read, what you should be able to do afterwards, and the experiments to work through, with links to the chapters that explain each experiment in full. The capstone asks you to write an architecture decision for a job of your choice, attack it with what the lessons taught, and compare it with the book's worked example.

## How to use this course

**One question runs through every lesson:** *what observation would convince you that the user actually received the result they asked for?* The answer depends on the job:

- For a compiler patch, it might be a formerly failing test that now passes.
- For a design component, it might require rendering the exported asset and then editing an instance of it.
- For customer support, it might be a restored service *and* a handoff [[g:receipt]].

**Before Lesson 1**, read the foundations: [[cht:what-is-a-harness]], [[cht:the-harness-loop]] and [[cht:where-capability-comes-from]]. Keep the [[ch:glossary|glossary]] open while you work.

**Each lesson has four parts in the original course:** a goal, a reading list, an exercise and a worked answer. Write your answer down before reading ours. Most exercises have no single right answer, but the worked answer shows what a good one must cover.

This book adds three things to each lesson. They are marked so that you can tell them from the original course:

- **After this lesson you should be able to** turns the goal into skills you can check yourself against.
- **Also useful** lists chapters that the original reading list does not name but that cover the same ground from another side.
- **Experiments to work through** links each experiment the lesson uses to its folder in the repository and to the chapter that explains it in full. The worked answers also quote the experiments' results, each with its evidence label.

::: table {#tab:course-lessons wide}
**The course at a glance.** The first three columns are the original course's plan. The last column lists the chapters each lesson is built on.

| Lesson | Skill | Main material | Core chapters |
| --- | --- | --- | --- |
| 1 | Trace one edit from request to delivered artifact | SVG editability experiment | [[ch:the-harness-loop]], [[ch:case-design]] |
| 2 | Decide which loop you own | Building on existing agents | [[ch:existing-agents]], [[ch:claude-code-worker]], [[ch:codex-worker]], [[ch:github-action]], [[ch:open-weight-serving]] |
| 3 | Evaluate an apparent improvement | Agentless selection experiment | [[ch:evaluating-harnesses]], [[ch:case-coding]] |
| 4 | Design a verifier that disagrees for the right reason | Video, citation and analytics experiments | [[ch:verification]], then [[ch:case-video]], [[ch:case-research]] or [[ch:case-analytics]] |
| 5 | Locate state and authority | Support, embodied control, tldraw review | [[ch:case-support]], [[ch:case-embodied]], [[ch:case-design]] |
| 6 | Design for the moment the process dies | Crash-recovery experiment | [[ch:execution-and-recovery]], [[ch:case-execution]] |
| Capstone | Write and attack an architecture decision | Design method and worked example | [[ch:design-method]], [[ch:worked-example]], [[ch:evaluating-harnesses]] |
:::

::: figure {#fig:course-map src="study-guide--course-map" wide}
**The course as a path.** The foundations come first, then six lessons, each built on one kind of failed result. The capstone's three attacks reuse what Lessons 1, 4, 5 and 6 taught, and the question at the top applies to every step.
:::

### Working with the experiments

Every experiment lives in its own folder under `experiments/` in the repository. Its README follows the same structure: the question, the setup, how to reproduce it, the results, and what the result shows and does not show. Commands assume you run them from the experiment's own folder, and most compare their output with the committed record using `diff`. All of them were run on 10 December 2026. [[tab:course-experiments]] at the end of this chapter lists what each one needs.

You do not have to rerun anything to do the exercises. The committed results are enough, and the chapter that owns each experiment explains it in full. Rerunning is still worth it when you have the tools, because it shows you how much setup one honest observation takes.

Read each result with its kind of evidence in mind. The study's experiments come in three kinds:

- **Demonstrations by construction** are small fixtures built to expose one mechanism. They show that a failure *can* happen and why, and say nothing about how often it happens.
- **Real software with constructed inputs** runs unmodified upstream code or real binaries, with scripted inputs in place of a model or a user. These show how a real component behaves at a boundary, not how often a real model or user would produce those inputs.
- **Re-analyses of real external data** re-count, replay or join data that others released. They describe real runs, within the limits of the released sample.

## Lesson 1: Trace one edit from request to delivered artifact

**Goal.** Follow one edit through a harness loop and find where the evidence of success should be taken. Learn that a check on the wrong representation can certify the wrong thing.

**After this lesson you should be able to:**

- draw the route of an edit from the user's request to the delivered file, and mark where each representation of the edited object exists;
- say which representation a given check observes, and whether that is the one the requirement is about;
- propose a cheap check that observes the required property directly, and say what it still leaves unchecked.

**Read.**

1. [[cht:the-harness-loop]]
2. [[cht:case-design]]
3. [[repo:experiments/visual/editability.md|Two identical previews, one editable title]], the experiment this lesson is built on, explained in full in [[ch:case-design]]

**Also useful.** [[cht:actions-and-tools]], on why a tool's result should name the native object and revision it touched, which is what makes an edit traceable.

**Experiments to work through.** [[repo:experiments/visual/editability.md|visual/editability]]. It needs FFmpeg and `rsvg-convert`, and runs as `python3 editability_probe.py`. The recorded run used librsvg 2.63.4. The document requests DejaVu Sans, which the recording machine's font matcher resolved to Noto Sans. If your fonts or renderer differ, expect a different count at 2× scale.

::: exercise
A user asks a design agent to produce a title card whose title stays editable. The agent returns one of two SVG files:

- **Native:** the title is a real text element with ID `title`.
- **Flattened:** the title was rendered to a PNG, and the PNG was placed inside an otherwise empty SVG of the same size.

Both are valid SVGs. Your harness accepts work by rendering each file and comparing pixels with a reference.

1. Draw the route from the user's request to the delivered file. Mark the last point where the title still exists as an addressable object, and the first point where delivered pixels can be measured.
2. Predict: at 1× scale, how many pixels will differ between the two renders? At 2×?
3. Propose a check that would pass the native file and fail the flattened one.

---

In the experiment, at 1× (240 × 80) all 19,200 pixels were identical [[ev:demo]]. Even an exact pixel comparison could not tell the files apart. At 2× (480 × 160), 6,903 of 76,800 pixels differed. So the image comparison *could* distinguish the files at 2×, but it still could not certify editability: a difference in pixels says the files look different, not that one of them is editable. The exact count at 2× depends on fonts and renderer versions.

The title exists as an addressable object only in the source document. Once rendered, that information is gone. A screenshot check therefore measures the wrong stage for this requirement. The cheap fix is a source-level query: find a native text node with ID `title`. The native file has one; the flattened file has zero. [[fig:title-route]] draws the route and where each check looks.

If editability is in the brief, that structural check is necessary but not sufficient. A full editor integration would also need to open, edit, save and reopen the element. Keep the render check too: it covers appearance, which the structural check does not. The experiment shows a specific blind spot and a cheap way to close it. It does not estimate how often models flatten documents.
:::

::: figure {#fig:title-route src="study-guide--title-route"}
**Where the evidence for "the title stays editable" can be taken.** The title is an addressable object only in the SVG source, and the flattened file has already lost it there. After rendering, only pixels remain, and at 1× they are identical for the two files. The source query observes the property the user asked for; the pixel check observes appearance. Numbers are read from the experiment's results table. [[ev:demo]]
:::

## Lesson 2: Decide which loop you own

**Goal.** When you build on an existing agent, learn to separate "the worker's turn finished" from "the effect you wanted happened", and decide where your application needs authority.

**After this lesson you should be able to:**

- tell apart a process exit, a completed protocol turn, a successful tool response and the effect the user asked for, and say which evidence shows each;
- decide what your interface reports after a denied or uncertain write, and what must be true before a publish action is allowed;
- say which failures become observable when you own the serving stack, and which stay your application's job either way.

**Read.**

1. [[cht:existing-agents]]
2. Compare the traces in [[cht:claude-code-worker]] and [[cht:codex-worker]]
3. [[cht:github-action]]
4. [[cht:open-weight-serving]]

**Also useful.** [[cht:antigravity-worker]], the third worker probed: without credentials, its request for a new session returned "authentication required". [[cht:case-opendesign]], a design product built as a harness around an existing coding agent, with its own check on what the agent delivered.

**Experiments to work through.**

- [[repo:experiments/closed-workers/README.md|closed-workers]], explained in [[ch:claude-code-worker]] (and in [[ch:antigravity-worker]] for its Antigravity part): real Claude Code and Antigravity binaries observed without a live model.
- [[repo:experiments/codex-protocol/README.md|codex-protocol]], explained in [[ch:codex-worker]]: a real Codex agent driven by a deterministic model endpoint.
- [[repo:experiments/serving-boundary/README.md|serving-boundary]], explained in [[ch:open-weight-serving]]: one small local model reached through three serving interfaces.

::: exercise
A worker reports a successful turn after your application denied its proposed write. What should your UI say? Where would you place the "publish" button? Then change one assumption: you now own the serving stack. Which failures become easier to observe, and which stay your application's job?

---

The conversation finished; the requested write did not happen. A process exit, a completed [[g:acp|ACP]] turn and a successful tool response describe different events. (ACP, the Agent Client Protocol, is a common protocol between an editor and a coding agent; a turn is one prompt and the agent's work on it.) The UI should report the write as not performed. Our probe of Claude Code produced exactly this situation [[ev:ours]]: a Bash write asked the host for permission, the host denied it, the denial reached the model endpoint and no file was created, yet the turn still ended with a success result.

Track the receipt from the tool that has authority over the private artifact. Gate publication on an independently inspected candidate *and* current user authorization. The GitHub Action case shows the same gap between a buffered comment and a public receipt [[ev:source]]: an unconfirmed inline comment is appended to a buffer on the runner, and the tool still returns a successful acknowledgment marked `buffered: true`. A [[g:finalizer|finalizer]] may post it after the session ends. So a "success" reply does not mean a comment is public.

If you own the serving stack, the rendered prompt, raw model text and parsed tool call become separately inspectable. Failures in the template or parser become easier to see. In the serving-boundary experiment [[ev:ours]], the tool-calling chat interface returned a structured call whose argument was outside the declared schema, because the server did not validate it. Schema-constrained output guaranteed a valid shape but produced a wrong value, and a one-token budget produced incomplete JSON with stop reason `length`. Owning the stack let us see each of these. But product effects, permissions and acceptance still belong to your application.
:::

The Codex probes add one more case to keep in mind [[ev:ours]]. Interrupting a turn by its ID produced a turn status of `interrupted` and no file effect, which is the kind of explicit outcome a UI can report. But the binary also accepted a `decline` decision that the approval request had not offered, so your policy code should answer only with the decisions each request lists. [[ch:codex-worker]] explains both results.

## Lesson 3: Evaluate a change that appears to improve results

**Goal.** Learn to evaluate a change task by task, and to ask *which* behavioral contract an improvement serves.

**After this lesson you should be able to:**

- build the paired table of a change (which tasks went from fail to pass, which from pass to fail) instead of reporting only the aggregate;
- design the evidence that separates two behavioral contracts when a check and a benchmark disagree;
- name the input, the expected behavior and the oracle for every claim of improvement.

**Read.**

1. [[cht:evaluating-harnesses]]
2. [[cht:case-coding]]
3. [[repo:experiments/selection-outcomes/README.md|Which Agentless selection changes actually helped?]], explained in full in [[ch:case-coding]]

**Also useful.** [[cht:observability-and-cost]], on recording run IDs, stop reasons and costs so that a paired comparison can be built later from your own runs.

**Experiments to work through.**

- [[repo:experiments/selection-outcomes/README.md|selection-outcomes]], explained in [[ch:case-coding]]: which of Agentless's 35 changed patch selections helped.
- [[repo:experiments/coding/README.md|coding]], explained in [[ch:case-coding]]: the replay that found those 35 changes. Agentless is not an agent loop at all: a fixed pipeline localizes the bug in a GitHub issue, samples candidate patches, tests them and picks one by rule, partly using [[g:reproduction-test|reproduction tests]] it generates itself.
- [[repo:experiments/evaluation/README.md|evaluation]], explained in [[ch:evaluating-harnesses]]: paired outcomes of two [[g:scaffold|scaffolds]] across 15 model labels.

::: exercise
A new patch selector improves aggregate success. How many former successes did it lose? Was the new candidate worse for the person who originally reported the issue? Describe the evidence you would collect to answer both questions.

---

Aggregate totals usually cannot tell you the paired transitions: which tasks flipped from pass to fail and which from fail to pass. Use the same tasks, compare the actual selected patch bytes, retrieve old and new grades where possible, and run both candidates against the same tests.

In the Agentless study [[ev:reanalysis]], run on the 300 tasks of SWE-bench Lite (real GitHub issues, each graded by tests from the fix that resolved it), enabling generated reproduction tests changed 35 of 300 selections. The published counts narrow those 35 to two possible paired tables, under two assumptions (the paper's regression-only run used the released candidates, and identical patches got identical grades): either 15 tasks went from fail to pass, none from pass to fail, 1 passed both times and 19 failed both times, or 16 went from fail to pass, 1 from pass to fail and 18 failed both times. Running the real reference tests on all 15 changed tasks from SymPy, the Python library for symbolic mathematics [[ev:ours]], gave 8 fail-to-pass, 1 pass-to-fail and 6 failed on both, which fits the second table.

In the SymPy study, a new choice lost the benchmark's [[g:issue-test|issue tests]] while a generated reproduction emphasized a different expression. Even the official gold repair did not satisfy that generated check: when we ran the generated script, the [[g:gold-patch|gold patch]] printed "Issue reproduced". There were two distinct behavioral contracts, and the "winner" depended on which one you used. The scripts also exited with status zero in all eight invocations, including those printing "Issue reproduced", so an evaluator that kept only exit codes would have lost the observation entirely. An engineering report should name the input, the expected behavior and the oracle for every claim of improvement.
:::

Two related results from the same chapters are worth carrying into the next lesson. In the coding replay, 38 of 87 patches whose generated reproduction records were all true were still unresolved by the benchmark [[ev:reanalysis]], so a passing generated test is weak evidence on its own. And in the re-analysis of HAL, Princeton's public agent leaderboard, in [[ch:evaluating-harnesses]], which compares two agent designs (scaffolds) on the same 50 SWE-bench tasks, two published runs of one configuration disagreed on 11 of 50 tasks [[ev:reanalysis]], so a paired table from single runs needs repeats before its smaller differences mean anything.

## Lesson 4: Design a verifier that can disagree for the right reason

**Goal.** Learn to test a [[g:verifier]] by perturbing its input: one change that should leave the verdict alone, and one that should flip it.

**After this lesson you should be able to:**

- write, for a given output, a change that should preserve the correct verdict and a change that should flip it, and say which dependency each tests;
- recognize a verifier that gives the same answer in both cases as one that does not observe the dependency the task requires;
- explain why citations being present, or two judges agreeing, is not the same as the output being fit to release.

**Read.** Read [[cht:verification]], then pick one output type:

- **Video.** [[repo:experiments/temporal/README.md|The frame-sampling experiment]] asks whether a defect is even visible to the judge. [[repo:experiments/media-judgment/README.md|The human-vote re-analysis]], built on 1,069 pairs of clips from GenAI Arena where people voted for the left clip, the right clip, a tie or "both bad", asks whether two judges agreeing on a winner makes it fit to release. Both are explained in [[cht:case-video]].
- **Evidence-backed writing.** [[repo:experiments/citation-support/README.md|The ALCE experiment]] uses ALCE's released human ratings of whether each cited sentence is actually supported by its citations. It shows how many fully cited answers still contain an unsupported sentence, and what an automated entailment gate would withhold. It is explained in [[cht:case-research]].
- **Analytics.** The Data Formulator case in [[cht:case-analytics]], about an AI tool that builds charts by writing data-transformation programs, produces two valid chart artifacts and one controlled change to the data that makes their winner disagree ([[repo:experiments/analytical-work/README.md|experiment]]).

**Also useful.** [[cht:case-search-skills]], where an independent checker verified a result released by FunSearch, a search system built around a language model, and was itself tested with an altered control that had to fail: the released 512-point [[g:cap-set|cap set]] had 0 violating pairs out of 130,816, and the altered control had 57 [[ev:reanalysis]].

**Experiments to work through.** The one that matches your output type: [[repo:experiments/temporal/README.md|temporal]] and [[repo:experiments/media-judgment/README.md|media-judgment]] ([[ch:case-video]]), [[repo:experiments/citation-support/README.md|citation-support]] ([[ch:case-research]]) or [[repo:experiments/analytical-work/README.md|analytical-work]] ([[ch:case-analytics]]). [[repo:experiments/certificate/README.md|certificate]] ([[ch:case-search-skills]]) is a short extra for any track.

::: exercise
For your chosen output, write down the smallest change that should *preserve* the correct answer and a change that should *flip* it. Explain what dependency each change tests.

---

The original course gives one intervention for each output type:

- **Analytics:** for a conversion-rate chart, vary cohort sizes while keeping each cohort's rate fixed.
- **Video:** shift a six-frame defect relative to a sampling schedule.
- **Researched prose:** change "available in" to "first introduced in" and recheck the document.

These interventions test whether the verifier sees the dependency the task actually requires. A verifier that gives the same answer in both cases is not observing that dependency.

Here is what each looks like in the experiments.

- **Analytics** [[ev:ours]]. Two chart programs, one computing conversion from pooled counts and one averaging the cohort rates, both gave A 50% and B 60% on a balanced fixture. Making one of A's cohorts nine times larger while keeping its 90% rate changed the pooled answer to A 82% against B 60%, while the averaged answer stayed A 50% against B 60%. So the same change flips the correct answer if the question is about the pooled population and preserves it if the question is about a uniformly chosen cohort. A check of expected values on the balanced fixture would accept both programs, and the chart action reported success for both programs on both fixtures.
- **Video** [[ev:demo]]. Six frames sampled at broad intervals missed both planted six-frame defects. Six frames focused on a cut caught 4 frames of the defect near the cut and missed the one inside the shot. Moving the defect in time should not change the verdict, since the defect is still there; when it does, the verdict depends on the sampler, not the video. Sampling one frame per second with a random phase exposes a six-frame defect with probability 6/24, if the detector recognizes every affected frame.
- **Researched prose** [[ev:deduction]]. The research case study uses "available in version 4" changed to "introduced in version 4": the second wording needs evidence about *first* availability, and a current reference page can support the first wording while leaving the second open. A support check that still passes after the edit is not reading the qualifier. The ALCE re-analysis shows why the gate matters [[ev:reanalysis]]: on ELI5, a "citations present" gate released 142 answers that human annotators judged to contain an unsupported sentence. An automatic support check cut that to 18, but also held back 18 answers that humans rated fully supported.

The media-judgment re-analysis makes the same point for judges [[ev:reanalysis]]. When GPT-4o alone picked a winner, humans had voted "both bad" on 198 of its selections, 21.0%. Requiring a second judge to agree cut that to 147, but the share barely moved, to 20.3%. Agreement on which clip is better does not supply the missing bar for whether either clip is good enough.
:::

## Lesson 5: Locate state and authority across participants

**Goal.** Learn that "state matches", "every step succeeded" and "the edit can be undone" are different claims, and that each needs its own evidence.

**After this lesson you should be able to:**

- name the evidence each of those three claims needs, and the failure each can hide;
- specify the final properties, the required events, what must be preserved and who has authority over what, before choosing an oracle;
- describe an undo that reverses only what the agent did, without erasing another participant's later change.

**Read.**

1. [[cht:case-support]]
2. [[cht:case-embodied]]
3. [[repo:experiments/native-editing/README.md|Who owns a shape after an agent edits it?]], explained in full in [[ch:case-design]]
4. Optional: [[cht:authority-and-safety]]

**Also useful.** [[cht:parallel-work]], which treats running several agents as a problem of who owns which object and which evidence, the same question with more participants.

**Experiments to work through.**

- [[repo:experiments/dual-control/README.md|dual-control]], explained in [[ch:case-support]]: τ²-bench's telecom domain, a customer-support benchmark in which both the agent and a simulated user act on the system, replayed through its released evaluators.
- [[repo:experiments/embodied/README.md|embodied]], explained in [[ch:case-embodied]]: what SayCan's [[g:affordance-score|affordance scores]] and CALVIN's [[g:success-predicate|success predicates]] react to. SayCan is a robot system that picks its next skill by combining a language model's score for each skill with an affordance score, an estimate of whether the skill can succeed in the current state. CALVIN is a benchmark of chained robot-manipulation tasks.
- [[repo:experiments/native-editing/README.md|native-editing]], explained in [[ch:case-design]]: what the tldraw agent starter undoes when a user rejects an agent's edit.

::: exercise
Three claims sound strong:

- A whole-database equality test passed.
- A planner reported both subgoals complete.
- An undo (Reject) button restored the old record.

What evidence is missing in each case?

---

- **Database equality.** A telecom task can admit several valid end states and still require a transfer event that leaves no distinguishing state change. Equality cannot see the missing event. In the τ²-bench replay [[ev:reanalysis]], 106 of 156 recorded passes ended with a final database different from the reference execution, and a wholesale equality gate would also have passed two recorded failures. The real evaluator checks something narrower than full equality.
- **Subgoals complete.** A sequence of transition checks can pass even when an earlier condition no longer holds at the end. In CALVIN [[ev:ours]], a two-step sequence scored 2/2 whether or not the effect of the first step (an LED turned on) was undone during the second. An LED that was already on failed "turn on the LED", because the predicate looks for a change, and a threshold predicate failed at 0.12 but passed at 0.121.
- **Reject restored the record.** In tldraw's agent starter [[ev:ours]], a template in which an agent edits a shared tldraw canvas and a user accepts or rejects each change, rejecting a label change restored the whole shape record. That also undid the user's later move of the same card, and in another schedule it recreated a card the user had deleted. Rejecting a two-step group left the intermediate value. Reversing a whole record can erase someone else's unrelated change to that object.

State equality, successful transitions and reversible private edits answer different questions. Before choosing an oracle, specify the final properties, required events, what must be preserved, and which actor has authority over what.
:::

## Lesson 6: Design for the moment the process dies

**Goal.** Learn to reason about an action whose outcome is unknown, and to state a recovery contract instead of hoping a retry is safe.

**After this lesson you should be able to:**

- locate the window in which a crash leaves an external effect committed but unrecorded;
- write the resumed worker's next action with and without an authoritative lookup by [[g:operation-key|operation ID]];
- state a recovery contract for an [[g:indeterminate-outcome]], including which duplicates the product tolerates and which it forbids.

**Read.**

1. [[cht:execution-and-recovery]]
2. [[repo:experiments/recovery/README.md|What a synchronous checkpoint can recover]], explained in full in [[ch:execution-and-recovery]]
3. [[cht:case-execution]]

**Also useful.** [[cht:context-and-memory]], on keeping outstanding obligations in durable state, so that a resumed session knows what it still owes as well as where it stopped.

**Experiments to work through.** [[repo:experiments/recovery/README.md|recovery]], explained in [[ch:execution-and-recovery]]. A real LangGraph 1.0.5 graph runs a node that submits a render job to a queue kept in a second SQLite database. A child process exits abruptly at a chosen point, bypassing the node's exception handling, and a fresh child reopens the same thread from its checkpoint. LangGraph is a framework for building agent workflows as graphs whose state is saved at checkpoints. The experiment needs `uv` and network access for packages.

::: table {#tab:recovery-cells}
**Requests and jobs after a crash, by where the first worker exits.** Each cell gives committed requests / jobs in the queue after a fresh worker resumes. A keyed queue has a uniqueness constraint on the request's intent identity, which serves as its operation key, so a second submission of the same intent returns the original job. One deterministic run per cell, read from the experiment's recorded output. [[ev:demo]]

| First worker exits | Unkeyed queue | Keyed queue |
| --- | --- | --- |
| Before submitting the job | 1 / 1 | 1 / 1 |
| After the queue commits, before the node returns | 2 / 2 | 2 / 1 |
| After workflow completion and checkpoint | 1 / 1 | 1 / 1 |
:::

::: exercise
A worker submits a render job to a remote service. The service commits the job, then the worker dies before recording the response. A fresh worker resumes from the last [[g:checkpoint]].

1. Using the experiment's table ([[tab:recovery-cells]]), how many jobs exist afterwards with an unkeyed queue? With a keyed queue?
2. Write the fresh worker's next action for a service that supports lookup by operation ID, and for one that does not.

---

In the experiment, a crash after the queue committed but before the node returned produced 2 requests and 2 jobs with the unkeyed queue, and 2 requests but 1 job with the keyed queue [[ev:demo]]. The keyed queue's uniqueness constraint coalesced the second submission and returned the original receipt. The checkpoint preserved what was needed to retry, while the world already contained the result.

- **With a durable operation identity and authoritative lookup:** reconcile with the existing effect and record its receipt.
- **Without reliable lookup:** mark the attempt indeterminate, verify externally if possible, and do not automatically resubmit a consequential operation.

A prompt transcript alone cannot tell you what the remote party did. A product might knowingly tolerate duplicate computation for a private candidate while still forbidding duplicate delivery. Whatever you choose, state the contract. Note the experiment's scope: one deterministic fixture per cell, testing semantics, not crash frequency or remote-provider consistency.
:::

## Capstone: write an architecture decision, then attack it

**Task.** Pick one valuable job an agent could do for real users. Write an architecture decision for it, using the design method in [[cht:design-method]]. Specify:

- the model/worker boundary (see [[cht:existing-agents]])
- the observed world: what the harness can see, and when that evidence is valid
- who owns each effect
- durable identities for artifacts and operations
- acceptance evidence
- costs
- the evidence that would make you change the design

**Then try to disprove it** with three attacks:

1. **A missing observation** (Lessons 1 and 4): what defect would your acceptance check not see?
2. **A concurrent edit** (Lesson 5): what happens if a person changes the artifact while the agent works?
3. **A lost receipt** (Lesson 6): what happens if an effect lands but its acknowledgment is lost?

**Compare with a worked example.** [[cht:worked-example]] follows one title edit all the way to delivery. Compare its choices with yours. For a plan to measure whether your design beats an alternative, use [[cht:evaluating-harnesses]]. For questions the study could not settle, see [[ch:open-questions|the open questions appendix]].

**After the capstone you should be able to** write a decision record that covers the seven items above, find at least one weakness in it with each of the three attacks, and plan a paired measurement of the design against an alternative.

**Also useful.** [[cht:case-context]], on what the model actually sees on each call and where each part of that view came from, for the "observed world" item. [[cht:cross-domain]], which compares the case studies and helps you pick a job whose failures you understand. The appendices [[ch:experiments|on the experiments]], [[ch:method|on the study's method]] and [[ch:sources|on its sources]] help when your decision rests on one of the study's results.

### How the worked example answers the seven items

The worked example is not your answer, but it shows the level of detail a good decision record needs. Its design is illustrative: it combines several mechanisms in one place, and a real product would adopt only the parts it needs. Its request: a user editing a video sequence asks to shorten the opening title to "Winter Light", keep it editable, and get a preview with the original timing and audio.

::: example The worked example, item by item
- **Model/worker boundary.** The application, not the model, owns a compact [[g:intent-record|intent record]] of what was asked and what counts as proof. The model works through tools: a read returns a native ID, revision, [[g:provenance|provenance]] and visibility scope; a write states its target and expected version, and returns a typed outcome (rejected, stale, pending, applied or unknown).
- **Observed world.** Before editing, the harness records the object tree and a baseline export of revision `r17`. It records the edit's read dependencies too, including the title's parent layout and its font. Evidence applies only to the revision it was gathered on.
- **Who owns each effect.** The record's `allowed_effects` are creating a candidate and rendering a private preview. Publishing is absent, and neither a tool receipt nor the model's completion message authorizes it.
- **Durable identities.** The request is `title-edit-218`; the target is `title-4` at `r17`. The render's operation ID and input manifest are persisted before the render is submitted, and the job's identity includes the export preset and the font and renderer versions. Every observation is stored against the exact candidate and preview digests.
- **Acceptance evidence.** Decode the preview, confirm the promised time ranges and audio stream, compare the audio with the baseline, render the headline at delivery size, and test editability in the native document. "Still feels centered" is recorded as a judgment with the reviewer's identity, not as a pass/fail test.
- **Costs.** Cheap structural checks run before the expensive render. Every step adds code and latency, and the example says the complexity is justified only if the application supports these effects and users care about the properties being preserved.
- **Evidence that would change the design.** The example does not state this item directly. Its closest guidance is to ask, for each step, which failure the step prevents and whether your users would notice that failure. A step whose failure your users never meet is a candidate for removal [[ev:deduction]].
:::

The three attacks map onto its steps:

1. **Missing observation.** A preview can play while missing audio or clipping the title, and a pixel check can miss lost editability (Lesson 1). The example's end-to-end check decodes the delivered preview and tests editability in the native document.
2. **Concurrent edit.** If the document moves to `r18` during the render, the harness compares the change with the candidate's read and write sets, reapplies a permissible independent edit or recomputes the affected observations, and uses a conditional final update. If the *user* changed the title meanwhile, it preserves both drafts and resolves against the user's current intent.
3. **Lost receipt.** A render can time out after the renderer accepted it. With the operation ID persisted first, the harness uses the renderer's lookup or deduplication instead of blindly resubmitting, which is the window [[tab:recovery-cells]] demonstrates. If the renderer offered neither, Lesson 6's answer applies: mark the attempt indeterminate rather than resubmit.

For the measurement plan, [[ch:evaluating-harnesses]] ends with a worked comparison plan that you can adapt: define acceptance, hold out whole task families, pin the setup, match budgets, pair and repeat runs, analyze per task and keep the failure evidence.

::: takeaways
- Start from the observation that would prove the user got what they asked for, and check the representation the user actually receives.
- A finished turn, a successful tool call and a delivered effect are different events.
- Judge improvements task by task, and name the contract each one serves.
- Test verifiers by perturbing inputs in ways that should and should not change the verdict.
- Recovery needs operation identity and a stated contract for unknown outcomes.
:::

## Experiments in this course

::: table {#tab:course-experiments wide}
**Where each experiment is used and what it needs.** "Explained in" names the chapter that explains the experiment in full. "Needs" lists what you must have beyond Python and Git, as the study's experiment index gives it; *network* means downloads during the run.

| Experiment | Lesson | Explained in | Kind of evidence | Needs |
| --- | --- | --- | --- | --- |
| [[repo:experiments/visual/editability.md\|visual/editability]] | 1 | [[ch:case-design]] | Demonstration by construction | FFmpeg, `rsvg-convert` |
| [[repo:experiments/closed-workers/README.md\|closed-workers]] | 2 | [[ch:claude-code-worker]], [[ch:antigravity-worker]] | Real software, constructed inputs | Linux, Bubblewrap, Claude Code 2.1.340 and Antigravity 1.5.17 CLIs; Node and npm for the adapter part |
| [[repo:experiments/codex-protocol/README.md\|codex-protocol]] | 2 | [[ch:codex-worker]] | Real software, constructed inputs | Linux, Codex CLI 0.175.0, Node; network for the adapter tarball |
| [[repo:experiments/serving-boundary/README.md\|serving-boundary]] | 2 | [[ch:open-weight-serving]] | Real software, constructed inputs | Ollama 0.32.1 daemon and the `llama3.2:1b` model |
| [[repo:experiments/selection-outcomes/README.md\|selection-outcomes]] | 3 | [[ch:case-coding]] | Mixed: re-analysis plus new reference tests | Inputs from `coding/`; Linux, Bubblewrap, uv, a Python 3.8.20 environment; network |
| [[repo:experiments/coding/README.md\|coding]] | 3 | [[ch:case-coding]] | Re-analysis | Network, 691 MiB download |
| [[repo:experiments/evaluation/README.md\|evaluation]] | 3, capstone | [[ch:evaluating-harnesses]] | Re-analysis | Nothing for the base run; optional network (6.7 MB) and the `cryptography` package for the trace audit |
| [[repo:experiments/temporal/README.md\|temporal]] | 4 (video) | [[ch:case-video]] | Demonstration by construction | FFmpeg |
| [[repo:experiments/media-judgment/README.md\|media-judgment]] | 4 (video) | [[ch:case-video]] | Re-analysis | Nothing for the base run; optional network (4.6 MB) and DuckDB 1.4.3 |
| [[repo:experiments/citation-support/README.md\|citation-support]] | 4 (writing) | [[ch:case-research]] | Re-analysis | Network (one annotation file) |
| [[repo:experiments/analytical-work/README.md\|analytical-work]] | 4 (analytics) | [[ch:case-analytics]] | Real software, constructed inputs | Network (source and pip), uv |
| [[repo:experiments/certificate/README.md\|certificate]] | 4 (extra) | [[ch:case-search-skills]] | Re-analysis | Network for one file (offline mode available) |
| [[repo:experiments/dual-control/README.md\|dual-control]] | 5 | [[ch:case-support]] | Re-analysis | Network (16 archives and source), a Python 3.13 virtual environment |
| [[repo:experiments/embodied/README.md\|embodied]] | 5 | [[ch:case-embodied]] | Real software, constructed inputs | uv; network on first run |
| [[repo:experiments/native-editing/README.md\|native-editing]] | 5 | [[ch:case-design]] | Real software, constructed inputs | Node 22, npm, Chrome; network for source and packages |
| [[repo:experiments/recovery/README.md\|recovery]] | 6 | [[ch:execution-and-recovery]] | Demonstration by construction | uv; network for packages |
:::

One experiment in the repository is not part of any lesson: the [[repo:experiments/visual/README.md|FilmAgent script audit]], explained in [[ch:case-video]], which checks shooting scripts for staging errors before anything is rendered. It fits naturally after Lesson 4's video track.

## Sources

- The study's learning path, `06-study-guide/learning-path.md`, which this chapter turns into a course. Every lesson's goal, reading list, exercise and worked answer comes from it; the "after this lesson", "also useful" and "experiments to work through" parts are this book's additions.
- [[repo:experiments/README.md|The study's index of experiments]], for each experiment's needs and kind of evidence.
- [[repo:experiments/visual/editability.md|Experiment: two identical previews, one editable title]] (Lesson 1).
- [[repo:experiments/closed-workers/README.md|Experiment: observing a closed-model worker without a live model]], [[repo:experiments/codex-protocol/README.md|Experiment: a real Codex agent with a deterministic model endpoint]] and [[repo:experiments/serving-boundary/README.md|Experiment: one model, three interfaces to a color lookup]] (Lesson 2).
- [[repo:experiments/selection-outcomes/README.md|Experiment: which Agentless selection changes actually helped?]], [[repo:experiments/coding/README.md|Experiment: what a selected patch says about verification]] and [[repo:experiments/evaluation/README.md|Experiment: reading a harness comparison one task at a time]] (Lesson 3).
- [[repo:experiments/temporal/README.md|Experiment: which defects can a frame sampler see?]], [[repo:experiments/media-judgment/README.md|Experiment: can two video judges decide when to deliver a take?]], [[repo:experiments/citation-support/README.md|Experiment: what would an answer-level citation gate release?]], [[repo:experiments/analytical-work/README.md|Experiment: two valid charts, two different winners]] and [[repo:experiments/certificate/README.md|Experiment: independent check of a released search result]] (Lesson 4).
- [[repo:experiments/dual-control/README.md|Experiment: replaying a two-party support evaluator]], [[repo:experiments/embodied/README.md|Experiment: what an affordance and a success predicate actually measure]] and [[repo:experiments/native-editing/README.md|Experiment: who owns a shape after an agent edits it?]] (Lesson 5).
- [[repo:experiments/recovery/README.md|Experiment: what a synchronous checkpoint can recover]] (Lesson 6 and the capstone).
- The study's GitHub Action case (`04-building-on-existing-agents/github-action-case.md`) and research case study (`03-case-studies/evidence-research.md`), for the buffered-comment and "introduced in version 4" examples, and its worked example (`02-building-harnesses/09-worked-example.md`) for the capstone reference answer.
