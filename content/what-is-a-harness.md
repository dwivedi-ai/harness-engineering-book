---
summary: >-
  A language model only turns input into output. The harness is the software around it that
  decides what the model sees, turns its proposals into permitted actions, and decides when the
  evidence is good enough to continue, hand off or stop. This chapter defines the harness,
  separates it from the layers it runs through, and shows that many failures blamed on models
  are really decisions the harness made about evidence.
---

A language model on its own does one thing: it takes text (and sometimes images) and produces more text. That is not enough to fix a bug, edit a design or handle a support call. For any of those, something else has to show the model the relevant part of the world, carry out the actions it asks for, keep track of what has happened, and decide when the work is finished. In this book that "something else" is called the **harness**, and the work of designing it is called **harness engineering**.

This chapter builds the idea from first principles. It starts with a real case in which a model produced a reasonable patch and two automated checks still disagreed about whether the patch worked. It then shows a deliberately small agent and points out the decisions hidden in it, gives a working definition, explains the three different things people mean by "harness", and separates the harness from five other layers that usually get bundled together under the word "agent". The last section shows that real systems divide control between model and software in very different ways.

## A story to start with

Matplotlib is a widely used plotting library for Python. A user reported a bug in it: they created a 3D plot, set one of its axes to invisible, and the hidden axes still appeared in the rendered figure.

The bug became one of the 300 tasks in **SWE-bench Lite**, a widely used benchmark for coding agents. Each SWE-bench task is a real GitHub issue from a real Python project. The agent receives the repository at the commit before the fix and the text of the issue. It must produce a patch. The benchmark then grades the patch by running tests that the project's maintainers wrote for the real fix. The agent never sees those tests, so they act as an independent measurement.

An automated repair system called **Agentless** attempted the task. Agentless is not a free-roaming agent. It is a fixed pipeline: it localizes the files that probably need to change, asks a model for several candidate patches, asks the model to write a *reproduction test* that should fail before the fix and pass after it, runs the tests, and ranks the candidates to pick one to submit. Here is what happened on this issue [[ev:reanalysis]]:

1. The system generated several candidate patches.
2. It also generated its own reproduction test. That test created two 3D axes, hid one, and then checked the figure's internal list of axes, expecting the list to shrink to one entry.
3. The patch the system finally submitted took a different approach. It left the hidden axes in the list and simply skipped drawing any axes marked invisible.
4. So the generated test reported a failure: the list still had two entries. The benchmark's grader reported a pass.
5. Matplotlib's own regression test for this bug, written by the project's developers, renders the figure to a PNG image and compares it with a reference image. By that standard, skipping the draw is a correct fix, because the hidden axes no longer appear in the picture. (The study did not run this test on the patch. It reasons from what the test compares [[ev:deduction]].)

