# vanGogh briefs for the Devin chapter's figures

Each brief was appended to notes/vangogh-figure-brief.md and sent to vanGogh (project "Harness book - Devin figures", one file per figure).

## boundary (01MA344RSAWZ3KSZY7GMTTVFYZ)

```text
Frame size: 900 x 340.
Title (not drawn): "Where Devin's behaviour comes from: model or harness."
What the reader must grasp: a clear two-sided split. LEFT is what Cognition trained INTO its models with reinforcement learning inside its own harness; RIGHT is what only the harness provides. In the MIDDLE sits the interaction: things like delegation style and tool schemas that depend on both, where forcing either side to adapt lowers results. The middle should look like a bridge between the two sides.

Layout:
- Left panel (width about 360) label "TRAINED INTO THE MODEL (RL IN THE HARNESS)". Four equal accent boxes stacked (height 56, 14px gaps), title 13px weight 600 + sub 12px:
  "Parallel tool calls" / "SWE-grep, SWE-1.6"
  "Less looping, fewer terminal hacks" / "SWE-1.6 length penalty"
  "Code quality, not just passing tests" / "SWE-1.5 rubric rewards"
  "Re-derive when challenged" / "SWE-2"
- Right panel (width about 360) label "PROVIDED BY THE HARNESS". Four equal muted boxes stacked the same way:
  "MicroVM, snapshots, sleep" / "cloud agents post"
  "Plan gate, compaction model" / "Devin 2.0; 2025 post"
  "Lead and sidekick, 2 caches" / "Fusion posts"
  "Clean-context review, autofix" / "Review posts"
- Middle, vertically centred between the panels: warm bold box "Interaction", sub four lines "delegation style," / "tool schemas:" / "forcing either side" / "lowers results". Two light grey (#a9a49b) double-headed arrows: one to the left panel's edge, one to the right panel's edge, horizontal, at the box's mid-height.
```

## delegation (01MA344RRAHX6RPZ3NTR06HWQV)

```text
Frame size: 900 x 330.
Title (not drawn): "The same harness change saves different amounts with different leads." This is a DATA CHART: bar lengths must be exact.
What the reader must grasp: adding a sidekick cut Fable 5's cost by more than half at the same score; for Opus 4.8 the saving was smaller and the score dropped. Each "+ sidekick" bar is split into the lead's cost (blue) and the sidekick's (orange).

Stacked horizontal bar chart.
- Legend at top-left of the plot (y about 16): a 12x12 square #257de0 + "Lead (frontier model)", then a 12x12 square #f47230 + "Sidekick", 13px #5c5a56.
- Plot area: x from 300 to 840 (540px) = $0 to $4.50, so exactly 120 px per dollar.
- Vertical gridlines 1px #e9e6e0 at $0, $1, $2, $3, $4; baseline 1px #bdb8af at $0. Tick labels 12px #85827c: "$0", "$1", "$2", "$3", "$4". Axis title centred below: "Cost per run (US dollars)" 12px #5c5a56.
- Bars 34px tall, 22px apart, first bar top at y 50. Segments butt together with a 2px #fcfbf9 gap between them.
- Row labels right-aligned ending at x 288: name 14px #1c1c1b, below it "score NN.N" 12px #85827c.
- Inside each segment wider than 60px, its value in white 13px weight 700, left-aligned with 8px padding. After the bar end, the total in 13px weight 700 #1c1c1b.
Rows (top to bottom):
  "Fable 5 (low), alone" / score 60.8 / lead $4.03 = 483.6px / no sidekick / total "$4.03"
  "Fable 5 (low) + sidekick" / score 60.7 / lead $1.28 = 153.6px, sidekick $0.58 = 69.6px / total "$1.86"
  "Opus 4.8 (medium), alone" / score 55.4 / lead $3.06 = 367.2px / total "$3.06"
  "Opus 4.8 (medium) + sidekick" / score 54.6 / lead $1.73 = 207.6px, sidekick $0.31 = 37.2px (too narrow for its own label) / total "$2.04"
```

