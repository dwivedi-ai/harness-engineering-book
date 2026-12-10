# Brief for chapter writers

You are one of several writers turning a research study on **agent harness engineering** into a web book. The study lives in this repository (a git worktree at `/home/coder/harness-engineering-research/.xo/worktrees/thread-cmsg_b14b1f9bd386463e`). The book lives in `book/` inside it. Your assignment (which chapters, which source files, which experiments) is in the message that started you.

## What the owner asked for

The owner wants to study this book until they have mastered building agent harnesses. In their words:

> "Turn it into a research book that I can read. I liked the format of how Anthropic/Google research comes out, like a proper web book. Use proper charts, diagrams where needed. I want it to be a very well made book, written in plain, simple and easy to understand language for engineers. I want this to ensure that after properly studying it, I become a master in building harnesses. Dense and complete like a research paper: research papers are self-sufficient, you just read them and you know everything you need to properly understand it. Not full of bloat or weird compressed language. I want a simple, human readable flow. Nothing poetic, nothing weird. Simply how humans write, that reads natural."

## Read these first, in this order

1. `book/STYLE.md`, all of it. It is the rulebook: voice, faithfulness, chapter structure, markup, diagrams, charts, the source-file-to-chapter map (§10), experiment ownership (§10) and glossary ids (§11).
2. `book/content/what-is-a-harness.md`, the finished model chapter. Match its voice, density and structure. Look at its rendered figures too: `book/figures/what-is-a-harness--*.mjs`.
3. `book/book.yml` for the chapter ids, titles and order (so you know what comes before and after your chapters).
4. The header comments of `book/build/lib/diagram.mjs` and `book/build/lib/chart.mjs` (the figure APIs).
5. Your source files, completely, and the README plus committed results (`observed.*`, CSVs, JSON) of every experiment your chapters own.

You may read anything else in the repository for context (other source chapters, other experiments), and you should when your source refers to it.

## Rules

- Write only these files: `book/content/<your-chapter-id>.md`, `book/figures/<your-chapter-id>--<name>.mjs` (or `.svg`), and `book/notes/flags-<your-writer-name>.md`. Do not change anything else: not the source study, not `book/build/`, `book/assets/`, `book/book.yml`, `book/STYLE.md`, other writers' chapters, and never anything under `.xo/`.
- Do not run git commands that change state (no commit, add, stash, checkout, reset). Reading with `git log` or `git show` is fine.
- Do not install anything or use sudo. Everything you need is installed. Screenshots work as described in STYLE.md §8 (Chromium's libraries are already set up in user space).
- Build only your own chapters, with `node build/build.mjs --only <id>` from inside `book/`. Other writers are building at the same time.
- Do not rerun the study's experiments. Build charts from committed results.
- Do not invent facts. When the source is wrong, inconsistent or silent, flag it as STYLE.md §3 describes.

## How to work

For each chapter: read the source closely and list every fact, number, mechanism, example, caveat and exercise in it. Plan the sections and figures. Write the chapter. Build it, fix every warning that is yours (unknown glossary terms and links to chapters other writers have not finished are expected and fine), screenshot each figure in light and dark mode and fix what looks wrong. Then do the self-check in STYLE.md §9, comparing your chapter to the source section by section, so nothing is lost.

Aim for the quality of a good textbook chapter: an engineer who reads only your chapter should understand every idea in it, see why it is true, and know how to apply it.

## Your final message

When all your chapters are done, reply with a short report (under 400 words):

- For each chapter: its word count, its figures and tables (id and one line on each), and whether you checked the figures in light and dark mode.
- Which experiments you explained in full, and which numbers you checked against which data files.
- The flags you wrote to your flags file, one line each.
- Terms that should be added to the glossary.
- Anything you were unsure about or could not finish, and any build feature you needed but did not have.
