---
summary: >-
  When an embodied agent reports "done", it may mean that the stop option outscored the
  alternatives, that a detector saw a change, or that the user's request is actually met. SayCan,
  Inner Monologue and CALVIN each put evidence at a different one of these decision points. Our
  runs of their released code show a stop decision that wins only because nothing else looks
  feasible, and a grader that gives full marks to a trace whose final state violates the request.
---

A tabletop robot is asked to put the blocks in the bowl. Suppose its object detector reports a red block, a green block and a blue bowl: the planner chooses to put the red block in the bowl. If the detector reports only the green block and the bowl, the planner chooses the green block. If it reports only the bowl, the planner chooses "done". Is the task finished? The planner cannot tell. The blocks may really be gone from the table, one may be hidden behind the bowl, or the detector may have missed it. The planner receives the same input in all three situations, so it makes the same decision.

This gap is not special to robots. Any agent can pick a plausible action, execute it, observe a success signal, and still leave the task unfinished. Robotics makes the gap easy to see, because the evidence used before an action, after an action and at grading time comes from visibly different sources: a feasibility estimate, a camera or success detector, and a simulator's exact internal state. This chapter uses three well-known systems to separate those three decision points. **SayCan** chooses the next skill before acting. **Inner Monologue** feeds what happened after each action back into the plan. **CALVIN** is a benchmark whose checker decides when an instruction counts as finished.

The chapter establishes three results. First, in the released SayCan code a "done" decision only means that the stop option outranked the others; we show this by running that code on synthetic detections. Second, Inner Monologue's own experiments show that feedback about success and feedback about visible objects each help, and help most together, but each comes from its own source with its own errors. Third, CALVIN's released checker scores a sequence of events, not a final state: we show it giving full marks to a trace that undoes an earlier step. [[cht:the-harness-loop]] separated "the action ran" from "the requirement is satisfied", and [[cht:verification]] argued that selecting, admitting and delivering a result need different evidence. Embodied control is the cleanest illustration of both ideas, and its lessons apply directly to software agents.

## The question

When a robot harness says "done", what exactly has been established? There are at least three candidates. The stop option may have scored highest among the options the planner considered. A detector may have seen something change after the last action. Or the user's request may really be satisfied in the world. These are different claims, made from different evidence, at different points in the loop.

Each of the three systems in this chapter puts its evidence at a different one of these points.