## fusion-cache (01MA344RP7N1ZNZA1XP0JZQX0N)

```text
Frame size: 900 x 340.
Title (not drawn): "Where the prompt cache is lost, and how Fusion keeps it."
What the reader must grasp: prompt caches belong to ONE model and ONE exact prefix. LEFT: switching a long trajectory to another model forces that model to re-read (prefill) everything: a red, expensive path. RIGHT: Fusion gives each model its own append-only transcript, so each only reads NEW tokens; they exchange short briefs and reports and share files through the workspace.

Two equal panels, 40px gap.
LEFT panel label "ROUTER OR ADVISOR CALL":
- A wide muted box across the top: "Trajectory so far (150k tokens)", sub "cached for model A only". Visually suggest length: inside or under the title, a thin horizontal bar of 10 small equal segments filled #c4c0b8 (decorative is OK here because it encodes token length).
- Below, two boxes: accent "Model A", sub "cache hit" (left), red "Model B", sub "prefills all of it" (right). Arrow trajectory -> Model A (grey). RED arrow trajectory -> Model B with label "switch".
- Note at bottom (12px, three lines): "Every switch, and every advisor call with a fresh" / "\"here is the situation\" prompt, starts a new prefix." / "Switching back after the 5-minute expiry misses again."
RIGHT panel label "FUSION":
- Two accent boxes side by side with a 70px gap between them: bold "Lead transcript", sub "append-only," / "cached for the lead"; "Sidekick transcript", sub "append-only," / "cached for sidekick".
- Between them two horizontal arrows: upper Lead -> Sidekick label "brief" (above the arrow); lower Sidekick -> Lead label "report" (below the arrow). Labels must fit in the gap without touching boxes.
- Below centre: green "Shared workspace", sub "files both can read"; light grey (#a9a49b) arrows from each transcript down into it.
- Note at bottom (12px, three lines): "Each model prefills only the new tokens." / "Models are swapped only at compaction," / "which rewrites the prefix anyway."
```

## fusion-cost (01MA344RQ7ZEQESQSDJ2292Y8N)

```text
Frame size: 900 x 380.
Title (not drawn): "Fusion's cost per task on FrontierCode 1.1 Extended." This is a DATA CHART: bar lengths must be exact.
What the reader must grasp: Fusion (the single blue bar) costs a fraction of the frontier models while scoring almost as high. Score is shown next to each name so cost and quality can be compared on one line.

Horizontal bar chart.
- Plot area: x from 300 to 860 (560px) = $0 to $12.50, so 44.8 px per dollar. Bars are 30px tall, 16px apart, top row at y 30, rounded right ends radius 4, left ends square on the baseline.
- Vertical gridlines 1px #e9e6e0 at $0, $2.5, $5, $7.5, $10, $12.5; baseline at $0 1px #bdb8af. Tick labels under the plot, 12px #85827c: "$0", "$2.5", "$5", "$7.5", "$10", "$12.5". Axis title centred under ticks, 12px #5c5a56: "Average cost per task (US dollars)".
- Row labels right-aligned ending at x 288: model name 14px #1c1c1b, and below it a 12px #85827c line "score NN.N".
- Value label just right of each bar end (8px gap), 13px weight 700 #1c1c1b.
Rows (top to bottom), name / score / cost / bar width px / colour:
  "Fable 5 (xhigh), alone" / 64.9 / $10.53 / 471.7 / #c4c0b8
  "Opus 5 (medium), alone" / 63.6 / $3.51 / 157.2 / #c4c0b8
  "GPT-5.6 Sol (high), alone" / 58.7 / $3.41 / 152.8 / #c4c0b8
  "Kimi K3, alone" / 58.2 / $3.12 / 139.8 / #c4c0b8
  "Devin Fusion" (weight 700) / 63.1 / $1.35 / 60.5 / #257de0
  "Grok 4.5 (high), alone" / 56.6 / $1.09 / 48.8 / #c4c0b8
No legend, no title text, no other decoration.
```

