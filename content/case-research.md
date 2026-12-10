---
summary: >-
  A citation in a research answer passes through three tasks: finding a passage, keeping its
  identity while the text is rewritten, and deciding whether it supports the final sentence.
  PaperQA2 and STORM keep evidence in different places and protect it at different points. Our
  reanalysis of ALCE's human annotations shows that "every sentence has a citation" and "every
  sentence is supported" are different claims: on ELI5, a citation-presence gate released 183
  answers, 142 of them with a sentence humans judged unsupported.
---

A customer asks a research assistant to compare two database systems and to say which release of each first supported a particular feature. The assistant searches the web, finds the right documentation, reads a page that describes the right feature, and writes a fluent comparison with a link after every sentence. One of those sentences still gives the wrong release: the page it links to describes the feature as it works today and says nothing about when it first appeared.

Nothing in that answer looks broken. Every link works, and every linked page is about the right subject. The error lies in the relation between one sentence and one passage, and that relation was never checked. This chapter follows a citation through a research agent: from search, through drafting and revision, to the answer a reader receives. It compares two research systems, **PaperQA2** and **STORM**, which keep their evidence in different places. It then tests two simple release rules against human judgments of citation support published with the **ALCE** benchmark.

The chapter establishes one main result: "every sentence has a link" and "every sentence is supported" are different claims, and a harness needs separate evidence for each. It builds on [[cht:verification]], which separates checks that select a result, admit it to a store and deliver it to a user, and on [[cht:context-and-memory]], which discusses what a harness should store between steps.

## The question

What does a research harness need to keep so that the final answer's citations actually support its claims?

The database example contains three separate engineering tasks:

1. **Find** a passage that could settle the question.
2. **Preserve** that passage's identity while the model rewrites the comparison.
3. **Decide** whether the passage supports the sentence the customer actually receives.

Each task can fail on its own. Search can miss the release notes that record when the feature appeared. Rewriting can change "available in version 4" to "introduced in version 4", which is a different claim, while keeping the same link. And a check that a link exists says nothing about whether the linked passage supports the sentence. The rest of the chapter looks at how two real systems handle the first two tasks, and at what published data says about the third.

## Background: research agents and three systems

A **research agent** answers a question by searching a collection of documents (the web, a library of papers), reading what it finds, and writing an answer. A **citation** in that answer is a pointer from a sentence to a source, usually rendered as a bracketed number such as [1] with a reference list at the end. The citation is only useful if the source contains a passage that supports the sentence it is attached to. The agent's harness decides what is stored along the way: which passages were found, which draft sentences they were attached to, and whether anyone checked that the attachment is justified.

This chapter uses three systems.

**PaperQA2** is a research agent for scientific literature, described in a paper from September 2024 (Skarlinski et al.). The agent works with tools for finding papers, gathering evidence from them and generating an answer [[ev:source]]. We inspected the open-source PaperQA package at version 5.3.4.

**STORM** writes Wikipedia-style articles (Shao et al., NAACL 2024). It researches a topic through simulated conversations between a writer and an expert whose answers are grounded in search results, then outlines, drafts and assembles an article [[ev:source]].

Both systems are described here from their source code at pinned revisions. Neither was run on new tasks for this study.

**ALCE** is a citation benchmark (Gao et al., May 2023). Systems answer questions using retrieved documents and must attach citations to the sentences of their answers. The benchmark's authors also published human judgments for a sample of these answers: for each sentence, an annotator decided whether the cited documents support it. The same records include the benchmark's own automatic verdict for each sentence. This chapter uses those released records; it does not run any system on ALCE. The records cover two of ALCE's datasets. **ASQA** contains factual questions that are ambiguous, so a good answer covers each reading. **ELI5** ("explain like I'm five") contains open-ended questions that call for longer explanations.

## How it works

### The life of a citation

[[fig:research-citation-life]] follows one citation through four stages of a research harness, using the database example. At each stage the figure shows what can go wrong and what the harness should store so that the failure can be detected later.