::: figure {#fig:matplotlib-observers src="what-is-a-harness--observers"}
**One patch, three observers.** Two checks ran on the submitted patch and disagreed. The generated reproduction test observed the figure's internal list of axes and reported a failure. The benchmark grader ran held-out tests and accepted the patch. The third observer, Matplotlib's upstream test, compares the rendered image, which is what the user cares about. By that standard the patch is correct. The study reasons this from what the test compares; it did not run the test on this patch.
:::

Both the generated test and the upstream test looked at real state in the program. Only one of them looked at the property the user cared about, which is what the figure looks like. The generated test had taken one particular way of fixing the bug (removing the axes from the list) and turned it into a requirement. Any other correct fix, such as not drawing the axes, would fail it.

Notice what did *not* go wrong. The model produced a reasonable patch. Nothing in the story requires the model to be "dumb". The disagreement came entirely from the software around the model: which test got written, which property that test observed, and which signal the system trusted when deciding what to submit. That software is the harness. Deciding which evidence counts is one of its central jobs, and it is the subject of this book.

::: note Where this case comes from
This study replayed Agentless's released selection for all 300 SWE-bench Lite tasks and inspected the generated tests and patches for this issue (`matplotlib__matplotlib-23314`). The replay, and a second Matplotlib case where the disagreement runs the other way, are covered in [[cht:case-coding]] and in [[ch:experiments|Appendix B]].
:::

## A minimal coding agent

To make the idea concrete, here is a deliberately simple coding agent. It is an illustrative sketch, not the code of any product.

```text
task = "Hidden 3D axes still appear in the figure. Fix it."
history = [task]

loop:
    view   = select what the model should see from history      # context
    reply  = model(view, available_tools)                       # proposal
    if reply is a tool call (e.g. run_shell, edit_file):
        check the call is allowed and well-formed                # validation
        result = run it in the repository checkout               # action
        history.append(reply, result)                            # observation
    else if reply says "done":
        run tests on the working tree                            # verification
        if tests pass: submit the patch and stop                 # delivery
        else: history.append("tests failed: ...")
    stop if the step or cost budget is exhausted
```

Every line except the call to `model(...)` belongs to the harness. Even in this toy, those lines contain real design decisions:

- **What the model sees.** The line `select what the model should see` hides a choice. Does the model get the full shell output or a trimmed version? All previous steps, or only recent ones? A summary of old steps? Whatever is left out cannot influence the next proposal.
- **What it can change.** The model can only act through the tools on offer. If the only tool is a shell, every edit is a shell command. If there are purpose-built tools for searching, viewing and editing files, the model works through those instead, and the harness can check each call before running it.
- **What counts as done.** The model saying "done" is not the end. The harness runs tests. But which tests, on which version of the code, and who decided they are the right tests? In the Matplotlib story, the answer to that question decided the outcome.
- **What survives a crash.** Suppose the process dies right after `run it`. When it restarts, does it know the edit already happened? If the action was something with an outside effect, such as submitting a job or sending a message, running it again could do it twice.

::: figure {#fig:four-decisions src="what-is-a-harness--four-decisions"}
**The four decisions inside the minimal agent.** The model call is one step. Everything else is harness: choosing the view, validating and running actions, recording what happened, and deciding whether the evidence is good enough to deliver.
:::

These four questions come back in every chapter of this book. Put briefly: **the harness decides what a model can see, what it can change, what survives an interruption, and what evidence is enough to deliver the work.** Many failures that look like model failures turn out, when traced, to be failures at one of these four points.

## A working definition

The study behind this book uses the following definition:

::: definition Agent harness
An agent harness is the engineered control loop that maps a task and observations into model inputs, turns model outputs into permitted changes to a world, and decides what evidence warrants another step, a handoff or termination.
:::

Each of the three parts of that sentence says something specific.

**"Maps a task and observations into model inputs."** The model never sees the world directly. It sees only what the harness chooses to put in front of it: the task, some instructions, selected history, the results of earlier actions. The harness is the model's only window onto the world, and every window has edges.

**"Turns model outputs into permitted changes."** What the model returns is a *proposal*, not an action. The harness decides whether the proposal is well-formed, whether the user has the right to do what it asks, and how to carry it out. A tool call that the harness rejects never touches the world.

**"Decides what evidence warrants another step, a handoff or termination."** Stopping is a decision like any other, and it needs evidence. The harness has to decide whether the work is done, whether to try again, or whether to hand the work to a person. The model's own statement that it is finished is one piece of evidence, and usually a weak one.

The loop described by this definition does not have to be a simple cycle. It can run once, branch over several candidate artifacts and pick one, or persist across many processes and many days. The study also counts the harness's surroundings as part of the subject whenever changing them changes what the model experiences. For example, a repository that has been made easier to boot and inspect changes what evidence an agent can gather after an edit, even though no harness code changed. [[cht:where-capability-comes-from]] returns to this.

## Three senses of "harness"

Practitioners use the word "harness" at three different scales. When you read about harnesses, it helps to know which one a writer means.

::: table {#tab:three-senses}
**Three senses of "harness".** The same word names a workplace, a control process and a measurement rig.

| Sense | Example | What "harness" refers to |
| --- | --- | --- |
| The engineered workplace | OpenAI's account of [harness engineering](https://openai.com/index/harness-engineering/) | Engineers redesigning a repository, its tests and the observability of the running application so that a coding agent can work in it |
| The agent's control process | Anthropic's [Managed Agents architecture](https://www.anthropic.com/research/managed-agents) | A replaceable process that calls tools and derives the model's context from a durable session record |
| The measurement rig | Princeton's [HAL](https://arxiv.org/abs/2510.11977) | Software that sets up the starting world, runs an agent in it and measures the result |
:::

The first sense is about the environment the agent works in. In OpenAI's account, a team made its application bootable in every Git worktree and exposed user-interface and observability data to its coding agent [[ev:builder]]. The harness, in that sense, is everything the engineers built so that the agent could see the effects of its work.

The second sense is the one closest to this book's definition. In Anthropic's Managed Agents design, the harness is a process that can be stopped and replaced. It reads a durable session record, builds the model's context from it, calls tools, and writes what happened back to the session [[ev:builder]]. [[cht:case-execution]] examines this design in detail.

The third sense is usually called an **evaluation harness**. HAL, for example, runs many agents on standard benchmarks under controlled conditions and reports their scores and costs.

The distinction between the second and third senses matters whenever you interpret a result. The same test suite can be *feedback* inside an agent's loop or a *protected measurement* inside an evaluation harness. If the agent could see and run a test while it worked, then a pass on that test means less, because the agent may have shaped its work to that particular test. A test held back from the agent is better evidence about whether the work is right. In the Matplotlib story, the generated reproduction test was feedback: the system wrote it and used it to choose a patch. The benchmark grader was the protected measurement.

## Six layers around a model

In everyday speech, "the agent" bundles together several jobs. The study separates six of them. For each layer there is a simple question whose answer tells you where that layer's boundary lies.

::: table {#tab:six-layers wide}
**Six layers around a model, and the question that locates each one.** These are analytical boundaries, not deployment units. A single program can implement all six.

| Layer | Boundary question |
| --- | --- |
| **Model** | With the weights and inference settings fixed, which proposals can this inference call generate from these inputs? |
| **Runtime** | Which calls, messages, checkpoints and tool invocations can be scheduled or resumed? The same runtime can host different harness policies. |
| **Execution environment** | Where does work take effect, what is isolated, and what state can change without a model call? A local checkout, a simulated world and a remote renderer give different answers. |
| **Orchestrator** | Who owns routing, fan-out, cancellation and resource allocation? It may be part of one harness, or it may schedule many independent harness instances. |
| **Agentic application** | Who defines the task, the user's identity and rights, the format of the artifact and the acceptance decision? One application can own several of the other layers. |
| **Evaluation harness** | Who resets the world, provisions the agent, holds the grader and reports results? Tools available to the investigator may be unavailable to the acting agent. |
:::

Here is how the six layers map onto the minimal coding agent from earlier:

- The **model** is the `model(...)` call, together with its weights and settings such as temperature.
- The **runtime** is the machinery that schedules model calls and tool runs, records them, and could resume the loop after a crash.
- The **execution environment** is the repository checkout and the shell where edits take effect. It has state of its own: files can change because a test wrote a cache, not only because the model asked for an edit.
- An **orchestrator** appears as soon as you run ten such agents on ten issues, or split one issue across several workers and have to decide who does what and when to cancel.
- The **application** decides that the user wants the figure fixed, who is allowed to merge the patch, and what "fixed" means for this user.
- An **evaluation harness**, such as SWE-bench's grader, runs the held-out tests on a clean copy of the repository after the patch is submitted.

::: figure {#fig:six-layers src="what-is-a-harness--six-layers" wide}
**The six layers, applied to the minimal coding agent.** The harness in this book's narrow sense is not one more box. It is the control policy that runs through the layers: what to show the model, what to permit, and when to stop. The evaluation harness sits outside, with its own reset, grader and report.
:::

These boundaries are for analysis. In practice, a single binary can implement all six. Their value is that they let you locate a decision. When something goes wrong, you can ask which layer made the decision that mattered, and therefore which layer has to change. "The agent picked the wrong patch" might be a model problem, but it might equally be the application's acceptance rule or the evaluation harness's grader.

So where is the harness in this picture? In this book's narrow sense, the harness is not a seventh layer. It is the **control policy that runs through these layers**: what to show the model, what to permit, and when to stop. Parts of it live in the runtime (how history is kept and resumed), parts in the application (what counts as done), and parts in the environment (what can be observed after an action).

## Harnesses differ in who chooses the next step

Real coding systems divide work between the model, the harness software and the environment in very different ways. Four systems examined in this book's coding case study show the range. All four work on the same kind of task: repairing a real repository given an issue.

- **SWE-agent** (described in a 2024 paper) gives the model a set of purpose-built commands for searching, viewing and editing files, plus a shell. The model chooses each next action.
- **mini-SWE-agent** (version 2.4.6) is a deliberately small agent. The model writes ordinary shell commands, and a simple sequential controller runs them one at a time.
- **Agentless** (version 1.5.0) is the fixed pipeline from the Matplotlib story. The application decides the stages; the model fills in each stage.
- **Codex CLI** (version 0.91.0) is OpenAI's command-line coding agent. A session loop handles user messages, dispatches the tools the model requests, supports cancellation and calls the model again.

::: table {#tab:who-chooses wide}
**Who chooses the next step, and what closes the loop, in four coding systems.** Read across a row to see where control sits. The SWE-agent row comes from its authors' paper [[ev:builder]]. The other three are read from released code at the versions named [[ev:source]].

| System | Who chooses the next operation? | What closes the loop? |
| --- | --- | --- |
| SWE-agent (2024 paper) | The model picks a shell command or a purpose-built search, view, edit or submit action | The editor returns a new view of the file, or rejects an invalid edit. Held-out tests grade the submitted change. |
| mini-SWE-agent v2.4.6 | The model picks shell commands; a simple sequential controller runs them | The benchmark configuration asks for a patch and a submission command; the environment recognizes a sentinel string and an exit code |
| Agentless v1.5.0 | The application runs fixed stages: localize, sample patches, generate reproduction tests, test, rank. Models fill in each stage. | A ranking rule picks one candidate. The SWE-bench grader scores it independently. |
| Codex CLI 0.91.0 | The model requests tools; a session loop handles user messages, tool dispatch, cancellation and further inference | The end of a turn yields a result for the user. The application or the user must supply the acceptance criteria. |
:::

At one end of this range, the model drives. It chooses every action, and the harness mostly executes the action and reports what happened. At the other end, the harness is a fixed workflow and the model fills in blanks inside it.

::: figure {#fig:control-range src="what-is-a-harness--control-range"}
**Where control sits.** In SWE-agent, mini-SWE-agent and Codex CLI the model chooses each next operation inside a loop the harness runs. In Agentless the application fixes the sequence of stages and the model fills in each one. Neither end is the right design in general.
:::

Neither end is "the right" design [[ev:deduction]]. A fixed pipeline is predictable, cheap to run many times and easy to measure, which suits a large batch of similar repair tasks. A model-directed loop can follow an investigation wherever it leads, which suits open-ended work in an unfamiliar repository. Which one fits depends on the shape of the task and on what kind of feedback the world can give. [[cht:design-method]] takes this question up in detail and gives a way to choose.

Notice also the right-hand column of the table. Every system needs something that closes the loop, and they close it in different places. SWE-agent's editor rejects invalid edits immediately. mini-SWE-agent relies on the environment recognizing a sentinel. Agentless relies on its ranking rule, and then on an independent grader. Codex CLI ends a turn and leaves acceptance to whoever is using it. In each case, the thing that closes the loop is a harness decision about evidence, which is exactly where the Matplotlib story went wrong.

::: takeaways
- A harness is the control loop around a model. It chooses what the model sees, turns the model's proposals into permitted actions, and decides when the evidence is good enough to continue, hand off or stop.
- Many important failures are disagreements about evidence, not bad model output. In the Matplotlib case, two tests observed different properties of the same patch and reached opposite verdicts; the model's patch was reasonable.
- Four harness decisions recur everywhere: what the model can see, what it can change, what survives an interruption, and what evidence is enough to deliver.
- "Harness" can mean the engineered workplace, the agent's control process, or an evaluation rig. A test that is feedback in one is a protected measurement in another, and a pass means less when the agent could see the test.
- Six analytical layers (model, runtime, execution environment, orchestrator, application, evaluation harness) help you locate which part of a system made a decision, even when one program implements all of them.
- Harness designs range from model-directed loops to fixed workflows. The right choice depends on the work and on the feedback the world can provide.
:::

## Check your understanding

::: exercise
In the minimal coding agent, which lines would you change to make the agent see the rendered figure instead of the list of axes?

---

Two places. First, the actions: the agent needs a tool that renders the figure and returns the image (or a comparison against a reference image), so the line that runs tool calls must be able to execute it. Second, the observation and view: the rendered image has to be appended to `history` and then selected into `view` by the context step, so that the next model call can see it. If you also want the *final* check to look at the picture, change the verification step too, so that "done" triggers a rendering comparison rather than only a test of internal state. The model call itself does not change.
:::

::: exercise
A team reports that its agent "passes 90% of tests". What would you ask to learn whether those tests were feedback or a protected measurement?

---

Ask whether the agent could see or run those tests while it worked, and whether the tests were written before or after the agent's attempt and by whom. If the agent ran them during its loop, or generated them itself, they were feedback, and the agent may have shaped its output to pass them. Ask also whether the tests ran on a clean copy of the result, separate from the agent's working environment, and whether anyone has checked that the tests observe the property users care about. A protected measurement is held back from the agent, run independently after submission, and aimed at the user-visible outcome.
:::

::: exercise
Name one decision in the six-layer table that belongs to the application and not to the model, and explain why the model cannot settle it.

---

The acceptance decision is one example: what counts as "fixed" for this user. The model can propose a patch and even claim it works, but it has no authority to decide what the user requires, and its claim is not independent evidence. Another example is the user's rights. Whether this user may merge to the main branch or publish a video is a fact held by the application (or the systems it trusts), not something the model can infer from its inputs. A model that asserts "the user is allowed to do this" has not made it true.
:::

::: exercise
In the Matplotlib case, the generated test and the upstream test both looked at real program state. Why was the upstream test the better acceptance check?

---

Because it observed the property the user reported: what appears in the rendered figure. The generated test observed an internal list, which is only one possible way of making the axes disappear. Checking the list turned one implementation choice into a requirement, so it rejected a correct fix that left the axes in the list but did not draw them. A good acceptance check measures the effect the user cares about and allows any implementation that produces it.
:::

## Sources

- [[repo:experiments/coding/README.md|Experiment: what a selected patch says about verification]], this study's replay of the Agentless selection, including the Matplotlib cases.
- Agentless v1.5.0 [release](https://github.com/OpenAutoCoder/Agentless/releases/tag/v1.5.0), with the generated tests and patches.
- Matplotlib's [upstream regression test](https://github.com/matplotlib/matplotlib/blob/345d4ca44334c18f844bb3db644437ec4225ec3d/lib/mpl_toolkits/tests/test_mplot3d.py#L22-L31) for the hidden 3D axes, which compares a rendered PNG with a reference.
- OpenAI, [Harness engineering](https://openai.com/index/harness-engineering/) (February 2026), a builder's account of redesigning a repository for a coding agent.
- Anthropic, [Managed Agents](https://www.anthropic.com/research/managed-agents), a builder's account of separating session, harness and environment.
- Kapoor et al., [HAL](https://arxiv.org/abs/2510.11977) (October 2025), an evaluation harness and public leaderboard for agents.
- The coding case study, [[cht:case-coding]], for the sources on SWE-agent, mini-SWE-agent, Agentless and Codex CLI.