## handoff (01MA344RVJ48CX87KHEVP9CDJM)

```text
Frame size: 680 x 260.
Title (not drawn): "Moving a session between local and cloud."
What the reader must grasp: the same session can move both ways between your machine and a cloud VM with two commands, and git is the durable channel underneath.

Layout:
- Left accent bold box "Local session", sub "your disk and shell;" / "sandbox optional". Right accent bold box "Cloud session", sub "its own VM: shell," / "browser, repo". Both about 200x80 on the same row near the top, with a wide gap between.
- Two horizontal arrows between them: upper Local -> Cloud with label "/handoff" above it; lower Cloud -> Local with label "/pickup" below it. Labels in DM Mono-like style is not available; use DM Sans 13px weight 600 #1c1c1b for these two command labels.
- Below the local box: green "Git remote", sub "the durable channel", connected to Local session with a light grey (#a9a49b) double-headed vertical arrow.
- To the right of Git remote, under the arrows, two 12px notes:
  "Moves to the cloud: the branch (cloned and" / "checked out), the conversation context, and" / "the uncommitted diff, minus credential files."
  then, 12px below, "Back to local: the PR branch is fetched and" / "checked out first, if a PR exists."
  Start each note's first words ("Moves to the cloud:", "Back to local:") in weight 600.
```

## injection (01MA344RWJBE7YYH9J8W8CAGVH)

```text
Frame size: 900 x 290.
Title (not drawn): "The prompt-injection attack path Rehberger demonstrated."
What the reader must grasp: a left-to-right chain from untrusted text to stolen secrets: untrusted content is read as instructions, the agent runs commands in a shell whose environment holds every secret, and data leaves through one of four exits. The red colour marks the attacker's path; the green box shows which controls target it.

Layout:
- Top row, left to right, three boxes with arrows between them: red bold "Untrusted content", sub "web page or" / "GitHub issue"; accent "Agent reads it", sub "instructions treated" / "as the task"; white "Shell in the VM", sub "env holds every" / "session secret".
- Right: a panel labelled "WAYS OUT" containing four stacked equal red boxes (single line, 13px): "curl or wget", "browser to attacker URL", "Markdown image in chat", "expose_port: public URL".
- From the Shell box, four RED arrows fan out, one into the left edge of each exit box. Route them orthogonally (out of the shell's right side, then a vertical red trunk, then right into each exit) so they never cross each other or any text.
- Bottom-left, under the first two boxes: green box with left-aligned text, title "Local CLI controls aimed at this path", sub "sandbox, approvals, domain allowlist;" / "network filter documented as unstable".
```

## lifecycle (01MA344RH48ECCRVBGJS6DR9GW)

```text
Frame size: 900 x 300.
Title (not drawn): "The life of a session."
What the reader must grasp: there are two time scales. Once per ENVIRONMENT, a blueprint is built and snapshotted. Once per TASK (possibly over days), a VM boots, the agent works, opens a PR, then SLEEPS as a snapshot and is WOKEN by events, looping until the PR is merged. The wake loop is the key idea, make it visually prominent (blue, #1d5bb8).

Layout:
- Two section headings at the top, each DM Sans 14px weight 600 #1c1c1b with a thin 1px #cfcbc3 rule under it spanning its section: left "Once per environment" over the first two boxes; right "Once per task, possibly over days" over the remaining five boxes. Leave a visible gap between the two sections.
- One row of seven equal-height boxes (height 70), left to right, connected by short arrows:
  1. muted "Blueprint build", sub "enterprise, org," / "repo; health check"
  2. green "Snapshot", sub "org image;" / "rebuilt on change"
  3. ghost "Boot VM", sub "from warm" / "pool"
  4. accent bold "Plan and work", sub "agent loop runs" / "on the VM"
  5. green "Open PR", sub "push branch"
  6. muted "Sleep", sub "hypervisor" / "snapshot"
  7. warm "Merged", sub "teardown"
- Wake loop: a blue (#1d5bb8) 2px arrow leaving the bottom of "Sleep", running below the row, and entering the bottom of "Plan and work". Label under the loop, centred: "wake: CI result, review finding or comment" (12px, #1d5bb8).
- Note at the bottom-left, 12px #5c5a56, two lines: "Memory, processes and disk survive each sleep, so only the" / "model's context is rebuilt on wake. Compute stops while asleep."
```

