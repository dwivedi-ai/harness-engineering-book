# Flags from writer j

Chapters: `codex-worker`, `github-action`, `open-weight-serving`.

## codex-worker: two Codex CLI versions in the study

- **Files and lines:** `03-case-studies/coding.md` lines 22, 41 and 70 (Codex CLI 0.91.0, source commit `3684bc6`); the same commit in `02-building-harnesses/02-actions-and-tool-interfaces.md` line 141, `03-context-and-memory.md` lines 45 and 154, `04-execution-and-recovery.md` line 105 and `07-parallel-work.md` line 126, and in `research-notes/sources.md` line 25; against `04-building-on-existing-agents/codex.md` line 11 (Codex 0.175.0, source `e238de1`) and `experiments/codex-protocol/observed.json` line 2 (`"version": "codex-cli 0.175.0"`).
- **Problem:** not a contradiction, but the case study and the building-harnesses chapters describe Codex internals from the 0.91.0 source (January 2026), while the codex-protocol experiment and the Codex chapter describe the 0.175.0 binary (December 2026). Several chapters that use 0.91.0 do not name the version in the text, so a reader can take a 0.91.0 internal for a property of the version that was run. The study did not re-check the 0.91.0 internals against 0.175.0. (I confirmed the tags: `3684bc6` is `rust-v0.91.0`, `e238de1` is `rust-v0.175.0`.)
- **What I did:** added a `source-note` "Which Codex version each claim refers to" in the Setup section of `codex-worker`, saying that the chapter describes 0.175.0, listing the chapters that rely on 0.91.0, and saying how to read each kind of claim. Writer l flagged the same split for `sources` and `experiments`.

## codex-worker: an unexplained `error` item in the recorded CLI job

- **Files and lines:** `experiments/codex-protocol/observed.json` lines 21–26 (`cli_workspace_read.item_types` starts with `"error"`); `experiments/codex-protocol/probe.py` lines 188–189 (only item types are kept); neither `experiments/codex-protocol/README.md` nor `04-building-on-existing-agents/codex.md` mentions it.
- **Problem:** the command job's recorded items begin with an item of type `error`, ahead of the two command executions and the agent message. The probe keeps only the type, so the data cannot say what the error was or whether it matters. The job still completed and returned the file contents to the model.
- **What I did:** reported the item types as recorded and added a `source-note` "An unexplained `error` item" in the section on the CLI, drawing no conclusion from it.

## github-action: the "3 posted out of 4" row has no source run

- **Files and lines:** `04-building-on-existing-agents/github-action-case.md` line 73 (delivery table row "Deferred publisher logged 3 posted out of 4").
- **Problem:** the row reads like an observed log line, but no run, log or experiment in the study shows this count. It appears to be an illustration of a partial posting result.
- **What I did:** kept the row, worded it as an example ("logged, for example, 3 posted out of 4"), and added a `source-note` under the delivery table saying the numbers are illustrative and come from no recorded run.

## open-weight-serving: the request text differs from the probe

- **Files and lines:** `04-building-on-existing-agents/open-weight-serving.md` line 18 ("the synthetic request 'use the swatch lookup for magenta'"); `experiments/serving-boundary/probe.py` line 16 (`INSTRUCTION = "Use lookup_swatch to look up the color named magenta."`).
- **Problem:** the chapter quotes a paraphrase as if it were the request. The actual instruction names the tool, which matters for the no-tools request: the model's prose reply mentions `lookup_swatch` because the instruction did.
- **What I did:** quoted the probe's exact instruction in the setup table and added a `source-note` "The wording of the request".

## open-weight-serving: "an assigned call ID" cannot be checked

- **Files and lines:** `04-building-on-existing-agents/open-weight-serving.md` line 35 (stage table: "A recognized name, parsed arguments, an assigned call ID and a normal stop can all coexist with an out-of-schema argument"); `experiments/serving-boundary/probe.py` lines 30–38 (`summarize` keeps only each call's name and arguments); `experiments/serving-boundary/README.md` line 14 (call IDs stripped).
- **Problem:** the committed result contains no call ID, so the claim that the call carried an assigned ID cannot be checked against the data.
- **What I did:** dropped the call ID from the chapter's version of the lesson, added a `source-note` "Call IDs are not in the committed result" after the list of probe assertions, and listed it under the limits of the evidence.
