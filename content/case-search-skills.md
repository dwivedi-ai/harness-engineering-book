---
summary: >-
  FunSearch keeps a population of scored programs and Voyager keeps a library of executable skills;
  neither changes model weights, and each admits new items on weaker evidence than it seems. A
  FunSearch program enters the database if it scored on any input, and a Voyager skill enters the
  library after one judged success. Where a result has a cheap certificate, an independent checker
  can settle it: ours verified all 130,816 pairs of DeepMind's released 512-point cap set, found no
  line, and caught a one-point negative control. That proves the set is valid, not that it is
  optimal, rediscoverable or cheap to find.
---

A chat transcript is only one way for past model calls to shape future ones. A harness can also keep the *products* of earlier calls and feed them back: a pool of candidate programs, a library of routines that worked. The model's weights never change, yet the system behaves differently tomorrow because of what it stored today.

This chapter looks at two systems that learn this way. **FunSearch**, from Google DeepMind, keeps a *population* of candidate programs and asks a language model to improve on the best of them. **Voyager**, a Minecraft agent, keeps a *library of executable skills*, pieces of code that once accomplished a task and can now be called again. Comparing what each system lets into its store, and on what evidence, shows what "learning from experience" actually buys a harness, and where it overreaches.

The chapter also explains in full one experiment this study ran: an independent check of a mathematical object that FunSearch released. The check needs no model, no search history and none of FunSearch's code, which makes it the strongest kind of grader a harness can have. It also shows clearly where that strength stops. [[cht:verification]] introduced certificates, and [[cht:context-and-memory]] listed versioned skills among the kinds of information a harness stores; this chapter works through both in two real systems. It follows [[cht:case-context]], which was about what survives compaction of a conversation.

## The question

What survives a model call, and what has to be true before it is admitted? When a system "remembers" a program or a skill, what does that memory prove, and what does it authorize the system to do next?

The second part matters because a stored item is never just a record. A program in FunSearch's database will be shown to the model again and will shape what it writes next. A skill in Voyager's library can be called by every future program. Admitting an item is a decision with consequences, and the evidence behind it should match those consequences.

## Background

### FunSearch

**FunSearch** (Google DeepMind, described in a *Nature* paper in December 2023) uses a language model to search for programs that solve a mathematical problem. You write a program template with one function marked to evolve, plus a function that scores the result. The model proposes new versions of that function; the harness runs and scores them and keeps the good ones. Over many rounds, the stored programs get better.

The model is not asked to solve the problem directly. It is asked to write a short program whose output solves the problem. This makes the result inspectable: you get both the program and the object it builds. One object FunSearch released is a 512-point **cap set** in eight dimensions.

### What a cap set is

A cap set is a collection of points that contains no complete line, where "point" and "line" have a precise meaning.

**Points.** In dimension 8, a point is a list of eight numbers, each 0, 1 or 2. For example, `(0, 2, 1, 1, 0, 0, 2, 1)` is a point. There are 3^8 = 6,561 possible points.

**Arithmetic modulo 3.** Arithmetic on these numbers wraps around at 3: 1 + 1 = 2, 2 + 1 = 0, 2 + 2 = 1. This is the same as taking the remainder after dividing by 3. Points are added and negated one coordinate at a time.

**Lines.** Three distinct points form a **line** when, in every coordinate, their three values add up to a multiple of 3. A simpler way to say the same thing: in every coordinate, the three values are either all the same or all different. (The only ways to pick three values from 0, 1 and 2 with a sum divisible by 3 are 0+0+0, 1+1+1, 2+2+2 and 0+1+2.)

**Any two points fix the third.** Given two distinct points `a` and `b`, there is exactly one point `c` that completes their line: in each coordinate, `c = (-a - b) mod 3`. For example, if `a` has a 0 in some coordinate and `b` has a 1, the third point must have a 2 there (all different); if both have a 2, the third point must have a 2 too (all the same).

**Cap set.** A cap set is a set of points in which no three form a line. Equivalently: for every pair of points in the set, the third point on their line is *not* in the set.

