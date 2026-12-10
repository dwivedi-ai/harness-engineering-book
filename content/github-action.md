---
summary: >-
  Anthropic's Claude Code GitHub Action reviews pull requests and posts inline comments. A
  public run from March 2026 shows a review comment reaching GitHub before the job ended, and
  the action's December 2026 source shows three separate paths by which a finding can leave the
  worker: posted at once, buffered on the runner, or posted later by a finalizer that runs even
  when the worker failed. A successful worker session is therefore not evidence of delivery.
  Delivery is a GitHub comment ID that the outer workflow can read back.
---

An automated reviewer runs on a pull request, the job finishes green, and the team assumes the review was posted. But "the job succeeded" and "the comment is on GitHub" are different facts. In the system this chapter examines, a worker session can finish successfully while a comment it proposed stays private to the machine it ran on. A comment can also go public before the session ends. And a finalizer can publish comments after the worker has failed.

The system is Anthropic's open-source GitHub Action for Claude Code, which reviews pull requests and posts inline comments. It is a production example of the pattern covered in the previous chapters: an existing agent (Claude Code, see [[cht:claude-code-worker]]) embedded as a worker inside another application (a GitHub workflow). This chapter follows one real review from the public GitHub record, then reconstructs from the action's source code how a finding gets out of the worker, and ends with what an outer workflow can defensibly count as delivery.

## The question

When an embedded agent's job is to publish something, what evidence proves that it was published?

For this action the question has a concrete shape. The action has separate code paths for a comment "posted now", "buffered for later" and "posted later by a finalizer". Each path leaves different evidence behind, and each one finishes at a different moment relative to the worker session. An outer workflow that wants to know whether a review reached the pull request has to know which evidence each path leaves and what that evidence does and does not prove.

## Background: the system and the evidence

A few terms first. A **GitHub Actions workflow** is a YAML file in a repository that tells GitHub to run jobs when events happen, such as a pull request being opened. Each job runs on a **runner**, the machine that executes it; a GitHub-hosted runner is a fresh virtual machine that is discarded after the job. An **action** is a reusable step a workflow can call, referenced by repository and version, for example `anthropics/claude-code-action@v1`. A pull request **review comment** (an "inline comment") is attached to a specific file, line and commit of the pull request, unlike a top-level comment on the pull request as a whole.

The Claude Code Action wraps Claude Code for this setting. Its wrapper code reads the GitHub event, sets up credentials and tools, runs a Claude Code session through the Claude Agent SDK, and handles what the session leaves behind. One of the tools it can give the session is a small **MCP server** (a process that offers tools to the agent over the Model Context Protocol) whose job is to post inline comments on the pull request.

Two kinds of evidence are combined in this chapter:

