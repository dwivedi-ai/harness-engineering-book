---
summary: >-
  A multi-shot video harness has to carry continuity (who is where, what each prop looks like,
  whether an action finished) from one shot to the next, and it has to check that the continuity
  survived the cut. Three research systems keep that state in three places: a catalog of engine
  assets, conditioning a generator was trained to accept, and descriptions of how earlier clips
  ended. Three experiments show what checks can and cannot see: a script audit catches staging
  gaps before rendering, sparse frame sampling misses short defects entirely, and requiring two
  video judges to agree cuts the number of bad deliveries but not their rate.
---

Imagine two shots. In the first, a performer sets a cup down beside a window. In the second, a reverse angle (the camera now faces the other way) shows another performer picking the cup up. A video generator can produce each clip so that it looks fine on its own. The two clips can still disagree with each other: about the cup, about the window, about where the performers stand, or about whether the first action ever finished. While the clips sit side by side in a folder, nobody notices. The cut, the point where the edit jumps from one clip to the next, puts them back to back and makes every disagreement visible.

This is the design problem of [[cht:case-design]] with two additions. The first is time: a defect can exist for a quarter of a second and nowhere else in the clip. The second is cost: each generation is expensive and stochastic, so a harness cannot afford to keep regenerating until something looks right, and two attempts at the same shot never come out the same.

This chapter asks where a harness should keep continuity information so that it survives the cut, and how to check that it did. It first explains the vocabulary of shots, takes and timelines, and then three research systems that keep continuity in three different places: FilmAgent in a catalog of engine assets, VideoDirectorGPT in conditioning that its generator was trained to accept, and MVAgent in descriptions of how earlier clips actually ended. It then reports three experiments this study ran. The first audits FilmAgent's released shooting scripts before any rendering. The second tests which defects a frame sampler can see at all. The third replays published model judgments on 1,069 pairs of videos to ask whether two agreeing judges make delivery safe. The chapter ends with a record design for intents, takes and timelines, and a set of checks to run when a cut is approved.

## The question

Go back to the two shots. Three kinds of continuity are at stake. **Identity**: the second shot must show the same performers and the same cup. **State**: the cup is on the sill, not in a hand, and the first action did finish. **Geometry**: who stands where relative to the window, now that the camera has turned around. A harness that generates shots one at a time has to carry these facts from the first generation into the second. After rendering, it has to observe whether they survived.

So the question has two halves: **where should a harness keep continuity information so it survives the cut, and how do you check that it did?** The first half is about state. Some record has to hold the fact that the cup is beside the window, and the next generation has to receive it in a form the generator can use. The second half is about observation. A video is a sequence of frames. An observer that looks at only some of them, or that only compares two takes with each other, may never see the failure that matters.

## Background

### Five terms

Video production has its own vocabulary, and a video harness needs it to name its records precisely.

- **Shot.** One continuous clip from one camera setup.
- **Cut.** The edit point where one shot ends and the next begins. Continuity errors show up at cuts, because the viewer sees the end of one shot and the start of the next back to back.
- **Take.** One generated attempt at a shot. Generators are stochastic, so two takes from the same inputs differ. A producer may compare several takes and keep one. A take plays the role that a candidate patch plays in [[ch:case-coding]]: one attempt among several, from which the harness or a person must select.
- **Conditioning.** Inputs given to a generator to steer it, such as reference images, layouts or embeddings (the numeric vectors a model uses internally to represent an entity). Conditioning is the channel through which a harness passes continuity into a new generation.
- **Timeline.** The edit itself: which take is used, which part of it, where it sits, and what transitions (such as a dissolve, where one shot fades into the next) surround it.

### Three systems

The chapter compares three research systems. Each makes a different bet about where continuity should live.

**FilmAgent** (paper January 2025) turns a short idea into a scene that is staged and filmed in a 3D virtual set built in the Unity game engine. Several language-model roles take part, named after a film crew: a director, a screenwriter, the characters and a cinematographer. They write and revise a *shooting script*, a structured file that says, for each line of dialogue, who speaks, where every character stands, what actions they perform and which camera films it. Every location, position, animation and camera in that script has to come from a catalog of assets that already exist in the Unity project. Unity then plays the scene.

**VideoDirectorGPT** (preprint September 2023, project at COLM 2024) splits video generation into a planner and a generator. GPT-4 acts as a "video planner": it writes scene descriptions, decides which entities recur across scenes, and draws a layout (a box for each entity) for frames of each scene. A generator called Layout2Vid then renders the video. Layout2Vid was trained to accept those layouts and to reuse one shared representation for each recurring entity.

**MVAgent** (preprint September 2026) wraps a frozen *reference-to-video* model: a generator that produces a clip from text plus reference images, whose weights MVAgent does not change. Around it, MVAgent keeps reference images of characters and places, and writes down how each clip actually ended so that the next shot can start from there.