::: figure {#fig:research-citation-life src="case-research--citation-life" wide}
**The life of one citation, in the database example.** A citation is found, carried through drafting and revision, checked against the final sentence, and rendered. Each stage has its own failure, and only the record kept at each stage lets an evaluator tell which stage failed. The bottom row lists what to store; these are design proposals from this chapter's lessons.
:::

The stages matter because the failures do not substitute for one another. A support check at stage 3 cannot recover a passage that search never returned at stage 1. A correct passage found at stage 1 becomes useless if its identity is lost at stage 2, for example when two separately written sections are merged and their reference numbers collide. The two systems below put their protections at different stages.

### PaperQA2: the evidence set is an object the agent can change

PaperQA2's controller is a language model that calls three kinds of tool [[ev:source]]:

1. **Search** adds texts to a documents collection.
2. **Gather evidence** takes a question and updates the session's contexts, which are the retrieved, scored passages. It temporarily replaces the session question with the evidence query, restores the original question in a `finally` block (code that runs even if the tool fails), and returns to the agent a view of the high-scoring evidence.
3. **Generate answer** works on the accumulated state. Under the configured failure path, it can clear the evidence after an unsuccessful answer, so that a later search gets a chance to change the input.

::: figure {#fig:research-paperqa-state src="case-research--paperqa-state"}
**Where PaperQA2 keeps its evidence.** The three tools act on shared session state. The bibliographic record (the documents collection), the retrieved contexts and the short view returned to the agent live in different places, so an evaluator can ask at which stage a needed passage disappeared.
:::

The design detail that matters for a harness builder is that three kinds of record live in different places [[ev:source]]:

- the durable bibliographic record of each document, in the documents collection;
- the retrieved context, in the session's contexts;
- the short observation shown to the agent, which is only a view of the high-scoring evidence.

Because they are separate, an evaluator can ask *at which stage* a needed passage disappeared: never found, found but not retrieved as context, or retrieved but not shown to the agent.

**A detail worth borrowing: ordered tool execution.** One model action can contain several tool calls. PaperQA2's environment runs them in order against the shared session state and handles tool exceptions [[ev:source]]. This matters because of the temporary question. Two evidence queries in the same action each set a different temporary question. If they ran at the same time, contexts or a question could attach to the wrong branch, as [[fig:research-ordered-calls]] shows. Ordered execution gives the two calls a defined visibility order: each sees the state the previous one left.

::: figure {#fig:research-ordered-calls src="case-research--ordered-calls" wide}
**Why PaperQA2 runs tool calls in order.** Each "gather evidence" call temporarily replaces the session question. Run in order (top), each call gathers evidence under its own question and restores the original. If the calls overlapped (bottom, hypothetical), the first call could gather evidence while the second call's question is in place, and attach contexts to the wrong question.
:::

A different design could run retrieval in parallel, giving each query an isolated result set, and then merge the result sets by query and document version. That is a proposed change, not something PaperQA2 does, and it would need its own contract for merging and removing duplicates [[ev:proposed]].

**What "done" means in PaperQA2.** The environment gives zero immediate reward. It marks a step done when an answer tool response satisfies its [[g:success-predicate|success predicate]] [[ev:source]]. Being done in this sense is a property of the answer tool's response, so an independent citation check can still reject the answer.

### STORM: exploration is separate from publication

STORM's pipeline has five stages ([[fig:research-storm]]) [[ev:source]]:

1. **Simulated conversations.** A simulated writer asks questions, and a simulated expert answers them using search results. Different perspectives given to the writer elicit different questions.
2. **Saved research.** The implementation saves the conversations and the extracted information that maps each URL to its source. In the writer that generates questions, citation markers are stripped from the conversation context, while the source information stays available elsewhere. A short dialogue can then guide exploration while the material is kept for later attribution.
3. **Outline.** The system generates an outline and retrieves from its collected snippets using queries built from the section and subsection headings.
4. **Section drafts.** It can draft sections concurrently. Each section numbers its references locally.
5. **Assembly.** A final pass unifies the citations across sections and saves the URL mappings.

::: figure {#fig:research-storm src="case-research--storm" wide}
**STORM's pipeline, and why the assembly pass matters.** Top: research is saved with a URL-to-source map before any article text is written; sections are drafted with local reference numbers; assembly unifies them. Bottom (an illustrative example): if section A's first source is section B's fourth, concatenating the sections without assembly makes B's citations point at the wrong sources.
:::

Step 5 is where citation identity is protected. Suppose section A's first source is section B's fourth. Each section's text is correct with respect to its own reference list. If the sections are simply concatenated under one reference list, B's markers now point at the wrong entries. The result is a fluent article with wrong references, and nothing in its text reveals the error [[ev:deduction]].

### What the two systems say about parallel work

In STORM, the natural unit of parallel work is a section with its own references. In PaperQA2, it would be dangerous to assume that several tool requests are independent just because one model action contains them. In both cases, what decides whether two pieces of work can run in parallel is which objects they read and which they write: their [[g:read-set|read and write sets]] [[ev:deduction]]. STORM's sections write separate reference lists, which assembly later merges. PaperQA2's evidence calls write the same session question.

STORM's URL aggregation solves an identity problem at assembly. It does not solve a counting problem. Sections drafted independently can repeat the same unsupported statement from one source. A reader, or an automatic check, that counted them as separate confirmations would give that source several votes [[ev:deduction]].

## What the evidence shows

The architectures above show where identity can be kept or lost. They do not show how often a simple release rule lets unsupported citations through. That is a question about the third task, deciding support, and it needs different evidence from retrieval. For it we use ALCE's released human annotations [[ev:reanalysis]].

### The experiment

**Question.** A research product must decide whether to ship an entire answer. One simple rule is: release the answer if its citations look good. How often does such a rule agree with human ratings of whether the citations actually support the sentences?

ALCE's released sentence-level annotations make it possible to reconstruct this release decision without generating answers or hiring a new panel of judges.

**Data.** The released annotation file covers four system configurations for each of two datasets, ASQA and ELI5. (The configurations are different answer-generating setups; the example below comes from one that pairs GPT-3.5 with BM25 retrieval, a standard keyword-based ranking of documents.) Each configuration covers the same 100 question IDs within its dataset. That gives 800 answers to 200 questions and 2,604 annotated sentences. The unit of analysis is the whole answer.

::: table {#tab:research-datasets}
**The annotated answers.** Each dataset has 400 answers: four configurations times 100 questions. ELI5 answers contain more than twice as many annotated sentences. Data: `experiments/citation-support/observed.csv`. [[ev:reanalysis]]

| Dataset | Answers | Annotated sentences | Sentences per answer | Answers humans rated fully supported |
| --- | ---: | ---: | ---: | ---: |
| ASQA | 400 | 811 | 2.0 | 215 |
| ELI5 | 400 | 1,793 | 4.5 | 41 |
:::

**Three release rules.** Each rule looks at every sentence of an answer and either releases or holds the whole answer. Empty answers fail all three.

::: table {#tab:research-rules}
**Three whole-answer release rules.** The human rule is the reference; the other two are candidate gates a harness could run automatically.

| Rule | Releases an answer when |
| --- | --- |
| Reference (human) | It has at least one sentence, and every sentence received a human support score of one |
| Citations present | Every sentence lists at least one citation |
| Automatic support | Every released automatic support indicator equals one (the file calls it a sentence "recall" score) |
:::

The "citations present" rule is the check a renderer can do: every sentence has a link. The "automatic support" rule uses ALCE's own automatic verdict for each sentence, so it stands for a gate that runs an automatic support check on every sentence.

**Method.** A short script, `analyze.py`, reads the pinned annotation file and refuses it unless its SHA-256 digest matches. Before counting, it checks that each configuration covers the same 100 questions, that the automatic indicators line up one-to-one with the annotated sentences, and that every label is 0 or 1. It then counts, for each dataset and each candidate rule, how many answers fall into each cell of a two-by-two table: released or held by the rule, against supported or not by the human reference. It uses only the Python standard library, and its output is the committed `observed.csv`. The two commands that reproduce it are in the [[repo:experiments/citation-support/README.md|experiment's README]].

### Results

::: table {#tab:research-gates wide}
**What each release rule would do with the 400 answers per dataset.** "False releases" are released answers with at least one sentence humans judged unsupported; "held despite support" are answers humans judged fully supported that the rule would hold back. Data: `experiments/citation-support/observed.csv`. [[ev:reanalysis]]

| Dataset and release rule | Released | Released and fully supported | False releases | Held despite full support | Held and unsupported |
| --- | ---: | ---: | ---: | ---: | ---: |
| ASQA, citations present | 309 | 215 | 94 | 0 | 91 |
| ASQA, automatic support | 219 | 185 | 34 | 30 | 151 |
| ELI5, citations present | 183 | 41 | 142 | 0 | 217 |
| ELI5, automatic support | 41 | 23 | 18 | 18 | 341 |
:::

::: figure {#fig:research-gates src="case-research--gates" wide}
**Two release gates against human judgments of support.** Each bar splits a dataset's 400 answers by what the gate does (release or hold) and what humans judged (fully supported or not). "Supported" means humans judged every sentence supported. Orange segments are false releases; aqua segments are good answers the gate held back (18 and 18 in the bottom bar). On ELI5, the citation-presence gate releases 183 answers, and 142 of them are false releases.
:::

**Reading the ELI5 rows.** A citation on every sentence admitted 183 answers, and 142 of them contained a sentence that humans judged unsupported. Only 41 of the 183, or 22%, were fully supported. Requiring every automatic support indicator to pass cut the released answers to 41 and the false releases to 18. But the same automatic rule held back 18 answers that humans judged fully supported. These are a different 18 answers from the false releases. Of the 41 answers humans rated fully supported, the automatic gate released 23 [[ev:reanalysis]].

**Reading the ASQA rows.** The citation rule released 309 answers, 94 of them false releases. The automatic rule released 219 answers, 34 of which failed human support, and held back 30 answers that humans judged fully supported. The automatic gate therefore behaves very differently on the two datasets: on ASQA it released 185 of the 215 fully supported answers, on ELI5 only 23 of 41. A release policy tuned on one task family needs calibrating on the other [[ev:reanalysis]].

The citation rule never held back a fully supported answer in either dataset. Every answer that humans judged fully supported had a citation on every sentence, so the citation rule's only errors are false releases [[ev:reanalysis]].

**Why ELI5 fails more often.** ELI5 has more annotated sentences per answer in these records: about 4.5, against about 2.0 for ASQA. A rule that requires *every* sentence to pass gives a longer answer more chances to fail, under both the human reference and the automatic check. But the table alone cannot split the gap between the datasets into its causes: answer length, retrieval, writing style, the generating model and the judges all differ [[ev:reanalysis]].

**An example.** The first ELI5 answer from the GPT-3.5 BM25 configuration discusses venture investment in companies that have yet to turn a profit. Each of its four sentences carries a citation. Its released human recall mean, the human support score averaged over its sentences, is 0.5, so humans did not judge every sentence supported. A renderer could show four working links while an editor would still need to check which claims the cited passages support [[ev:reanalysis]].

These error counts belong to ALCE's released answers and judges. Neither STORM nor PaperQA2 was run on these tasks.

### What the experiment shows and what it does not

It shows [[ev:reanalysis]]:

- "Every sentence has a citation" is a weak release gate. On ELI5 it released 142 answers with unsupported sentences.
- An automatic support check behaves very differently on two datasets. A release policy tuned on one task family needs calibration on another.
- An all-sentences gate gives longer answers more chances to fail, and ELI5's answers are longer in these records.

It does not show:

- Why the datasets differ. The table cannot separate length, retrieval, writing style, model and judge.
- Whether an answer covers the question, whether its documents are trustworthy, or whether a later source supersedes them. The annotations measure documentary support only.
- Population rates. These are descriptive counts for the released sample. The four answers to one question share evidence and difficulty, so they are not independent.

## Lessons for harness builders

These are design recommendations derived from the cases [[ev:design]].

**Give each consequential claim an identity.** Store the excerpt, its locator (URL and position), the retrieval time, the document version when one is available, and the span of the draft that the excerpt supports. With that record, a later check can find exactly which passage was meant to support which words.

**Invalidate support on meaningful edits.** When a revision changes a date, a quantity, a qualifier or the subject of a claim, recheck its support. In the database example, changing "available in version 4" to "introduced in version 4" requires evidence about *first availability*. A current reference page can support the first wording and leave the second open. This is a case of [[g:invalidation]]: a stored verdict stops being valid when what it was about changes.

**Render citations last.** Match the final claims back to evidence first, and only then render the citation markers and reference list. Rendering early, as STORM's local numbering shows, creates markers that a later merge must repair.

**Show uncertainty at the claim.** When a source lacks a date or conflicts with another source, say so next to the claim, not in a general disclaimer.

**Evaluate the stages separately.** Score retrieval misses, broken assembly and unsupported final claims on their own. An expensive entailment judge (a model that decides whether a passage supports a sentence) cannot recover a passage that retrieval never surfaced.

**Do not count echoes as corroboration.** Several sections citing one source are one observation, not several.

## Limits of the evidence

- The implementation paths show where the state boundaries are. They do not establish the value to users of STORM's number of perspectives, the best retrieval budget, or the right false-release rate for a research product.
- ALCE's annotations measure documentary support. They do not decide whether an answer covers the question, whether the documents are trustworthy, or whether a later source supersedes them.
- Four answers to the same question share evidence and difficulty. The counts describe the released sample only.

### A next experiment

A decisive next comparison would hold the corpus snapshot, the reader model (the model that reads the documents and writes the answer) and the token budget constant, and save the documents at each stage. It would then ask blinded reviewers whether the final claims are useful and grounded. It would stratify the results by type of claim, and judge the same final text both with and without the underlying passages [[ev:proposed]]. [[cht:evaluating-harnesses]] discusses how to design such comparisons.

::: takeaways
- Finding evidence, keeping its identity through rewriting, and checking that it supports the final sentence are three different tasks, and each can fail on its own.
- PaperQA2 keeps the bibliographic record, the retrieved contexts and the agent's view in separate places, and runs tool calls in order because they share a temporary question.
- STORM can draft sections in parallel, each with local reference numbers, and needs an assembly pass to unify them; without it, a fluent article cites the wrong sources.
- On ELI5, "a citation on every sentence" released 183 answers, 142 with an unsupported sentence. An automatic support gate cut false releases to 18 but held back 18 fully supported answers.
- The same automatic gate behaved very differently on ASQA and ELI5, so a release threshold must be calibrated per task family.
- Store claims with versioned evidence, and invalidate support when an edit changes what a claim means.
:::

## Check your understanding

::: exercise
Why does PaperQA2 run the tool calls in one model action in order?

---

Because the calls share mutable session state. Each "gather evidence" call temporarily replaces the session question with its own query and restores it afterward. If two such calls ran at the same time, one could gather evidence while the other's question was in place, so contexts or a question could attach to the wrong branch. Running the calls in order gives them a defined visibility order: each call sees the state the previous one left, and each runs under its own question.
:::

::: exercise
What goes wrong if STORM's sections are concatenated without the assembly pass?

---

Each section numbers its references locally. If section A's first source is section B's fourth, the same number means different sources in the two sections. Concatenating them under one reference list makes some markers point at the wrong entries. The article still reads fluently and every marker looks valid, so the error is invisible in the text. The assembly pass unifies the citations across sections and saves the URL mappings, so every marker points at the source its section meant.
:::

::: exercise
Why can't a stronger entailment judge fix a retrieval miss?

---

A judge can only evaluate the passages it is given. If search never returned the passage that settles the question, for example the release notes that record when a feature first appeared, the judge sees only other passages. It can at best report that the sentence is unsupported; it cannot produce the missing evidence. That is why retrieval should be scored separately, against a record of what was searched and found, rather than inferred from the final support check.
:::

::: exercise
On ELI5, what share of the answers released by each gate were fully supported according to the human judges? What does the comparison tell you about choosing a gate?

---

The citation-presence gate released 183 answers, of which 41 were fully supported: about 22%. The automatic-support gate released 41, of which 23 were fully supported: about 56%. The automatic gate is much more selective, but it still lets 18 unsupported answers through and holds back 18 supported ones. Choosing a gate is a trade between false releases and good answers held back, and the trade depends on the task family: on ASQA, the same automatic gate released 185 of the 215 supported answers while letting through 34 unsupported ones.
:::

::: exercise
During revision, an agent changes "available in version 4" to "introduced in version 4" and keeps the same citation, a current reference page. What should the harness do?

---

It should treat the edit as invalidating the stored support verdict and recheck the claim. The new wording claims first availability, which is a different fact from current availability. A current reference page can support "available in version 4" without saying anything about when the feature first appeared. The harness should look for evidence about first availability, such as release notes, and if it finds none it should show the uncertainty next to the claim rather than keep the old citation.
:::

## Sources

- Skarlinski et al., [PaperQA2](https://arxiv.org/abs/2409.13740) (September 2024).
- PaperQA v5.3.4: [tools](https://github.com/Future-House/paper-qa/blob/f59b3ab6f6f3ce371b30d6d3d18f15a1d53c131c/paperqa/agents/tools.py) and the [pinned environment step](https://github.com/Future-House/paper-qa/blob/f59b3ab6f6f3ce371b30d6d3d18f15a1d53c131c/paperqa/agents/env.py#L160-L185).
- Shao et al., [STORM](https://aclanthology.org/2024.naacl-long.347/) (NAACL 2024).
- STORM: [research, retrieval and assembly](https://github.com/stanford-oval/storm/blob/7f6f5df264704c7568e052e2af75688ef79958ca/src/engine.py#L111-L317) and the [writer dialogue representation](https://github.com/stanford-oval/storm/blob/7f6f5df264704c7568e052e2af75688ef79958ca/src/modules/wiki_writer.py).
- Gao et al., [ALCE](https://arxiv.org/abs/2305.14627) (May 2023), and the [annotation instructions and records, October 2024 snapshot](https://github.com/princeton-nlp/ALCE/tree/246c476a4edfc564266b7346b6e29ef4861ae937/human_eval), including the [original annotated answers](https://github.com/princeton-nlp/ALCE/blob/246c476a4edfc564266b7346b6e29ef4861ae937/human_eval/human_eval_citations_completed.json).
- [[repo:experiments/citation-support/README.md|Experiment: what would an answer-level citation gate release?]], with `analyze.py` and `observed.csv`.
- [[cht:evaluating-harnesses]].