## memory (01MA344RTH27Q36YGDD3034BPY)

```text
Frame size: 900 x 370.
Title (not drawn): "When each memory store enters the model's view."
What the reader must grasp: five stores, each with a DIFFERENT trigger, all converging into the single "Model's view". Put the trigger visually as a small pill on each row so the reader can scan "what" vs "when".

Layout:
- Left: five equal stacked rows (height 54, 12px gaps), each a box 360 wide with left-aligned text (16px padding): title 13px weight 600 and sub 12px. Kinds:
  muted "Pinned Knowledge, blueprint knowledge" / sub "always, for this repo"
  muted "Knowledge item (deprecated)" / sub "work matches its trigger text"
  muted "Skill (SKILL.md)" / sub "model judges it relevant, or @skills"
  warm "Playbook (moving to Skills)" / sub "user attaches it with a macro"
  green "DeepWiki and Devin Search" / sub "agent asks; built at indexing"
- Right: accent bold box "Model's view", sub "what the writer sees" / "on this turn", about 240x84, vertically centred.
- Five arrows from each row's right edge converging into the left edge of "Model's view", evenly spaced where they enter. The DeepWiki arrow is dashed (pulled on demand); the others solid.
- Two 12px notes on the right, clear of the arrows: above the view box: "For contrast: Aider rebuilds a" / "ranked repo map every request;" / "Claude Code greps just in time." and below it: "Retrieved text is appended; a skill" / "does not replace the previous one." / "Matching method is unpublished."
```

## patterns (01MA344RM9K4RMSBXE775Y20H1)

```text
Frame size: 900 x 340.
Title (not drawn): "The three multi-agent patterns Devin uses."
What the reader must grasp: three small, comparable mini-diagrams, each one agent in focus (blue, top) and a helper below, with a one-line verdict under each. Equal panel widths, identical vertical positions so they read as a set.

Three equal panels with 30px gaps. Inside each panel: a top accent bold box, a bottom box, two vertical arrows between them (down on the left, up on the right) with labels on the outer sides, and a 12px three-line note at the bottom.
Panel A label "A. CLEAN-CONTEXT REVIEW":
  top accent "Coder", sub "full context, the writer"; bottom green "Reviewer", sub "sees only the diff". Down arrow label "diff"; up arrow label "findings".
  Note: "Works: about 2 bugs per PR," / "58% severe. Coder filters" / "findings against user intent."
Panel B label "B. SMART FRIEND":
  top accent "Primary (fast model)", sub "decides when to ask"; bottom muted "Frontier consultant", sub "gets a fork of the context". Down arrow label "question"; up arrow label "advice".
  Note: "Fails with a weak primary: it" / "does not know when to escalate." / "Works with two frontier models."
Panel C label "C. MANAGER AND CHILDREN":
  top accent "Manager Devin", sub "splits the task"; bottom THREE small white boxes side by side, each "Child", sub "own VM". Three arrows fanning down from the manager to each child (no labels).
  Note: "Risks: over-prescriptive briefs," / "assumed shared state, children" / "do not report back by default."
Give the verdict word at the start of each note weight 600: "Works:", "Fails", "Risks:".
```

## review-loop (01MA344RN9SV53HJS3TK5X7VQX)

