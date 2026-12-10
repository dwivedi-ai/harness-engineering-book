---
summary: >-
  A map of the primary sources behind the study, in seven groups. For each source it gives the
  date or version the study relied on, links to the original, the chapters that discuss it, what
  to read it for and where its evidence ends. Use it to find the original behind a claim, or to
  plan your own reading.
---

This appendix maps the primary sources behind the study. For each source it says what to read it for and where its evidence ends, and it names the chapters of this book that discuss it. Use it to find the original behind a claim in a chapter, or to plan your own reading. The chapters themselves contain more precise references, down to the line of code, at the point where each claim is made.

**Dates.** Each entry's date identifies the publication, the revision, or the snapshot of the linked implementation, as the entry states. Documentation and leaderboards that change over time were inspected on 10 December 2026. Where a page gives no publication date, the entry says so.

**How the entries are organized.** Most entries have two parts. *Read for* says what the source is good for. *Limits* says what to check elsewhere before relying on it. In the groups on search and evaluation and on other kinds of work, the first part is called *Why it's here* or *Research use* instead, and some entries have no *Limits*. The sources are grouped as the study grouped them:

- [Coding, context and execution](#coding-context-and-execution)
- [Visual and temporal work](#visual-and-temporal-work)
- [Search, evaluation and adjacent systems](#search-evaluation-and-adjacent-systems)
- [Evidence trails worth following in full](#evidence-trails-worth-following-in-full)
- [Worker integration, inference ownership and delivery](#worker-integration-inference-ownership-and-delivery)
- [Evidence from other kinds of work](#evidence-from-other-kinds-of-work)
- [Creative direction and interaction design](#creative-direction-and-interaction-design)

## Coding, context and execution

**OpenAI, Harness engineering** (11 February 2026). [Article](https://openai.com/index/harness-engineering/). Discussed in [[ch:what-is-a-harness]], [[ch:where-capability-comes-from]] and [[ch:case-coding]].

- *Read for:* team-level design of the environment, startup for each worktree, an observable user interface and local telemetry. It explains how the repository itself becomes part of the agent's interface.
- *Limits:* the figures for throughput and for human effort saved come from a single builder's account.

**OpenAI, Codex session loop** (source snapshot of 25 January 2026, Codex CLI 0.91.0). [Code](https://github.com/openai/codex/blob/3684bc646e0f1123e76a90f03cfb1111358f1aa1/codex-rs/core/src/codex.rs#L2902-L3024), [engineering account of the agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/). Discussed in [[ch:case-coding]], [[ch:actions-and-tools]] and [[ch:execution-and-recovery]].

- *Read for:* how the loop schedules inference and tools, handles additional user inputs and constructs the history. The coding case study follows cancellation, process IDs and the synthetic results recorded for aborted tools.
- *Limits:* resuming a message sequence does not establish the state of the outside world. One CLI revision cannot establish how every hosted product behaves.

::: source-note
The research note dates this snapshot but does not name its version. The coding case study identifies the same commit (`3684bc6`) as Codex CLI 0.91.0. The experiments and [[cht:codex-worker]] use a later release, Codex CLI 0.175.0, listed under worker integration below. The two describe different releases about eleven months apart, so a statement about the 0.91.0 turn loop is not evidence about 0.175.0, or the reverse.
:::

**Yang et al., SWE-agent** (May 2024; version 3, November 2024). [Paper](https://arxiv.org/html/2405.15793v3), [mini-SWE-agent adapter, July 2026](https://github.com/SWE-agent/mini-SWE-agent/blob/a83fcae82d2a08f0ee0c688f9d137b3566c097f8/src/minisweagent/environments/docker.py). Discussed in [[ch:where-capability-comes-from]], [[ch:actions-and-tools]] and [[ch:case-coding]].

- *Read for:* the original ablations of the agent's interface, which vary search, the number of visible lines and the history. The later minimal agent illustrates a different contract for whether the shell persists between commands.
- *Limits:* comparing scores across model generations would erase the controls of the original ablation.

**Pan et al., SWE-Gym** (December 2024; version 2, June 2025). [Paper](https://arxiv.org/html/2412.21139v2). Discussed in [[ch:where-capability-comes-from]].

- *Read for:* training on trajectories makes tool interfaces and termination rules part of the model's experience. Includes a negative result for adding successful on-policy trajectories.
- *Limits:* compare training recipes within their own scaffolds, and keep a reusable policy apart from a usable runtime.

**Xia et al., Agentless** (2024 paper; release of October 2024). [Paper](https://arxiv.org/html/2407.01489v2), [v1.5.0 artifacts](https://github.com/OpenAutoCoder/Agentless/releases/tag/v1.5.0). Discussed in [[ch:what-is-a-harness]], [[ch:verification]] and [[ch:case-coding]].

- *Read for:* a fixed workflow with localization, sampled repairs and a ranker. Go from the paper's cumulative ablation to the executable ranker and its inputs.
- *Limits:* inspect the empty, untested and fallback selections. The study's [[ch:experiments#what-a-selected-patch-says-about-verification|local replay]] reproduces the decisions independently of model generation.

**Google ADK, context architecture** (4 December 2025). [Article](https://developers.googleblog.com/architecting-efficient-context-aware-multi-agent-framework-for-production/), [v1.20.0 summarizer](https://github.com/google/adk-python/blob/960b206752918d13f127a9d6ed8d21d34bcbc7fa/src/google/adk/apps/llm_event_summarizer.py#L73-L129), [December 2026 formatter](https://github.com/google/adk-python/blob/e54d6a9d90195aa2d1fd251f4a65b1787e2c821d/src/google/adk/apps/llm_event_summarizer.py#L83-L126). Discussed in [[ch:context-and-memory]] and [[ch:case-context]].

- *Read for:* compare the event store, the model's view and the actual text sent to the summarizer, across versions.
- *Limits:* a field available to a summarizer may still disappear from its output, or be stale when it is reused.

**Anthropic, series on long-running agents** (26 November 2025, 24 March 2026 and 8 April 2026). [Long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents), [application development](https://www.anthropic.com/research/harness-design-long-running-apps), [Managed Agents](https://www.anthropic.com/research/managed-agents). Discussed in [[ch:what-is-a-harness]], [[ch:case-context]], [[ch:execution-and-recovery]], [[ch:case-execution]] and [[ch:authority-and-safety]].

- *Read for:* read the three posts in order, for the initializer, the progress records, the changing value of resets and sprints, and the separate lifetimes of session, harness and execution environment.
- *Limits:* the models, tasks and deployment settings change from one post to the next. Keep the authors' own scope for speedups and qualitative outcomes.

**LangGraph 1.0.5** (12 December 2025). [Pregel phases](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/langgraph/langgraph/pregel/main.py#L323-L374), [step completion](https://github.com/langchain-ai/langgraph/blob/84023451a2bd5987b1d4df530f4145d503d75ccb/libs/langgraph/langgraph/pregel/_loop.py#L508-L591). Discussed in [[ch:execution-and-recovery]], [[ch:parallel-work]] and [[ch:case-execution]].

- *Read for:* writes at the level of a task, what each channel can see, and recovery by superstep.
- *Limits:* the checkpointer's transaction does not cover the transaction of an arbitrary external service, so one can commit without the other. See the study's [[ch:experiments#what-a-synchronous-checkpoint-can-recover|local process-kill test]].

**OpenAI Symphony** (snapshot of 15 September 2026). [Normative specification](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/SPEC.md), [Elixir implementation](https://github.com/openai/symphony/blob/be10a1b79df723d6d7612b5651c8522704dafb2e/elixir/lib/symphony_elixir/orchestrator.ex). Discussed in [[ch:execution-and-recovery]], [[ch:parallel-work]] and [[ch:case-execution]].

- *Read for:* why a clean worker exit may lead to another check, what the issue tracker's state means, and how recovery can be reconstructed from outside the worker.
- *Limits:* this serial scheduling authority does not itself arbitrate arbitrary writes further downstream.

**Liu et al., CompactionBench** (November 2026) and ***Remembering Is Not Being Right*** (preprint, December 2026). [CompactionBench](https://www.microsoft.com/en-us/research/publication/benchmarking-long-horizon-agent-context-compaction-with-compactionbench/), [preprint](https://arxiv.org/html/2612.11030v1). Discussed in [[ch:context-and-memory]] and [[ch:case-context]].

- *Read for:* the first connects a production distribution of token counts to a benchmark that accounts for caching. The second tests stale records and compaction with controlled interventions on fixed event streams.
- *Limits:* the production statistics, the benchmark interventions and the counter edits are measured in different units. Neither establishes one best memory policy for all cases.

## Visual and temporal work

**tldraw, Harnessing the agents** (builder's account of 22 September 2026; source snapshot of 9 December 2026). [Blog post](https://tldraw.dev/blog/harnessing-the-agents), [agent starter source](https://github.com/tldraw/tldraw/tree/42c33a9735b3e04ec1a9e0dc734ae1390f6712dd/templates/agent). Discussed in [[ch:actions-and-tools]] and [[ch:case-design]].

- *Read for:* progressive native edits, coordinate transforms, the viewport and object IDs. Compare the shipped sample with the team's later product direction.
- *Limits:* the published starter and the product described in the post are different configurations. The study's [[ch:experiments#who-owns-a-shape-after-an-agent-edits-it|`native-editing` experiment]] tested the starter.

**Si et al., Design2Code, and Li et al., Sketch2Code** (NAACL, April 2025). [Design2Code](https://aclanthology.org/2025.naacl-long.199/), [Sketch2Code](https://aclanthology.org/2025.naacl-long.198/). Discussed in [[ch:verification]] and [[ch:case-design]].

- *Read for:* reconstruction of a reference design, block-level metrics, failure paths, and eliciting intent the user has not stated.
- *Limits:* prompts that know the target, or simulated users, can have information that is not available during normal authoring.

**Guo et al., Visual Feedback for Iterative Text Layout Refinement (VFLM)** (preprint March 2026; CVPR, June 2026). [Paper](https://arxiv.org/html/2603.22187v1), [VFLM inference driver](https://github.com/FolSpark/VFLM/blob/79cd0e5877fb2180d7064ec5e57b6b13177f0acc/infer_mymodel_format_v3.py#L148-L275). Discussed in [[ch:the-harness-loop]] and [[ch:case-design]].

- *Read for:* SVG generation, actual rendering of intermediate results, and mixed movements across OCR, overlap and alignment scores.
- *Limits:* training on refinement trajectories, making more calls and adding image feedback are different interventions.

**FilmAgent** (January 2025; release tree inspected at a revision of August 2026). [Paper](https://arxiv.org/html/2501.12909v1), [legacy project](https://github.com/HITsz-TMG/FilmAgent/tree/16c1ce0b553e30eff90ff1274e8a8a63c1d548a3/FilmAgent). Discussed in [[ch:case-video]].

- *Read for:* which agent controls dialogue, where the code enforces staging constraints, and where Unity takes over.
- *Limits:* the study's [[ch:experiments#audit-of-released-filmagent-shooting-scripts|audit of the archived scripts]] measures structural relations. Neither role names nor valid JSON establish the quality an audience perceives.

**Lin et al., VideoDirectorGPT** (September 2023) and **Kong et al., MVAgent** (September 2026). [VideoDirectorGPT](https://arxiv.org/abs/2309.15091), [MVAgent](https://arxiv.org/html/2609.30609v1). Discussed in [[ch:case-video]].

- *Read for:* generation conditioned on a layout, compared with using the observed outcome of one shot to condition the next. Keep selection during training apart from selection at inference.
- *Limits:* quality comparisons depend on which generators are supported, the sample budget, where the baselines came from, and the metric.

**Huang et al., VBench** (CVPR, June 2024) and **OpenTimelineIO v0.16.0** (April 2024). [VBench](https://openaccess.thecvf.com/content/CVPR2024/html/Huang_VBench_Comprehensive_Benchmark_Suite_for_Video_Generative_Models_CVPR_2024_paper.html), [OTIO time ranges](https://opentimelineio.readthedocs.io/en/v0.16.0/tutorials/time-ranges.html). Discussed in [[ch:case-video]].

- *Read for:* complementary properties of motion and consistency, plus precise media ranges, trims and transitions in an editing timeline.
- *Limits:* quality metrics computed per clip leave editorial intent, audio and causality across cuts partly unobserved.

## Search, evaluation and adjacent systems

**Romera-Paredes et al., FunSearch** (December 2023) and **AlphaEvolve** (June 2025). [FunSearch paper](https://www.nature.com/articles/s41586-023-06924-6), [released implementation, February 2024](https://github.com/google-deepmind/funsearch/tree/cc53f274237d7ab05c19df939edbc1f9616a7c19/implementation), [AlphaEvolve](https://arxiv.org/html/2506.13131v1). Discussed in [[ch:verification]] and [[ch:case-search-skills]].

- *Why it's here:* selection over a population is feedback, even when no model reads its own errors. The code shows that candidates can be admitted on partial scores, and that some parts are explicit stubs. The study's [[ch:experiments#independent-check-of-a-released-search-result|certificate check]] makes one released result independently checkable.

**Wang et al., Voyager** (May 2023, revised October 2023). [Paper](https://arxiv.org/abs/2305.16291), [agent and skill manager, July 2023](https://github.com/MineDojo/Voyager/tree/55e45a880755d0c8c66ca7fb5fe7962ac8974f89/voyager). Discussed in [[ch:design-method]], [[ch:case-search-skills]] and [[ch:cross-domain]].

- *Why it's here:* it shows the difference between code retrieved into a prompt, code the environment can call, and an episode-level critic's decision to admit a skill into the library.

**Trivedi et al., AppWorld** (ACL, August 2024) and **Yao et al., τ-bench** (June 2024). [AppWorld](https://aclanthology.org/2024.acl-long.850/), [τ-bench](https://arxiv.org/html/2406.12045v1). AppWorld is discussed in [[ch:design-method]], [[ch:verification]], [[ch:authority-and-safety]] and [[ch:cross-domain]]; τ-bench in [[ch:authority-and-safety]] and [[ch:evaluating-harnesses]].

- *Why it's here:* AppWorld links final states and unintended changes to task success; τ-bench then inspects reliability across repeated interactions with a user.
- *Limits:* simulators provide an authority that many deployed tools lack.

**Kapoor et al., HAL** (October 2025). [Paper](https://arxiv.org/html/2510.11977v1), [SWE-bench Verified Mini leaderboard (changes over time)](https://hal.cs.princeton.edu/swebench_verified_mini), [reliability corrections](https://hal.cs.princeton.edu/reliability/). Discussed in [[ch:the-harness-loop]], [[ch:where-capability-comes-from]] and [[ch:evaluating-harnesses]].

- *Why it's here:* comparisons task by task, costs, effects that differ by model and by scaffold, and corrected evaluation leaks. The study's [[ch:experiments#reading-a-harness-comparison-one-task-at-a-time|archived numeric snapshot and trace audit]] preserve the specific observations it used.

**METR, time horizon** (19 March 2025) and **maintainer review** (10 March 2026). [Time horizon](https://metr.org/blog/2025-03-19-measuring-ai-ability-to-complete-long-tasks/), [maintainer review](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/). Discussed in [[ch:verification]], [[ch:case-coding]] and [[ch:evaluating-harnesses]].

- *Why it's here:* the time a human takes for a task, and whether a maintainer would accept the result, test different claims from the time an agent takes and whether automated tests pass.
- *Limits:* check how the sample was selected, and the baseline of historical human patches.

**Kim et al., Scaling agent systems** (December 2025; version 3, April 2026) and **Anthropic, compiler project** (February 2026). [Kim et al.](https://arxiv.org/html/2512.08296v3), [compiler project](https://www.anthropic.com/research/building-c-compiler). Kim et al. is discussed in [[ch:parallel-work]]; the compiler project in [[ch:design-method]] and [[ch:parallel-work]].

- *Why it's here:* controlled comparisons of agent topologies, and a concrete change to a diagnostic oracle.
- *Limits:* a held-out configuration within one suite and a fresh family of production tasks support different claims.

**Wang et al., Rethinking the Evaluation of Harness Evolution** (version 4, October 2026). [Paper](https://arxiv.org/html/2607.12227v4). Discussed in [[ch:evaluating-harnesses]].

- *Why it's here:* contrasts held-out transfer on terminal tasks with adaptation to each task in games.
- *Limits:* read the scoring budget before attributing a change to the architecture.

**Saltzer, Reed and Clark, End-to-End Arguments in System Design** (November 1984) and **Mokhov et al., Build Systems à la Carte** (2018). [End-to-end arguments](https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf), [Build systems](https://www.microsoft.com/en-us/research/publication/build-systems-la-carte/). The end-to-end arguments are discussed in [[ch:the-harness-loop]] and [[ch:verification]]; build systems in [[ch:the-harness-loop]] and [[ch:context-and-memory]].

- *Why it's here:* independent checking of outcomes, discovering dependencies, scheduling, and deciding when work can be reused.
- *Limits:* applying these ideas to agents is the study's own design deduction [[ev:deduction]].

**AWS Builders' Library, Making retries safe with idempotent APIs** (no publication date given on the page) and **Google SRE, Addressing cascading failures** (2016 book). [AWS](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/), [Google SRE](https://sre.google/sre-book/addressing-cascading-failures/). Discussed in [[ch:execution-and-recovery]] and [[ch:case-execution]]; the SRE chapter also in [[ch:observability-and-cost]].

- *Why it's here:* the identity of a client request, keeping distinct user intents distinct, and how retries amplify load. These explain properties in [[cht:case-execution]] without depending on model behavior.

**Debenedetti et al., CaMeL** (March 2025, revised June 2025). [Paper](https://arxiv.org/abs/2503.18813). Discussed in [[ch:authority-and-safety]].

- *Why it's here:* authority and the flow of information at the tool boundary.
- *Limits:* the security result holds only for a specified policy, interpreter and trust model.

## Evidence trails worth following in full

These are paths from a published claim down to the mechanism underneath it. Each is worth walking end to end.

1. **Agentless to Matplotlib.** From the Agentless paper, follow the release archive through the selector into the exact upstream Matplotlib test. The collection of axes and the rendered visibility of the axes answer different questions. Record: the [[ch:experiments#what-a-selected-patch-says-about-verification|`coding` experiment]]; told in [[cht:what-is-a-harness]] and [[cht:case-coding]].
2. **HAL's 0/50 to the action parser.** From HAL's 0/50 cell for DeepSeek R1, follow the archived provider calls back to the configured action parser. This locates a compatibility problem that an aggregate score hides. Record: the [[ch:experiments#reading-a-harness-comparison-one-task-at-a-time|`evaluation` experiment]]; told in [[cht:evaluating-harnesses]].
3. **The ADK article to the compaction formatter.** From the ADK architecture article, follow a structured tool result into the old and the new compaction formatter. The release history changes what a builder can reasonably expect from a feature with the same name. Told in [[cht:case-context]].

## Worker integration, inference ownership and delivery

**OpenAI Responses and Anthropic Messages** (documentation consulted 10 December 2026). [OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling), [Anthropic tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview). Discussed in [[ch:existing-agents]] and [[ch:claude-code-worker]].

- *Read for:* follow one tool request through matching its result and continuing the conversation.
- *Limits:* the provider specifies the wire protocol for client tools. The application still implements their effects.

**Claude Code headless mode and Agent SDK** (documentation consulted 10 December 2026). [Python SDK source](https://github.com/anthropics/claude-agent-sdk-python/blob/8411d8eae17fd9531805be343123692d11f23b56/src/claude_agent_sdk/_internal/query.py), [December ACP adapter](https://github.com/zed-industries/claude-agent-acp/tree/3c7a142793731741f773868fdc7f7dfa11501a0f), [headless contract](https://code.claude.com/docs/en/headless). Discussed in [[ch:claude-code-worker]]; the headless contract also in [[ch:authority-and-safety]].

- *Read for:* the SDK's actual reader and dispatcher explain how a host can receive permission requests during a run. Compare the official headless contract with the extra history and interface mappings the adapter adds. See [[cht:claude-code-worker]] and the [[ch:experiments#observing-a-closed-model-worker-without-a-live-model|`closed-workers` experiment]].

**OpenAI Codex 0.175.0 and the maintained ACP adapter 2.13.0** (inspected 10 December 2026). [Official app-server documentation](https://developers.openai.com/codex/app-server). Discussed in [[ch:codex-worker]].

- *Read for:* read together with the study's pinned implementation and conformance study in [[cht:codex-worker]] and the [[ch:experiments#a-real-codex-agent-with-a-deterministic-model-endpoint|`codex-protocol` experiment]].
- *Limits:* old and new ACP adapters have different integration boundaries.

**Google Antigravity CLI 1.5.17 and SDK** (documentation consulted 10 December 2026). [Native ACP](https://antigravity.google/docs/cli/acp/), [headless streaming](https://antigravity.google/docs/cli/headless/), [SDK quickstart](https://antigravity.google/docs/sdk/quickstart/). Discussed in [[ch:antigravity-worker]].

- *Read for:* it separates four entry points: a single printed result, multi-turn standard input, native ACP and the programmatic SDK. See [[cht:antigravity-worker]].
- *Limits:* the study's [[repo:experiments/closed-workers/agy.json|actual handshake]] establishes a narrower claim than the capability documentation.

**ACP v1 and MCP** (checked 10 December 2026). [ACP lifecycle and session replay](https://agentclientprotocol.com/protocol/session-setup), [ACP prompt turn](https://agentclientprotocol.com/protocol/prompt-turn), [MCP architecture, 25 November 2025](https://modelcontextprotocol.io/specification/2025-11-25/architecture). Discussed in [[ch:existing-agents]], [[ch:antigravity-worker]] and [[ch:authority-and-safety]].

- *Read for:* the direction of requests, optional capabilities and the obligation to replay a session.
- *Limits:* a capability declared at the protocol level is separate from product policy and from what is available at runtime.

**Ollama 0.32.1 with Llama 3.2 1B, and Anthropic's strict tool-use contract** (studied 10 December 2026). Pinned source and protocol references are in [[cht:open-weight-serving]].

- *Read for:* the local stack makes the rendered prompt, the raw model text and the parsed tool call separately inspectable. See the [[ch:experiments#one-model-three-interfaces-to-a-color-lookup|`serving-boundary` experiment]].
- *Limits:* the comparison with the hosted API relies on documented guarantees.

**Anthropic, Claude Code Action** (public run of 12 March 2026; separate implementation of December 2026). The job, the comment it published and annotations of the source are in [[cht:github-action]].

- *Read for:* a public review record ties an observed job to a comment published at its commit.
- *Limits:* the later source shows buffering and publishing stages; it is kept separate from the historical run.

## Evidence from other kinds of work

**Barres et al., τ²-bench** (June 2025). [Paper](https://arxiv.org/html/2506.07982v1), [original telecom release](https://github.com/sierra-research/tau2-bench/tree/37199f36924c8896f5e048360691f8476cd89ba1). Discussed in [[ch:case-support]].

- *Research use:* study what happens when the user, the agent and the evaluator control different things. The study's [[ch:experiments#replaying-a-two-party-support-evaluator|two-party replay]] reconstructs the reward from recorded tool calls and task-specific obligations.

**Skarlinski et al., PaperQA2** (September 2024) and **Shao et al., STORM** (NAACL 2024). [PaperQA2](https://arxiv.org/abs/2409.13740), [STORM](https://aclanthology.org/2024.naacl-long.347/). Discussed in [[ch:case-research]]; STORM also in [[ch:parallel-work]].

- *Research use:* compare evidence that accumulates in a mutable store with retrieval and citation assembly done section by section. Use [[cht:case-research]] to separate the architecture from the authors' evaluation.

**Gao et al., ALCE** (May 2023). [Paper](https://arxiv.org/abs/2305.14627), [human evaluation release](https://github.com/princeton-nlp/ALCE/tree/246c476a4edfc564266b7346b6e29ef4861ae937/human_eval). Discussed in [[ch:case-research]].

- *Research use:* sentence-level annotations let you reconstruct hypothetical gates that release or hold a whole answer. See the study's [[ch:experiments#what-would-an-answer-level-citation-gate-release|`citation-support` experiment]].
- *Limits:* the judges measure whether the cited documents support a sentence, nothing more.

**Jiang et al., GenAI Arena** (June 2024). [Paper](https://arxiv.org/abs/2406.04485), [pinned GenAI-Bench human votes](https://huggingface.co/datasets/TIGER-Lab/GenAI-Bench/blob/7981a194091d2201447f0c0e9cc4261dd5ad5846/video_generation/test_v1-00000-of-00001.parquet). Discussed in [[ch:case-video]].

- *Research use:* the study's [[ch:experiments#can-two-video-judges-decide-when-to-deliver-a-take|video judgment experiment]] joins paired judge outputs, prompt identities and four-way human judgments. A pair can be judged unacceptable by humans even when two judges agree on a preferred take.

**Microsoft Data Formulator 0.8.0b1** (no date in the research note; the experiment pins the revision of 15 August 2026). The pinned application, its papers and its transformation design are covered in [[cht:case-analytics]].

- *Research use:* a concrete application of generation, persisted transformation, interactive revision and report inspection. Compare the data available to each stage with the study's [[ch:experiments#two-valid-charts-two-different-winners|executed counterexample]].

**Ahn et al., SayCan** (April 2022), **Huang et al., Inner Monologue** (July 2022) and **Mees et al., CALVIN** (December 2021). [SayCan](https://arxiv.org/abs/2204.01691), [Inner Monologue](https://arxiv.org/abs/2207.05608), [CALVIN](https://arxiv.org/abs/2112.03227). Discussed in [[ch:case-embodied]].

- *Research use:* compare a feasibility check before acting, feedback after execution, and an evaluator that scores sequences of transitions. The study's [[ch:experiments#what-an-affordance-and-a-success-predicate-actually-measure|mechanism study]] exercises the real code paths with authored observations.

## Creative direction and interaction design

Three sources from human-computer interaction bear on how alternatives are generated, critiqued and explored:

- **Marks et al., Design Galleries** (1997). Sampling and arranging alternative outputs of a parameterized graphics system. [Paper](https://www.merl.com/publications/docs/TR97-14.pdf)
- **Dow et al., Parallel prototyping** (2010). How the timing of critique differs between parallel and serial prototyping by people. [Paper](https://hci.stanford.edu/publications/2010/parallel-prototyping/ParallelPrototyping2010-final.pdf)
- **Swearngin et al., Scout** (2020). Mixed-initiative layout exploration based on constraints, compared with a baseline tool. [Paper](https://arxiv.org/abs/2001.05424)

Their evidence concerns different interfaces and different groups of participants from the agent systems in this book.