::: table {#tab:video-systems wide}
**Three video systems and where they keep continuity.** Read across a row to see what persists from one shot to the next, where feedback can change the work, and what kind of evidence this study had about the system.

| System | What persists across shots | Where feedback acts | Evidence available |
| --- | --- | --- | --- |
| FilmAgent | A catalog of Unity locations, character identities, staged positions, animations and cameras. A shooting script selects from them. | Text critiques and domain rules revise dialogue, actions and camera notes before filming. | Inspected Python, archived shooting scripts, documented Unity handoff, and an author evaluation. |
| VideoDirectorGPT | Scene descriptions, entity and background groupings, frame layouts and shared conditioning representations. | The planner supplies conditions to a generator trained to use them. | Paper and project description, including the generator mechanism. An automatic repair loop on rendered shots is not established. |
| MVAgent | Persistent portraits and scene views, per-shot references, and descriptions of how earlier clips ended. | Rendered shots inform later shots. During training, sibling candidate renders give local credit for prompt construction. | September 2026 preprint and its reported experiments. We did not inspect a runnable implementation or reproduce generation. |
:::

These are architectural decisions about controllability, and each one buys something at a price.

A **catalog** makes identity persistent in scene state. Each character identity comes from the catalog, so a character cannot drift into a different face between shots. But the catalog also limits which actions are possible. If no animation for "hand the cup over" exists, no script can ask for it.

**Shared embeddings** influence generation without expressing a complete world state. A shared representation for the cup encourages the generator to draw the same cup in every scene. Nothing in it says that the cup is on the sill rather than in a hand.

**Propagating rendered outcomes** means passing a description of what actually happened in shot N into the inputs for shot N+1. This lets errors through: if shot N went wrong, the error becomes part of the starting state for N+1. But it also lets a later shot respond to what really happened, instead of what the plan said would happen.

::: figure {#fig:continuity src="case-video--continuity" wide}
**Where continuity lives in three systems.** FilmAgent keeps identity and staging in a fixed catalog that the script selects from. VideoDirectorGPT passes layouts and shared representations to a generator trained to accept them. MVAgent records how each rendered shot ended and builds the next shot's references from that record. Each choice trades control for flexibility in a different way.
:::

## How it works

### FilmAgent: from dialogue to a camera take

**What was inspected.** Commit `16c1ce0b553e30eff90ff1274e8a8a63c1d548a3` of the FilmAgent repository, dated August 26, 2026, contains the legacy FilmAgent project and a separate project called Video-Claw. Everything in this chapter refers to the legacy project. The paper, dated January 22, 2025, describes the original experiment. The code and the paper differ in places, and those differences matter if you try to reconstruct the older result [[ev:source]].

FilmAgent runs five stages. The first four happen in Python and produce the shooting script. The fifth happens in Unity.

::: figure {#fig:filmagent src="case-video--filmagent" wide}
**FilmAgent's five stages.** The Python stages compile a brief into a staged world, write and review the script, choose cameras and translate the model's words into engine asset names. Each stage leaves a JSON file. The lower row shows what each stage records or risks. The last stage runs in a separately distributed Unity project that this study did not rerun.
:::

**Stage 1: compile the brief into a staged world.** FilmAgent does not start with dialogue. It first writes character profiles and a scene outline. The driver then looks up the valid positions in the chosen location, and each position record encodes, among other things, whether a character can sit there. The screenwriter role receives a local list of available actions and a description of the current scene, so it writes against what the set actually offers. Assertions check scene or dialogue counts at some stage boundaries. Each stage writes a JSON file, so you can open the intermediate plan and inspect it. These files expose work in progress. They give only limited evidence about crash recovery or about two writers changing the plan at once [[ev:source]]. ([[cht:execution-and-recovery]] explains what a [[g:checkpoint]] has to record before a run can safely resume from it.)

**Stage 2: limit each role's authority.** In the first script review, any action outside the known action set forces another revision, within a budget of iterations. A director prompt can accept a corrected script. In a later review by the character roles, the speakers and the number of dialogue entries must survive, and only the revised line content is copied back into the authoritative scene. So the dialogue specialist can improve what the characters say, but it has little power to disturb staging: who stands where and who does what [[ev:source]].

There is one catch. When stage one runs out of iterations, it writes the latest revised script anyway. A filename such as `scenes_5.json` therefore means the workflow advanced. It does not certify that the director accepted the script. A downstream stage, or a person browsing the folder, cannot tell an accepted script from one that was written because the budget ran out. The same pattern appears in the Agentless ranker in [[ch:case-coding]], whose output does not say which selection condition was relaxed. A harness that advances on a budget should record *why* it advanced.

**Stage 3: choose one camera prescription per entry.** The code calls the same cinematographer prompt twice to get two initial proposals. Reviews then work on the annotated script and on text descriptions of the available cameras, and a final choice is written back. Neither proposal gets an independent view of the render. The camera choice is made and judged entirely in text [[ev:source]].

The paper specifies at most three collaboration iterations. The inspected test driver sets the first two review limits to three and the camera review limit to four. Reproducing the paper's numbers would require finding its original configuration [[ev:source]].

**Stage 4: translate model vocabulary into engine vocabulary.** The model writes in its own words. The engine needs exact asset names. A cleanup step maps each name to a similar known one, drops gestures that conflict with the character's current state, and may pick at random among numbered variants of an animation or a camera [[ev:source]]. This narrows what reaches the engine, which is the point. It also carries two risks:

- A near spelling can map to an unintended gesture.
- A dropped action can produce a structurally valid scene that is missing a dramatic beat.

Neither risk leaves a trace in the final script. To explain or reproduce a take, save the original proposal, the resolved asset IDs and the random choices.

**Stage 5: realize time in a separate engine.** The documented handoff combines the script, the character profiles and per-line speech audio (produced by text-to-speech) with a separately distributed Unity project. An operator opens the scene and starts playback. Each line plays for as long as its spoken audio lasts. So a change in delivery speed can change the pacing of the scene while the script text stays identical [[ev:docs]]. The Python path that this study verified ends at the script. We did not rerun Unity, and we did not observe any repair that an agent started after watching playback. In the inspected code, every review happens before filming.

### VideoDirectorGPT: control through a trained interface

VideoDirectorGPT makes the interface between planner and renderer unusually explicit. It works in three steps:

1. GPT-4 assigns consistency groups (which mentions across scenes refer to the same entity or background) and supplies bounding boxes for eight frames per scene. A bounding box is a rectangle that gives an entity's position and size in a frame. The boxes can be interpolated into denser layouts for the frames in between.
2. The generator, Layout2Vid, uses one shared representation for each recurring entity and background, so the same dog is conditioned on the same representation in every scene.
3. Layout2Vid's guided spatial attention accepts layout tokens (the boxes, encoded as inputs to the generator), while text conditions describe the scene.

There is a model dependency here. The layout works only because Layout2Vid was trained to read it. A harness cannot get comparable geometric control by forwarding boxes to a generator that has no input for them [[ev:deduction]]. And even with that input, a box constrains location and scale. Contact between objects (is the hand touching the cup?), identity under occlusion (is it the same person after they pass behind a pillar?) and state changes (is the cup now empty?) can stay ambiguous.

### MVAgent: feeding each shot's outcome into the next

MVAgent proposes a different architecture around its frozen reference-to-video backend. It works in four steps:

1. For a recurring environment, clips in which the camera moves through the space provide a library of viewpoints that later shots can use as references.
2. An observer records how each previous clip ended.
3. A transition agent turns that recorded state into action references and spatial references for the next shot.
4. During training only, several candidate prompts for the same shot are rendered from a shared shot state and judged locally. The chosen candidate continues the training episode. These sibling renders give the prompt-writing policy credit for each local decision.

**At inference there is one policy output per final shot, with no best-of-K selection and no repair after generation.** (Best-of-K means generating K takes and keeping the best one.) The loop connects shot N's result to shot N+1's input. It never reshoots shot N. This changes the marginal cost of a shot, since each shot costs one generation. It also means a bad early decision can persist: later shots adapt to it rather than fix it.

The three systems close different loops. FilmAgent's feedback acts entirely on text, before filming. VideoDirectorGPT's planner hands conditions forward and does not, on the evidence available, look at the result. MVAgent looks at each result, but only to shape the next shot. None of the three, as described, has a step that inspects a rendered cut and sends a shot back for another take [[ev:deduction]]. [[ch:where-capability-comes-from]] discusses how MVAgent's training-time branching differs from what it does at inference.

## What the evidence shows

::: source-note
The case study labels all three of this study's video experiments "our reproduction". The experiments index classifies the script audit and the judge replay as re-analyses of released data, and the frame-sampling probe as a [[g:demonstration-by-construction|demonstration by construction]]. This chapter uses those more specific labels.
:::

### FilmAgent: group versus solo pipelines

The FilmAgent authors compared their full multi-agent pipeline with a staged solo pipeline, which works through the stages without the multi-agent collaboration. They chose 15 prompts that were feasible in their environment and used GPT-4o [[ev:measured]].

::: table {#tab:filmagent-eval}
**FilmAgent's own evaluation.** Aggregate scores on 15 prompts with GPT-4o, out of 5. [[ev:measured]]

| Pipeline | Aggregate score |
| --- | ---: |
| Group (multi-agent collaboration) | 3.98/5 |
| Staged solo | 3.04/5 |
:::

Action accuracy came from 50 sampled actions, scored on a different scale before normalization. Plot and camera appropriateness improved in the group condition.

Read the comparison with care. It changes three things at once: the feedback available, the number of model calls and the total amount of work. A fixed-cost alternative (a solo pipeline given the same budget of calls) or an unconstrained production domain would test different claims. The result shows that this collaborative pipeline scored higher than this solo pipeline on these prompts. It does not isolate the value of the critique itself.

### Our audit of FilmAgent's released scripts

The FilmAgent repository includes the shooting scripts its two pipelines produced. Because a shooting script is structured data, some staging errors can be found in it without rendering anything. This study counted them [[ev:reanalysis]].

**Question.** FilmAgent generates shooting scripts that Unity later stages. Which staging inconsistencies can a harness catch from the script alone, before it opens a renderer? And do the released collaborative and solo arms differ on those checks? Catching problems here is cheap. A rendered frame is expensive to produce and harder to inspect than a field in a JSON file.

**Data.** The archived FilmAgent project at the commit inspected above. We audited, read-only, the two arms that are distributed in the same cleaned shooting-script format, all 15 numbered topics in each, for 30 scripts in total. In the repository the solo arm's folder is called `no interation` (sic). A third arm, which uses chain-of-thought prompting, stores its scripts in another schema and was not audited.

**Pairing.** Can topic 7 of one arm be compared with topic 7 of the other? Partly. The published drivers for the two arms contain identical ordered lists of 15 ideas, and both select the idea at index `ID - 1`. So archived topic IDs can be paired by intended premise. But each arm generates its own dialogue and camera prescription, and neither the drivers nor the model-call wrapper establishes matched random seeds for the archived runs. The two hard-coded topic IDs in the snapshot also differ, so running both driver files once with their defaults would compare different prompts.

**Checks.** The unit of the audit is a *dialogue entry*: an entry in a scene that names a speaker. Each entry carries a map of current positions (which character stands on which named mark) and a list of actions.

::: table {#tab:audit-checks}
**The three structural checks.** Each check fires on one dialogue entry. An entry can trigger more than one check.

| Check | Fires when |
| --- | --- |
| Speaker missing a position | The speaker is absent from the entry's current-position map |
| Shared position | Two distinct characters have the same named position in that entry |
| Empty actions | The entry's action list is empty |
:::

Counts can overlap. And because the checks run per entry, one persistent state can be counted several times: if two characters share a mark for six consecutive lines, that is six flagged entries.

**How it ran.** The audit program, `film_script_audit.py`, reads each script directly from Git at the pinned commit with `git show`, so it needs no working checkout, no model key, no Unity install and no video generator. For each of the 15 topics in each arm it walks every scene and every entry, skips entries without a speaker, and applies the three checks. Git may need network access to fetch missing file contents on the first run. The recorded run used a previously fetched repository that held all 30 script files locally.

**Results.**

::: table {#tab:audit-results wide}
**Audit of the released FilmAgent scripts.** All 15 topics in each arm, counted per entry. [[ev:reanalysis]]

| Released arm | Scripts | Scenes | All entries | Dialogue entries | Speaker missing a position | Shared position | Empty actions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Full collaborative pipeline | 15 | 45 | 404 | 402 | 0 | 0 | 0 |
| Solo staged pipeline | 15 | 45 | 375 | 373 | 1 | 6 | 2 |
:::

::: figure {#fig:audit src="case-video--audit"}
**Flagged dialogue entries in the released FilmAgent scripts.** The collaborative arm triggered none of the three checks in 402 dialogue entries. The solo arm triggered all three in 373. The counts are per entry, can overlap, and can count one persistent staging decision more than once.
:::

::: source-note
The audit folder (`experiments/visual/`) contains the audit program but no saved output file. The counts above come from the experiment's README, and they agree with the case study and the experiments index. They could not be checked against a committed data file.
:::

Two examples show what the checks catch (numbering is one-based within each archived script):

- Solo topic 13, scene 2, entry 6: Jade speaks, but the position list names only Max, Blaze and Sky. The action list is also empty. This single entry triggers two checks.
- Solo topic 2, scene 3, entry 1: Alex and Lily both occupy Position 1.

**How to read it.** Three cautions apply.

- Pairing scripts by topic is supported, because both drivers use the same ordered list of premises. Matched random seeds and exact generation [[g:provenance|provenance]] are not verified.
- Some flagged cases may be intentional. A character can speak from off screen on purpose. A null action can be a legitimate still beat. Two characters can share a mark deliberately, and six consecutive entries can inherit one staging decision.
- The audit does not measure on-screen continuity, and it does not show that deliberation between roles caused the difference between the arms.

**What it shows.** A valid file format can hide a missing link between a speaking role and a staged actor. Every solo script parsed. Each entry had the fields the schema requires. Yet in one entry the person speaking had no place on the set. A check that runs on the structured script finds this before anything is rendered. Logging these relationships also lets an editor decide whether an exception is intentional, such as off-screen narration or a shared mark.

**What it does not show.** It says nothing about rendered quality. The numbers measure three structural properties of the released examples; there were no new generations, Unity renders, frame inspections or preference judgments. It says nothing about cost, because calls and tokens per arm are unknown. It does not cover the chain-of-thought arm. And it does not reproduce the original study's human action-accuracy metric, which assesses a different property.

### MVAgent: a small similarity gain

On ViMax-Bench, the benchmark the MVAgent paper evaluates on (the study does not describe its tasks), MVAgent's authors report an overall global ViCLIP similarity of 0.5689 for MVAgent against 0.5571 for ViMax, the baseline system, using the nominal pairing of Gemini 3 Pro as orchestrator and Veo 3.1 as video generator [[ev:measured]]. ViCLIP is a model that embeds video and text in a shared space, so the similarity between embeddings can serve as an automatic [[g:proxy|proxy]] for consistency and adherence. The authors identify the baseline scores as coming from the earlier study.

These are author-reported results over 35 stories using a similarity proxy. They leave three things unresolved: drift in the provider's model versions between the two studies, uncertainty in individual decisions, and the quality of the delivered edit as a viewer would judge it.

The paper also reports a training comparison, but that comparison uses a separate configuration with a Qwen orchestrator. Mixing the two comparisons would wrongly attribute the headline (Table 1) difference to policy training.

### Which defects can a frame sampler see?

Video reviewers, human or model, often inspect a handful of sampled frames instead of every frame. The judge runner in the next experiment, for example, gives each judge at most eight frames per clip on its ordinary path. A sampled frame can only show a defect if the defect is on screen at that moment. This experiment asks which short defects a sampling policy can miss entirely, and where a harness should place its samples [[ev:demo]].

**Setup.** This is a demonstration by construction: synthetic clips with planted defects, built so that the only thing that can cause a miss is where the samples fall.

- Three ten-second clips at 24 frames per second, so 240 frames each. The frames are tiny (32 by 18 pixels, grayscale). The clips are encoded with FFV1, a lossless codec, into a Matroska container and then decoded back. All sampling policies run on the decoded bytes, as a real reviewer would.
- The scene changes at frame 120: the background brightness jumps, so frames 0 to 119 form one shot and frames 120 to 239 form the next. A small moving object on a separate row keeps each shot from being static.
- A four-pixel marker stands in for a required persistent graphic, such as a logo that must stay on screen. A defect is a dropout: the marker disappears for six frames.

::: table {#tab:sampling-fixtures}
**The three clips.** Each clip is 240 frames with a cut at frame 120. The defect is a six-frame dropout of the marker.

| Fixture | Marker dropout |
| --- | --- |
| Clean (control) | None |
| Around cut | Frames 117–122 |
| Inside shot | Frames 151–156 |
:::

The detector knows exactly where the marker is and reads its pixels, so detector error cannot explain a miss. Three sampling policies were compared:

- **Broadly spaced:** six frames at 0, 48, 96, 144, 192 and 239.
- **Cut-focused:** six frames at 0, 118, 119, 120, 121 and 239.
- **One frame per second:** every 24th frame (ten frames per clip), tried at all 24 possible starting offsets, or *phases*. Phase 0 samples frames 0, 24, 48 and so on; phase 9 samples frames 9, 33, 57 and so on.

Two checks validate the fixture. The clean control must produce no detections. And the decoded bytes must equal the original frame sequence exactly, which also confirms the frame count and order before the detector runs; the probe asserts that the frames the detector flags are exactly the planted ones. The program, `probe.py`, creates the movies in a temporary directory, decodes them, checks them and deletes them. It calls no model services and processes no user media. It was run with FFmpeg 9.0.2 and CPython 3.15.2.

**Results.** The counts are exact for these fixtures.

::: table {#tab:sampling-results wide}
**What each sampling policy saw.** "Hits" counts sampled frames that fell inside the dropout. The last column counts how many of the 24 one-frame-per-second phases include at least one dropout frame. [[ev:demo]]

| Fixture | Missing frames in full decode | Hits in six broadly spaced samples | Hits in six cut-focused samples | One-frame-per-second phases exposing a miss |
| --- | ---: | ---: | ---: | ---: |
| Clean | 0 | 0 | 0 | 0 / 24 |
| Six frames around cut | 6 | 0 | 4 | 6 / 24 |
| Six frames inside shot | 6 | 0 | 0 | 6 / 24 |
:::

::: figure {#fig:sampling-timeline src="case-video--sampling-timeline" wide}
**Sample positions against the two planted dropouts.** Each row is one sampling schedule over a 240-frame clip. The red bands mark the two dropouts; each sits in its own test clip, but both clips share the same frame numbers and cut, so one timeline shows both. The broadly spaced samples straddle both dropouts without touching either. The cut-focused samples land four times on the dropout at the cut and never near the one inside the shot. A once-per-second schedule hits one dropout or the other, or neither, depending only on its phase.
:::

::: figure {#fig:sampling-results src="case-video--sampling-results"}
**What each policy caught.** Broad sampling missed both defects. Cut-focused sampling caught the dropout at the cut and missed the one inside the shot. One frame per second caught each dropout in only 6 of its 24 possible phases. No policy raised a false alarm on the clean clip.
:::

Why exactly 6 of 24? A once-per-second sampler with phase *p* looks at frames *p*, *p* + 24, *p* + 48 and so on. A defect that covers six consecutive frames contains six different frame numbers, and their remainders when divided by 24 are six different values. Each of those values is the phase of exactly one schedule that will land on the defect. So for any contiguous six-frame defect, 6 of the 24 phases see it and 18 do not [[ev:deduction]]. For the dropout at the cut (frames 117 to 122) the catching phases are 21, 22, 23, 0, 1 and 2. For the dropout inside the shot (frames 151 to 156) they are 7 through 12.

This gives two practical rules. First, if the phase is chosen uniformly at random for each review, the review catches a contiguous six-frame defect with probability 6/24, assuming the detector recognizes every affected frame. Second, if the phase stays fixed across repeated reviews, the blind interval stays exactly where it was. Reviewing the same clip again with the same schedule tells you nothing new about the frames it skipped.

**What it shows.** Broad sampling missed both defects. Cut-focused sampling caught the one near the cut and missed the one inside the shot. The design implication is to match the cost of a check to what it looks at. A frame-level test for a known overlay is cheap enough to run on every frame, so run it on every frame. Spend expensive semantic review, by a model or a person, on intervals that the cheap check flagged and on the frames around cuts.

**What it does not show.** It does not measure real-world miss rates; those need a sample of real defects and real reviewers. It does not cover defects that need motion or audio to identify (a stutter, a lip-sync error), which a sampled frame cannot show even when it overlaps them; those need a different observation channel. And it says nothing about generation quality. It also complements the FilmAgent audit: the audit examined structured inputs to filming, while this experiment examines observation of the output.

### Can two video judges decide when to deliver a take?

A video harness often generates two takes and must then decide among three actions: deliver one, send both to human review, or generate another. A common idea is to ask a model to act as judge, and to require two different model judges to agree before delivering automatically. This experiment asks whether that agreement rule actually reduces bad deliveries [[ev:reanalysis]].

**Data.** **GenAI Arena** is a public website run by Jiang et al. where community voters see two outputs from different generative models for the same prompt and vote for the left one, the right one, a tie, or "both bad". The authors released 1,069 of these video pairs, with the human vote, as part of a benchmark for model judges. The videos come from an older population of six video generators. The task asks about whole clips and the prompt. It has no annotations for editability, an approved prior take, a specific cut, dialogue timing or audio preservation.

**Judges.** The two named judges with the highest video scores in the authors' September 2024 results table: GPT-4o and Gemini 1.5 Pro. Each judge received the prompt and the two clips and answered with one of four verdicts: A better, B better, both good (a tie), or both bad. This is a retrospective comparison of two strong entries on archived outputs. No model was called for this study.

**Reconstruction.** We joined two sources published separately by the same team. The first is the GitHub archive of each judge's results, which records the judge's response, its parsed vote, the human label, the example index and a correct/incorrect flag. The second is the Hugging Face file with the prompt, the two generator names, the two media URLs and the human vote. We checked all 1,069 indices, prompts and human labels against both archives, and parsed every judge response with the released extraction rule. Every published correctness flag matched. The row counts give 518/1,069 (48.46%) correct for GPT-4o and 494/1,069 (46.21%) for Gemini, which reproduces the authors' published video scores without calling a model. The data contain 214 distinct exact prompt strings and 2,138 distinct media URLs. Identical media bytes under different URLs remain possible. The committed derivative, `votes.csv`, holds only the row index, a hash of the exact prompt, the generator labels and the votes. The analysis program, `judge_agreement.py`, recomputes every number below from it; an optional mode downloads the pinned sources (about 4.6 MB), verifies their SHA-256 digests and rebuilds the table.

**Delivery rules.** A single judge *selects* (delivers automatically) when its parsed response names A or B. The consensus rule selects when both judges name the same side. Every other outcome, including a tie, a "both bad" verdict, an unparseable answer or a disagreement, routes the pair to review.

**Details of the judge interfaces that affect the numbers.** These come from reading the released runner at its pinned revision [[ev:source]].

- The parser credits a generic equality token, `[[A=B]]`, as correct for either human tie category. Gemini emitted that token twice, both times on pairs where the human picked a side.
- One Gemini result was unparseable. It stays in the denominator.
- The runner reads its frame limit from a top-level configuration field with a default of eight. The published configuration puts 16 under a nested key with a misspelled name, so the runner never sees it. The ordinary image-input path therefore uses at most eight sampled frames per clip.
- A video-capable wrapper receives the video path instead. The GPT-4o wrapper uses the May 2024 model ID. The Gemini wrapper accepts the original video, and the model registry selects a mutable "latest" model name.

So this reconstructs the public driver, but the records do not fingerprint the media that either historical provider actually saw. Differences between the two judges mix differences in observer, model and [[g:adapter|adapter]].

**Results.** The table partitions each rule's automatic selections by what the human voted, keeping both human tie categories.

::: table {#tab:judge-rules wide}
**Effect of the delivery rule on 1,069 judged video pairs.** The last four columns partition the selected pairs. [[ev:reanalysis]]

| Selection rule | Auto-selected / all 1,069 | Chose human winner | Chose opposite winner | Human voted tie | Human voted both bad |
| --- | ---: | ---: | ---: | ---: | ---: |
| GPT-4o alone | 944 (88.3%) | 482 | 143 | 121 | 198 (21.0% of selected) |
| Gemini 1.5 Pro alone | 1,025 (95.9%) | 482 | 193 | 132 | 218 (21.3%) |
| Both choose the same side | 725 (67.8%) | 395 | 92 | 91 | 147 (20.3%) |
:::

::: figure {#fig:judge-delivery src="case-video--judge-delivery"}
**Agreement cuts the number of bad deliveries, not their rate.** Top: all 1,069 pairs, split into those each rule delivered automatically (by the human vote on each) and those it sent to review (gray). Bottom: the share of delivered pairs on which humans voted "both bad". Requiring both judges to agree delivered fewer pairs, so fewer bad ones, but about one in five deliveries was still a pair humans rejected outright.
:::

**Agreement cuts the number of bad deliveries, not their rate.** GPT-4o alone picked a winner on 944 pairs, and humans voted "both bad" on 198 of them. Requiring Gemini to agree cut automatic selections to 725, of which 147 still had a "both bad" vote. The fraction moved from 21.0% to 20.3%. It barely changed.

**What the extra reviews caught.** Every pair the consensus rule delivers, GPT-4o alone would also have delivered, so the difference between the two rules is exactly the pairs that the agreement requirement sent to review instead. Relative to GPT-4o alone, requiring agreement sent an extra 219 pairs to review. Those reviews would have intercepted 51 "both bad" votes and 51 choices opposite to a human winner. They would also have delayed 87 choices that matched the human winner and 30 ordinary ties. No cost or outcome of that hypothetical review was recorded.

::: figure {#fig:extra-reviews src="case-video--extra-reviews"}
**The 219 extra pairs that the agreement rule sent to review.** Each square is one pair that GPT-4o alone would have delivered but the two judges did not agree on. About half held a real problem (a pair humans rejected, or a pick opposite to the human's). The other half were acceptable deliveries that the rule delayed.
:::

So agreement works here mainly by deferring more work. It lowered the count of bad deliveries because it lowered the count of deliveries.

**A tempting but wrong accuracy number.** Among the pairs where the human picked a winner, the consensus rule agreed with the human in 395 of 487 cases, or 81.1%. It is tempting to call this the accuracy of the delivery gate. But that denominator leaves out the 238 rows where the rule still delivered a pick although the human picked neither side (91 ties and 147 "both bad"). Calling 81.1% the accuracy of an automatic delivery gate reports the wrong quantity. The question a delivery gate must answer is "of what I delivered, how much should not have been delivered?", and its denominator is everything delivered.

**Uncertainty.** The difference in "both bad" fractions among selected pairs was −0.70 percentage points (consensus minus GPT-4o). To put an interval around that, we used a paired bootstrap clustered by prompt. Pairs that share a prompt are not independent, so the bootstrap resampled the 214 exact-prompt groups with replacement, kept all rows and both judges' outputs within each selected group, and recomputed both rules' fractions on each of 10,000 replicates, with a fixed random seed. The statistic is weighted by vote row. The 95% percentile interval for the difference was −2.00 to +0.58 points: the data cannot distinguish the two rules' bad-delivery rates. For the consensus rule alone, the interval for the "both bad" fraction was 16.29% to 24.46%.

**Position asymmetry.** Both judges did better when the human's winner was shown second (in position B) than when it was shown first (in position A).

::: table {#tab:judge-position}
**How often each judge recovered the human's winner, by position.** [[ev:reanalysis]]

| Human winner | Count | GPT-4o recovered | Gemini recovered |
| --- | ---: | ---: | ---: |
| A | 325 | 190 (58.5%) | 157 (48.3%) |
| B | 375 | 292 (77.9%) | 325 (86.7%) |
:::

The published confusion counts support this asymmetry. But each exact clip pair appears in only one orientation, so we cannot tell how many verdicts would flip if the *same two clips* swapped sides.

**Judges rarely say "both bad".** Humans voted "both bad" on 231 rows. On those rows the judges almost always picked a side anyway.

::: table {#tab:judge-both-bad}
**What the judges said when humans voted "both bad" (231 rows).** [[ev:reanalysis]]

| Judge | Called both bad | Picked a side | Ordinary tie | Invalid |
| --- | ---: | ---: | ---: | ---: |
| GPT-4o | 21 | 198 | 12 | 0 |
| Gemini 1.5 Pro | 12 | 218 | 0 | 1 |
:::

This is the mechanism behind the main result. A comparative judge answers "which of these two is better?" When both judges readily name a winner, adding a second relative vote does little to supply the missing absolute quality bar. A vote for one side is not evidence that either clip meets every production constraint.

**What it shows.** Comparing two takes and deciding whether to accept either one are different tasks with different loss functions. A judge can correctly pick the less objectionable take while the audience wants another attempt. Agreement between two comparative judges does not turn a relative verdict into an absolute one.

**What it does not show.** It does not capture sampling variability beyond treating prompts as exchangeable; unknown voter identity, generator family, synonymous prompts and crowd participation can add dependencies the bootstrap ignores. It cannot measure human inter-rater reliability, because the release has one vote per distinct URL pair. And it adds nothing new to the record: there was no film playback, no human recruitment and no fresh model call.

**A better evaluation design** [[ev:proposed]]. For an editorial harness, use a representative held-out set and collect three separate decisions for each pair: which candidate better expresses the brief; whether either clears the delivery bar; and which time interval supports a requested repair. Calibrate the judges on known bad/bad pairs and on acceptable but equally liked pairs. Record:

- the conditional bad-delivery rate (bad deliveries as a share of deliveries);
- avoidable bad deliveries per incoming request;
- human review minutes;
- the cost of another take.

A reviewer who sees only the disputed cases cannot estimate quality on the cases that were accepted automatically. So randomly review some agreements as well, and keep that sampling probability so the estimate can be weighted correctly. A production calibration set could also replay each pair in both orders, count the verdicts that flip direction, and put both presentations in the same resampling group.

## Lessons for harness builders

### Persist intent, takes and timeline separately

A video harness has to answer three different questions about any shot: what was it supposed to show, what did each generation actually produce, and what is in the edit right now? Those answers change at different times and for different reasons, so keep them in three kinds of record [[ev:design]].

::: table {#tab:records}
**Three records for a video harness.** Each has its own lifetime: intents change when the story changes, takes accumulate with every generation, and timeline occurrences change with every edit.

| Record | Contents |
| --- | --- |
| Intent (one per shot) | Required identity, prop state, action and camera. |
| Take (one per generation) | Ordered references, model revision, request ID, asset hash, measured duration, and evidence about how it ends. |
| Timeline occurrence | Chosen take, media range, placement, transitions and audio. |
:::

Several practical rules follow from keeping them apart.

- A producer may deliberately keep an imperfect take and adjust the next shot to fit it. Keep the gap between intent and observed end state visible until someone resolves it. If the take record says the cup ended in a hand while the intent says it ended on the sill, that difference should stay on record until a person accepts it or a new take removes it.
- Stage changes to the edit and keep the previously approved take available, so a rejected change can be undone without regenerating anything.
- If a generation job times out, reconcile the provider request before paying for a second expensive take. A timeout does not tell you whether the provider is still rendering the first one. The take record's request ID is what lets you ask. This is the [[g:indeterminate-outcome]] problem of [[ch:execution-and-recovery]], with a render bill attached.

The inspected research systems do not establish a common recovery contract across commercial providers.

### Invalidate only what depends on a change

When a reference changes, only the things that used that reference need to be redone. Suppose you replace shot 3 and the replacement changes a prop's appearance. That might invalidate the conditioning of shot 4 (which started from the end of shot 3), the audio cue that crosses the cut from 3 to 4, and a flashback in shot 7 that shows the same prop. Rerendering "everything from shot 3 onward" costs money and may erase an approved performance in a shot that never depended on the change [[ev:design]].

::: figure {#fig:invalidation src="case-video--invalidation" wide}
**Two ways to react to a replaced shot.** Rerendering everything after shot 3 throws away shots 5 and 6, which never used anything from shot 3. Following the dependency graph invalidates only what used the changed reference: shot 4's conditioning, the audio cue across the 3/4 cut and the flashback in shot 7.
:::

To make this possible, let the dependency graph name its edges concretely: which reference images each take used, which continuity assertions span which cuts, and which media ranges each timeline occurrence draws from. This is [[g:invalidation]] in the sense of [[ch:context-and-memory]], applied to media.

### Keep time coordinates explicit

"Use frames 40 to 100 of take 3b" sounds unambiguous, but an editor has to track four different ranges for one clip. **OpenTimelineIO** (OTIO), an open interchange format and library for editorial timelines, names them separately [[ev:docs]]:

1. the range of media the take actually has available;
2. the trim requested from it (the source range);
3. its position in the parent track;
4. the visible range, which includes any transitions that overlap neighboring clips.

The distinctions matter in practice. A five-frame dissolve may need extra frames beyond a nominal trim, because during the dissolve both clips are on screen. So a clip that exactly fills its target duration can still be unusable at that edit, if the take has no spare frames for the transition to draw on.

::: figure {#fig:time-ranges src="case-video--time-ranges"}
**Four ranges for one clip, as OpenTimelineIO names them.** The take provides some media, and the edit trims part of it. The trimmed part sits at a position in the track. A dissolve at the cut makes extra frames visible beyond the trim. If the take has no frames there, the clip fills its slot and still fails at the transition.
:::

### Check at approval time

The experiments above show that a single observation (a few sampled frames, or a comparative vote) can miss what matters. The table below lists four questions to ask when a cut is approved, the smallest observation that answers each, and what that observation can still miss [[ev:design]].

::: table {#tab:approval-checks wide}
**Checks at approval time (proposed guidance).** Each question needs its own observation, and each observation has its own blind spot.

| Question at approval | Minimal observation | What the observation can miss |
| --- | --- | --- |
| Did the renderer deliver the intended media? | Decode the asset, count frames at its stated rate, check required audio streams, align measured and requested ranges. | A technically correct file can show the wrong action. |
| Is each promised event present? | Match the beat to an interval of the clip. Inspect frames around entry, completion and any occlusion. | A keyframe can contain a cup while the requested handoff never happens. |
| Does the cut preserve what the story needs? | Compare exit and entry evidence for the same entity, prop and location, relative to the intended camera change. | High global similarity can reward an inappropriately repeated viewpoint. |
| Does it work as a sequence? | Review playback with sound, timing, cuts and enough surrounding context. Use blind human preference where intent is subjective. | Per-shot ratings can miss a line landing after a reaction, or dialogue covered by the wrong cut. |
:::

Automatic quality metrics need the same care. **VBench**, a benchmark suite for video generators (CVPR, June 2024), explicitly identifies a trade-off between static-looking consistency and motion, and measures dynamic degree (how much happens on screen) alongside temporal properties such as consistency [[ev:measured]]. A clip in which nothing moves scores well on consistency. So:

- For a shot that calls for movement, measure identity *and* action completion.
- For an intentional jump cut, grade only the story properties that must persist across that cut.
- Save the judge's inputs and the timestamps it saw with each score, so a reviewer can see what was actually observable.
- Run cheap frame-level checks densely, and spend expensive semantic review on intervals and on the frames around cuts.

The same questions apply to still design work, where pixels, object identities and user intent also come apart; see [[ch:case-design]].

## Limits of the evidence

- The FilmAgent evidence is source inspection, the authors' 15-prompt evaluation, and our audit of the JSON scripts. We did not render in Unity.
- VideoDirectorGPT is covered from its paper and project page. MVAgent is a preprint, and its numbers are author-reported. We ran neither.
- Our sampling experiment uses synthetic clips and a detector that knows where the marker is. Real miss rates need real defects and real reviewers.
- Our judge experiment reuses archived judgments on an older population of six generators, with no editing-specific annotations.
- The record design and the approval checks are proposals.

::: takeaways
- Continuity can live in a catalog (FilmAgent), in trained conditioning (VideoDirectorGPT), or in observed outcomes passed forward (MVAgent). A catalog fixes identity but limits which actions are possible. Trained conditioning steers generation but does not state the whole scene. Passing outcomes forward lets a later shot respond to what happened, but it also lets errors persist.
- A file that advanced the workflow is not proof of acceptance. FilmAgent writes the latest script when its iteration limit runs out, so record why each stage advanced.
- Structured scripts can be checked before rendering. The released solo FilmAgent scripts contained a speaker with no position, six shared positions and two empty action lists; the collaborative scripts contained none.
- Forwarding a layout gives control only if the generator was trained to accept it, and even then a box does not settle contact, occlusion or state.
- Sparse frame sampling can miss short defects entirely: six broad samples missed both six-frame dropouts, and a once-per-second schedule saw each in only 6 of 24 phases. Check cheap properties on every frame, sample densely around cuts, and vary the phase.
- Two agreeing judges reduce the count of bad deliveries mainly by deferring more work (198 to 147), not by improving the rate (21.0% to 20.3%). Deciding which take is better and deciding whether either is good enough are different questions.
- Keep intents, takes and timeline occurrences as separate records, and invalidate only what depends on a change.
:::

## Check your understanding

::: exercise
MVAgent's loop is "closed", yet it never reshoots a shot. What does that mean for the cost of an early mistake?

---

The loop is closed only in one direction: the observer records how shot N ended, and the transition agent builds shot N+1's references from that record. Nothing sends shot N back for another take, and at inference there is no best-of-K selection. So each shot costs one generation, which keeps the marginal cost low, but an early mistake is never repaired. It becomes part of the recorded state that every later shot starts from. Later shots adapt to it, so the cost of the mistake is carried forward through the rest of the sequence, and fixing it after the fact means regenerating the shot and everything that depended on it.
:::

::: exercise
Why can't a harness add box-level control to any video generator by sending it bounding boxes?

---

Because the control comes from the generator, not from the message. VideoDirectorGPT's boxes work because Layout2Vid was trained with guided spatial attention that accepts layout tokens. A generator without such an input has nowhere to put the boxes; at best they become text in a prompt that the model was never trained to follow geometrically. Even with a trained input, a box constrains only location and scale, so contact between objects, identity under occlusion and state changes can remain ambiguous.
:::

::: exercise
A six-frame defect sits inside a shot. Which sampling policy in the temporal experiment catches it, and how often?

---

Neither six-frame policy catches it. The broadly spaced samples (frames 144 and 192) fall on either side of the dropout at frames 151 to 156, and the cut-focused samples cluster around frame 120. The once-per-second schedule catches it in 6 of its 24 phases (phases 7 through 12). With a uniformly random phase, a single review catches it with probability 6/24, assuming the detector recognizes every affected frame. With a fixed phase, it is caught on every review or on none. The better design is to run the cheap marker check on every frame, which catches it every time.
:::

::: exercise
Replacing shot 3 changes a prop's appearance. Which later items should be invalidated, and which should not?

---

Invalidate whatever used the changed reference: the conditioning of shot 4 if it started from shot 3's end state, the audio cue that crosses the cut between shots 3 and 4, and any later shot that shows the same prop, such as a flashback in shot 7. Do not invalidate shots that never used shot 3's references or that prop, such as shots 5 and 6 in the chapter's example, and do not discard their approved takes. Rerendering everything from shot 3 onward costs money and can erase an approved performance. The dependency graph should name reference images, continuity assertions and media ranges, so that this decision can be computed rather than guessed.
:::

::: exercise
A team reports that its two-judge consensus gate "agrees with human reviewers 81% of the time". What would you ask before trusting it as a delivery gate?

---

Ask what the denominator is. In the judge experiment, the consensus rule agreed with the human winner on 395 of 487 pairs where the human picked a side, which is 81.1%. But the rule also delivered 238 pairs where the human picked neither side, 147 of them voted "both bad". A delivery gate should be judged by the share of its deliveries that should not have been delivered (here 147 of 725, or 20.3%) and by how many pairs it sends to review. Ask also whether the judges can return an absolute "neither is good enough" verdict, and how often they actually do.
:::

::: exercise
FilmAgent's script folder contains `scenes_5.json`. What can you conclude about that script, and what would you add to the harness to conclude more?

---

You can conclude that the workflow advanced past the script-writing stage. You cannot conclude that the director accepted the script, because stage one writes the latest revision when its iteration limit runs out. To know more, the harness should record why it advanced: accepted by the director, or budget exhausted with the last revision kept. A structural check before rendering, like the audit's three checks, would also tell you whether every speaker has a position and every entry an action, independent of who accepted it.
:::

## Sources

- FilmAgent [paper](https://arxiv.org/html/2501.12909v1) (January 2025), §3.4 on the method and limitations and §4 with Table 2 for the group and solo evaluation.
- FilmAgent [archived project at the inspected commit](https://github.com/HITsz-TMG/FilmAgent/tree/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/FilmAgent), including the [stage paths](https://github.com/HITsz-TMG/FilmAgent/blob/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/FilmAgent/FilmAgent/main.py#L15-L65), [script review](https://github.com/HITsz-TMG/FilmAgent/blob/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/FilmAgent/FilmAgent/main.py#L275-L304), [selective merge](https://github.com/HITsz-TMG/FilmAgent/blob/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/FilmAgent/FilmAgent/main.py#L308-L371), [camera review](https://github.com/HITsz-TMG/FilmAgent/blob/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/FilmAgent/FilmAgent/main.py#L541-L586), [cleanup rules](https://github.com/HITsz-TMG/FilmAgent/blob/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/FilmAgent/FilmAgent/main.py#L590-L691), [test limits](https://github.com/HITsz-TMG/FilmAgent/blob/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/FilmAgent/FilmAgent/test_full.py#L47-L57) and the [documented TTS and Unity procedure](https://github.com/HITsz-TMG/FilmAgent/blob/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/FilmAgent/README.md#L85-L110).
- Lin et al., [VideoDirectorGPT](https://arxiv.org/abs/2309.15091) (September 26, 2023) and its [project page](https://videodirectorgpt.github.io/), for the planner and Layout2Vid.
- Kong et al., [MVAgent](https://arxiv.org/html/2609.30609v1) (September 2026), §§2–3 for the architecture and the experiment setup and results.
- Jiang et al., [GenAI Arena](https://arxiv.org/abs/2406.04485) (June 2024, revised November), with the released [judge results and runner](https://github.com/TIGER-AI-Lab/GenAI-Bench/tree/f0b0334d414074c6b1c97e2c60ad8d8a592bda9f) and [human votes](https://huggingface.co/datasets/TIGER-Lab/GenAI-Bench/blob/7981a194091d2201447f0c0e9cc4261dd5ad5846/video_generation/test_v1-00000-of-00001.parquet).
- [OpenTimelineIO 0.16.0, time ranges](https://opentimelineio.readthedocs.io/en/v0.16.0/tutorials/time-ranges.html) (April 2024).
- Huang et al., [VBench](https://openaccess.thecvf.com/content/CVPR2024/papers/Huang_VBench_Comprehensive_Benchmark_Suite_for_Video_Generative_Models_CVPR_2024_paper.pdf) (CVPR, June 2024), §§3–4.
- [[repo:experiments/visual/README.md|Experiment: audit of released FilmAgent shooting scripts]], with [[repo:experiments/visual/film_script_audit.py|the audit program]].
- [[repo:experiments/temporal/README.md|Experiment: which defects can a frame sampler see?]], with [[repo:experiments/temporal/observed.csv|the observed counts]].
- [[repo:experiments/media-judgment/README.md|Experiment: can two video judges decide when to deliver a take?]], with [[repo:experiments/media-judgment/observed.json|the numeric summary]] and [[repo:experiments/media-judgment/votes.csv|the joined votes]].
