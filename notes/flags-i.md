# Flags from writer i

## claude-code-worker: the Write arm's tool list

- **Files and lines:** `experiments/closed-workers/README.md` line 81 ("The test server deliberately proposes an unavailable Write in one arm"); `experiments/closed-workers/messages_fixture.py` line 63 (the turn is launched with `--tools`, case, i.e. `--tools Write`); `experiments/closed-workers/messages.json` line 9 (`"Write": []` under `advertised_tools`); `04-building-on-existing-agents/claude-code.md` line 50 ("Request a Write when the transmitted tool list was empty").
- **Problem:** The README describes the Write as "unavailable" by design, but the fixture asked Claude Code to enable exactly that tool with `--tools Write`. The recorded result shows that the tool list Claude Code sent to the endpoint was empty anyway. So the empty list is an observation, not a setup choice, and no file explains why the requested tool was not transmitted.
- **What I did:** The chapter reports the empty list as observed, describes the `--tools Write` launch exactly, and adds a `source-note` in the setup section saying the cause is not explained.

## claude-code-worker: docstring says two proposals, the code scripts three

- **Files and lines:** `experiments/closed-workers/messages_fixture.py` line 1 ("Script two tool proposals through actual Claude Code") versus line 104 (`for case in ["Read", "Write", "Bash"]`) and `messages.json` `scripted_calls` (three entries).
- **Problem:** The docstring is out of date: the fixture scripts and records three proposals.
- **What I did:** The chapter follows the code and the committed result (three turns) and mentions the docstring in the same `source-note` as the previous flag.

## claude-code-worker: adapter test counts have no committed log

- **Files and lines:** `experiments/closed-workers/README.md` line 69 ("All 180 tests passed under Node 22.23.1 and Vitest 5.1.2"); `04-building-on-existing-agents/claude-code.md` line 75 ("Six upstream adapter test files also passed (180 tests)").
- **Problem:** The test count and tool versions appear only in prose. No test output is committed, so the numbers cannot be checked against data.
- **What I did:** The chapter reports them as stated by the study and adds a `source-note` saying no log is committed.

## claude-code-worker: two names for the ACP adapter

- **Files and lines:** `experiments/closed-workers/adapter.json` lines 2-6 (agent name `@agentclientprotocol/claude-agent-acp`, version `0.116.0`); `experiments/closed-workers/README.md` lines 45 and 69 and `04-building-on-existing-agents/claude-code.md` lines 65, 67, 73 and 75 (links to `github.com/zed-industries/claude-agent-acp` at commit `3c7a142793731741f773868fdc7f7dfa11501a0f`).
- **Problem:** The built adapter reports a package name that differs from the repository the study links to. Both refer to the same pinned commit, but a reader searching for the package by the repository name may not find it.
- **What I did:** The chapter uses "the Claude ACP adapter 0.116.0", gives both names, and explains the difference in the same `source-note` as the test-count flag. Chapter 28's comparison figure labels the column with the shared part of both names, `claude-agent-acp`.