```text
Frame size: 680 x 340.
Title (not drawn): "The review loop."
What the reader must grasp: a generator-verifier loop. The coder pushes a PR; an independent reviewer with NO shared context reads it; findings and bot comments come back while the session sleeps; the coder (who knows the user's intent) filters what to fix. Make the loop read clockwise.

Layout:
- Top-left warm "User", sub "instructions". Top-right warm "CI and other bots", sub "lint, scanners, deps".
- Middle row: accent bold "Coder Devin", sub "holds instructions" / "and decisions" (left); green "Pull request", sub "the diff" (centre); green bold "Devin Review", sub "no shared context," / "reasons from the code" (right).
- Bottom centre: muted "Session sleeps", sub "VM snapshot; wakes on comment".
Arrows:
- User -> Coder Devin (down).
- Coder Devin -> Pull request, label "push".
- Pull request -> Devin Review, label "review".
- CI and other bots -> Pull request, label "comments" (orthogonal: down, left, down into the top of Pull request, label on the horizontal part, above it).
- Devin Review -> Session sleeps, label "findings" (down then left).
- Session sleeps -> Coder Devin (left then up into the coder's bottom-right).
- Beside the last arrow, at the bottom-left, a 12px note with NO line crossing it: "filter: fix, or decline as" / "out of scope or against" / "the user".
```

## step (01MA344RJ4B4R0R9229RAPTH2D)

```text
Frame size: 900 x 420.
Title (not drawn): "One step of the loop, reconstructed."
What the reader must grasp: each step (1) assembles a VIEW from six documented inputs, (2) the model emits tool calls, (3) tools change the VM and outputs are appended to the transcript, (4) near the context budget a compactor rewrites old turns into a summary that feeds the NEXT view, (5) once a PR is open the session can sleep. It is a loop: make the return path obvious. Use numbered step badges 1 to 5 next to the matching boxes/panel.

Layout:
- Left panel (x 0 to about 300, full height) labelled "BUILD THE VIEW" with badge 1. Inside, a vertical stack of six equal boxes (height about 40, single line, 13px title weight 500), in this order:
  muted "System prompt and tool schemas"
  warm "Approved plan"
  muted "Compacted summary of older turns"
  muted "Recent turns, verbatim"
  muted "Skills or Knowledge retrieved now"
  muted "Latest tool results"
  Under the stack, a 12px note: "Order and exact contents are not" / "published; inputs are documented."
- Centre: accent bold box "Model" (badge 2), sub "emits one or more" / "tool calls". Arrow from the left panel's right edge into Model, label "view".
- Right area, a column: white "Tools act" (badge 3), sub "shell, edit, browser" at top; green bold "VM state", sub "files, processes," / "servers" in the middle; white "Transcript", sub "outputs appended" at the bottom. Arrows: Model -> Tools act (orthogonal), Tools act -> VM state, VM state -> Transcript with label "output".
- Far right: muted "Compactor" (badge 4), sub "near the budget", beside Transcript; arrow Transcript -> Compactor. Muted "Sleep" (badge 5), sub "wait on CI, review", beside Tools act; dashed arrow Tools act -> Sleep with label "PR open" placed ABOVE the arrow in clear space.
- Return path: an arrow from the bottom of Compactor running along the bottom of the frame back to the left panel (entering its right edge near the bottom, pointing at "Compacted summary" region is fine), with label underneath, centred: "summary replaces older turns in the next view". Make sure the label does not touch the line.
```

## swarm (01MA344RK7KAW8CYRTS9QB76X1)