::: figure {#fig:cap-grid src="case-search-skills--cap-grid" wide}
**Lines and cap sets in two dimensions.** Each panel shows the 9 points of the 3 by 3 grid, with coordinates running 0 to 2 left to right and bottom to top. The first three panels show lines: in each coordinate, the three values are all the same or all different, which includes lines that wrap around the edges. The fourth panel shows a cap set of four points with no line. The fifth adds the point (2,2), which completes two lines at once.
:::

In two dimensions, the whole space is a 3 by 3 grid, and the largest cap set has four points; [[fig:cap-grid]] shows one. Notice the last panel: adding a single point completed two lines, one with (0,0) and (1,1), and one with (0,1) and (1,0). A new point can break a cap set in several places at once. The negative control in the experiment later in this chapter shows the same effect.

The mathematical question is how large a cap set can be in a given dimension. FunSearch searched for programs that build large ones and released a 512-point set in dimension 8. For a harness builder, the important property is not the mathematics but the checking: whether a set is a cap set can be decided by a simple, exact computation that does not care how the set was found.

### AlphaEvolve

**AlphaEvolve** (DeepMind, June 2025 technical report) generalizes the FunSearch idea to larger programs and to more than one evaluator. It is discussed briefly below.

### Voyager

**Voyager** (2023) is an agent that plays Minecraft, a game in which a player explores a world made of blocks, gathers materials and crafts tools and items. Voyager proposes its own tasks, writes JavaScript code that controls the player to accomplish them, and saves code that works as reusable **skills** that later code can call. The skills accumulate into a [[g:skill-library]].

### Two terms

Two terms are used throughout this chapter.

[[g:admission]] is the rule that decides whether a new candidate (a program or a skill) enters the stored collection.

A [[g:certificate]] is a piece of evidence that can be checked independently and cheaply, without trusting the process that produced it. A cap set is its own certificate: anyone can check it with a short program.

## How each system works

### FunSearch: selection is the interface to the model

FunSearch's loop has a database of programs at its center. The database is split into several separate subpopulations called **islands**, which evolve independently, and within each island programs that behave alike are grouped into **clusters**.

::: figure {#fig:funsearch-loop src="case-search-skills--funsearch-loop" wide}
**The FunSearch loop.** A sampler builds a prompt from a few prior programs in one island. The model writes a new function body. The evaluator inserts it into the user's template and runs it on the test inputs. If any input produced a usable score, the program is admitted to the database; otherwise it is discarded. No explanation of a failure ever reaches the model.
:::

1. The user supplies a template, a function to evolve, an evaluation function and test inputs. The evaluator scores a seed program, which starts the database.
2. A sampler pulls a prompt from one island: a few prior programs, ordered by score. It asks the model for new continuations of the function [[ev:source]].
3. The evaluator extracts the function body from the model's output, inserts it into the template and runs it on the inputs [[ev:source]].
4. If the program is admitted, it can appear as an example in *future* prompts. This is how the search improves: better programs become the examples the model imitates.

**The model never reads a critique of why a candidate failed** [[ev:source]]. No error message, failing input or reviewer comment is sent back. Selection alone steers it: what the model sees next is decided entirely by which programs were kept and which were chosen for the prompt.

### Voyager: one success becomes callable behavior

This describes the July 2023 code snapshot [[ev:source]]. Voyager has three roles: a curriculum agent that picks tasks, an action agent that writes code, and a critic that judges whether a task succeeded.

::: figure {#fig:voyager-loop src="case-search-skills--voyager-loop" wide}
**The Voyager loop.** The curriculum agent proposes a task. The action agent writes a JavaScript routine, which runs in the game. The critic judges the resulting state. On failure, its critique goes back to the action agent for another attempt within a fixed budget. On success, the routine becomes eligible for the skill library. The library feeds back in two separate ways: retrieval shows the code of a few similar skills to the action agent as examples, and execution makes every stored skill callable by the program that runs in the game.
:::

1. A **curriculum agent** proposes a Minecraft task from world observations and past progress.
2. On reset, the **action agent** gets the task, a structured world observation, context and retrieved skills. It writes a JavaScript routine that runs in the game.
3. The controller records events, updates its memory of what is in each chest, and gets a success decision or a critique.
4. The next attempt's prompt uses the most recent program, new observations, the critique and retrieved skills. Past conversations are kept separately. Each task has a fixed retry budget.
5. Code that succeeds becomes eligible for the skill library.

Unlike FunSearch, Voyager does send the model an explanation of failure: the critique. And unlike FunSearch, what it stores is not just an example to imitate but code the system will run.

## What the evidence shows

### What FunSearch admits and how it selects

The admission and selection code must be read together [[ev:source]]:

- **Admission.** The evaluator collects numeric scores for the inputs that ran successfully, and registers the candidate if that collection is nonempty. A program does not need to succeed on every input. A program that crashes on four inputs and scores on a fifth is admitted.
- **Grouping and ranking.** A program's behavioral signature, which decides its cluster, is its sequence of scores sorted by input key. Its scalar rank, however, uses only the score for the *last inserted* key. So two programs with the same rank can behave very differently on other inputs, and the order in which inputs were registered decides which score counts.
- **Sampling.** The sampler picks an island, weights clusters by scalar score at a temperature that changes over time, and favors shorter programs within a cluster. Programs appear in the prompt in ascending score order, so the best example comes last. Periodically, the weaker half of the islands is reset with founder programs taken from the surviving islands.

A database entry is therefore evidence of performance on *some* evaluated inputs. That is fine for a search, where a partially working program can still be a useful example. It is not fine as a production promotion gate [[ev:deduction]]. To use a scheme like this to decide what ships, define which inputs are mandatory, and keep the identity of every input with its result, including the failures.

### What the public release does not show

The *Nature* paper describes an asynchronous, distributed search. The public code, a February 2024 snapshot, does not implement that [[ev:source]]:

- The language-model and sandbox implementations are placeholders, to be filled in by whoever runs it.
- The example launcher calls the samplers one after another, with a comment noting that the first one loops forever unless they run in parallel.
- The database code explicitly does not handle a program whose evaluation returns late, after its island has been reset.

A production version would need candidate IDs, population generations, a policy for late evaluations, resource limits and a working isolation boundary for running untrusted generated code. The public code establishes the *selection semantics*, meaning which programs get in and which get shown, not the full behavior of the system in the paper.

### Checking a FunSearch result independently

This section explains the certificate experiment in full. It was conducted on 10 December 2026 [[ev:reanalysis]].

::: source-note
`03-case-studies/search-and-skills.md` (line 66) calls this check "our reproduction", while the experiments index (`experiments/README.md`) lists it under "Re-analyses of real external data". This chapter uses the re-analysis label, because the check re-counts an artifact someone else released and does not rerun FunSearch.
:::

#### The question

FunSearch released a 512-point cap set in eight dimensions, as a text file in its public repository. Can that result be verified with a checker that shares nothing with the system that produced it?

For harness design, this is the ideal grader. It is **cheap**: a short script runs it. It is **exact**: the answer is yes or no, with no judgment involved. And it is **independent** of everything that produced the result: the model, the search history, any generated heuristic and FunSearch's own evaluator. A grader that shares a component with the producer can share that component's bugs; this one cannot. It also keeps working if any of those components change. A new model, a new evaluator, rewritten search code or a different execution framework would all leave the check exactly as valid as before, because it never used them.

#### How the checker works

The checker, [[repo:experiments/certificate/check.py|check.py]], is about 50 lines of Python. It does four things in order:

::: figure {#fig:checker src="case-search-skills--checker" wide}
**The independent checker.** The released file passes four checks in order: its SHA-256 hash matches the pinned value, every row has eight values in {0, 1, 2}, all 512 rows are distinct, and for every one of the 130,816 pairs the third point on their line is absent from the set. The negative control replaces one point and goes through the same uniqueness and line tests. Nothing from FunSearch's model, search or evaluator is used.
:::

1. **Fetch one pinned file and check its SHA-256.** The script downloads `n8_size512.txt` from DeepMind's repository at one specific commit (`cc53f274…`) and checks that the file's SHA-256 hash equals a value written into the script. A hash is a short fingerprint of the file's exact bytes; any change to the file changes it. This guarantees that everyone who runs the check is checking the same bytes, even if the repository changes later. If the hash does not match, the script stops.
2. **Validate the shape.** Each line of the file is parsed as a list. The script checks that every point has exactly 8 coordinates and that each coordinate is 0, 1 or 2.
3. **Check that all rows are unique.** It checks that there are exactly 512 points and that no point appears twice. A set with duplicates would contain fewer than 512 distinct points, so it would not be the claimed object.
4. **Test every pair.** It puts all points in a hash set for fast lookup, then goes through every unordered pair of points `a` and `b`. For each pair, it computes the third point on their line, `(-a - b) mod 3` in each coordinate, and checks whether that point is in the set. If it is, the pair is a *violating pair*: the set contains a full line.

The core of step 4 is short enough to quote:

```python
def third_point(a, b):
    return tuple((-x - y) % 3 for x, y in zip(a, b, strict=True))

def count_bad_pairs(points):
    members = set(points)
    pairs = 0
    bad = 0
    for a, b in itertools.combinations(points, 2):
        pairs += 1
        if third_point(a, b) in members:
            bad += 1
    return pairs, bad
```

There are 512 × 511 / 2 = 130,816 unordered pairs. Checking pairs is enough, because every line contains three pairs, and any one of them reveals the line. It is also much cheaper than checking every group of three points, of which there are about 22 million [[ev:deduction]].

#### The negative control

A checker that always printed "0 violating pairs" would also pass the released set. To show that the checker can detect a line, the script runs a **negative control**: an input built to fail. After checking the released set, it replaces the last point with the third point on the line through the first two points, `third_point(points[0], points[1])`. The altered set therefore contains a complete line by construction.

The altered set has the same number of points (512), all still distinct and all properly shaped. So the shape and uniqueness checks would not tell it apart from the released set. Only the line test can. The script asserts that the altered set is still unique, and that the line test finds at least 3 violating pairs.

#### The result

The script printed the following output, which the experiment README records. No separate output file is committed, but the check is deterministic and reruns in seconds.

```text
released: 512 unique rows, 130816 pairs checked, 0 violating pairs
altered:  512 unique rows, 130816 pairs checked, 57 violating pairs
```

::: table {#tab:certificate-result}
**The independent check of the released cap set.** Counts printed by `check.py`; the altered set is the negative control. [[ev:reanalysis]]

| Input | Unique points | Pairs checked | Violating pairs |
| --- | ---: | ---: | ---: |
| Released set | 512 | 130,816 | 0 |
| Altered set (one point replaced) | 512 | 130,816 | 57 |
:::

The released file is a valid 512-point cap set in dimension 8. The negative control confirms that the checker detects lines.

The count is of violating **pairs**, not lines. Each complete line contributes three violating pairs, one for each pair of its points. This explains the number 57 [[ev:deduction]]. The 511 points kept from the released set are part of a cap set, so they contain no line among themselves; every line in the altered set must pass through the new point. Since 57 = 3 × 19, the new point completed 19 lines with pairs of existing points, not just the one line it was built to complete. This is the same effect as the last panel of [[fig:cap-grid]], in a larger space.

#### How to reproduce it

Run `python3 check.py` in `experiments/certificate/` with Python 3.10 or later (the script uses `zip(..., strict=True)`, which needs 3.10). To run offline, download the file yourself and pass its path: `python3 check.py /path/to/n8_size512.txt`. The hash check still applies, so a wrong file is rejected. The online and offline commands gave identical output.

#### What the check shows and what it does not

The check supports one strong claim: **validity**, also called feasibility. A valid 512-point cap set in dimension 8 exists, and here it is. That claim survives any change to the model, evaluator, search code and execution framework.

It says nothing about four other claims that are easy to confuse with validity. When you design graders, keep all five apart:

::: table {#tab:claims wide}
**Five claims about a search result, and what each would need.** Only the first is established by the certificate check.

| Claim | What it asserts | What would establish it | Established here? |
| --- | --- | --- | --- |
| Validity (feasibility) | The released object meets the definition | An independent check of the object | Yes |
| Optimality | No larger object exists | An upper bound | No |
| Rediscovery | The search would find such an object again | Running the search again | No |
| Search cost | What it took to find it | A separate measurement of compute and time | No |
| Generalization | The method works in other dimensions | Separate tests in those dimensions | No |
:::

A software analogue of a cap-set certificate might be a minimized failing input plus a patch that can be replayed: anyone can run the input before and after the patch and see the failure disappear, without trusting whoever wrote the patch. Many results have no such check. Subjective visual quality, for instance, usually has no complete, cheap certificate.

### AlphaEvolve broadens the search space

AlphaEvolve's June 2025 technical report describes changing sections of larger programs, evolving a population against one or more user-provided evaluators, and using evaluators of different cost to allocate work [[ev:builder]]. This widens the space of candidate changes well beyond one function.

The burden on the user stays the same, though. The user still has to express performance, correctness and resource limits well enough to drive the search, because the search optimizes whatever the evaluators measure. Optimize runtime on one workload and a fast special case that only handles that workload may win. Test on a different workload distribution before claiming general speed. This study did not independently reproduce AlphaEvolve's infrastructure or its reported discoveries.

### Voyager's two skill interfaces

Voyager's skill library is used in two ways that are easy to confuse [[ev:source]]:

::: table {#tab:two-interfaces}
**Two ways Voyager's skill library reaches a task.** Retrieval decides what the model is shown; execution decides what the running program can call.

| Interface | What it does |
| --- | --- |
| **Retrieval** (vector index) | Finds skill *descriptions* by similarity to the task and returns the code of a bounded set as prompt examples |
| **Execution** library | Concatenates all stored skills and shared primitives so the generated program can call any of them |
:::

So a skill the model was never shown can still be callable at runtime: generated code that calls it by name will reach it. Four separate properties therefore need four separate tests: retrieval recall (are the relevant skills shown?), runtime symbol resolution (does a call reach the intended code?), skill correctness (does the skill do what its description says?) and dependency compatibility (do the skills it calls still behave as it expects?).

Two storage details also matter [[ev:source]]. The manager can overwrite an existing skill with the same name, so a later, different routine can replace one that earlier code depended on. And the library is stored in two places, a vector collection for retrieval and a dictionary of skills; the code checks that the two have the same *count* of entries. That is weaker than checking that their *contents* match, or writing to both atomically. Two stores with equal counts can still hold different skills.

### What Voyager's critic accepts

The critic receives structured observations: the inventory, the surrounding environment and the state of chests [[ev:source]]. If an error event occurred, the automatic check is disqualified at that point. Otherwise the default automatic critic judges the observations against the task. After a reported success, the code is eligible for the skill library.

The weakness is that a routine that reached the goal *once* may depend on things that will not hold next time: what was in the inventory, where the player stood, or incidental features of the world at that moment. Voyager has some compensation. On failure, it can optionally roll back blocks it placed. And a recovery path resets the bot's inventory, equipment and position from earlier observations [[ev:source]]. Neither is general world rollback. The controller also changes the game's time and difficulty at episode boundaries.

These are properties of the harness and of its **privileged access** to game state: it can read the exact inventory, change the time of day and reset the player's position. They matter when transferring the approach to agents that see only a camera image, or to physical robots, where no such reset exists and the world cannot be read directly.

### Voyager's reported results

The authors report more exploration and item acquisition than their baselines [[ev:measured]]. Their ablations separately remove the curriculum, the skill library and iterative prompting, to show what each contributes. Read these results in the context of their game tasks, GPT-based agents, skill primitives and observations.

Note also what the metric rewards. A measure like "distinct items discovered" rewards exploration: doing many different things. A fulfillment task with a required order, or with an irreversible [[g:side-effect|side effect]], needs a different objective. A library that helps an agent explore is not, by that evidence, a library that helps it complete a specific job reliably.

## Lessons for harness builders

The two systems answer the same design questions differently. The last column gives the question to test before adopting either approach [[ev:design]].

::: table {#tab:search-skills-lessons wide}
**Design decisions in FunSearch and Voyager.** The last column is the test to run before adopting either approach in your own harness.

| Design decision | FunSearch | Voyager | Test before adopting |
| --- | --- | --- | --- |
| What to remember | Programs and input-specific scores | Executable skills, descriptions, task history and world state | Can the stored item be re-validated against a new environment? |
| What counts as progress | Better solutions accumulate in an archive | The agent can do more things from a changing state | Does progress survive a world reset? |
| What a success authorizes | More sampling near that candidate | Admission to a callable library | What independent check is required before shared use? |
| What the next model call sees | Selected, ordered prior programs | Task, selected code, recent observations and critique | Does what the model sees match what is actually callable or changeable? |
| What can be verified independently | Some outputs admit a finite certificate check | A capability needs trials from different starting conditions | What range of starting states makes reuse credible? |
:::

Four practical rules follow [[ev:design]]:

- **Decide what a stored item proves.** "Scored on some inputs" and "worked once" are weaker than they look. Make the admission rule state the evidence it requires.
- **Keep the evidence behind an admission:** which inputs ran, which failed, and in what state the world was. Without it, you cannot later tell a sound item from a lucky one.
- **Separate what the model is shown from what it can call.** Test retrieval and execution separately, because a skill can be callable without being shown and shown without being correct.
- **Where a cheap certificate exists, check it independently,** with a checker that shares nothing with the producer. Keep validity, optimality, rediscovery, cost and generalization as separate claims.

### An open experiment

The study proposes, but has not run, the following experiment [[ev:proposed]]. Label each skill with its API version, preconditions, required resources and observed effects. Then test retrieval and execution separately on held-out starting states, meaning starting states not used when the skills were admitted. Some regressions would point to bad selection (the right skill was not shown); others to an invalid skill (the skill was shown and called but no longer works). The cost is stricter admission, which could exclude genuinely new skills whose preconditions are not yet fully understood.

::: source-note
`03-case-studies/search-and-skills.md` (line 127) cites `research-notes/open-questions.md` for this experiment, but that file has no entry about labeling or testing skills. The chapter describes the experiment from the case study alone.
:::

## Limits of the evidence

The FunSearch analysis reads the February 2024 public code, in which the model and sandbox are placeholders [[ev:source]]. It establishes selection semantics, not the production system described in the paper.

The cap-set check verifies one released artifact [[ev:reanalysis]]. It says nothing about search cost, optimality or other dimensions.

The AlphaEvolve claims rest on its technical report alone [[ev:builder]].

The Voyager findings come from the July 2023 code and the authors' own experiments in Minecraft, with GPT-based agents and privileged game state [[ev:source]] [[ev:measured]].

::: takeaways
- FunSearch and Voyager both learn without changing model weights, by storing products of earlier calls; what they store, and what it takes to get in, decides what the system learns.
- FunSearch admits a program if it produced a usable score on any input, and ranks it by the score of the last inserted input, so a database entry is evidence of performance on some inputs only.
- Voyager admits a skill after one judged success, and a routine that worked once may depend on inventory, position or incidental world state that will not recur.
- What the model is shown and what it can call are different interfaces: in Voyager, retrieval shows a few similar skills while execution makes every stored skill callable, so test them separately.
- An independent certificate check is the ideal grader: our checker verified all 130,816 pairs of DeepMind's released 512-point cap set with no model or FunSearch code involved, found no line, and caught a one-point negative control with 57 violating pairs.
- A certificate proves validity only; optimality, rediscovery, search cost and generalization are separate claims that need separate evidence.
:::

## Check your understanding

::: exercise
In FunSearch, what does it mean that a program is in the database? Would that be a good rule for promoting code to production?

---

It means the program produced a usable numeric score on at least one of the evaluation inputs. It may have crashed on all the others. Its rank comes from the score on the last inserted input only. For a search, this is reasonable: a partially working program can still be a useful example for the model to build on.

As a production gate, it is too weak. A promotion rule needs a defined set of mandatory inputs that the program must pass, and it should keep the identity and result of every input, including failures, so that a reviewer can see exactly what the program was tested on.
:::

::: exercise
Explain why checking all 130,816 pairs of points is enough to prove that the released set contains no line, and why the negative control is needed.

---

Any two distinct points determine exactly one third point on their line, `(-a - b) mod 3` in each coordinate. If the set contained a line, each of its three pairs would have its third point in the set, so checking every pair would find it. There are 512 × 511 / 2 = 130,816 pairs, and none had its third point in the set, so the set has no line.

The negative control shows that the checker can actually detect a line. A buggy checker that never reported a violation would also print 0 for the released set. The control replaces one point with the third point of the first two, keeping 512 distinct, well-formed points, so only the line test can distinguish it. The checker found 57 violating pairs.
:::

::: exercise
The altered set has 57 violating pairs, but the script only planted one line. Where do the other violating pairs come from?

---

Each complete line contributes three violating pairs, one for each pair of its points. The 511 unchanged points come from a cap set, so they contain no line among themselves, and every line in the altered set must pass through the new point. 57 = 3 × 19, so the new point completed 19 lines: the one it was built for, plus 18 others formed with pairs of existing points. A single added point can complete many lines at once, as the two-dimensional example in the cap-set figure shows on a small scale.
:::

::: exercise
A colleague says: "The independent check proves FunSearch found the best possible cap set in dimension 8, and that it would find it again." What is wrong with this?

---

The check proves validity only: the released file is a 512-point set with no line. Optimality, meaning that no larger cap set exists in dimension 8, would need an upper bound, which is a mathematical proof, not a check of one set. Rediscovery would need running the search again and seeing whether it finds a set of this size. The check also says nothing about how much compute the search used, or whether the method works in other dimensions. These are separate claims that need separate evidence.
:::

::: exercise
In Voyager, the model is shown the code of a few retrieved skills, but the running program can call every stored skill. Describe two different failures this creates, and the test that would catch each.

---

First, the right skill may not be retrieved, so the model writes its own, possibly worse, version of a routine that already exists. A retrieval-recall test catches this: for tasks with a known useful skill, check whether that skill appears in the prompt.

Second, the program may call a skill the model was never shown, or a skill that was overwritten by a later routine with the same name. The call resolves at runtime, but the behavior may not match what the model expected. A runtime symbol-resolution and correctness test catches this: check which code each call actually reaches, and validate that code against its description from varied starting states.
:::

::: exercise
You want to adopt a Voyager-style skill library for a fulfillment agent that ships orders. What would you require before admitting a skill?

---

One judged success is not enough, because the routine may depend on the inventory, location or incidental state of that one run. Require trials from a range of different starting states, and record each skill's preconditions, required resources, the tool or API version it was written against, and its observed effects. Revalidate after tools or the environment change.

Also choose a different objective from Voyager's. Voyager's results reward exploration, measured by things like distinct items discovered, but a fulfillment task has a required order and irreversible side effects. The admission test should check that the skill completes the specific job correctly, without unintended changes, not that it does something new.
:::

## Sources

- Romera-Paredes et al., [FunSearch](https://www.nature.com/articles/s41586-023-06924-6) (*Nature*, December 2023), the paper describing the distributed search.
- FunSearch public code, February 2024 snapshot: [entry point and launcher](https://github.com/google-deepmind/funsearch/blob/cc53f274237d7ab05c19df939edbc1f9616a7c19/implementation/funsearch.py#L27-L68), [sampler](https://github.com/google-deepmind/funsearch/blob/cc53f274237d7ab05c19df939edbc1f9616a7c19/implementation/sampler.py#L40-L62), [evaluator and admission](https://github.com/google-deepmind/funsearch/blob/cc53f274237d7ab05c19df939edbc1f9616a7c19/implementation/evaluator.py#L115-L155), [sandbox placeholder](https://github.com/google-deepmind/funsearch/blob/cc53f274237d7ab05c19df939edbc1f9616a7c19/implementation/evaluator.py#L88-L101), [programs database: scores, signatures, island resets](https://github.com/google-deepmind/funsearch/blob/cc53f274237d7ab05c19df939edbc1f9616a7c19/implementation/programs_database.py#L49-L168) and [sampling](https://github.com/google-deepmind/funsearch/blob/cc53f274237d7ab05c19df939edbc1f9616a7c19/implementation/programs_database.py#L191-L297).
- [Released 512-point cap set](https://github.com/google-deepmind/funsearch/blob/cc53f274237d7ab05c19df939edbc1f9616a7c19/cap_set/n8_size512.txt), the file checked in this chapter.
- [[repo:experiments/certificate/README.md|Experiment: independent check of a released search result]] and its [[repo:experiments/certificate/check.py|checker script]].
- [AlphaEvolve technical report](https://arxiv.org/html/2506.13131v1) (DeepMind, June 2025), §§2.1–2.4.
- Wang et al., [Voyager](https://arxiv.org/abs/2305.16291) (May 2023, revised October 2023), for the experiments, ablations and limitations.
- Voyager code, July 2023 snapshot: [control loop](https://github.com/MineDojo/Voyager/blob/55e45a880755d0c8c66ca7fb5fe7962ac8974f89/voyager/voyager.py#L165-L296), [curriculum, training loop and recovery](https://github.com/MineDojo/Voyager/blob/55e45a880755d0c8c66ca7fb5fe7962ac8974f89/voyager/voyager.py#L295-L365), [skill library](https://github.com/MineDojo/Voyager/blob/55e45a880755d0c8c66ca7fb5fe7962ac8974f89/voyager/agents/skill.py#L52-L127) and [critic](https://github.com/MineDojo/Voyager/blob/55e45a880755d0c8c66ca7fb5fe7962ac8974f89/voyager/agents/critic.py#L27-L137).
- Related chapters: [[cht:context-and-memory]] for the authority of stored skills and other information, [[cht:verification]] for certificates and verifiers, and [[cht:case-context]] for what survives compaction.
