---
summary: >-
  This book teaches you to design the software around a language model that makes it a working
  agent. It explains the ideas from first principles, turns them into a design method, and tests
  them against eleven case studies and a set of experiments you can rerun. This preface explains
  who the book is for, how it is organized, how to read the evidence labels, and how to study it.
---

A language model only turns input into output. Everything else an agent needs is built around it. Something has to choose what the model sees and carry out the actions it proposes. It has to remember what happened, recover when a process dies, and decide when the work is actually done. In this book that software is called the **agent harness**, and designing it well is called **harness engineering**.

Here is the kind of problem the book is about. A Matplotlib user reported that a hidden 3D axes still appeared in a rendered figure. An automated repair system produced a patch that stopped drawing the hidden axes, and the benchmark accepted it. But the system's own generated test said the fix had failed, because that test expected the axes to disappear from an internal list, not from the picture. Both checks looked at real state, but only one of them looked at what the user cared about. The model did nothing wrong here. The harness decided which evidence counted. [[ch:what-is-a-harness]] tells this story in full and uses it to define the harness precisely.

The book is a rewrite of a research study on harness engineering, carried out in December 2026. The study read primary sources (papers, released code at pinned revisions and builders' own accounts), reproduced or re-analyzed several published results, and built small experiments to expose specific failure mechanisms. The book keeps all of that material and explains it so that an engineer can learn from it without reading anything else.

## Who this book is for

The book is written for working software engineers. You should be comfortable with programming, Git, HTTP APIs, databases, tests and processes. You do not need to have built an agent before, and you do not need a machine learning background: the book treats the model as a component with known inputs and outputs and is about everything around it.

When you have studied the book, you should be able to do the following:

- Look at any agent system and say what it lets the model see, what it lets the model change, what survives a crash, and who decides that the work is done.
- Design each of those parts for a new product: the tool interfaces, the context the model receives, the durable records that make recovery possible, the checks that decide acceptance, and the permission boundaries.
- Decide whether to build your own loop on a model API or to embed an existing agent such as Claude Code, Codex or Antigravity as a worker, and know what each choice costs you.
- Judge a claim that one harness is better than another, and design a comparison that would actually settle it.

## How the book is organized

The book has six parts and a set of appendices.

::: table {#tab:parts wide}
**The parts of the book.** Each part builds on the ones before it, but the case studies and the chapters on existing agents can be read in any order once you have read Parts I and II.

| Part | What it covers | Chapters |
| --- | --- | --- |
| I. Foundations | What a harness is and how it differs from the model, runtime and evaluator; the loop of observing, acting and verifying; where an agent's capability really comes from. | [[ch:what-is-a-harness]] to [[ch:where-capability-comes-from]] |
| II. Building a harness | A design method, then one chapter per design concern: tool interfaces, context and memory, crash recovery, verification, authority, parallel work, and observability and cost. It ends with one task followed end to end. | [[ch:design-method]] to [[ch:worked-example]] |
| III. Case studies | Eleven case studies of real systems in coding, durable execution, context management, program search, visual design, video, robotics, customer support, research writing and data analysis. Each system is examined for what its harness can see, change and prove. A final chapter collects the lessons that carry across domains. | [[ch:case-coding]] to [[ch:cross-domain]] |
| IV. Building on existing agents | Whether to call a model API directly, embed Claude Code, Codex or Antigravity as a worker, or serve an open-weight model, and what each choice means for tools, permissions and resuming work. Includes a production case from a GitHub integration. | [[ch:existing-agents]] to [[ch:open-weight-serving]] |
| V. Evaluation | How to compare two harnesses fairly: controls, budgets, repeated trials, and what a benchmark score can and cannot tell you. | [[ch:evaluating-harnesses]] |
| VI. Study guide | A course through the book in six lessons, with exercises, worked answers and a capstone design project. | [[ch:study-guide]] |
| Appendices | The glossary, every experiment in a uniform format, the research method, open questions, annotated sources, and notes on contradictions found in the source material. | [[ch:glossary]] to [[ch:source-notes]] |
:::

Every chapter in Parts I to V ends the same way, and the study guide in Part VI puts its questions inside each lesson instead. A **Key takeaways** box lists the points to remember. A **Check your understanding** section asks questions with worked answers hidden behind a "Show answer" button; try each question before you open the answer. A **Sources** section lists the primary sources the chapter relies on.

## Reading paths

The book is written to be read in order, and that is the best way to study it. If you have a specific goal, these shorter paths work too.

- **New to the topic.** Read Part I in order, then [[cht:design-method]] and [[cht:worked-example]]. Then pick two case studies from different domains, such as [[ch:case-coding|coding]] and [[ch:case-design|design]].
- **Building an agent product now.** Start with [[cht:design-method]] and [[cht:existing-agents]]. Then read the Part II chapter that matches your biggest risk: [[ch:execution-and-recovery|recovery]], [[ch:verification|verification]] or [[ch:authority-and-safety|authority]].
- **Researching or benchmarking agents.** Read [[cht:where-capability-comes-from]], then [[cht:evaluating-harnesses]], then the [[ch:open-questions|open questions]].
- **Learning by doing.** Follow [[cht:study-guide]]. Each lesson names the chapters and experiments it needs.

## Five ideas that run through the book

The chapters cover many systems, but the same five ideas keep coming back. It helps to know them before you start.

1. **A harness decides what the model can see, what it can change, what survives an interruption and what counts as done.** Most failures that look like model failures are really failures at one of these four points.
2. **A passing check only proves what it observed.** A test, a screenshot or a judge's vote can pass while missing the property the user needed. Good evidence is evidence that can tell the good outcome apart from the failure that matters.
3. **Evidence has a timestamp.** A check applies to one revision of one world. Later edits, concurrent workers and changed preferences can make it stale.
4. **Retries are only safe if effects have identities.** After a crash, a harness often cannot tell whether an external action happened. [[g:operation-key|Operation keys]] (a stable identity for each intended effect) and [[g:receipt|receipts]] (the external system's record that the effect happened) turn that uncertainty into something the harness can recover from.
5. **No single architecture is best.** A bounded search over candidate patches, a live visual editor and a multi-step video pipeline need different control loops. The right design depends on what the world can tell the agent.

## What the evidence is, and what it is not

The book combines three kinds of evidence.

- **Primary sources.** Papers, released code read at pinned commits, and builders' accounts of their own systems. These were read critically, and builder accounts are treated as reports, not as controlled results.
- **Reproductions and re-analyses done for this study.** These include replaying a released coding ranker exactly (all 300 submitted patches reproduced), re-analyzing 7,296 archived customer-support trials, joining 1,069 human and model-judge comparisons of video pairs, and checking a published FunSearch result with an independent checker.
- **Controlled demonstrations.** Small, deterministic fixtures, for example killing and resuming a checkpointed worker, or rendering the same title as editable and as flattened text. A demonstration shows that a failure can happen and how it happens. It does not show how often it happens.

Some things were outside the study's scope: new runs of frontier models, commercial video generation, and trials with human users. [[cht:open-questions]] describes the experiments that would close those gaps.

## Evidence labels

Every empirical claim in the book carries a small label that says what kind of evidence supports it. The labels matter because each kind of evidence reaches only so far. A number measured by a paper's authors belongs to their workload and controls. A behavior read from source code belongs to that revision of the code. A demonstration shows a mechanism, not a frequency. Hover over a label anywhere in the book to see its meaning, or click it to come back to this table.

::: table {#tab:evidence-labels wide}
**The evidence labels and how far each one reaches.** When you rely on a claim, check its label first.

| Label | What it means | How far it reaches |
| --- | --- | --- |
| [[ev:measured]] | A number the original authors measured in their own experiments. | Their reported workload, models and controls. It may not hold under different conditions. |
| [[ev:builder]] | A company's or team's account of its own system. | What they say they built and observed. Outsiders usually cannot check it. |
| [[ev:ours]] | Something this study ran or observed itself. | The local setup the experiment describes. Its fixtures and commands are in the repository. |
| [[ev:reanalysis]] | This study re-counted, replayed or joined data that others released. | The released data. The analysis can be rerun from the repository. |
| [[ev:demo]] | A small fixture built to expose one mechanism. | Shows that a failure can happen and how. Says nothing about how often. |
| [[ev:source]] | Read directly from released code at a pinned revision. | That snapshot of the code. Later versions may behave differently. |
| [[ev:spec]] | What a published specification says. | What a conforming system should do, not what any particular system does. |
| [[ev:docs]] | What a vendor's documentation states. | The documented behavior. Undated documentation is marked as such. |
| [[ev:firsthand]] | Reports from users. | Individual experiences, not a controlled measurement. |
| [[ev:design]] | Advice derived from the evidence. | It states its assumptions. It is a recommendation, not a measured result. |
| [[ev:deduction]] | A conclusion reasoned from how a system works. | As strong as its stated assumptions. Not measured. |
| [[ev:proposed]] | An experiment the study proposes but has not run. | Not evidence yet. |
:::

Dates also matter. A paper's publication date, a code revision and a product's current behavior answer different questions, so the book gives the date or revision that each claim refers to. The study itself began on 10 December 2026, and "today" in the book means that date.

## Conventions

- **Figures and tables** are numbered within each chapter (Figure 3.2 is the second figure in Chapter 3). In charts, hover over a bar or mark to see its exact value. Every chart has a **Show the data** link under it that opens the numbers as a table.
- **Glossary terms** appear as dotted links. Hover to see a short definition; click to open [[ch:glossary|the glossary]].
- **Repository links** point to files in the study's repository, such as an experiment's README or its data. Each experiment is explained in full in one chapter and summarized in [[cht:experiments]], which also tells you how to rerun it.
- **Notes on the source.** The study is not perfect. Where its files contradict each other or leave a gap, the book says so in a box titled "Note on the source", states which reading it uses, and lists every such case in [[cht:source-notes]].
- **Dark mode** is available from the button at the top right of every page.

## How to study this book

The book is dense on purpose. Each chapter packs in the mechanisms, numbers and caveats from its sources, and it rewards slow reading. A good way to study a chapter is to read it once straight through, then go back to its figures and make sure you can explain each one in your own words, then answer the questions at the end before opening the answers. When a chapter reports an experiment, open the experiment's folder in the repository and look at the data. Most experiments commit their output next to the script that produced it, and [[cht:experiments]] says what each one needs if you want to rerun it.

The most useful habit to build is the one the case studies practice: for any agent system you meet, ask what it lets the model see, what it lets the model change, what it keeps when a process dies, and what evidence it accepts as proof that the work is done. If you can answer those four questions for a system, and say how you would check each answer, you understand its harness.