```text
Frame size: 900 x 340.
Title (not drawn): "Why Devin keeps one writer."
What the reader must grasp: LEFT, parallel writers fail because each makes hidden decisions that cannot be merged; RIGHT, the working rule: exactly one writer, while other agents only feed it information. The contrast should be instant: left panel has red failure accents, right panel has a calm hub-and-spoke with the writer at its centre and a thick arrow to the code.

Two equal panels side by side with a 40px gap.
LEFT panel label: "PARALLEL WRITERS (FAILS)".
- warm box at top centre "Task: Flappy Bird clone" (single line).
- Two accent boxes below, side by side: "Sub-agent A", sub "Mario-style background"; "Sub-agent B", sub "a bird in another style". Arrows from the task down to each.
- Red box at the bottom centre, bold "Merging agent", sub "parts cannot be reconciled". RED arrows from A and B down into it.
- Under the merging box, a 12px note centred: "each made hidden style decisions". Nothing may overlap it.
RIGHT panel label: "ONE WRITER, OTHER AGENTS ADD INTELLIGENCE".
- Centre: accent bold box "One writer", sub "owns every decision" / "about the code", 2px stroke.
- Three muted/green helper boxes around it with arrows pointing INTO the writer: top-left muted "Read-only helper", sub "answers questions"; top-right muted "Advisor model", sub "gives guidance"; bottom-left green "Reviewer", sub "finds bugs".
- Bottom-right green "Code", sub "one consistent design". A THICK (2.5px) arrow from the writer to Code, label "writes". It is the only arrow that reaches Code.
```

## system (01MA344RG4THW1CPF3J2Y5C84G)

```text
Frame size: 900 x 500.
Title (not drawn; for your understanding): "Devin, reconstructed: the whole system on one page."
What the reader must grasp in 3 seconds: everything happens inside ONE session's own microVM; at its centre is ONE primary agent that is the only writer of code. Inputs flow in from the top (user via a plan gate, a manager, outside events), context flows in from the left (memory, compaction), and actions flow out to the right (tools act on the workspace, an independent reviewer reads the diff).

Layout:
- Top row, OUTSIDE the session panel (y about 16 to 76), four boxes left to right:
  1. warm, title bold "User", sub "task, edits the plan"
  2. warm "Plan gate", sub "research, then approval"
  3. ghost "Manager Devin", sub "spawns child sessions"
  4. warm "CI, bots, humans", sub "PR comments"
  Arrow User -> Plan gate (horizontal).
- A large panel below (y about 120 to 484, full width) with panel label "ONE SESSION, ONE MICROVM (snapshotted by the hypervisor)".
  Inside it, three columns:
  Left column (context in): muted "Memory stores", sub lines "Skills, Knowledge," / "DeepWiki, blueprint"; below it muted "Compaction model", sub "old turns become" / "events and decisions".
  Centre column: accent, bold, slightly larger "Primary agent", sub "the only writer" / "(Fusion: the lead)" -- this is the visual focal point, make it the biggest box and give it a 2px stroke. Below it accent "Sidekick agent", sub "own context and cache".
  Right column: default white "Tools", sub "shell, editor," / "browser, search"; below it green bold "Workspace", sub "repo, processes," / "dev servers". Far right: green "Devin Review", sub "clean context," / "reads the diff".
Arrows (each with its label in clear space):
- Plan gate -> Primary agent, label "approved plan" (vertical, enters the top of Primary agent).
- Manager Devin -> Primary agent, dashed, label "per child" (enters top of Primary agent, right of the plan arrow; route it orthogonally so it never crosses the panel label).
- Memory stores -> Primary agent, label "retrieved".
- Compaction model -> Primary agent, label "summary".
- Primary agent -> Tools, label "calls".
- Tools -> Workspace (vertical, no label).
- Primary agent -> Sidekick agent, label "brief".
- Sidekick agent -> Workspace, label "edits, tests".
- Workspace -> Devin Review, label "diff".
- Devin Review -> Primary agent, label "findings" (route it so it is clear findings go back to the writer; e.g. along the bottom or top of the right side without crossing boxes).
- CI, bots, humans -> Devin Review, label "wake" (vertical).
Keep the panel label on its own line with nothing crossing it.
```