- **A real GitHub record** of one review job and the comment it produced. This establishes that the product delivers comments, with exact identities and times.
- **A source reconstruction** of the December 2026 revision of the action ([Claude Code Action, source pinned 4 December 2026](https://github.com/anthropics/claude-code-action/tree/d305b0f28abc435c6c13fb5a49abec683fbfc74f)). We read the code without deploying a workflow or calling either provider (GitHub or Anthropic). It explains which signals an outer workflow can use.

The two do not line up exactly. The public run is from March 2026 and the source is from December 2026, as the next section explains. Keep them apart as you read: the March record says what happened once, and the December source says what the code would do on each path.

## One observable event

On 12 March 2026 a pull request (number 1048) was opened in Anthropic's action repository. GitHub's public records show the following [[ev:reanalysis]]:

::: table {#tab:gha-timeline}
**The public record of one review job, 12 March 2026.** Times are GitHub's, in UTC. The summary comment's exact time is not given in the study; it was posted before the job ended.

| Time (UTC) | Event |
| --- | --- |
| 05:17:25 | A `pull_request` review job started on head commit `8b7fe18` ([review job](https://github.com/anthropics/claude-code-action/actions/runs/22987733952/job/66741783333)) |
| 05:20:42 | A `claude[bot]` inline comment appeared on that pull request at that exact commit, discussing how a text pattern would classify ordinary review feedback ([inline comment record](https://api.github.com/repos/anthropics/claude-code-action/pulls/comments/2922361593)) |
| before job end | A further bot-authored summary appeared on the pull request ([visible summary](https://github.com/anthropics/claude-code-action/pull/1048#issuecomment-4044062921)) |
| 05:21:58 | The job finished successfully |
:::

::: figure {#fig:gha-timeline src="github-action--timeline"}
**The March 2026 review job on a time axis.** The inline comment became public 3 minutes 17 seconds after the job started and 1 minute 16 seconds before the job finished. The job's success came after the comment was already on GitHub. The summary comment's time is not recorded in the study, so the figure only notes that it came before the job ended.
:::

The intervals in [[fig:gha-timeline]] are simple arithmetic on GitHub's timestamps. The whole job took 4 minutes 33 seconds. The inline comment was public for the last 1 minute 16 seconds of it. So by the time anything could have reported "the job succeeded", the comment had already been delivered. The order can also go the other way, as the source reconstruction below shows: a session can finish with a finding still unpublished.

The public API gives the review comment's ID (2922361593), its creation time, its repository path and its original commit [[ev:reanalysis]]. These records establish the external artifacts, the identities involved and the timing. But GitHub's comment object does not name the worker invocation that created it. So the link between this comment and this specific job rests on matching the head commit, repository, pull request, bot identity and timestamps. That is circumstantial evidence, not a recorded receipt.

**The version gap.** The workflow file at that historical commit calls the action through the moving tag `@v1`, selects the Opus 4.6 model name and supplies an Anthropic API key ([historical job definition](https://github.com/anthropics/claude-code-action/blob/8b7fe18f7e4d7d3ce373b52a971a3e41ddb9fdb1/.github/workflows/claude-review.yml)). The December revision selects Opus 4.7 and authenticates to Anthropic through workload identity federation instead of a key ([December job definition](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/.github/workflows/claude-review.yml#L1-L41)) [[ev:source]]. Because `@v1` is a moving tag, the March record does not identify the underlying action commit that ran. Nor does it say which tool path published the comment. Everything in the next section describes the December code, not necessarily what ran in March.

## How a finding gets out of the worker

This section is a *source reconstruction* of the December revision [[ev:source]]. It follows a review from the GitHub event to a comment on the pull request in five steps. [[fig:gha-paths]] shows the messages involved.

::: figure {#fig:gha-paths src="github-action--paths" wide}
**The paths a finding can take, reconstructed from the December 2026 source.** A confirmed finding is posted while the session is still running, and the session receives GitHub's comment ID and URL. An unconfirmed finding is appended to a file on the runner and acknowledged with `buffered: true`. After the session returns its result, whether or not the worker succeeded, the wrapper's finalizer reads the buffer, may ask a classifier about the comment bodies, and posts what remains.
:::

### GitHub chooses the job and the workspace

The workflow runs when a pull request from the same repository is opened [[ev:source]]. It checks out the repository at depth one (only the latest commit, no history) on a designated Linux runner. It requests three permissions: read access to repository contents, write access to pull requests, and the ability to request an OIDC token (explained in step 2). It gives the action a review command together with the repository and the pull request number ([workflow](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/.github/workflows/claude-review.yml#L6-L41)). The workflow calls `@v1` here too.

One detail shows that a step's name and its behavior can drift apart. The step's human-readable name mentions progress tracking, but the step passes no `track_progress` flag. That input defaults to false ([input default](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/action.yml#L144-L149)), and the mode detector routes this opened-pull-request event, which comes with a prompt, to agent mode, the mode the action uses for runs that arrive with their own prompt ([mode selection](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/modes/detector.ts#L18-L83)). A reader who trusted the step's name would expect behavior the code does not perform.

The repository's review command asks for feedback from specialist reviewers and lets the primary reviewer decide which findings to publish ([review command](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/.claude/commands/review-pr.md#L1-L18)). This shows the configured instructions, not which specialists a given run actually used.

### The wrapper grants separate authorities

Four identities do different jobs in one run:

::: table {#tab:gha-identities}
**Four identities in one review job.** Each carries a different authority, and each is checked or obtained in a different place in the December source.

| Identity | What it is for |
| --- | --- |
| The GitHub actor who triggered the run | Whose action started the review. The wrapper checks that this entity has write permission on the repository, and applies actor and trigger checks. |
| The job's workload identity | A short-lived OIDC token that GitHub issues to the job, proving "this is a job in this repository's workflow". |
| The credential used to call Claude | Authenticates model calls, through a separate federation path in the December configuration. |
| The GitHub credential used to publish | Authorizes posting comments. Without an explicit token override, the wrapper exchanges the OIDC token for a GitHub App token. |
:::

The wrapper checks the triggering entity's repository write permission and applies actor and trigger checks [[ev:source]] ([actor and trigger checks](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/entrypoints/run.ts#L278-L342)). Without an explicit GitHub token override, it exchanges the job's OIDC token for a GitHub App token ([GitHub credential acquisition](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/github/token.ts#L158-L180)). **OIDC** (OpenID Connect) here means that GitHub signs a token describing the job, and another service trusts that signature in place of a stored secret. A separate federation path authenticates model calls ([model workload identity](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/base-action/src/workload-identity.ts#L3-L31)).

When the tool configuration calls for it, the wrapper installs a pull-request-scoped MCP server and gives it the repository owner, repository name, pull request number and the GitHub token ([MCP wiring](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/mcp/install-mcp-server.ts#L155-L177)). That server exposes an inline-comment operation. This is narrower than a general pull-request review operation or a merge operation: through this tool the worker can comment on lines of this one pull request, but not approve or merge it. The workflow also allows other tools, including a path for top-level comments. So the inline-comment server is not the only way the worker can write to the pull request. [[cht:authority-and-safety]] discusses this separation of authorities in general.

### The inner harness runs and returns a session result

The wrapper calls its base action with the prompt, the options, the model and the Claude Code executable [[ev:source]] ([wrapper's call and outputs](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/entrypoints/run.ts#L490-L534)). The base action consumes the Agent SDK's `query()` stream (the SDK's interface that runs a Claude Code session and yields its messages), records the session ID from the initialization message, and stops when a result message arrives. It then checks the result's subtype, its error flag and the configured maximum number of turns. If a structured result was requested, it must be present ([SDK terminal checks](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/base-action/src/run-claude-sdk.ts#L215-L325)).

The action can output a session ID and the path of an execution file (a record of the session's messages). Its input contract says the ID can be used to resume ([public outputs](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/action.yml#L179-L196)). But the review job configures no state transfer and no resume on a fresh runner. The session's context is local to the runner that ran it, and a later job may start on a fresh runner without it. So a later job cannot assume the ID restores the session's local context, and it certainly cannot assume that resuming would replay or reconcile the external operations (posted comments) that the first session performed.

### The publishing tool interprets each call

The inline-comment tool takes a file, a line and a comment body from the caller, and optionally a commit and a confirmation flag [[ev:source]]. With the default classification behavior enabled, the server treats each call according to that flag ([immediate and buffered outcomes](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/mcp/github-inline-comment-server.ts#L89-L211)):

- **Confirmed:** it posts immediately. The server fetches the pull request, uses the supplied commit or else the pull request's *current* head, calls GitHub's create-review-comment endpoint ([GitHub API contract](https://docs.github.com/en/rest/pulls/comments#create-a-review-comment-for-a-pull-request)), and returns GitHub's comment ID and URL to the session.
- **Unconfirmed:** it appends the comment to a JSONL file (one JSON object per line) on the runner's local disk and returns a successful acknowledgement with `buffered: true`. Nothing has reached GitHub.
- **Explicitly false:** the comment is kept out of deferred publication.

A live post also removes any matching buffered entry, matched on path, line, start line and body ([matching rule](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/mcp/inline-comment-buffer.ts#L11-L53)). This handles a model that first buffers a finding and later confirms it, so the finding is not posted twice within one job. It gives no receipt for that finding across jobs. A rerun of the workflow on a new runner starts with an empty buffer and no memory of what the earlier job posted.

From the session's point of view, a buffered call and a posted call both *succeed*. The model sees a successful tool result either way. This is why a session can end successfully with findings that never reached GitHub, and why the session's own account of what it "posted" is not delivery evidence.

### The wrapper can still act after the session ends

After the session, the wrapper's finalizer tries to flush buffered comments [[ev:source]]. It runs when three conditions hold: a session was attempted, classification is enabled, and a GitHub credential exists. The condition does **not** require the worker to have succeeded ([finalizer condition](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/entrypoints/run.ts#L582-L595)). So a review whose session failed can still publish comments.

The finalizer then decides which buffered candidates to post ([classifier and per-comment errors](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/entrypoints/post-buffered-inline-comments.ts#L48-L149)):

- With an explicit Anthropic API key, a classifier sends the candidate comment bodies to Haiku (Anthropic's small, fast model) and expects one boolean per body: real feedback, or a test call. Its input is the bodies only, without the pull request's diff or history, so it cannot check whether a finding is technically correct. It can only judge whether the text reads like review feedback.
- A missing key, a service failure or malformed classifications all send **every** eligible candidate to posting.
- Each remaining candidate is then posted ([filtering and posting loop](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/entrypoints/post-buffered-inline-comments.ts#L184-L237)). A single rejected post returns false and lowers the logged count of posted comments. An exception that escapes the whole finalizer marks the action as failed.

These are different observable results [[ev:deduction]]. A lower posted count in the log means some posts were rejected while the action still succeeded. A failed action can mean the finalizer crashed, possibly after posting some comments. Neither one tells the outer workflow which comments are on GitHub.

::: figure {#fig:gha-finalizer src="github-action--finalizer" wide}
**The finalizer's decisions, from the December 2026 source.** The finalizer runs after the session whether or not the worker succeeded. Without an API key in the action's inputs, or when the classifier fails or returns malformed output, every eligible buffered comment is posted. The classifier sees comment bodies only. Under the checked-in December workflow, which supplies no API key input, the missing-key branch applies (our deduction).
:::

### A configuration consequence

This subsection is *our deduction from the source, not a measurement* [[ev:deduction]]. The December workflow supplies federation inputs for model access and omits the direct API key ([workflow authentication](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/.github/workflows/claude-review.yml#L24-L40)). The finalizer reads that key specifically from the action's inputs ([input accessor](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/entrypoints/collect-inputs.ts#L1-L8)). So under the checked-in configuration, the worker can authenticate successfully through federation while the deferred filter takes its missing-key branch and tries to post all eligible buffered candidates without classifying them.

Upstream tests assert the missing-key behavior with mocked endpoints ([tests for both policies](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/test/post-buffered-inline-comments.test.ts#L60-L94)). We did not run those tests, and we did not measure how many production comments take this path.

Two parts of the same action obtain an Anthropic credential in two different ways: the worker through federation, the finalizer only from a key input. When two parts of one system get the same kind of credential differently, changing how one of them authenticates can change the other's behavior without any visible error. A harness with several credential consumers needs a test for each one [[ev:deduction]].

## What counts as delivery?

Each piece of evidence the outer application can see supports a different statement. [[tab:gha-delivery]] lines them up.

::: table {#tab:gha-delivery wide}
**What each piece of evidence lets you say.** Only the last row is evidence of delivery, and even it describes a remote object that should be read again for its current state.

| Evidence available to the outer application | What you can defensibly say |
| --- | --- |
| SDK session ID and successful result | A worker produced a terminal result that passed the configured worker checks. |
| Tool reply with `success` and `buffered` | The adapter accepted a candidate into the local buffer. Its fate is still open. |
| Deferred publisher logged, for example, 3 posted out of 4 | Three posting calls returned successfully. The fourth still needs a disposition if the product promises to deliver every selected finding. |
| GitHub comment ID, URL, original commit, file and line | A concrete review artifact exists or existed at a known location. Re-read the remote object to learn its current state. |
:::

::: source-note
The source's delivery table includes the row "Deferred publisher logged 3 posted out of 4" without saying where the numbers come from. No run in the study records such a log line, so this chapter presents the row as an illustration of what a posted count means, not as an observation.
:::

Read down the table and the gap is plain. The first row is the worker's own report. The second is the tool's acknowledgement of a local write. The third is the finalizer's count of calls that returned successfully, which says nothing about the calls that did not. Only the fourth row is a [[g:receipt]] in the sense this book uses: an identifier issued by the system that holds the effect, which the application can look up again later. In the March run, comment 2922361593 is such a receipt.

## Lessons for harness builders

For an application that embeds a reviewer like this one, the study recommends a completion rule with four parts [[ev:design]]:

1. **Record what was analyzed and what was published.** Store the analyzed revision, every finding selected for publication, and each remote receipt (comment ID, URL, commit, path and line).
2. **Reconcile before publishing on a rerun.** Check the pull request's current head and the prior receipts before posting anything, so a rerun does not post the same finding twice. The action's buffer cannot do this: it is a file on the earlier job's runner, and it keeps no record across jobs.
3. **Re-anchor comments when the diff has changed.** If the pull request changed since the analysis, resolve or invalidate each comment's anchor (file, line, commit) before reusing it. This matters because the [[g:adapter|adapter]] can default to the head at *posting* time. A finding computed against one commit and posted against a later head can land on a line that now means something else.
4. **Make "no actionable findings" an explicit outcome.** A review that found nothing should say so as a recorded result, so that an empty comment list can be told apart from a delivery that was lost.

More generally: a worker's successful result is not delivery. Delivery is a remote receipt you can re-read. The same rule runs through [[cht:execution-and-recovery]], which deals with effects whose outcome is uncertain after a crash, and [[cht:worked-example]], which follows one request through to a recorded delivery.

## Limits of the evidence

The historical job establishes one visible review. The source establishes the boundary cases: which paths exist and what each one does. Neither establishes the reviewer's defect recall (how many real problems it finds), the classifier's accuracy, or how often a commercial service hits duplicate comments. The March run and the December source are different versions, and the March record does not say which action commit or which tool path produced the comment. The configuration consequence is a deduction from reading the code; we did not run the upstream tests or observe the missing-key branch in production.

::: takeaways
- A worker session can succeed while a proposed comment is still buffered on the runner, and a comment can go public before the session ends. In the March 2026 run, the inline comment was on GitHub 1 minute 16 seconds before the job finished.
- One review job carries four separate identities: the triggering GitHub actor, the job's workload identity, the model credential and the GitHub publishing credential. Each authorizes something different.
- A buffered comment and a posted comment both return success to the model, so the session's own account of what it posted is not delivery evidence.
- The finalizer can post after the worker fails, and its classifier sees only comment bodies, never the diff. Without an API key input, or when classification fails, it posts every eligible buffered comment.
- Under the checked-in December configuration, which authenticates through federation and supplies no API key input, the finalizer would take its missing-key branch (a deduction from the source, not a measurement).
- Treat a re-readable GitHub comment ID as delivery evidence, record the analyzed revision with it, and reconcile receipts against the current head before publishing on a rerun.
:::

## Check your understanding

::: exercise
The tool returns `success: true, buffered: true`. What has happened, and what has not?

---

The inline-comment server accepted the call and appended the comment to a JSONL file on the runner's local disk. That is all. Nothing has been sent to GitHub, there is no comment ID, and the comment's fate is still open: the finalizer may post it after the session, may drop it if the classifier calls it a test, or may never run (for example, if no GitHub credential is available). If the runner is discarded before the finalizer posts it, the comment is gone.

So the outer workflow should record this reply as "candidate accepted into a local buffer" and wait for a GitHub comment ID before treating the finding as delivered.
:::

::: exercise
Why can't the outer workflow use the action's session ID to resume a review on a fresh runner?

---

The session ID names a Claude Code session whose state is stored on the runner's local disk, and the review job configures no state transfer or resume. A fresh runner starts empty, so the ID points at state that is not there. Even if the session could be restored, resuming would restore the conversation, not the record of external effects: it would not tell the new job which comments were already posted, and the inline-comment buffer, which also lived on the old runner, would be gone. A rerun has to reconcile against GitHub itself, using recorded receipts and the pull request's current head.
:::

::: exercise
Why does posting at the *current* head create a risk on rerun?

---

When the caller supplies no commit, the inline-comment server posts against the pull request's head at the moment of posting. If new commits were pushed after the review analyzed the code, the file and line number in the finding may now point at different code, or at code that no longer exists. The comment then appears attached to a line it was not about. On a rerun this is more likely, because time has passed and the head may have moved. The remedy is to record the analyzed revision with each finding and, before posting, either post against that revision or re-anchor the comment, invalidating it if the anchored code changed.
:::

::: exercise
A teammate proposes this completion check for the review job: "the job succeeded and the finalizer's log shows no failed posts". Using the evidence table, explain what this check misses, and propose a better one.

---

The job's success says the worker passed its own terminal checks and the finalizer did not throw. The finalizer's log covers only buffered comments, and its count reports how many posting calls returned successfully. The check therefore misses comments the worker intended to publish but never sent to the tool, comments that were dropped by the classifier, and the whole immediate-posting path, which never touches the finalizer. It also cannot tell "no findings" from "findings lost".

A better check compares two recorded lists: the findings the review selected for publication (with the analyzed revision) and the GitHub comment IDs that exist for this pull request and revision, read back from GitHub's API. Every selected finding should map to a comment ID, or to an explicit disposition such as "invalidated by a new commit". An empty list of findings should be an explicit "no actionable findings" result.
:::

## Sources

- [Claude Code Action source pinned 4 December 2026](https://github.com/anthropics/claude-code-action/tree/d305b0f28abc435c6c13fb5a49abec683fbfc74f), in particular the [inline-comment server](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/mcp/github-inline-comment-server.ts#L89-L211), the [buffered-comment finalizer](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/entrypoints/post-buffered-inline-comments.ts#L48-L149) and the [wrapper entry point](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/entrypoints/run.ts#L582-L595).
- The [December review workflow](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/.github/workflows/claude-review.yml#L1-L41) and the [historical workflow at `8b7fe18`](https://github.com/anthropics/claude-code-action/blob/8b7fe18f7e4d7d3ce373b52a971a3e41ddb9fdb1/.github/workflows/claude-review.yml).
- The public record of the 12 March 2026 run: the [review job](https://github.com/anthropics/claude-code-action/actions/runs/22987733952/job/66741783333), the [inline comment](https://api.github.com/repos/anthropics/claude-code-action/pulls/comments/2922361593) and the [summary comment](https://github.com/anthropics/claude-code-action/pull/1048#issuecomment-4044062921).
- GitHub REST API, [create a review comment for a pull request](https://docs.github.com/en/rest/pulls/comments#create-a-review-comment-for-a-pull-request).
- [Upstream tests for the buffered-comment policies](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/test/post-buffered-inline-comments.test.ts#L60-L94), not run by this study.
