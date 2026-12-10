---
summary: >-
  A passing check proves only what its observer could see. This chapter separates what a tool
  call, a rank, a state change and a human approval each establish, shows how to test a check
  with two inputs it cannot tell apart, and explains why choosing a candidate, admitting it into
  a reusable library and delivering it to a user need different evidence. It ends with a cost
  rule for cheap filters and a product-level check: have someone do the next real task on the
  result.
---

Agentless, the fixed repair pipeline from [[ch:what-is-a-harness]], writes its own [[g:reproduction-test|reproduction test]] for each issue and uses the result to choose among candidate patches. When this study replayed the released Agentless run on the 300 tasks of SWE-bench Lite, a benchmark of real GitHub issues from Python projects, 87 of the submitted patches had generated reproduction records that all said the test passed. The benchmark's held-out tests marked 38 of those 87 patches as unresolved [[ev:reanalysis]]. Yet the same signal clearly helped. In the authors' own ablation, adding reproduction results to the ranker raised the number of resolved tasks from 81 to 96 [[ev:measured]].

Both facts are true at once because the signal was doing two different jobs. It was good enough to pick a better candidate more often than chance would. It was not good enough to tell a user "this patch fixes your bug". A harness makes decisions like this all the time: whether a piece of work is good enough to keep, to reuse later, or to hand to a user as done. Each decision rests on some evidence, and each kind of evidence proves some things and not others.

This chapter is about matching evidence to claims. It starts from the end-to-end argument and what different signals establish. It then gives a practical test for whether a check can see the failure that matters at all, separates checks on the final state from checks on the path taken, and separates three decisions that are easy to merge: selection, admission and delivery. The later sections cover when model self-critique helps, how to decide whether one more check or model call is worth paying for, and a product-level acceptance signal. One rule runs through all of it: **pick the weakest evidence that is enough for the claim you are making, then name the claims that evidence cannot settle.**

[[cht:the-harness-loop]] introduced the four events to tell apart when something fails and the idea of an observationally equivalent pair. [[cht:execution-and-recovery]] introduced receipts and the effect ledger. This chapter builds on both.

## What each kind of signal establishes

In 1984 Saltzer, Reed and Clark published the **end-to-end argument**, a principle of system design. Lower layers of a system can improve local reliability, but only the application can verify that its intended outcome happened. Their classic illustration is file transfer: the network can deliver every packet intact, and the file can still be damaged by a disk or a faulty program at either end. Only a check of the file at the destination settles whether the transfer worked.

The same holds for a harness, and it matters more than it first appears, because the model's output is often the only thing the application logs. If the record says "the model said the patch is done", the application has stored a signal from a lower layer, not evidence of the outcome. Each kind of signal establishes something different:

