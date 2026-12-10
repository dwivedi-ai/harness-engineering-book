---
summary: >-
  In Microsoft's Data Formulator, a chart is accepted when its transformation runs and returns a
  well-shaped, non-empty table, and the code is then signed for reuse. Our runs of the real chart
  action show two programs that both pass and agree on one dataset, then name opposite winners
  after one cohort is reweighted; an empty but correct answer rejected as an error; and a report
  writer whose default view shows 5 of 60 rows and misses the only one that matters.
---

An analyst asks a data-analysis assistant: what fraction of each channel's visitors converted across both cohorts? The assistant writes a short Python program, runs it, and shows a bar chart: channel B converts at 60%, channel A at 50%. The program ran without errors, the chart has the right axes, and the application signed the code so it can be reused. Next month the data is refreshed. The same program runs again, again without errors, and still says B is ahead. But a different, equally plausible program, run on the refreshed data, says A is ahead at 82%. Only one of the two programs computes what the analyst asked.

This chapter follows a data-analysis agent from an analyst's request to a chart and a written report. It uses Microsoft's **Data Formulator** as the system, and a small local experiment, run on the real application code, as the counterexample. The central point: a transformation that runs, returns a plausible chart and gets signed can still compute the wrong quantity. For analytics harnesses, "it executed" and "it answers the question" need different evidence.

The chapter establishes three results from our experiment. Two programs can produce identical charts on one dataset and name different winners on another, and the chart action accepts both. The same action rejects an empty table even when "nothing found" is the correct answer. And each handoff after the chart shrinks the data the next stage can see, from 60 rows to 50 to 5. The chapter builds on [[cht:the-harness-loop]], which separates "the action ran" from "the requirement is satisfied", and on [[cht:verification]], which discusses what evidence should admit a result.

## The question

What does a successful chart action actually establish, and what extra evidence does a harness need before an analytical claim is safe to report?

A concrete form of the question: two transformations can satisfy the same chart specification and return the same values on today's data, yet encode different meanings of "rate". When the data changes, they name different winners, even though both programs still run successfully. A harness that only checks that the program ran cannot tell them apart.

## Background: Data Formulator

**Data Formulator** is a Microsoft tool for AI-assisted data visualization. The analyst describes a chart in words, and a language model writes a **transformation**: a short program that turns the source tables into the table the chart needs. Data Formulator gives the analyst a persistent object for each follow-up question. A chart has a table, a transformation, **encodings** (which fields map to which axes and colors) and a place in a history the analyst can revisit [[ev:builder]]. This helps answer the question "which result do you want to revise?"

A few general terms recur below. A **pandas DataFrame** is the standard in-memory table in Python's data-analysis library, pandas. **Parquet** is a file format for storing tables column by column. **Vega-Lite** is a declarative chart language: a chart is written as a JSON specification that names the data fields and the visual channels (x, y, color) they map to.

**The creators' demonstration.** Microsoft's 2024 demonstration starts with a line chart of renewable electricity percentages for twenty countries [[ev:builder]]:

1. The analyst selects that chart and asks for the trend for the five highest CO₂ emitters.
2. The user interface keeps the existing time, measure and series encodings.
3. A derived table and a child chart appear in the **data thread**, which is the revision history.
4. A later revision can start from either the parent or the child.

The original prototype compiled a Vega-Lite specification for the requested fields and generated Python to transform the table to fit [[ev:builder]]. A study presented at CHI 2025 (Wang et al., April 2025) reports how eight participants navigated and iterated during exploration [[ev:measured]]. That study is evidence about interaction patterns. It did not measure how often aggregation errors went undetected in the later product.

**The version we inspected.** We followed the later 0.8.0b1 release at its 15 August 2026 commit. According to its release notes, it uses a chart engine called Flint and a unified analyst loop [[ev:docs]]. The original demonstration shows the interaction problem; this release shows the implementation described below.

## How it works

### Four boundaries between request and report

A request crosses four boundaries on its way to a report. Each passes different information to the next stage and has its own consequence ([[fig:analytics-boundaries]], [[tab:analytics-boundaries]]). The central component is the **AnalystAgent**, the decision loop in which a language model chooses actions, such as inspecting data, creating a chart or asking the user a question.