::: table {#tab:decision-points wide}
**Where each system puts its evidence.** Read across a row to see what information a decision uses and what that decision can establish. None of the three rows establishes that the user's request holds at the end.

| System | Information available | Decision that uses it | What that decision establishes |
| --- | --- | --- | --- |
| PaLM-SayCan | Language scores for a finite catalog of skills, plus affordance estimates that depend on the current state | Which skill to try next | A ranking among the available candidates under the current estimates |
| Inner Monologue | Detected success, visible objects or scene facts after a skill runs, depending on the implementation | Whether the planner retries, changes skills or finishes | The planner has evidence about the latest observation. Each observation has its own source and error model. |
| CALVIN | Privileged simulator state at the start of a subtask and after each step | When to stop evaluating this instruction and move to the next | One named condition crossed its threshold within the allowed number of steps |
:::

::: figure {#fig:embodied-decision-points src="case-embodied--decision-points" wide}
**Three decision points, three sources of evidence.** SayCan ranks skills before acting, using language scores and affordance estimates. Inner Monologue observes after acting, using a success detector and a refreshed object list. CALVIN's checker grades each instruction from exact simulator state. Each box answers a different question, and none of them checks the user's request against the final scene.
:::

In a deployed robot these three decisions would be parts of one loop. But the evidence each one uses is not interchangeable. A high ranking before the action says nothing about what the action did. A detector's success report after the action says something about the latest observation, and it is only as reliable as that detector. A checker that reads exact simulator state can say whether a named condition became true, which is still not the same as saying that the user's request holds when the episode ends.

## Background: skills, affordances and predicates

Four terms recur in this chapter:

- **Skill.** A pre-built low-level controller for one action, such as "pick up the sponge". The high-level planner chooses among skills. It does not control motors.
- **Affordance.** An estimate of whether a skill can succeed in the current state. For example, "pick up the red block" has low affordance if no red block is visible.
- **Predicate.** A yes/no check on the state of the environment, such as "the drawer moved more than 0.12".
- **Privileged state.** Information the simulator knows exactly, such as joint positions, but that a deployed robot would have to estimate.

All three systems share one setting. A language model plans in terms of skills, low-level controllers execute those skills, and some evaluator decides whether the task succeeded. The language model never moves a motor. It picks among named skills, and each skill is a separately built controller that does the physical work.

**SayCan** (Ahn et al., April 2022, revised August 2022) is a research system in which a large language model plans tasks for a robot in a kitchen. The paper's version, called PaLM-SayCan, uses Google's PaLM language model. Its key idea is to combine two scores for every skill: how useful the language model thinks the skill is as the next step, and how likely the robot is to succeed at it right now. The authors also released a separate, simpler tabletop pick-and-place version as a public notebook.

**Inner Monologue** (Huang et al., July 2022) builds on the same style of planning and adds feedback: after each skill runs, a description of what happened is appended to the planner's input. The authors tested it in a simulated tabletop, a real tabletop and a real kitchen.

**CALVIN** (Mees et al., December 2021, revised July 2022) is a simulated benchmark for robots that follow chains of language instructions, such as "turn on the LED" followed by "open the drawer". It defines 34 manipulation tasks and 1,000 sequences of five instructions, filtered so that every sequence is valid. Its reference checker is released and runnable, which makes it a useful contrast to the other two: we can execute exactly the code that decides what "finished" means.

## How the three systems work

### SayCan: one architecture, two different loops

The SayCan paper describes the following loop for its kitchen robot (§§3–4 and the calibration appendix):

1. Score each skill's description against the user's instruction and the history of skills chosen so far. This is the **language score**.
2. Separately, estimate each skill's applicability in the current state of the environment. This is the **affordance score**.
3. Multiply the two scores and select the skill with the highest product. "Done" is one of the candidate skills.
4. Run that skill's controller.
5. Repeat with the updated state and the extended language history.

The loop ends when "done" wins step 3. So "done" is not a separate check that the task succeeded. It is one more option in the ranking.

The finite list of skills gives the model an executable vocabulary: every option it can choose is something a controller can actually attempt. The same list also sets a ceiling on what the planner can express. A step with no matching skill cannot be planned at all.

The paper's Appendix D.2 describes how the affordance scores were calibrated empirically, with skill-specific logic. Learned values for picking objects and navigation distances are treated differently. For navigation, the system assumes that object locations are known. So a skill named "find" can draw on information that a new deployment may have to acquire first. The product of the two scores is a selection rule: it ranks the options. Reading it as the probability of completing the whole task would require a separate calibration study, which the paper's scores do not provide [[ev:deduction]].

**The released tabletop notebook differs from the paper in two ways that matter** [[ev:source]]. We read the original notebook at its April 2026 revision, cells 44 and 51 (counting from zero), together with the authors' description of the separate tabletop release:

- **Affordance is a name lookup.** Cell 44 turns the list of detected object names into affordances. A pick-and-place option is feasible only if the names of the object and the destination appear in the detected list, after accounting for the item being picked. Five fixed place locations are always available. The score is binary (1 for feasible, 0 for not), except for "done", which always receives a constant 0.2.
- **Affordances are computed once.** Cell 51 computes the affordances, generates a plan of bounded length, and then runs the whole plan if execution is enabled. The language history grows as each step is planned, but the detector does not run again between planned steps.

::: figure {#fig:saycan-loops src="case-embodied--saycan-loops" wide}
**The paper's kitchen loop and the released notebook's loop.** In the paper, the affordance scores are re-estimated from the current state before every choice. In the notebook, the detector runs once, the planner builds the whole plan from that single detection list, and only then does the robot act.
:::

The notebook makes the arbitration between language and feasibility inspectable: you can read exactly how a detection list becomes a score. The paper, however, specifies the learned kitchen version. If you reimplemented the kitchen loop from the notebook alone, you would silently change two things at once: how feasibility is estimated (a learned value versus a name lookup) and when it is refreshed (before every step versus once per plan). A harness that computes feasibility once, as the notebook does, cannot react to anything that happens while the plan runs.

### Inner Monologue: feeding observations back into the plan

A low-level controller can use live perception while it works, for example to grasp an object it can see. The high-level planner may still see only the list of skills it has tried. In SayCan's loop, for example, the language history records the skills that were chosen, not what happened when they ran. Inner Monologue adds observations made after each action to the planner's language history (§§3–4).

Two feedback channels do different jobs:

- **Success feedback.** A report that the last skill failed can justify retrying a skill that is still relevant.
- **Object feedback.** A refreshed list of visible objects can reveal that the planner targeted something that is missing, or that another candidate object is now visible.

In the kitchen variant, the planner also keeps SayCan's affordance scoring before each action. So it has evidence both before and after acting.

The word "success" does not mean the same thing across the paper's three implementations (Table 4, Appendices A.2–A.3 and the limitations section):

::: table {#tab:im-success-sources}
**Where "success" comes from in each Inner Monologue implementation.** The same feedback channel is backed by three very different instruments.

| Implementation | Where "success" comes from |
| --- | --- |
| Simulated tabletop | Ground truth and heuristics |
| Real tabletop | Detector bounding-box centers projected into the workspace. Success depends on the horizontal distance between the object and its destination, with different thresholds for stacking and for sorting. |
| Kitchen | A learned visual classifier. The names of visible objects come from a human. |
:::

These instruments differ in what they can establish. Horizontal proximity between a block and its target can justify another attempt when the block is far away. By itself it cannot establish that one block rests on top of another, or that a stack will stay standing [[ev:deduction]]. Pooling all three implementations under the label "closed-loop perception" therefore hides a major input to the result. The authors also report that planners sometimes ignored object feedback, and they discuss two error modes of the success detector: false negatives (the skill worked but the detector says it failed) cause unnecessary retries, and false positives (the skill failed but the detector says it worked) mask failures [[ev:measured]].

### CALVIN: the verifier defines "finished"

CALVIN is a useful contrast because its checker is released and runnable (paper §IV; the reference evaluation code at its September 8, 2025 revision). Each task has a named predicate, such as `turn_on_led` or `open_drawer`, that the checker evaluates against simulator state. The reference evaluator works like this [[ev:source]]:

1. Reset the environment once per sequence of instructions.
2. For each subtask in the sequence, reset the policy (the controller being evaluated, which turns observations and the instruction into actions) and record fresh starting information about the scene.
3. After each environment step, query the subtask's named predicate, comparing the current state with the recorded start. Do this for up to 360 steps.
4. The first true result advances immediately to the next subtask. The first timeout (360 steps without a true result) ends the sequence.
5. The score is the number of subtasks in a row that succeeded.

Notice what the checker reads. It reads simulator state, including joint positions and the logical on/off state of the light. The policy, by contrast, sees only its configured observations and the language instruction. Those are different interfaces. The grader knows exactly what the policy would have to estimate, which is the privileged state defined above.

## What the evidence shows

The evidence comes in two kinds. The SayCan and Inner Monologue papers report hardware and simulation experiments run by their authors. This study then ran the released SayCan scoring code and the released CALVIN checker on constructed inputs, to see exactly what those components react to.

### SayCan in the kitchen: plans succeed more often than executions

The SayCan authors evaluated the same 101 instructions in two kitchens [[ev:measured]]. Three human raters judged each plan or execution, and a result counted as a success when at least two of the three agreed (§5, Table 2). A plan succeeds when the raters judge the chosen sequence of skills to be right for the instruction. An execution succeeds when they judge that the robot actually carried the task out. Both kitchens had five named locations and 15 test objects.

::: table {#tab:saycan-plan-exec}
**SayCan plan and execution success on 101 instructions** (Ahn et al., §5, Table 2). [[ev:measured]]

| Setting | Plan success | Execution success |
| --- | ---: | ---: |
| Mock training kitchen | 84% | 74% |
| Real office kitchen | 81% | 60% |
:::

::: figure {#fig:saycan-plan-exec src="case-embodied--plan-vs-exec"}
**Plan success overstates execution success, and more so in the real kitchen.** The gap is 10 points in the mock kitchen and 21 points in the real office kitchen. The plan scores are nearly the same in both settings; the execution scores are not.
:::

The plan scores barely change between the two kitchens (84% and 81%), but execution falls from 74% to 60%. The larger drop in execution suggests that measuring only whether plans are plausible would have hidden a difference that mattered once the robot was deployed in the real kitchen. The aggregate rates cannot say where that difference comes from. Perception, controller competence, the shift from one scene to another and the interactions among them are all mixed together in one number.

### Inner Monologue: both feedback channels help

The physical tabletop experiment shows a concrete failure path. In one task the scene starts with two blocks already stacked. The baseline planner reads the scene once, so a block hidden under another can be missing from its plan entirely, and a plan of a single action can simply end after a failed attempt. Refreshing the object list after each action helps expose the block that was left out. A separate success observation lets the planner retry a placement that missed.

The authors injected disturbances into the tabletop policy and compared four feedback conditions. The two-task average in their Table 2 was [[ev:measured]]:

::: table {#tab:im-tabletop}
**Inner Monologue, physical tabletop with injected disturbances, two-task average** (Huang et al., Table 2). Ten runs per task setting. [[ev:measured]]

| Feedback | Success |
| --- | ---: |
| Initial observation only | 20% |
| Refreshed object feedback | 45% |
| Success feedback | 40% |
| Both | 90% |
:::

The paper reports ten runs per task setting. The result supports the idea that the two channels are complementary on these tasks: each alone roughly doubles the baseline, and both together do much better than either. But it is a small experiment, and the disturbances were deliberately chosen to exercise recovery, so it does not estimate how often recovery matters in ordinary use.

The kitchen ablation, a comparison that adds the feedback channels one at a time, aggregates the paper's 120 evaluations across task families and disturbance conditions (Table 3 and Appendix A.3) [[ev:measured]]:

::: table {#tab:im-kitchen}
**Inner Monologue, kitchen ablation over 120 evaluations** (Huang et al., Table 3 and Appendix A.3). [[ev:measured]]

| Condition | Success |
| --- | ---: |
| SayCan | 30.8% |
| + success feedback | 48.7% |
| + success and object feedback | 60.4% |
:::

::: figure {#fig:im-feedback src="case-embodied--feedback"}
**Each feedback channel helps, and the two together help most.** Top: the physical tabletop with injected disturbances (ten runs per task setting). Bottom: the kitchen ablation over 120 evaluations. In the kitchen, the object feedback came from a human naming visible objects.
:::

The number with object feedback in the kitchen includes the human observation channel: a person named the visible objects. So it cannot show how a fully automated replacement, such as a learned object detector with its own misses and false detections, would perform.

Retries have a limit too. Repeated negative observations can all describe one object that stays hidden from the camera. More retries would then repeat the same measurement error rather than gather new information [[ev:deduction]]. For that case a harness needs either another way to observe (a different viewpoint, a different sensor, a question to a person) or a stopping rule.

### Our probe of the released scoring and checking code

The two papers measure whole systems. This study asked a narrower question about two components that decide a great deal in embodied agents: the **affordance score** that picks which skill to run (SayCan), and the **success predicate** that decides whether a task was done (CALVIN). What do these components actually react to? To find out, we fed them constructed observations and recorded their decisions directly [[ev:ours]].

**Setup for SayCan.** The probe runs the public tabletop notebook's original affordance function, its normalization function, and the three statements in the runner (cell 51) that compute the combined scores and select a task. It extracts these from the notebook's cells and executes them unchanged. The option set has three entries: put the red block in the blue bowl, put the green block in the blue bowl, and "done". The fixture fixes the language probabilities of these three options at 0.80, 0.12 and 0.08 (passed to the code in log space). These language scores are the same in every case, so any change in the decision comes from the detections alone. The probe then supplies three different detection lists. The detections are named "red box", "green box" and "blue circle", and the affordance function matches them to the options' "red block", "green block" and "blue bowl".

**Setup for CALVIN.** The probe imports the full upstream task-checker module, loads the official task definitions, and executes the original evaluator functions, extracted from the source file through Python's syntax tree (AST). Three small substitutions make this possible without a simulator:

- a trace [[g:adapter|adapter]] plays the role of the environment: it supplies a scripted sequence of states, one per step, and repeats the last state once the script runs out;
- the policy returns a dummy action, and debug rendering is off;
- the function that decodes an initial state and an optional hook that logs plans are replaced with functions that do nothing. Neither of them grades success.

The horizon of 360 steps, the order of the loop and every success decision come from the released code. Each scripted state has two values: the LED's logical state (0 for off, 1 for on) and the drawer's position.

**Pinned revisions.** The notebook revision is April 28, 2026. The CALVIN evaluator revision is September 8, 2025, and the environment task checker it pins is April 29, 2022. The probe script lists each file's URL and expected SHA-256 digest and refuses to run on different content. On its first run it downloads the four files; later runs can reuse the cache offline. The recorded run used CPython 3.12.13. The commands to reproduce it are in the [[repo:experiments/embodied/README.md|experiment's README]].

### SayCan probe: "done" means the stop option won

Here is what the released code selected for each detection list [[ev:ours]]:

::: table {#tab:saycan-probe wide}
**What the released SayCan scoring selects for three detection lists.** Language probabilities are fixed at 0.80 (red), 0.12 (green) and 0.08 (done). Scores are normalized by the largest option. Data: `experiments/embodied/observed.json`. [[ev:ours]]

| Detected objects | Affordance (red, green, done) | Normalized score (red, green, done) | Selected |
| --- | --- | --- | --- |
| Red block, green block, blue bowl | 1, 1, 0.2 | 1.0, 0.15, 0.02 | Put red block in bowl |
| Green block, blue bowl (red removed) | 0, 1, 0.2 | 0, 1.0, 0.133 | Put green block in bowl |
| Blue bowl only (both blocks removed) | 0, 0, 0.2 | 0, 0, 1.0 | Done |
:::

With identical language scores, the selection switches from red to green to done purely because the detection list changed. The skill choice is driven by what the detector reports, not only by what the language model prefers.

Now look at "done". Its final normalized score in the third case is 1, because the runner divides every option's product by the largest product among the options. When neither block is detected, both pick-and-place options have affordance 0, so their products are 0, and "done" is left as the largest. But the unnormalized product for "done" was 0.08 × 0.2 = 0.016 in all three cases. Nothing about "done" itself changed. It won because everything else became infeasible.

::: figure {#fig:saycan-done src="case-embodied--saycan-done"}
**"Done" wins without gaining any evidence.** Its raw score (language probability times affordance) stays at 0.016 in every case. Its normalized score climbs from 0.02 to 1 only because the other options' affordances fell to zero when the blocks disappeared from the detections.
:::

An absent object, an object hidden from the camera and a detector miss all give this function the same input: a name missing from a list. So termination shows only that the stop option won the ranking. A caller that treats it as proof that the task was completed has lost exactly the state information it needed to tell those situations apart [[ev:deduction]].

### CALVIN probe: a passing score that ignores the final state

**The counterexample.** The instructions are, first, turn on the LED and, second, open the drawer. We built two traces. In both, the light goes from off to on at step one, and the drawer then opens to a position of 0.13 at step two. In trace A the light stays on while the drawer opens. In trace B the light goes off again during the drawer step [[ev:ours]].

::: table {#tab:calvin-counterexample}
**Two traces, one score.** The released CALVIN evaluator gives both traces full marks, although one ends with the light off. Data: `experiments/embodied/observed.json`. [[ev:ours]]

| Trace | What happens during "open drawer" | Terminal LED | Score |
| --- | --- | --- | --- |
| A | Drawer opens, light stays on | on | 2/2 |
| B | Drawer opens, light goes off | off | 2/2 |
:::

::: figure {#fig:calvin-traces src="case-embodied--calvin-traces" wide}
**What the CALVIN evaluator checks in each trace.** The LED predicate is checked only while "turn on the LED" is the current subtask, and the drawer predicate only while "open the drawer" is. Once the LED subtask succeeds at step one, nothing looks at the LED again. Trace B ends with the light off and still scores 2/2.
:::

The evaluator checked the light's transition during the first subtask and the drawer's transition during the second. It never checked a combined condition on the final scene. Undoing the earlier effect cost nothing.

Three more probes show what kind of evidence the checker uses:

::: table {#tab:calvin-probes}
**Three more CALVIN probes.** Each runs a single instruction through the released evaluator. Data: `experiments/embodied/observed.json`. [[ev:ours]]

| Probe | States (LED, drawer) | Steps | Result |
| --- | --- | ---: | --- |
| LED already on, "turn on the LED" | (on, 0) throughout | 360 | Fails (timeout) |
| Drawer moves to exactly 0.12, "open the drawer" | (off, 0) then (off, 0.12) | 360 | Fails (timeout) |
| Drawer moves to 0.121, "open the drawer" | (off, 0) then (off, 0.121) | 1 | Succeeds at step one |
:::

- An LED that is already on at the start, and stays on for all 360 steps, *fails* "turn on the LED". The predicate looks for a change from off to on, so a goal that was already satisfied cannot pass.
- A drawer displacement of exactly 0.12 fails, and 0.121 succeeds at the first step. This task's predicate uses a strict comparison on the relative change (more than 0.12, not at least 0.12), so threshold predicates have sharp edges.

So the score measures a sequence of **events**: each named change happened while its subtask was current. That matches some requests and not others. A request to *leave the lamp on with the drawer open* needs a check on the terminal state. A request to *keep the lamp on throughout* also needs a persistence condition checked over the intermediate observations [[ev:deduction]].

The counterexample uses an artificial two-instruction trace, not one of the benchmark's scored five-instruction sequences. It tests the released checker on controlled inputs. It does not simulate physics, and it does not claim that any policy would produce trace B.

### What the probe shows and what it does not

The probe shows four things about the released code [[ev:ours]]:

- SayCan's skill choice is driven by what the detector reports, not only by the language score. With fixed language scores, the selection changed from red to green to done as the detections changed.
- CALVIN's sequence score checks each subtask's *transition* when it happens. It does not check that earlier effects persist to the end: undoing the LED still scored 2/2.
- A goal that is already satisfied can fail, because the predicate looks for a change.
- Threshold predicates have sharp edges: 0.12 fails and 0.121 succeeds.

It shows nothing about real performance. It measures grading and selection semantics on constructed examples. There is no learned policy, no physics, no detector and no physical measurement.

## Lessons for harness builders

These are engineering interpretations of the evidence above [[ev:design]]. Each comes with an example outside robotics, because the same mistakes appear in software agents.

**Keep applicability, observed effect and task acceptance as separate records.** Log the inputs to the ranking before the action. After execution, log the evidence that the action had an effect, together with its source and timestamp. Separately, log the user-level acceptance check. When the agent stops, record which of these stages the stop condition used. The cost is extra observations whenever a weak signal is not enough. For example, a design editor may allow a text change (it is applicable), apply it successfully (it had an effect), and then find on re-rendering that the new label overflows its box (it is not acceptable).

**Decide whether each requirement is a transition, a terminal condition or a continuous constraint.** These need different evidence. A transition ("the light was turned on") needs a baseline to compare against. A terminal condition ("the light is on at the end") needs a fresh observation of the final state. A continuous constraint ("the light stays on throughout") needs either a sampling rate for observations or enforcement inside the environment. In software, "a build passed during the run", "the delivered revision builds" and "every published revision builds" are three different promises, and a check that confirms one does not confirm the others.

**Budget for different recovery routes.** After a failure, a harness can repeat the failed action, gather new evidence, or pick another action. Choose among these deliberately. Track when repeated evidence comes from the same sensor, so that correlated errors do not look like independent confirmation. For example, re-running a video consistency judge on the same unrepresentative frame can keep producing a confident acceptance; running it ten times is still one observation.

**Specify what information a deployment can collect.** In the evaluation trace, mark which evidence came from privileged state, from human labels, from learned detectors and from deterministic checks. Then ablate each channel using the substitute you plan to use in deployment, not by simply removing it. For example, a benchmark can read the target page's DOM or a hidden database while the browser agent you actually ship sees only screenshots. A score earned with the first kind of evidence says little about the second.

For more on separating selection, observation and acceptance, see [[cht:case-design]] and [[cht:case-video]].

## Limits of the evidence

- The SayCan and Inner Monologue numbers are reported by their authors, on small sets of instructions. Inner Monologue's disturbances were chosen to exercise recovery.
- The kitchen results include a human observation channel.
- Our probes run the released scoring and checking code on synthetic inputs. They involve no learned policy, physics, detector or physical measurement of performance.

### A next experiment

The following experiment would separate the effects this chapter can only describe. It has not been run [[ev:proposed]].

1. Hold the planner and the skill library fixed.
2. Independently vary two properties of the success channel: how fresh its observations are, and its false-positive rate.
3. Measure unnecessary retries, false completions, the cost of recovery and acceptance at the level of the user's request.
4. Repeat with an explicit terminal condition in the grader. This separates a controller that repairs transient failures from a grader that rewards a condition that was crossed only briefly.

::: takeaways
- "Done" can mean three different things: the stop option won the ranking, a detector saw a change, or the user's request is met. Record which one you have.
- In the released SayCan code, "done" reached a normalized score of 1 while its raw score stayed at 0.016; it won only because the detections made every other option infeasible.
- A harness that computes affordances once, as the SayCan notebook does, cannot react to anything that happens while the plan runs.
- Success feedback and object feedback are complementary (90% with both versus 20% with neither on Inner Monologue's tabletop), but each has its own source and error model, and the kitchen's object feedback came from a human.
- An event-based grader like CALVIN's can give full marks to a trace whose final state violates the request, and can fail a goal that was already satisfied.
- Repeating a check from the same sensor is not independent confirmation.
:::

## Check your understanding

::: exercise
In the SayCan probe, why does "done" get a normalized score of 1 even though its raw product is 0.016?

---

The runner divides each option's product (language probability times affordance) by the largest product among the options. When neither block is detected, both pick-and-place options have affordance 0, so their products are 0. The largest product left is the one for "done", 0.08 × 0.2 = 0.016, and dividing it by itself gives 1.

The 1 therefore reflects only that "done" is the best remaining option. Its own evidence did not change at all across the three cases. The same score would appear if the blocks were absent, hidden from the camera, or simply missed by the detector.
:::

::: exercise
Why can't the Inner Monologue kitchen result tell you how a fully automated system would perform?

---

In the kitchen implementation, the names of visible objects came from a human. The 60.4% success with success and object feedback therefore includes a human observation channel. A fully automated system would replace that person with a detector, which has its own error model: it can miss objects that are there and report objects that are not. Those errors could cause retries or hide failures in ways the human channel did not. To estimate the automated system, you would ablate the human channel using the detector you plan to deploy, not simply remove it.
:::

::: exercise
Write a CALVIN-style predicate for "leave the lamp on with the drawer open". What does it need that the released checker lacks?

---

A suitable predicate is evaluated once, on a fresh observation of the final state after the last step: `led_logical_state == on AND drawer_position > open_threshold`. It is a terminal condition over both objects at the same moment, so it needs no baseline from the start of a subtask.

The released checker lacks this in two ways. It evaluates each subtask's predicate only while that subtask is current, and each predicate is a transition relative to the state recorded when the subtask began. It never evaluates a combined condition on the final scene, which is why trace B, which turns the light off while opening the drawer, still scores 2/2. If the request were "keep the lamp on throughout", the checker would also need a persistence condition evaluated on every intermediate observation, not only at the end.
:::

::: exercise
Give a software-agent example of a transition, a terminal condition and a continuous constraint for the same feature.

---

Take "the build passes". As a transition: "a build passed at some point during the run", which needs a record of the build result at that moment and a baseline showing it failed before. As a terminal condition: "the delivered revision builds", which needs a fresh build of exactly the revision handed to the user. As a continuous constraint: "every published revision builds", which needs a build of each published revision (a sampling rule that covers all of them) or enforcement in the environment, such as a repository rule that refuses to publish a revision whose build fails. A check that confirms the first promise says nothing about the other two.
:::

::: exercise
A success detector reports "failed" three times in a row for the same placement, and the harness retries each time. Why is the third report not much stronger evidence than the first, and what should the harness do instead?

---

If all three reports come from the same camera looking at the same scene, they share the same blind spots. A block that stays hidden from that camera produces the same negative report every time. The reports are correlated, so three of them are close to one observation, and further retries repeat the same measurement error. The harness should either gather evidence another way (a different viewpoint or sensor, or a question to a person), choose a different action, or stop under an explicit stopping rule, and it should record that the repeated reports came from one source.
:::

## Sources

- Ahn et al., [SayCan](https://arxiv.org/pdf/2204.01691) (April 2022, revised August 2022): the kitchen loop (§§3–4), calibration (Appendix D.2) and the plan and execution results (§5, Table 2).
- SayCan [tabletop notebook](https://github.com/google-research/google-research/blob/a0080d35561b0a02504bf303edc4ba7f8011b5f8/saycan/SayCan-Robot-Pick-Place.ipynb) (April 2026 revision; cells 44 and 51) and the [project page](https://say-can.github.io/) describing the separate tabletop release.
- Huang et al., [Inner Monologue](https://arxiv.org/pdf/2207.05608) (July 2022): the feedback channels (§§3–4), the tabletop results (Table 2), the kitchen ablation (Table 3, Appendix A.3) and the sources of success per implementation (Table 4, Appendices A.2–A.3).
- Mees et al., [CALVIN](https://arxiv.org/pdf/2112.03227) (December 2021, revised July 2022), §IV.
- CALVIN [reference evaluator](https://github.com/mees/calvin/blob/fa03f01f19c65920e18cf37398a9ce859274af76/calvin_models/calvin_agent/evaluation/evaluate_policy.py#L89-L177) (September 8, 2025), [official task configuration](https://github.com/mees/calvin/blob/fa03f01f19c65920e18cf37398a9ce859274af76/calvin_models/conf/callbacks/rollout/tasks/new_playtable_tasks.yaml) and [transition predicates](https://github.com/mees/calvin_env/blob/1431a46bd36bde5903fb6345e68b5ccc30def666/calvin_env/envs/tasks.py#L244-L264) (April 29, 2022).
- [[repo:experiments/embodied/README.md|Experiment: what an affordance and a success predicate actually measure]], with the probe script and its recorded output `observed.json`.