::: table {#tab:signals}
**What four common signals establish.** Each row is a separate claim with its own evidence requirement. Read the right-hand column as the question the signal leaves open.

| Signal | What it establishes | What it does not establish |
| --- | --- | --- |
| A successful tool call | An interface accepted a request | That the intended change happened |
| A candidate's rank | An ordering under this selector | That the top candidate is correct |
| A database delta | That an intended change occurred in that store | That the user finds it suitable |
| A human acceptance decision | Suitability and ownership | Anything the reviewer did not inspect |
:::

A successful tool call means an interface accepted the request. A render service that returns "job accepted" has said nothing yet about whether a preview exists, let alone whether it is right. A rank means one candidate scored higher than the others under a particular selector; the Agentless numbers above show how far that can be from "correct". A database delta is stronger: it shows the intended change really occurred in that store. It still does not show that the change is what the user wanted. A human approval is the strongest of the four for suitability, and it is also the only one that establishes ownership, meaning someone with the right to decide has accepted the result. But a reviewer who looked at a thumbnail has said nothing about the audio track.

Treat these as separate claims. A common verification bug in a harness is letting one stand in for another: a tool's success becomes "the change happened", or a top rank becomes "the answer is correct".

## Can the observer tell good from bad?

Before you trust a check, ask one question: **are there two possible worlds that give the check the same observation but need opposite decisions?** If there are, the check cannot separate them, however carefully it is implemented. [[cht:the-harness-loop]] gave three examples:

- A hidden axes object can stay in a figure's list of axes while being correctly invisible in the rendered image. A check that reads the list sees the same thing whether the fix is right or wrong.
- A design brief may allow either of two layouts, and only the user's preference can tell them apart. A check that compares each layout with the brief sees two valid answers.
- Two identical frames at the boundaries of a shot can surround very different motion. A check that looks only at the first and last frame cannot see what happened in between.

In each case, a second critic that receives the same observation is missing the same information. Asking another model to judge the same object list, the same brief or the same two frames adds cost but no new evidence. What helps is a *different observation*: a render of the figure, a trajectory of frames, a simulated action, or a targeted question to the user.

### How to test a check

You can test any check for this blindness directly. Deliberately build an **observationally equivalent pair**: two inputs that look the same to the check but should receive opposite verdicts. Run the check on both. If it gives the same answer, it cannot see the failure the pair was built to expose, and you need a different observation, not a stricter version of the same one.

This study built three such pairs. Each one is explained in full in the case study that owns it; here is what each shows about checks in general. [[fig:observers]] puts the three side by side.

::: figure {#fig:observers src="verification--observers" wide}
**What different observers can see.** Each row is an observationally equivalent pair from this study's experiments. The pair sits in the middle. On the left is a check that gives both inputs the same observation, so it cannot separate them. On the right is a different observation that does.
:::

**A native title and a flattened copy** [[ev:demo]]. A design agent may return a document where the title is a real, editable text element, or one where the text was rendered to an image and pasted back in. We built both: an SVG with a native text element (ID `title`, text "Winter Light") and an SVG of the same size containing only a PNG rendering of the first. Both are valid SVG files. Rendered at the intended size of 240 × 80 pixels, all 19,200 pixels of the two files were identical, so even an exact pixel comparison could not tell which one kept editable text. At 2× scale, 6,903 of 76,800 pixels differed (the exact count depends on fonts and renderer versions), so the image comparison could tell the files apart, but a difference alone does not certify that either one is editable. A cheap structural query (is there a native text node with ID `title`?) separated them at every scale: one node in the native file, zero in the flattened one. Even that query is not full proof of editability, which would require opening, editing, saving and reopening the element in a real editor. [[cht:case-design]] covers this experiment.

**A missing logo in a video** [[ev:demo]]. Video reviewers, human or model, often look at a handful of sampled frames. We built three ten-second clips at 24 frames per second (240 frames each), with a scene cut at frame 120 and a four-pixel marker standing in for a graphic that must stay on screen, such as a logo. One clip was clean. In the second, the marker went missing for six frames around the cut (frames 117 to 122). In the third, it went missing for six frames inside a shot (frames 151 to 156). The detector knew where the marker was, so a miss could only come from where the samples fell. Six broadly spaced samples (frames 0, 48, 96, 144, 192 and 239) hit neither dropout: to that sampler, both defective clips looked exactly like the clean one. Six samples focused on the cut (frames 0, 118, 119, 120, 121 and 239) put 4 hits on the dropout at the cut and none on the one inside the shot. A schedule of one frame per second has 24 possible starting offsets; 6 of the 24 exposed each dropout. So with a random offset, such a schedule catches a six-frame dropout with probability 6/24, and if the offset stays fixed across repeated reviews, the same blind interval is missed every time. [[cht:case-video]] covers this experiment.

::: figure {#fig:frame-sampling src="verification--frame-sampling" wide}
**Where the samples fell.** The 240 frames of each test clip run left to right, with the scene cut at frame 120 and the two six-frame dropouts shaded. Broadly spaced samples miss both dropouts. Cut-focused samples catch the dropout at the cut and miss the one inside the shot. Hit counts are read from the experiment's committed results.
:::

The design implication is practical. A frame-level test for a known overlay is cheap enough to run on every frame, so run it on every frame. Spend expensive semantic review, by a person or a model, on the intervals that test flags and on the frames around cuts. The experiment does not tell you real-world miss rates, which need real defects and real reviewers, and it says nothing about defects that only motion or audio reveal. Those need a different observation channel altogether.

**A mathematical construction with one bad point** [[ev:reanalysis]]. FunSearch, a DeepMind system that searches for programs with a language model, released a 512-point **cap set** in eight dimensions. The points are vectors of eight digits, each 0, 1 or 2. Any two distinct points `a` and `b` determine exactly one third point on the line through them, computed digit by digit as `(−a−b) mod 3`. A cap set is a set with no three points on a line. Our checker confirmed the file's hash, the dimensions and that every row is unique, then tested all 130,816 unordered pairs (512 × 511 / 2) to see whether the third point of each pair's line is also in the set. The released set had 0 violating pairs. As a [[g:negative-control|negative control]], we replaced the last point with the third point on the line through the first two. The altered set still had 512 distinct, well-formed points, so any check that counts points or validates their format passes it. Only the line test separated the two: it found 57 violating pairs. (Each complete line contributes three violating pairs.) [[cht:case-search-skills]] covers this experiment.

::: source-note
The source chapter labels all three pairs "our reproduction". The experiments index (`experiments/README.md`) classifies them differently: the editability and temporal checks are [[g:demonstration-by-construction|demonstrations by construction]], small fixtures built to show that a blind spot exists, and the certificate check is a re-analysis of a released artifact. This chapter follows the experiments index, because it describes each experiment more precisely.
:::

### Failure handlers can produce valid-looking output

Sometimes the pair is created by the harness itself. Design2Code is a benchmark that asks models to turn screenshots of web pages into HTML and scores the rendered result against the reference page. When its scoring helper hits an exception while taking a screenshot, it writes a white 1280 × 960 PNG in place of the screenshot [[ev:source]]. The evaluator can still compute a partial score when it finds no blocks on that page. So a perfectly valid image file can be the output of the failure handler, and a crashed render is scored as if it were a blank page the model produced.

The fixes follow directly. Record renderer status separately from the image, so "the renderer failed" and "the page rendered blank" are different records. Count infrastructure failures in the denominator rather than dropping them, so a system that crashes on hard inputs does not look better than one that attempts them. And pin everything that affects pixels on both sides of a comparison: browser, font set, viewport, scale and asset availability. Otherwise a font that was missing on one machine can show up as a design defect.

## Final state versus the path taken

Some tasks can be checked by comparing the world before and after. AppWorld, a benchmark in which agents complete everyday tasks by calling the APIs of simulated apps, does this. It evaluates snapshots of the app state before and after the run and tests for **collateral changes**, meaning modifications the task did not ask for. Because it checks the outcome rather than a reference sequence of actions, several valid action sequences can earn credit. An agent that reaches the right state by a different but legitimate route is not penalized.

Other constraints are about the path. Consider a task that says "do not email the customer before approval". A run that sends the email first and gets approval afterward can end in exactly the same final state as a run that did things in the right order. And reversals do not help: a later step can restore a database row, but it cannot recall a notification that was already delivered. Where a task constrains the path, a stateful harness needs two things:

- a **final-state oracle**, which checks the end state, and
- an [[g:effect-ledger]], a durable record of each external effect at the moment it happens, with its identity, inputs, status and receipt.

The ledger lets a check ask ordering questions ("was approval recorded before the email went out?") that no snapshot can answer. [[cht:authority-and-safety]] returns to this for consent and other safety constraints, and [[cht:case-support]] shows it in a benchmark where matching the final state is neither necessary nor sufficient.

### Certificates: evidence you can check after the fact

At the other extreme, some results carry a **certificate**: evidence that anyone can check after the fact, independently of how the result was produced. The cap set above is one. Our check shares nothing with FunSearch: not the model, not the search history, not any generated heuristic, not the original evaluator. It is cheap, exact and independent, which makes it close to an ideal grader.

Even so, it establishes exactly one claim: the released file is a valid 512-point cap set in eight dimensions. It does not establish four other claims that are easy to confuse with it:

- **Optimality.** That no larger cap set exists would need an upper bound, a separate mathematical argument.
- **Rediscovery.** That the search would find this set again would need running the search.
- **Search cost.** How much computation the search used is a separate measurement.
- **Generalization.** Whether the method works in other dimensions is a separate question.

Keep these claims separate when you design graders. A software analogue of a certificate is a minimized failing input together with a patch that can be replayed against it. Subjective qualities, such as whether a layout looks good, usually have no complete, cheap certificate at all.

## Selection, admission and delivery are different checks

A harness uses evidence for three different decisions:

1. **Selection** ([[g:candidate-selection]]): picking one candidate from several, for example the patch to submit or the draft to refine next.
2. **Admission** ([[g:admission]]): adding a result to a reusable store, such as a skill library or a cache of artifacts, where later work will build on it.
3. **Delivery** ([[g:delivery]]): handing a result to the user as done.

The three decisions differ in who relies on the result and for how long. A wrong selection usually costs one candidate, and a later check can still catch it. A wrong admission is copied into every later run that reuses the stored item. A wrong delivery reaches the user, who acts on it. So the evidence required rises from left to right in [[fig:three-decisions]] [[ev:deduction]]. [[cht:case-search-skills]] shows what weak admission looks like in practice: FunSearch registers a program if it produced scores on *some* inputs, and Voyager adds code to its skill library after its critic reports one success.

::: figure {#fig:three-decisions src="verification--three-decisions" wide}
**Selection, admission and delivery.** The same candidate can face three gates. A selector only needs to order candidates well on average. Admission and delivery need evidence that holds for this exact item, because later runs or the user will rely on it.
:::

A cheap surrogate check can be excellent at selection even though it makes errors, because selection only needs it to be right more often than chance among the candidates at hand. The same surrogate can be dangerous as the only delivery check. The danger grows when an exhaustive search keeps generating candidates and keeps whichever scores best: any blind spot in the surrogate becomes a target, and candidates that pass *because of* the blind spot rise to the top.

### What a selected patch tells you

Agentless repairs code issues by generating many candidate patches and ranking them with test results. Its ranker combines three kinds of evidence: majority voting across candidates (patches that many samples agree on), results of the project's existing [[g:regression-test|regression tests]], and results of the reproduction tests the pipeline generates itself. The authors' cumulative selection ablation reports 77 of 300 tasks resolved with majority voting alone, 81 with regression results added, and 96 with reproduction results also added [[ev:measured]].

Our replay of the released run shows that this improvement coexists with a lot of disagreement between the selection signal and the benchmark [[ev:reanalysis]]. We ran the unmodified release ranker on the released candidates and cached test observations. With all three kinds of evidence enabled, it reproduced all 300 published selections byte for byte (voting alone matched 212; voting plus regression matched 265). We then took each submitted patch, found every reproduction-test record for exactly that patch text, and joined the result with the benchmark's verdict. Only 210 tasks appeared in any reproduction-result file at all. [[fig:replay-evidence]] shows the result.

::: figure {#fig:replay-evidence src="verification--replay-evidence"}
**Generated reproduction evidence for the 300 submitted Agentless patches, against the benchmark's verdict.** A patch whose generated tests all passed was unresolved 38 times out of 87, and a patch whose generated tests all failed was resolved 26 times out of 123. Another 86 nonempty submissions came from tasks with no reproduction records at all.
:::

- Of the **87 submitted patches whose matching reproduction records were all true**, 38 were unresolved by the benchmark.
- Of the **123 whose matching records were all false**, 26 were resolved.
- Another **86 nonempty submissions** came from tasks absent from every candidate reproduction-result file; 21 of them were resolved. The remaining 4 submissions were empty.

Read these numbers carefully. They describe *selected* patches, and the selection used this very signal. They do not estimate how a generated test would perform as an independent check on arbitrary candidates. A "false" label is also ambiguous: the ranker treats a missing reproduction row as false, and the program that produces the results writes false when a test log is missing. So false can mean "failed" or "never observed". What the numbers do show is that a generated reproduction pass is weak delivery evidence. An application that presented every submitted patch as "passed a reproduction check" would misdescribe most of the outputs in this run.

The replay also found disagreement running in both directions. [[ch:what-is-a-harness]] told the Matplotlib case `matplotlib__matplotlib-23314`, where the generated test checked an internal list of axes and failed a patch that correctly stopped drawing hidden axes. The opposite case is `matplotlib__matplotlib-18869`. The generated test checked, among other things, that a new `version_info` attribute is a tuple of integers, and the submitted patch added exactly that by splitting the version string. The reproduction records were true; the benchmark marked the patch unresolved. The upstream fix exposes `__version_info__`, and its tests cover release-candidate, development and post-release version strings as well as ordinary ones. The generated test and the patch shared one narrow assumption about the interface and the inputs, so they agreed with each other and both missed what the maintainers required. (The cached observations do not show which assertion decided the benchmark's verdict.) A test written from the same interpretation as the patch is not an independent check of that interpretation.

**The ranker's fallbacks hide which evidence it used** [[ev:source]]. If no candidate passes its reproduction test, the Agentless ranker relaxes that requirement and picks from the rest. Another fallback votes across all nonempty patches. Its output carries the selected diff, with no field saying which condition was relaxed. So an application that wraps the ranker and labels each result "validated fix" would label a patch chosen by plain voting exactly like one that passed its reproduction test. A caller that promises validated repairs needs the evidence and the fallback reason alongside the diff.

### Which selection changes helped

Enabling the reproduction results on top of regression results changed the selected patch on 35 of the 300 tasks. A follow-up experiment asked which of those 35 changes helped and which hurt; [[cht:case-coding]] explains it in full. In summary [[ev:reanalysis]]: the official full submission solved 96 tasks, 16 of them among the 35 changed tasks and 80 among the 265 unchanged ones. The unchanged selections were identical in both variants, so the paper's regression-only total of 81 leaves room for exactly one success among the 35 regression-only patches. That holds under two stated assumptions: the paper's regression-only ablation used the released candidates, and identical patches received identical grades. Where that one success sat decides the paired outcome: the 35 changes were either 15 fixes and no regressions, or 16 fixes and one regression. Running the reference tests ourselves on all 15 changed tasks from the SymPy project gave 8 tasks that went from fail to pass, 1 that went from pass to fail, and 6 that failed both ways, which fits the second possibility [[ev:ours]].

Two details from that experiment matter for anyone designing checks. In the one apparent loss (`sympy__sympy-17655`), the generated reproduction flag flipped from false to true while the benchmark's tests flipped from pass to fail. When we ran the generated script ourselves, even the official reference fix printed "Issue reproduced": the generated test encoded a different behavioral contract from the benchmark's. In a gain (`sympy__sympy-24909`), the same flag flipped the same way and agreed with the benchmark. So the same direction of change in a generated observation carried opposite evidence in two cases. Second, all eight runs of the generated scripts exited with status zero, including the ones that printed "Issue reproduced". A harness that recorded only the exit code would have erased the observation that mattered. Record what a test printed or asserted, not just whether the process succeeded.

### Design guidance for selectors

The replay suggests three practices [[ev:design]]:

- **Audit the candidates the selector rejected, not only the ones it accepted.** Cases where the selector's evidence disagrees with a hidden grader or a user's review show which new observation could matter. In `matplotlib__matplotlib-23314`, the generated test failed a patch that the benchmark and the upstream test accepted, and the disagreement pointed straight at the missing observation: a render.
- **Compare candidate-pool success with selected success.** Pool success asks whether *any* candidate worked; selected success asks whether the chosen one did. If the right file was excluded at the localization stage, where the pipeline picks which files to change, every later candidate misses the same change, and no ranker can fix that. A large gap between pool and selection says to spend on the verifier. A small gap says the problem is earlier, in localization or generation. [[ch:open-questions]] proposes an experiment that measures exactly this gap.
- **If every candidate violates a hard requirement, return an explicit failure with the best diagnostic.** A ranker with a fallback can suggest what to try next, but the product should not mark a failed candidate ready.

The coding experiment adds a fourth: for every test result you keep, record what property the test observed, which version of the code it ran against and its execution status. A generated test can be useful for choosing the *next candidate* even when it is not strong enough to authorize delivery.

### Tests and maintainers disagree in both directions

Passing tests and being ready to merge are different outcomes, and two audits of SWE-bench Verified show the gap running both ways. SWE-bench Verified is a subset of SWE-bench whose tasks human annotators screened to be well specified and solvable.

- **Tests can reject satisfactory work.** OpenAI audited 138 SWE-bench Verified issues, chosen because o3 did not solve them reliably across repeated runs. It found material problems in 59.4% of that deliberately difficult subset, including hidden requirements and tests tied to specific implementations [[ev:measured]].

- **Tests can pass work that is not ready.** METR, a research group that evaluates AI systems, asked four maintainers from three repositories to review 296 agent patches and 47 historical human patches. The maintainers accepted 68% of the historical human patches. After adjusting for that baseline, roughly half of the test-passing agent patches would still have needed changes before merging. The agents did not get a round of reviewer feedback [[ev:measured]].

::: source-note
The study describes how OpenAI's 138 issues were chosen in two ways. This chapter's source and the source for [[ch:case-coding]] say the issues were chosen "because o3 failed to solve them consistently"; the source for [[ch:evaluating-harnesses]] says o3 "succeeded on them inconsistently across repeated runs". The second wording is more precise, so this chapter says the model did not solve them reliably across repeated runs.
:::

So for code that people will maintain, "the tests pass" is evidence about one property. Merge-worthiness is a separate claim, and it needs its own evidence, usually a review.

## When self-critique helps and when it hurts

A common design is to let the model inspect its own output and revise it. Two results show its limits [[ev:measured]].

**Revisions can make things worse.** Design2Code measured GPT-4o's block-match score (how well the text blocks of the generated page match those of the reference) under three conditions: direct generation, generation with extracted text supplied as extra input ("text augmentation"), and self-revision after seeing its own render.

::: table {#tab:design2code}
**Design2Code block-match scores for GPT-4o.** Self-revision helped on the hard pages but was slightly worse than direct generation on the full set. Data from Si et al. (NAACL 2025).

| Page set | Direct generation | Text augmentation | Self-revision |
| --- | ---: | ---: | ---: |
| 484 reference pages | 93.0 | 92.4 | 92.7 |
| 80 hard pages | 56.6 | 67.7 | 72.1 |
:::

On the full set, the self-revised score (92.7) was slightly below direct generation (93.0). On the 80 hard pages, revision helped GPT-4o. On the same hard set, Claude 3.5 Sonnet went the other way: from 75.1 with text augmentation to 71.9 after self-revision. For revision to help, a defect must be both *visible* and *correctable* given the model, the representation and the budget. If the model cannot see the defect in its render, or cannot express the fix in the code, another turn only adds chances to introduce regressions. [[cht:case-design]] also notes a caveat: in the released GPT-4V revision code, the revision prompt includes the reference HTML, information an agent given only a screenshot would not have. The study could not establish whether the published GPT-4o and Claude runs used that code.

**Some gaps need intent, not pixels.** Sketch2Code is a benchmark in which a model turns a hand-drawn sketch into a web page and can ask a simulated user clarification questions or get feedback on a prototype. Its authors report that asking effective clarification questions was hard for models, and that UI/UX experts preferred assistants that asked proactively. If the open question is which element the user wants emphasized, re-inspecting the image cannot answer it. Asking the user, or showing two concrete alternatives, gives a different kind of evidence.

**Check that the version you inspected is the version you deliver.** VFLM is a research system that writes SVG text layouts over a background image. During inference, the model can request a render of an intermediate SVG and see the result. The final answer, however, is extracted and rendered separately, and the final SVG can differ from the last candidate the model inspected [[ev:source]]. Every inspection the model did may have been sound, and the delivered file can still be one nobody looked at. This is the fourth of the four events in [[cht:the-harness-loop]]: the delivered version was the version inspected.

## Treat the next inference as a resource decision

When another step is possible, whether another model call, another judge or another check, first name the uncertainty it could resolve. Then pick the observation that can resolve it [[ev:design]]:

- **Both candidates fail the same layout test.** Asking a second judge about the same low-resolution thumbnail adds little, because it sees what the first judge saw. Rendering the affected object at delivery resolution may change the decision.
- **The ambiguity is about desired emphasis.** No model can know the user's taste. Get the user's preference, ideally on a small set of concrete alternatives.
- **A protected policy check failed.** No amount of inference can authorize the action. Only a new grant can ([[cht:authority-and-safety]]).

### When a cheap filter pays for itself

An **evaluation cascade** ([[g:evaluation-cascade]]) runs a cheap check first and sends only the survivors to an expensive one. The worked example in [[ch:worked-example]] does this: it runs cheap structural checks on an edited video title before paying for a render. A short calculation tells you when a cascade saves money [[ev:deduction]]. Let:

- `c` be the cost of the cheap check,
- `r` be the cost of the full check (for example, a render), and
- `q` be the fraction of candidates that survive the cheap check.

Every candidate pays for the cheap check, and the fraction `q` that survive also pay for the full check. So the cascade costs `c + q·r` per candidate, against `r` for running the full check on everything. It saves evaluation cost when `c + q·r < r`, which rearranges to:

```
c < (1 − q) · r
```

In words: the cheap check must cost less than the full checks it avoids.

::: figure {#fig:cascade src="verification--cascade" wide}
**An evaluation cascade with illustrative numbers.** With a cheap check costing 1, a full check costing 10 and 30% of candidates surviving, the cascade costs 4 per candidate instead of 10. The audit path on the right sends a sample of rejected candidates through the full check to measure what the filter wrongly rejects, a cost the formula leaves out.
:::

*Illustrative numbers.* If `c = 1`, `r = 10` and `q = 0.3`, the cascade costs `1 + 3 = 4` per candidate instead of 10, and the condition holds because `1 < 7`. If instead most candidates survive (`q = 0.95`), then `(1 − q)·r = 0.5`, which is less than `c`, and the filter costs more than it saves.

The calculation makes two simplifications. It assumes the downstream work is the same either way. And it ignores the cost of **falsely rejecting a good candidate**, which can be the most important cost of all. Measure that omitted cost by sending a sample of rejected candidates through the full pipeline anyway and counting how many would have passed. If the best candidates often fail early checks, or if a render cache makes `r` tiny, the filter can lower the quality of what you deliver for very little saving.

This explains why an evaluation cascade works in some search problems and not in others. AlphaEvolve, DeepMind's system for evolving programs against automated evaluators, offers an optional cascade of evaluators of increasing cost [[ev:builder]]. In a search with many cheap-to-reject candidates and an expensive full evaluation, the condition holds easily. It also explains why stacking many [[g:proxy|proxy]] gates can be counterproductive. Each gate adds its own cost and its own false rejections, and a good candidate has to survive all of them, so the false rejections compound while the savings shrink [[ev:deduction]]. The video experiment above is a cascade done well: a per-frame overlay test is cheap enough to run on everything, and it narrows expensive review to the intervals where it matters.

## Check the result with the next real task

Model scores and "task complete" events do not tell you whether the delivered work is usable. A useful product-level check is to have someone outside the implementation team perform the *next* plausible task on the delivered result before you ship [[ev:design]]. For example:

- change the component token in a delivered design component,
- revise a source-backed claim in a delivered report,
- switch the cohort weights in a delivered analysis,
- inspect the dropout mentioned in the brief in a delivered video, or
- reopen the design export in the editor.

Record how much of that person's work survives and where the first correction is needed. A result that looks right but has to be rebuilt before the next edit fails this check, and no automated score would have told you. This gives an acceptance signal at the level of the product rather than the model. [[cht:observability-and-cost]] uses the same check as an [[g:outcome-metric|outcome metric]].

::: source-note
The source cites the study guide for this recommendation, but the study guide does not discuss it. The same recommendation appears, also without a source, in the source for [[ch:observability-and-cost]]. This chapter presents it as a design recommendation, not as a tested result.
:::

## Every claim depends on a world

The common thread in this chapter, and across the case studies, is that a claim depends on the world in which it was checked:

- "The text is readable" depends on its backdrop and size.
- "The chart winner is A" depends on the requested population and the denominator.
- "The customer received the change" depends on the published artifact or a recorded service event.

When the backdrop, the population or the artifact changes, the claim may stop being true even though nothing about the check itself changed. A sound product does one of two things. It records these dependencies explicitly, so a change to any of them invalidates the claim, or it picks a conservative point at which to recompute the claim, such as just before delivery. [[cht:context-and-memory]] develops the first approach under the heading of evidence that has a time.

This is a design interpretation of the cases, not a measured result [[ev:design]]. It is strongest where state or artifacts can be inspected. Taste, delayed human choices and partially observable physical worlds still need judgment about how much evidence is worth buying. [[cht:cross-domain]] compares weak and strong success signals across eight domains.

::: takeaways
- A successful tool call, a candidate's rank, a state change and a human approval each prove different things. Do not let one stand in for another.
- Test a check by building two inputs that look the same to it but need opposite decisions. If it cannot separate them, change the observation, not the number of critics.
- A valid-looking output can come from a failure handler. Record infrastructure status separately and count failures in the denominator.
- Final-state checks miss path constraints such as consent or an irrecoverable notification; pair a final-state oracle with an effect ledger.
- Selection, admission and delivery need increasing evidence. A cheap selector can be fine for picking and unsafe for shipping, especially under a search that exploits its blind spots.
- Audit rejected candidates, compare candidate-pool success with selected success, and return an explicit failure when no candidate meets a hard requirement.
- A cheap filter saves evaluation cost when `c < (1 − q)·r`, but measure what it falsely rejects. Before shipping, have someone do the next real task on the delivered result.
:::

## Check your understanding

::: exercise
Why does adding a second image judge not help when both judges see the same thumbnail?

---

Because the second judge receives exactly the same observation, so it is missing exactly the same information. If a defect is invisible at thumbnail resolution, or if two candidates look the same in the thumbnail but differ at full size, no judge looking at the thumbnail can separate them. The pair of candidates is observationally equivalent for that observation. A second judge adds cost and may add agreement, but agreement between two observers of the same proxy is not new evidence about what the proxy cannot show. What would help is a different observation, such as rendering the affected object at delivery resolution.
:::

::: exercise
A task says "do not email the customer before approval." Why is a final-state check alone insufficient?

---

The constraint is about order, and the final state does not record order. A run that emails first and gets approval afterward can end in the same state as a run that did things correctly. A later reversal cannot fix the violation either, because an email that was delivered cannot be recalled. To check this constraint, the harness needs an effect ledger that records each external effect (the email, the approval) with its time and identity as it happens, so a check can ask whether the approval preceded the email. The final-state oracle still has a job: it checks that the end state is right. The two checks answer different questions.
:::

::: exercise
The cheap check costs 2, the full render costs 5, and 70% of candidates pass the cheap check. Does the cascade save evaluation cost? What cost is the calculation ignoring?

---

The cascade costs `c + q·r = 2 + 0.7 × 5 = 5.5` per candidate, against 5 for rendering everything. Equivalently, the condition `c < (1 − q)·r` asks whether `2 < 0.3 × 5 = 1.5`, and it does not hold. So the cascade costs more than it saves: the cheap check costs more than the renders it avoids.

The calculation ignores the cost of falsely rejecting good candidates. Even when a cascade does save evaluation cost, a filter that throws away some of the best candidates can lower the quality of what is delivered. Measure it by sending a sample of rejected candidates through the full render and counting how many would have passed. The calculation also assumes the downstream work is identical with and without the filter.
:::

::: exercise
In the Agentless replay, why can't the 38 unresolved patches with true reproduction records be read as the false-positive rate of reproduction tests in general?

---

Because the 87 patches are not a random sample of candidates. They are the patches the ranker *selected*, and the ranker used these very reproduction results to select them. A patch reaches that group partly because it passed its generated test, so the group mixes the test's errors with the ranker's preferences and the candidate pool's limits. An unbiased false-positive rate would need the generated tests applied to arbitrary candidates and compared with an independent grader. There are further reasons for caution: repeated matching records for one patch can come from identical patches in several candidate files and are not independent trials, and the benchmark grader is itself an imperfect measure of correctness, as the OpenAI and METR audits show.
:::

::: exercise
Name a claim a certificate check can establish and one it cannot.

---

The cap-set check establishes that the released file is a valid 512-point cap set in eight dimensions: every one of the 130,816 pairs was tested and none completes a line. It cannot establish that no larger cap set exists (optimality needs an upper bound), that the search would find this set again (rediscovery needs a rerun), how much computation the search took, or whether the method works in other dimensions. A grader built on the certificate should report only the first claim.
:::

::: exercise
Your design agent's acceptance check compares a render of the delivered file with a reference image. Describe an observationally equivalent pair that tests whether this check can enforce "the title must stay editable", and say what check you would add.

---

Build two files that render identically: one with the title as a native text element, and one where the title was rendered to an image and placed into an otherwise empty document of the same size. At the intended size, this study found all 19,200 pixels identical, so the render comparison gives both the same verdict even though only one meets the requirement. The check cannot see editability. Add a structural check on the source document, such as querying for the native text node by its ID, which separated the two files at every scale. Keep the render comparison for appearance, which the structural check does not cover. For full assurance, a real editor test would open, edit, save and reopen the element.
:::

## Sources

- Saltzer, Reed and Clark, [End-to-End Arguments in System Design](https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf) (1984), the original statement of the end-to-end argument.
- Trivedi et al., [AppWorld](https://aclanthology.org/2024.acl-long.850/) (ACL 2024), a state-based benchmark that checks before-and-after snapshots and collateral changes.
- Xia et al., [Agentless](https://arxiv.org/html/2407.01489v2), §§3 and 5.2, including the cumulative selection ablation in Table 4; the release [ranker](https://github.com/OpenAutoCoder/Agentless/blob/b150f28465a77a81a7f4776384957a4271f5bd69/agentless/repair/rerank.py#L156-L289) with its fallbacks.
- Design2Code [screenshot fallback](https://github.com/NoviScl/Design2Code/blob/7a575e4c33f417c4be5c64072b8f5798de0d0f99/Design2Code/metrics/screenshot_single.py#L7-L34) and [scoring fallback](https://github.com/NoviScl/Design2Code/blob/7a575e4c33f417c4be5c64072b8f5798de0d0f99/Design2Code/metrics/visual_score.py#L434-L462); Si et al., [Design2Code](https://aclanthology.org/2025.naacl-long.199.pdf) (NAACL 2025), for the self-revision scores.
- Li et al., [Sketch2Code](https://aclanthology.org/2025.naacl-long.198/) (NAACL 2025), on clarification questions.
- OpenAI, [Why we no longer evaluate SWE-bench Verified](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) (February 2026), the audit of 138 issues.
- METR, [Many SWE-bench-passing PRs would not be merged](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/) (March 2026), the maintainer review.
- DeepMind's [released 512-point cap set](https://github.com/google-deepmind/funsearch/blob/cc53f274237d7ab05c19df939edbc1f9616a7c19/cap_set/n8_size512.txt) from FunSearch.
- [AlphaEvolve technical report](https://arxiv.org/html/2506.13131v1#S2.SS4) (June 2025), §2.4 on evaluation cascades.
- [[repo:experiments/coding/README.md|Experiment: what a selected patch says about verification]], the Agentless replay and evidence join.
- [[repo:experiments/selection-outcomes/README.md|Experiment: which Agentless selection changes actually helped?]], the 35 changed decisions and the SymPy reruns.
- [[repo:experiments/visual/editability.md|Experiment: two identical previews, one editable title]].
- [[repo:experiments/temporal/README.md|Experiment: which defects can a frame sampler see?]]
- [[repo:experiments/certificate/README.md|Experiment: independent check of a released search result]].
- The case studies that own these experiments: [[cht:case-coding]], [[cht:case-design]], [[cht:case-video]] and [[cht:case-search-skills]]. See also [[cht:evaluating-harnesses]] for measuring verifiers.