::: figure {#fig:analytics-boundaries src="case-analytics--boundaries" wide}
**What crosses each boundary in Data Formulator 0.8.0b1.** The analyst's request goes to the AnalystAgent decision loop, which sends Python to an execution worker. The chart action checks the result, saves the full table, signs the code and registers the chart. Later actions and the report writer receive a reference to the chart, with a smaller preview of its data at each step.
:::

::: table {#tab:analytics-boundaries wide}
**The four boundaries, what crosses them and what follows.** Read from the pinned 0.8.0b1 source. [[ev:source]]

| Boundary | What crosses it | Consequence |
| --- | --- | --- |
| Analyst to request | The client sends the prompt plus the focused thread and other threads. It serializes the available charts with chart ID, type, field encodings, table reference, transformation code and up to 50 rows. Resuming after a clarification sends the prior [[g:trajectory]] and the reply. | The analyst can pick the parent chart visually and ask for a small change. Other branches and the current source are addressable. The serialized sample can omit an entire subgroup. |
| Request to decision loop | The server route builds an AnalystAgent with the workspace and an action budget, appends any user reply to a resumed trajectory, and streams events. Inspection tools return information. A committing action, such as `visualize`, gives the loop an observation. An ask-user action can pause for clarification. | A follow-up can reuse earlier evidence. A transformation error can be shown to the decision loop and use up another turn. The action budget limits how many such turns can complete. |
| Decision to table and chart | The `visualize` action sends Python and the name of an output variable to the execution environment. The local worker requires a pandas DataFrame. The action checks that the referenced fields exist and that the output is not empty, writes the full frame to a fresh Parquet table, and returns a bounded row preview, the table name, a row count, the code, the goal and the chart ID. The core skill signs the code, registers the chart and emits the result. | The analyst can inspect or rerun the transformation. Registration creates a stable reference that later actions can use. The signature authenticates the code for reuse. It says nothing about whether the aggregation answers the brief. |
| Result to later work | The client links the derived table to its source IDs, code, signature, output variable, dialog and the interaction that triggered it. The action's observation includes the code, a data summary and the chart ID. For report writing, chart inspection returns textual encodings, code, sample data and a route to the full table. | The analyst, the action loop and the report writer all refer to the same chart but receive different evidence. Each downstream claim needs an observation of sufficient scope. |
:::

Two things in this table matter most for what follows. First, the chart action's admission rule (its checks before a result is accepted, see [[g:admission]]) is structural: the output must be a DataFrame, the encoded fields must exist, and the table must not be empty. Nothing in it relates the program to the question. Second, the code **signature** is an authentication mechanism. It lets later steps trust that the code they rerun is the code the application produced. It is not a statement that the code is correct [[ev:source]].

### An ambiguity that follow-up context does not resolve

The creators' demonstration contains an ambiguity of its own. "Top five emitters" can mean five fixed countries chosen in a reference year, or the five largest emitters in each year. The second reading changes which countries are in the series over time. Axis labels and a plausible line chart could fit either reading. The published demonstration does not say which one a different analyst would intend [[ev:deduction]].

Follow-up context pins *which object* is being revised: the analyst clicked a specific chart. The ranking convention needs its own evidence, such as a question to the analyst or a reference to an agreed business definition.

## What the evidence shows

### The experiment

**Question.** When an analytics agent produces a chart by running a transformation program, does the accept step check that the program answers the *question that was asked*, or only that it ran and produced a well-shaped table? And when a later tool writes a report from that chart, can it see an exception hidden in the data?

This matters because "the action succeeded" and "the answer is right" are different events. A harness that treats them as one will deliver wrong analyses with a success status.

**Setup.** On 10 December 2026, we exercised the `visualize` action of Data Formulator 0.8.0b1 at the pinned commit [[ev:ours]]. Instead of asking a model to write code, we passed in hand-written Python transformations. Each successful action then went through the real pipeline:

1. The original local execution worker ran the transformation.
2. The resulting table was written to Parquet.
3. The transformation was signed and the chart registered.
4. The normal event and the subsequent textual observation were produced.

We read each saved rate table back from Parquet and checked its rows against the result event.

**The analytical question.** "What fraction of each channel's visitors converted across both cohorts?" We assume disjoint cohorts, one exposure per visitor, one binary outcome per visitor and positive denominators. The unit of the question is the individual visitor.

**Two candidate programs.** Both produce identical column names (`channel`, `rate`) and one row per channel:

- **Pooled counts:** sum the conversions and the visitors for each channel, then divide.
- **Mean cohort rate:** compute each cohort's conversion fraction, then average those fractions for each channel.

```python
# Pooled counts
counts = trials.groupby('channel')[['converted', 'visitors']].sum()
result_df = (counts['converted'] / counts['visitors']).rename('rate').reset_index()

# Mean cohort rate
trials['rate'] = trials['converted'] / trials['visitors']
result_df = trials.groupby('channel', as_index=False)['rate'].mean()
```

**An independent reference.** For the visitor-weighted answer, we computed exact fractions with Python's standard-library rational arithmetic (`fractions.Fraction`) over the fixture rows. This reference is an [[g:oracle]]: a source of the correct answer that does not depend on the code under test.

**Fixtures.** The *balanced* fixture gives each channel two cohorts of 10 visitors: channel A converts 9 of 10 early and 1 of 10 late; channel B converts 6 of 10 in both. The *reweighted* fixture multiplies the counts of channel A's early cohort by nine, to 81 of 90. That cohort keeps its 90% rate but now holds more of channel A's visitors. The reweighted fixture stands in for a data refresh; the application's own refresh path was not exercised.

**Controls.** On the reweighted fixture we also ran two requests that should not produce an ordinary chart: one whose chart encoding names a y-field, `missing_rate`, that the output does not contain; and one that asks to "list every channel/cohort row with negative conversions", which has no matches.

**Exception fixture.** A separate table has 60 named cohorts, `cohort-001` through `cohort-060`. The first 59 have a count of zero; the last has a count of one. We created a chart from it through the same action, passed the chart's ID to the report skill's `inspect_chart` tool, and then ran a full-table query through the core `execute_python_script` tool on the derived table named in the inspection result.

**What was left out.** We bypassed model generation, user-interface rendering, remote deployment, refresh and user interaction. The candidate programs were deliberately paired to isolate what the action handler accepts.

**Reproduction.** The probe script checks the Git revision of the Data Formulator checkout, uses a temporary application home and workspaces, and needs no credentials. It was tested with CPython 3.12 on Linux, with the direct Python packages pinned. Random chart identifiers, timestamps and signatures are checked where relevant and left out of the stable record, `observed.json`. The commands are in the [[repo:experiments/analytical-work/README.md|experiment's README]].

### Two valid charts, two different winners

::: table {#tab:analytics-programs wide}
**Both programs run and pass; only one answers the question.** Counts are converted visitors over visitors. Rates as returned by each program and saved in its Parquet table; exact reference rates from rational arithmetic. Data: `experiments/analytical-work/observed.json`. [[ev:ours]]

| Fixture | Channel A (early, late) | Channel B (early, late) | Exact visitor-weighted rate | Pooled counts | Mean cohort rate |
| --- | --- | --- | --- | --- | --- |
| Balanced | 9/10, 1/10 | 6/10, 6/10 | A 1/2, B 3/5 | A 50%, B 60% | A 50%, B 60% |
| Reweighted | 81/90, 1/10 | 6/10, 6/10 | A 41/50, B 3/5 | **A 82%**, B 60% | A 50%, **B 60%** |
:::

::: figure {#fig:analytics-two-programs src="case-analytics--two-programs"}
**Two programs agree on the balanced fixture and disagree after reweighting.** Each group shows one channel's conversion rate under each program, next to the exact visitor-weighted rate. On the balanced fixture all three agree. On the reweighted fixture the pooled program matches the exact rate for channel A (82%) while the mean of cohort rates stays at 50%, so the two programs name different winners.
:::

All four executions (two programs on two fixtures) produced an action event followed by a success result, and each saved table kept both channels [[ev:ours]].

On the balanced fixture the two programs agree exactly: A 50%, B 60%, matching the exact reference. On the reweighted fixture they disagree. Channel A now has 82 conversions among 100 visitors, so the visitor-weighted rate is 41/50, or 82%. The pooled program returned 82% and names A as the winner. The mean-of-rates program averaged 90% and 10% and still returned 50%, naming B. The application emitted successful, signed results for both programs [[ev:ours]].

A check of expected values on the balanced fixture would have admitted both programs. Only the changed input tells them apart, because only it reveals which population each program weights. (The unweighted mean would be the right formula if the question were about a uniformly selected cohort rather than a visitor.)

This shows what an accepted program can do when the data changes. It says nothing about how often a model would generate either program, or how users behave.

### Errors in both directions at the chart action

The two controls show what the chart action does reject [[ev:ours]].

::: table {#tab:analytics-controls wide}
**What the chart action returned for the two controls** on the reweighted fixture. Both produced an action event followed by an error event, and the error message also reached the agent's observation. Data: `experiments/analytical-work/observed.json`. [[ev:ours]]

| Control | What the program did | Error message returned |
| --- | --- | --- |
| Missing y-field | The pooled program, with the chart's y encoding set to `missing_rate` | "Chart encoding fields not found in output DataFrame: y: 'missing_rate'. Available columns: ['channel', 'rate']" |
| Valid empty result | Filtered for rows with negative conversions, of which there are none | "Output DataFrame is empty (0 rows). Check filters or data loading." |
:::

The first error is useful. It names the missing field and the available ones, so the decision loop can repair the call on the next turn.

The second is a problem. The program returned an empty, correctly shaped table, and the action reported it as a recoverable error. For a request to find invalid records, zero matches may be exactly the answer. A report that says "no exceptions found" needs evidence of a successful scan or count of the intended population, and an error message is not that evidence. The assistant has another route: its text and exploration tools could express this result. The finding concerns admission through the chart action only.

Taken together, the controls and the two programs show errors in both directions. The action admits a program that runs and computes the wrong quantity, and it rejects a program that runs and computes the right, empty answer.

### The report writer may not see the row that matters

A reporting step can introduce an error even when the transformation is correct. The exception fixture tests what each later stage can see of the same chart.

::: table {#tab:analytics-previews}
**What each observation channel contained** for a chart of the 60-cohort table, where only cohort 060 has a nonzero count. Data: `experiments/analytical-work/observed.json`. [[ev:ours]]

| Observation channel | What it contained |
| --- | --- |
| Result event | All 60 rows |
| Saved chart context at registration | The first 50 rows |
| Report's `inspect_chart` | Five cohort labels (001 to 005), and no images |
| Full-table query via the core Python tool | Exactly cohort 060 |
:::

::: figure {#fig:analytics-previews src="case-analytics--previews" wide}
**Each handoff shows less of the same table.** Each row of squares is one observation channel; each square is one of the 60 cohorts, in order. Filled squares are rows the channel contained. The orange square is cohort 060, the only cohort with a nonzero count. The result event contains it, but it is outside the saved chart context and the report inspection that later stages use; among those later stages, only the full-table query returns it.
:::

A reviewer deciding "are there any positive counts?" from the printed sample alone could miss the only witness. The table reference in the inspection result let the full-table query recover it [[ev:ours]]. This measures which observations are available. It did not test whether a model writing a report would follow the full-table reference.

The bounded previews are reasonable engineering: a model's context and a report writer's prompt cannot hold every row of every table [[ev:deduction]]. But each preview is a [[g:projection]] of the table, and a claim about "all" or "any" rows needs an observation whose scope covers all rows.

### What the experiment shows and what it does not

It shows [[ev:ours]]:

- The chart action admits any program that runs and yields a well-shaped, non-empty table. It does not check which population the program weighted.
- A balanced test fixture cannot tell the two programs apart; a reweighted fixture can. Test fixtures should be built to separate plausible wrong answers from the right one.
- The chart action treats an empty result as an error, even when empty is the correct answer.
- The report path's default views (the saved chart context and the inspection) did not include the one nonzero cohort. Only a full-table query found it.

It does not show:

- How often generated analyses make this mistake. The probes say which evidence *can* pass and which evidence a later tool *can* expose, not how often either happens.
- Whether a model writing a report would follow the full-table reference. No model was asked to write a conclusion.

### Which oracle can settle the question?

Testing a transformation against data is an established idea. **Test-suite evaluation** for SQL (Zhong, Yu and Klein, EMNLP, November 2020) judges a generated SQL query by comparing its outputs with those of a correct ("gold") query across many databases [[ev:source]]:

1. Generate candidate databases.
2. Distill a suite of databases that distinguishes variations of the gold query.
3. Run both programs on each selected database, compare the returned rows, and stop at the first disagreement.

The order of the gold query's results and the evaluator's options for comparing values and `DISTINCT` affect what counts as equivalent. One disagreement refutes equivalence under the configured semantics. Agreement on a finite suite only gives an upper bound on semantic correctness: the two queries might still differ on some database the suite does not contain [[ev:deduction]]. Our pandas fixture uses the same principle, but we picked the counterexample by hand and supplied an explicit question and reference.

Even exhaustive comparison against the wrong reference validates the wrong question. **AmbiQT** (Bhaskar et al., EMNLP, December 2023) is a benchmark that builds cases where one request over a database schema admits two plausible SQL programs, including programs that join tables along different relationship paths. A distinguishing database shows the consequence of each reading. A person, or an established business definition, still has to choose between them [[ev:deduction]]. This matters for rankings, where a fixed comparison group and a group that changes over time support different business decisions, as in the "top five emitters" example.

## Lessons for harness builders

These are design recommendations supported by the mechanisms and counterexamples above [[ev:design]].

**Store the decision that defines the measure.** Wherever a rate, a rank or a join is introduced, keep its population, grain (what one row stands for, such as one channel), weighting, time boundary and treatment of missing records alongside the code and the chart. In this chapter's example, "sum of converted visitors divided by sum of visitors" names the intended measure. For a named business metric, reference its definition and version. For an ambiguous one-off request, offer both interpretations with a distinguishing example.

**Test the transformation under one change that matters.** Vary a cohort's size while keeping its rate; duplicate a row on one side of a join; move one event across a time boundary. Keep the changes realistic: duplicating unique individuals in a dataset that enforces uniqueness tests an impossible input. Store the fixture and its expected consequence with the derivation, so that a refresh or a reuse of the branch can rerun it.

**Match the evidence to the quantifier.** Five rows can illustrate a typical case. To claim that *all* rows meet a condition, run the [[g:predicate|predicate]] on the full snapshot and return the denominator and the exception count, plus example exceptions. To claim a maximum, state the policy for ties and which groups were dropped for missing keys. When the output is an exception list, give an empty result an explicit meaning.

**Evaluate the handoff, not just the transformation.** Hold the model and the budget fixed while varying what the user and the report writer get: a preview only, a named full table, or a full-table result for the proposed claim. Score formula correctness on distinguishing fixtures, recovery after clarification, and the factual correctness of the narrative separately. Record the extra latency and query cost of the stronger checks. (We ran only the artifact probe; a randomized study with users or models remains open.)

## Limits of the evidence

- The probes used hand-paired candidate programs to isolate the action handler's acceptance rules. They give no estimate of how often any mistake occurs in generated analyses.
- We did not evaluate data connectors, isolate a deployed service, inspect rendered pixels or test several users working at once.
- Full-table recomputation can be impossible when a source is mutable, when access is revoked, or when only an aggregate is kept.

The open question is how cheaply a harness can pick the smallest observation that justifies *this* claim on *this* snapshot, and how well it can tell when the analyst must settle the definition. For related discussion, see [[cht:evaluating-harnesses]] and [[cht:cross-domain]].

::: takeaways
- A successful, signed transformation proves that the code ran, not that it computes the intended quantity.
- Two formulas can agree on today's data and disagree after a change: pooled counts and mean cohort rates both gave A 50%, B 60%, then 82% against 50% for A after one cohort was reweighted. One well-chosen data change exposes the difference.
- An empty result can be the right answer; the chart action treats it as an error.
- Previews shrink at each handoff (60, then 50, then 5 rows here). Claims about "all" or "any" need a full-table query.
- Distinguishing tests show the consequences of each reading; a person or a business definition still has to choose the intended meaning.
:::

## Check your understanding

::: exercise
Why did a ground-truth check on the balanced fixture fail to separate the two programs?

---

Because on that fixture the two formulas give the same numbers. Every cohort has 10 visitors, so averaging the cohort rates weights every visitor equally, exactly as pooling the counts does: A is 50% and B is 60% either way, which also matches the exact reference. The programs differ only in how they weight cohorts of different sizes, and the balanced fixture has no such cohorts. A fixture that changes one cohort's size while keeping its rate, like the reweighted one, makes the weighting visible.
:::

::: exercise
What should a harness return when asked to list invalid records and there are none?

---

An explicit, successful "no matches" result with evidence of the scan: the population that was checked (which table and snapshot), the denominator (how many rows were scanned), and an exception count of zero. An empty list reported as an error, as the chart action does, leaves the reader unable to tell "nothing was found" from "the query failed", and a report that says "no exceptions found" needs the former.
:::

::: exercise
Why does agreement on a finite SQL test suite give only an upper bound on correctness?

---

Because agreement on the databases in the suite does not rule out disagreement on a database that is not in it. One disagreement proves that the two queries differ under the configured semantics, but any number of agreements only shows that no difference was found on the tested inputs. The suite is built to distinguish common variations of the gold query, so it catches many errors, but the true accuracy can be lower than the measured one, never higher. The result also depends on the comparison options, such as row order and the handling of `DISTINCT`.
:::

::: exercise
Suppose that instead of channel A's early cohort, its late cohort had been multiplied by nine, to 9 conversions out of 90. What would each program return for channel A, and would the two programs name different winners?

---

Pooled counts: (9 + 9) / (10 + 90) = 18 / 100 = 18%. Mean cohort rate: the cohort rates are still 90% and 10%, so the mean is 50%. Channel B is 60% under both programs. Both programs therefore name B as the winner, even though they disagree about channel A by 32 percentage points. A test that compared only the winner would miss this disagreement; a test that compared the rates would catch it. A distinguishing fixture should check the quantity the claim depends on, not only the final ranking.
:::

::: exercise
A report writer looks at `inspect_chart` for the 60-cohort chart and writes "no cohort had a positive count". What went wrong, and what evidence should the harness have attached to that claim?

---

The inspection showed five cohorts, 001 to 005, out of 60, and the only cohort with a positive count is 060. The claim is about "any" cohort, so it needs an observation that covers all 60. The harness should have run the predicate (count greater than zero) on the full table, which the inspection result names, and attached the denominator (60 rows), the exception count (1) and the example exception (cohort 060). With that evidence the claim would have been corrected before it reached the report.
:::

## Sources

- Microsoft Research, [Data Formulator: illustrated revision and original architecture](https://www.microsoft.com/en-us/research/blog/data-formulator-exploring-how-ai-can-help-analysts-create-rich-data-visualizations/) (2024).
- Wang et al., [Data Formulator 2](https://www.microsoft.com/en-us/research/publication/data-formulator-2-iteratively-creating-rich-visualizations-with-ai/) (CHI, April 2025).
- Data Formulator 0.8.0b1: [release notes and chart engine](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/README.md#L41-L70) and the [pinned upstream revision, 15 August 2026](https://github.com/microsoft/data-formulator/tree/5477f0e236426dc8f74a498ec400414fba7fbc0f).
- Pinned source files: [client request](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/src/views/SimpleChartRecBox.tsx#L852-L896), [route](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/routes/agents.py#L583-L620), [loop accounting](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/analyst/agent.py#L462-L478), [observation and pause](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/analyst/agent.py#L566-L616), [local worker](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/sandbox/local_sandbox.py#L493-L558), [validation and persistence](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/analyst/agent.py#L1003-L1144), [action handler](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/analyst/skills/core/skill.py#L112-L185), [client result handling](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/src/views/SimpleChartRecBox.tsx#L1280-L1350), [agent observation](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/analyst/skills/core/skill.py#L223-L256), [registered chart representation](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/analyst/agent.py#L895-L925), [report tool](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/analyst/skills/report/skill.py#L158-L205), [core actions and tools](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/analyst/skills/core/SKILL.md#L25-L85) and [action checks](https://github.com/microsoft/data-formulator/blob/5477f0e236426dc8f74a498ec400414fba7fbc0f/py-src/data_formulator/analyst/agent.py#L1036-L1097).
- Zhong, Yu and Klein, [test-suite evaluation for SQL](https://aclanthology.org/2020.emnlp-main.29/) (EMNLP, November 2020), and the [test-suite evaluator at a pinned revision](https://github.com/taoyds/test-suite-sql-eval/blob/e97acc546ecbee8fa27fa8dbf025ef61493a876c/exec_eval.py#L184-L245).
- Bhaskar et al., [AmbiQT](https://aclanthology.org/2023.emnlp-main.436/) (EMNLP, December 2023).
- [[repo:experiments/analytical-work/README.md|Experiment: two valid charts, two different winners]], with `probe.py` and `observed.json`.
- [[cht:cross-domain]].
