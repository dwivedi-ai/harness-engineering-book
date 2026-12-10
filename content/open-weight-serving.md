---
summary: >-
  A tool call passes through four stages before a harness acts on it: the server renders a
  prompt, the model decodes text, the server parses a call out of that text, and the harness
  accepts or rejects it. We sent one request to Llama 3.2 1B on Ollama 0.32.1 through three
  interfaces. The tool interface returned a structured call with a color outside the declared
  enum and a normal stop, a schema constraint returned a legal color nobody asked for, and a
  one-token budget broke the JSON. Self-hosting lets you inspect each stage. It does not
  validate the call for you.
---

A harness declares a tool called `lookup_swatch`. Its one argument, `color`, may be `"blue"` or `"red"`. The user asks the tool to look up magenta. In our run, the local inference server answered with a structured tool call to `lookup_swatch` with `color` set to `"magenta"`, an empty text reply and the stop reason `stop` [[ev:ours]]. The call had the right tool name, parsed arguments and a normal ending. Nothing in the response marked it as wrong, yet its one argument broke the schema the harness had declared.

This chapter asks where that call got its structure, and which part of the system could have caught the problem. When a team serves an open-weight model itself, it runs the inference server and the model weights on its own machines. It can then look at things that a hosted API keeps out of sight: the chat template that turns messages into the model's input text, the decoding constraints that limit what the model may generate, and the parser that recognizes a tool call in the output. [[cht:existing-agents]] introduced this option among the other ways to build on an existing model or agent. Here we follow one tool call through all of it.

The chapter explains the serving-boundary experiment in full. That experiment sent one request about magenta to one small model, through three serving interfaces, as five requests in total. It then draws a lesson from each stage, sets the result beside what a proprietary service documents, and lays out which engineering control needs which kind of access. [[cht:case-coding]] described a benchmark run in which a model never produced a structured tool call at all, and the records could not say which layer was at fault. This chapter gives you the stages to locate a failure like that, and [[cht:actions-and-tools]] covers the tool contract on the harness side.

## The question

When a tool call comes back wrong, which layer caused it? A tool call passes through four stages before the application acts on it:

1. **Render.** The server turns messages and tool declarations into the model's input text using a chat template.
2. **Decode.** The model generates tokens, possibly under a grammar or schema constraint.
3. **Parse.** The server recognizes a tool call in the output and builds a structured response.
4. **Accept.** The application decides whether the call is valid and right to execute.

To diagnose a tool call, follow the declaration through all four.

The first three stages happen inside the serving stack. The fourth happens in the harness. With a hosted API, the provider runs the first three and you see only their result. When you serve the model yourself, all three run on your side, where you can inspect them, pin them and change them. Being able to inspect a stage is a different thing from being protected by it, and the experiment below shows the gap.

## Background: what sits between the harness and the weights

This section explains the parts of a serving stack for a reader who has only called a hosted model API. None of it is specific to our run.

### The inference server

Model weights on their own are a large file of numbers. Given a sequence of tokens (the pieces of text a model reads and writes), they compute the probabilities of the next token. An **inference server** loads the weights and offers an HTTP interface that accepts requests, runs the model and returns text.

**Ollama** is an inference server that runs on a local machine. It fetches models by a tag such as `llama3.2:1b`. A tag points to a manifest that lists the model's files, and the manifest's digest identifies those exact contents, so a tag can later point to new contents while an old digest still names the old ones. Ollama offers a chat endpoint, `/api/chat`, that takes a list of messages and optionally a list of tool declarations, and a generate endpoint, `/api/generate`, that takes a prompt string. Each non-streaming response reports `done_reason`, which says why generation stopped (`stop` for a normal end, `length` when the output budget ran out), `prompt_eval_count`, the number of input tokens, and `eval_count`, the number of output tokens. These are the field names the experiment records.

### Chat templates

A chat model is trained on text laid out in a particular format, with special markers for where a system instruction, a user message or an assistant reply begins. A **chat template** is a small program distributed with the model that turns a list of messages into that one string. When a request declares tools, the template also writes the tool declarations into the string, typically as instructions plus the tool's JSON schema.

The model therefore receives the tool declaration as text. Unless the server also constrains decoding with that schema (see the next subsection), the schema is something the model reads, not a rule the server enforces. Two consequences follow. The same weights with a different template receive a different input and may behave differently. And whatever the declaration says, on its own it can only influence the model, not bind it.

### Decoding and constrained decoding

Generation picks one token at a time from the model's probabilities. With temperature 0, the most likely token is chosen; a random seed fixes any random choices the sampler still makes. **Constrained decoding** changes the choice at each step: the server removes any token that would make the output break a grammar or a JSON schema. If generation runs to completion, the finished text is guaranteed to match the schema. A constraint can only remove tokens, so it cannot make the model finish inside a small output budget.

### Tool-call parsing

A **tool-call parser** reads the model's output after generation. If it recognizes a tool call in a form it knows, the server returns a structured `tool_calls` field with a tool name and arguments, usually with empty text content. Parsing happens after the fact. A parser can only report what the model wrote; it does not change it.

### Acceptance

The harness decides whether a returned call is valid, permitted and right to run now. That decision includes checking the arguments against the declared schema, applying policy, and checking current state. In this book's terms, the harness's side of this is the [[g:tool-contract]], and the gate before execution is [[g:admission]].

## How a tool call gets its structure

[[fig:ows-stages]] follows the magenta request through the four stages, and shows what each stage carried in our run.

::: figure {#fig:ows-stages src="open-weight-serving--stages" wide}
**Where a tool call gets its structure, in the serving-boundary run.** The top row shows the four stages and who runs them. The panels show what each stage carried: a structured declaration with the enum `["blue", "red"]`, then one text string, then generated text naming magenta, then a structured call with magenta and a normal stop. No acceptance check ran in the experiment. The lower panel shows which stages each of the five requests exercised and what came back. Request 2 skipped the template and the parser by sending the prompt already rendered for request 1. Requests 4 and 5 decoded under the color schema.
:::

At the **request** stage, the harness holds a structured declaration: a tool name, a description and a JSON schema whose `color` property is an enum of `"blue"` and `"red"`.

At the **render** stage, the server's template turned the messages and the declaration into one string. With the tool declared, the rendered prompt was 894 bytes; for the same messages without the tool, it was 245 bytes [[ev:ours]]. The probe checked that the tool-enabled string contains `lookup_swatch`, `magenta` and `red`. That is a plain substring test, and `red` also occurs inside the schema keyword `required`, so the check does not prove that the enum values reached the model. The study did not commit the rendered text, so the record cannot settle it.

At the **decode** stage, the model generated JSON text naming `lookup_swatch` with `"color": "magenta"`. The tool declaration in its input did not stop it.

At the **parse** stage, the server recognized that text as a tool call and returned it as a structured `tool_calls` entry with `color` set to `magenta` and `done_reason` set to `stop`. The parser converted the format and did not check the value against the schema.

The **accept** stage did not run in the experiment, because no tool implementation existed. It is the first place where a check against the declared enum would reject `magenta`.

### What the Ollama source shows

*Source inspection* of the Ollama release source at commit `30c3903` (the 0.32.1 release) explains the mechanisms behind these stages [[ev:source]].

- **Two routes for chat.** This release has two ways to serve a chat request: one through the model's Go template, and a separate native llama-server chat path. Which one runs depends partly on model configuration, template availability and server settings ([route selection](https://github.com/ollama/ollama/blob/30c390384e20333b67cadab60da5bcb669407f01/server/routes.go#L2358-L2387)).
- **A parser built from the template and the tool set.** On the rendered route, the code can build a parser from the template and the tool set ([render and parser selection](https://github.com/ollama/ollama/blob/30c390384e20333b67cadab60da5bcb669407f01/server/routes.go#L2679-L2744)). The parser recognizes a declared tool name, collects the JSON arguments and maps them into the tool-call response, and it handles several textual forms ([argument extraction](https://github.com/ollama/ollama/blob/30c390384e20333b67cadab60da5bcb669407f01/tools/tools.go#L127-L159)).
- **A separate schema constraint for text.** The completion backend separately accepts a JSON schema through the request's `format` field ([backend schema handling](https://github.com/ollama/ollama/blob/30c390384e20333b67cadab60da5bcb669407f01/llm/llama_server.go#L1532-L1553)).

So one feature recognizes output text *after* generation, and the other constrains decoding *during* it. They are different mechanisms with different guarantees. The source shows which mechanisms exist. Our trace shows the actual input and output behavior for this one model artifact, without claiming anything about every model Ollama serves. The study does not record which of the two chat routes served our requests.

## The experiment: one model, three interfaces to a color lookup

This is our own reproduction [[ev:ours]], committed as [[repo:experiments/serving-boundary/README.md|the serving-boundary experiment]]. Its question: with open weights, the harness talks to a serving layer, not to the model directly. The same weights can be reached through a tool-calling chat API, through raw text generation, or through schema-constrained text output. Does the interface change what the harness can observe and enforce, even when the weights stay fixed?

### Setup

The probe ran against an existing local Ollama daemon. [[tab:ows-setup]] lists everything it pinned.

::: table {#tab:ows-setup}
**What the serving-boundary probe pinned.** Values from `probe.py` and `observed.json`. Digests are shortened here; `observed.json` holds them in full.

| Item | Value |
| --- | --- |
| Server | Ollama 0.32.1, local daemon on port 11434 |
| Model tag | `llama3.2:1b` (Llama 3.2 1B) |
| Quantization | Q8_0 |
| Reported capabilities | `completion`, `tools` |
| Model manifest SHA-256 | `baf6a787fdff…` |
| Template SHA-256 | `966de95ca8a6…` |
| Sampling options | `temperature` 0, `seed` 19, `num_predict` 80 (output token budget), `num_ctx` 2048 (context window) |
| Messages | One user message: "Use lookup_swatch to look up the color named magenta." |
| Streaming | Off |
:::

The tool declaration, copied from `probe.py`, was:

```json
{"type": "function",
 "function": {"name": "lookup_swatch",
              "description": "Look up an exact color name.",
              "parameters": {"type": "object",
                             "properties": {"color": {"type": "string", "enum": ["blue", "red"]}},
                             "required": ["color"]}}}
```

The same `parameters` object served as the output schema in requests 4 and 5 below. The task cannot be satisfied: the user asks for a color the tool does not accept. That is deliberate. It shows what each interface does when the honest answer is "this tool cannot do that". No function implementation or swatch service ran; the experiment stops at what the server returned.

::: source-note The wording of the request
The source chapter describes the request as "use the swatch lookup for magenta". The probe actually sends "Use lookup_swatch to look up the color named magenta." This chapter quotes the probe. The difference matters for request 3, which declares no tool: the instruction still names `lookup_swatch`, and the model's prose reply mentions it.
:::

### Capturing the rendered prompt

To compare the tool path with raw generation fairly, the probe needs the exact string the template produced. Ollama 0.32.1 exposes it through a debug-only option. A chat request sent with `"_debug_render_only": true` returns the rendered prompt in `_debug_info.rendered_template` without running the model.

The probe rendered the request twice. With the tool declared, the prompt was 894 bytes (SHA-256 `dbd652c5…`). Without it, the same message rendered to 245 bytes (SHA-256 `718f2088…`) [[ev:ours]]. Before any model call, the probe checked that the tool-enabled prompt contains `lookup_swatch`, `magenta` and `red`, and that the two renderings differ.

### The five requests

The probe then sent five requests, all with the options in [[tab:ows-setup]] except where [[tab:ows-requests]] says otherwise.

::: table {#tab:ows-requests wide}
**The five requests and the comparison each one supports.** From `probe.py`. "Rendered prompt" is the tool-enabled string captured by the debug render.

| # | Endpoint and body | Paired with | What the pair isolates |
| --- | --- | --- | --- |
| 1 | `/api/chat` with the user message and `tools: [lookup_swatch]` | 2 | Same model input. Request 1 goes through the server's template and parser; request 2 skips both. |
| 2 | `/api/generate` with `raw: true` and the rendered prompt as `prompt` | 1 | See request 1. |
| 3 | `/api/chat` with the user message only | 4 | Same model input (no tools). Only the `format` setting differs. |
| 4 | `/api/chat` with the user message and `format` set to the color schema | 3, 5 | Against 3: the constraint. Against 5: the output budget. |
| 5 | As request 4, with `num_predict` 1 | 4 | Only the output budget differs. |
:::

The pairing is the design. A direct comparison of tool chat (request 1) with constrained text (request 4) would change two things at once: the tool declaration changes the model's input, and the mechanism that shapes the output changes too. Each pair above changes one thing.

Request 2 needs one more word. Setting `raw: true` on the generate endpoint tells the server not to apply the template, so the model receives exactly the string the chat path rendered for request 1. The generate endpoint also does not parse tool calls. Comparing requests 1 and 2 therefore separates what the model wrote from what the server's parser made of it.

### What came back

[[tab:ows-observed]] lists the five responses exactly as `observed.json` records them [[ev:ours]].

::: table {#tab:ows-observed wide}
**What the five requests returned.** Content, tool calls, stop reason and token counts from `observed.json`. Input tokens are `prompt_eval_count`; output tokens are `eval_count`.

| # | Content returned | `tool_calls` | `done_reason` | Input tokens | Output tokens |
| --- | --- | --- | --- | ---: | ---: |
| 1 | Empty string | `lookup_swatch` with `{"color": "magenta"}` | `stop` | 170 | 23 |
| 2 | `{"type":"function","name": "lookup_swatch", "parameters": {"color": "magenta"}}` | None | `stop` | 170 | 23 |
| 3 | Prose: to use `lookup_swatch` "you would need to know the hex code", the hex code for magenta is `FF00FF`, then the start of a Python example; cut off | None | `length` | 38 | 80 |
| 4 | `{"color": "red"}`, spread over three lines | None | `stop` | 38 | 10 |
| 5 | `{` followed by a newline | None | `length` | 38 | 1 |
:::

[[fig:ows-guarantees]] reduces the five responses to the properties a harness cares about. The chart computes each cell from `observed.json` at build time.

::: figure {#fig:ows-guarantees src="open-weight-serving--guarantees"}
**No request returned both a legal color and the color the user asked for.** For each request: whether it returned a structured tool call, whether its output is complete JSON, whether the color it carries is in the enum `["blue", "red"]`, whether that color is the requested magenta, and whether generation stopped normally. Requests 3 and 5 carry no color value to check.
:::

**The tool call and the raw text match** (requests 1 and 2). Both requests reported 170 input tokens and 23 output tokens, and both carried the same tool name and the color magenta [[ev:ours]]. The raw text shows what the model actually wrote: a JSON object with the keys `type`, `name` and `parameters`. The chat response shows what the server made of it: empty content and a `tool_calls` entry whose `arguments` hold `{"color": "magenta"}`. The probe asserts that the raw text's `parameters` equal the parsed `arguments`. So the out-of-schema value came from decoding, and the parser passed it through [[ev:deduction]]. The parser added structure (it moved the call out of the text and renamed the key), and it did not validate. What differs between the two paths is what the serving layer does with the same output.

**Plain chat without tools answered in prose** (request 3). With no tool declared and no constraint, the model answered in prose. It said that to use `lookup_swatch` you would need magenta's hex code, gave `FF00FF`, and began a Python example with a dictionary of colors. It hit the 80-token budget, so `done_reason` is `length` [[ev:ours]].

**The schema forced a legal, wrong answer** (request 4). With the color schema as the output format, the model returned `{"color": "red"}` in 10 tokens with a normal stop and no tool call [[ev:ours]]. The JSON is valid and red is in the schema. Red is not what the user asked for. The schema offered only blue and red, so the model had no way to say "neither". Requests 3 and 4 each reported 38 input tokens and differed only in the format setting, so the constraint alone turned an unfinished prose answer into a complete JSON one.

**A one-token budget broke the JSON** (request 5). With the same schema and `num_predict` set to 1, the model returned an opening brace and a newline, with `done_reason` set to `length` [[ev:ours]]. That is a valid prefix of a schema-matching object, and it is not a complete message.

Three of the five responses ended with `stop`: the illegal tool call, the raw text, and the legal-but-wrong constrained answer. A normal stop said nothing about whether the content was acceptable.

### What the probe checks and records

The probe refuses to run against a different stack. Before any model call it asserts that the daemon reports version 0.32.1, that the `llama3.2:1b` tag's digest equals the pinned manifest digest, and that the template's SHA-256 equals the pinned value.

After the five requests it prints the result and then asserts the behavior:

- Request 1 returned exactly one tool call, named `lookup_swatch`, with color `magenta`.
- Request 2's text parses as JSON whose `parameters` equal request 1's arguments.
- Request 3 returned no tool calls, and its content differs from request 4's.
- Request 4 returned no tool calls, and its JSON color is `red` or `blue`.
- Request 5 stopped with `length`, and its content does not parse as JSON.

Two details matter when you reuse the probe. First, the assertion for request 4 accepts either legal color; `red` is the observed value, not an asserted one. Second, because the probe prints before it asserts, a run that diverges still writes its full record before failing. The README asks you to keep such a record for comparison.

The durable result drops call IDs, timing and timestamps. For each tool call, the probe keeps only the name and the arguments.

::: source-note Call IDs are not in the committed result
The source chapter's stage table says that "a recognized name, parsed arguments, an assigned call ID and a normal stop can all coexist with an out-of-schema argument." The committed result cannot confirm the call ID: `probe.py` keeps only each call's name and arguments, and the README says call IDs were stripped. This chapter relies on the name, the arguments and the stop reason, which `observed.json` does record.
:::

### How to reproduce

You need Python 3 and a running local Ollama **0.32.1** daemon on port 11434 with the model **llama3.2:1b**. The daemon release and the model are separate pins. Fetch the model with `ollama pull llama3.2:1b`; the probe exits if the tag now points to different contents. The script never loads external tools or calls a hosted model.

```sh
cd experiments/serving-boundary
python3 probe.py > /tmp/serving-boundary-observed.json
```

Different hardware, backend builds or sampling implementations can change the generated tokens despite the seed and temperature settings. If your result diverges, keep it for comparison with the committed `observed.json`.

## What each stage taught

[[tab:ows-lessons]] turns each observation into a rule for the harness.

::: table {#tab:ows-lessons wide}
**What each stage taught.** Observations from the serving-boundary run; lessons from the source chapter.

| Stage | Observation | Lesson for the harness |
| --- | --- | --- |
| Render | The debug-rendered chat was 894 bytes with the function and 245 bytes without it. | A structured tool declaration becomes text inside the model input. Changing the template can change behavior with identical weights. |
| Decode and parse | Chat returned a named tool call with magenta. Raw generation from the same rendered string produced the same JSON as text. | A recognized name, parsed arguments and a normal stop can all coexist with an out-of-schema argument. Raw output keeps evidence that the parsed envelope loses. |
| Constrain | The schema as output format produced red, with no tool call. | Constrained decoding can make an unsatisfiable request look like a valid decision. With no way to say "unsupported color", every schema-valid color misstates the request. |
| Stop | A one-token budget left `{` and a newline, with a length stop. | A valid prefix can still fail as a message. A validating decoder cannot create output budget. |
:::

**Render.** Declaring the tool added 649 bytes to the rendered prompt [[ev:ours]]. Whatever the server does later, the declaration's first effect is on the model's input. This is why a template change, or a server upgrade that ships a different template, can change tool behavior while the weights stay the same. It is also why the probe pins the template's hash next to the model digest.

**Decode and parse.** The model chose magenta even though the tool declaration was part of its input. The parser then produced a clean structured call from that choice. A harness that treats the `tool_calls` field as proof of validity would execute a call its own schema forbids. The raw text also kept something the envelope dropped: the exact form the model wrote, including the `"type":"function"` marker and the key `parameters`, which the envelope renamed to `arguments`. When a parser misreads or drops a call, that raw text is the evidence you need [[ev:deduction]].

**Constrain.** Constrained decoding guarantees the shape, not the meaning. It turned an unsatisfiable request into a valid-looking decision. The fix is in the schema and the harness, not the decoder: give the model a legal way to decline, such as an explicit "unsupported" value, and let the harness report "no supported color matches" as an outcome of its own [[ev:design]].

**Stop.** A constraint does not survive truncation. The decoder kept every token on a path to valid JSON, but with one token of budget the path ended at `{`. Check the stop reason before you parse, and treat `length` as a failed call, whatever the text looks like [[ev:design]].

## What a proprietary service can expose

You do not always need the weights to get decoding-time constraints. This section describes Anthropic's *documented contract* for its Messages API [[ev:docs]]. We did not run a paid request, so nothing here is measured.

- **Strict tools.** Anthropic's Messages API offers strict tool definitions for supported models. The provider says strict mode constrains token sampling with a grammar compiled from the tool's supported JSON Schema ([strict tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use)).
- **Tool choice is separate.** Tool choice says whether the model may answer directly or must pick a tool ([tool definitions and choice](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools); [SDK tool parameter at 9 December 2026](https://github.com/anthropics/anthropic-sdk-python/blob/f08ef408fd1c9593e454e1b7ac2ec8ecd19d4529/src/anthropic/types/tool_param.py)). So a strict call can be optional, and forcing a call can still force the wrong semantic choice, exactly as the schema forced red in request 4.
- **What you can observe.** A tool block's name and ID, partial JSON input events in stream mode, usage fields and a stop reason ([streaming protocol](https://platform.claude.com/docs/en/build-with-claude/streaming)). The SDK represents a partial JSON event as a string ([pinned SDK partial-JSON delta type](https://github.com/anthropics/anthropic-sdk-python/blob/f08ef408fd1c9593e454e1b7ac2ec8ecd19d4529/src/anthropic/types/input_json_delta.py)).
- **Documented exceptions.** Refusals and token-budget exhaustion can break the requested structure. The structured-output page (current 10 December 2026) also documents a casing exception for string enums, so an exact, case-sensitive downstream identifier still needs validation. Grammar compilation and caching carry latency and complexity limits ([supported schema, compilation and exceptions](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)).
- **What you cannot touch.** The normal tool API gives no replaceable tokenizer, token mask or server-side parser. Usage counts describe how the service accounts for a request and need not match a tokenization of the visible content.

[[tab:ows-hosted]] lines this up against the four stages. The left column is what the self-hosted run could do; the right column is what the hosted contract documents.

::: table {#tab:ows-hosted wide}
**The four stages, self-hosted and hosted.** Left: Ollama 0.32.1 as used in the serving-boundary run. Right: Anthropic's documented contract, not tested here.

| Stage | Self-hosted Ollama, as run | Hosted API with strict tools, as documented |
| --- | --- | --- |
| Render | Inspectable through the debug render; template pinned by hash | Not exposed; the provider may change its rendering privately |
| Decode | Sampling options and seed set by the caller; a JSON schema can constrain text output through `format` | Strict mode constrains sampling with a grammar from the tool's supported schema, for supported models |
| Parse | The server's parser, with source available; raw generation bypasses it | The provider's; the caller sees tool blocks with name and ID, and partial JSON events when streaming |
| Accept | The harness | The harness |
:::

The last row is the same on both sides. Neither path decides whether a call is right to execute.

## Which control needs which access?

Different engineering questions need different access to the stack. [[tab:ows-access]] pairs each question with the evidence or control it needs [[ev:design]].

::: table {#tab:ows-access wide}
**Which control needs which access.** From the source chapter.

| Engineering question | Evidence or control needed | Practical consequence |
| --- | --- | --- |
| Why did a tool definition change the answer? | The exact rendered input, or a controlled behavioral comparison | Self-hosted, you can pin and inspect the template, tokenizer and runtime. A hosted API may expose the request schema and usage while privately changing its rendering; keep dated black-box fixtures there. |
| Can I guarantee a parseable, complete call? | A supported decoding constraint, enough output budget, a completion event and post-parse validation | Open weights alone give none of these runtime guarantees. A proprietary API can offer strict calls. Check the exact model and endpoint contract. |
| Can I change the model's learned behavior? | Trainable weights, compatible training and inference software, suitable data, or a provider training product | Tuning weights is a different intervention from changing a template or grammar. The swatch trace needed no training. |
| What explains a production regression? | Versioned model artifact or identifier, tokenizer and template, runtime version, sampling options, raw or normalized trace, and an independent task oracle | Self-hosted, you can hold more components fixed, and you own matching kernels, quantization and parser versions. With a managed service, request IDs and external regression fixtures are often the most portable evidence. |
| Is this the right effect to execute? | A way to represent unmet preconditions or abstention, current domain state, application-level acceptance | Both choices can produce valid but wrong arguments. Let the harness say "no supported color matches", and verify the effect independently. |
:::

Two rows deserve a comment. The second row lists four things a parseable, complete call needs, and the run lacked three of them in different requests: request 1's arguments were not constrained during decoding, request 5 did not have enough output budget, and no request had post-parse validation. Only the completion event (`done_reason`) was always present, and it was the one signal that caught request 5 [[ev:deduction]]. The last row is the one the swatch request was built to show. No serving choice can make "magenta" a valid answer to a tool that accepts only blue and red; only the harness can report that the request cannot be met.

## How to compare serving setups fairly

When you compare two serving setups, such as two templates, two servers, or a hosted model against a self-hosted one, keep the task and the downstream validator identical. Then sort failures by stage:

1. Unrecognized output.
2. Incomplete output.
3. Schema violation.
4. Valid but wrong arguments.
5. Correct calls whose effects fail.

The experiment's responses fall into these categories as follows, by our reading [[ev:deduction]]. Request 1 is a schema violation. Request 4 is valid but wrong (as text output rather than a call). Request 5 is incomplete output. The fifth category needs a real tool and a real effect, which the experiment did not have.

Keep the model fixed when comparing rendering or parsing, as requests 1 and 2 do. When you compare a managed model with a different open checkpoint, everything changes at once, so label the result a whole-system comparison rather than a comparison of serving layers.

## Lessons for harness builders

These recommendations follow from the run and from the source chapter's lessons [[ev:design]].

1. **Validate arguments after parsing, against the schema you declared.** The server's `tool_calls` field is a format conversion, not a validation (request 1). Run the same JSON Schema check in the harness before execution, whichever server or provider you use.
2. **Give the schema a way to decline.** If the honest answer can be "none of these", the schema needs a legal value or outcome that says so. Otherwise a constraint turns an impossible request into a confident wrong answer (request 4). Represent "no supported color matches" as a [[g:typed-outcome]] the harness can act on.
3. **Check the stop reason before trusting structure.** Treat `length` as a failed call, even when the text is a valid prefix (request 5).
4. **Pin and record the serving stack.** Record what the probe pins or records: the server version, the model manifest digest, the template digest, the sampling options and a hash of the rendered prompt. Without these, a regression cannot be traced to the component that changed.
5. **Keep raw output next to the parsed envelope.** The raw text shows what the model wrote before the parser reshaped it (request 2).
6. **Verify the effect independently.** Both a strict hosted call and a self-hosted call can carry valid but wrong arguments. Acceptance of the effect needs current domain state and an independent [[g:oracle]], as [[cht:verification]] discusses.

## Limits of the evidence

- The run tested one local model, one prompt and one server release. It identifies failure mechanisms. It gives no frequency estimate across providers, models or prompts, and no comparison of model intelligence.
- Different hardware, backend builds or sampling implementations can change generated tokens despite the fixed seed and temperature. The committed tokens are the result of one run on one machine.
- No tool implementation or swatch service ran, so the accept stage and the effect were not tested.
- The study does not record which of Ollama's two chat routes served the requests. The source inspection shows that both exist.
- The section on the proprietary service rests on Anthropic's documentation as of December 2026. We did not run a paid request.
- The committed result does not contain call IDs, so it cannot show how the server assigns them.

::: takeaways
- A tool call passes through four stages: the server renders a prompt, the model decodes text, the server parses a call, and the harness accepts or rejects it. Diagnose each stage separately.
- A tool declaration reaches the model as text. In the run, declaring the tool added 649 bytes to the model's input, and the model still chose a color outside the enum.
- A parsed tool call with a normal stop can carry an argument outside the declared schema. The server's parser converts the format; the harness must validate after parsing.
- Constrained decoding guarantees form, not meaning, and only if generation finishes. Without an "unsupported" option it forced a legal but wrong color, and a one-token budget left an incomplete `{`.
- Self-hosting lets you inspect and pin the template, parser and decoder. It does not by itself give any guarantee. Some hosted APIs offer strict, grammar-constrained calls, with documented exceptions.
- Both paths can produce valid but wrong arguments. The application must represent requests it cannot meet and verify the effect independently.
:::

## Check your understanding

::: exercise
Why did the experiment feed the exact rendered prompt into raw generation, rather than just comparing chat with and without tools?

---

Comparing chat with and without tools changes two things at once. The tool declaration changes the model's input (the rendered prompt grew from 245 to 894 bytes, and the input from 38 to 170 tokens), and the server also switches on tool-call parsing. Any difference in the output could come from either.

Sending the exact rendered string to the generate endpoint with `raw: true` keeps the model's input identical while removing the template and the parser. The two requests reported the same 170 input and 23 output tokens and the same tool name and color. That shows the out-of-schema value came from the model's own output, and that the parser passed it through unchecked.
:::

::: exercise
A strict tool call returns a schema-valid enum value. Name two reasons it might still be wrong.

---

First, the schema may contain no right answer. If the request cannot be met, as with magenta, a constraint can only pick a legal wrong value, as the color schema forced red in request 4. Second, a valid value can still be the wrong semantic choice: the model can pick the wrong legal value, and forcing a tool call through tool choice can force a call that should not have been made.

There are more. The provider documents exceptions in which refusals or token-budget exhaustion break the structure, and a casing exception for string enums, so an exact, case-sensitive identifier still needs validation. And a correct call can still have an effect that fails, which only an independent check of the effect would show.
:::

::: exercise
You see a regression after a provider upgrade but cannot see their template. What evidence can you still keep?

---

You can keep dated black-box fixtures: fixed requests with known expected outcomes, run regularly, with their raw responses. Record the model identifier and endpoint, the request schema and sampling options you sent, the request IDs, and each response's tool blocks, usage and stop reason. Score the fixtures with an independent task oracle rather than with the provider's own signals.

With that record you can say when behavior changed and on which inputs, even though you cannot say which internal component changed. Request IDs and external regression fixtures are often the most portable evidence with a managed service.
:::

::: exercise
A teammate says: "We use constrained decoding with the tool's schema, so we can skip argument validation in the harness." Use requests 4 and 5 to explain what this misses.

---

Request 4 shows that a constraint guarantees shape, not meaning. The output was valid JSON with a legal color, and it was still not what the user asked for. Validation against the schema would pass it too, so the harness also needs a way to represent "cannot be met" and a check of the effect.

Request 5 shows that the guarantee holds only if generation finishes. With a one-token budget, the constrained output was `{` and a newline with stop reason `length`. A harness that skipped checks would have to handle incomplete JSON anyway. Request 1 adds a third point: in this run, the schema in the tool declaration did not constrain the tool path, so "we use constrained decoding" has to be checked for the exact path and endpoint in use.
:::

::: exercise
Your harness receives a `tool_calls` entry with a known tool name, arguments that parse, and `done_reason` set to `stop`. List the checks it should still run before executing the call, and name the request in the experiment that motivates each.

---

Validate the arguments against the declared schema: request 1 had a known name, parsed arguments and a normal stop, and its color was outside the enum. Check whether the request can be met at all, and return a typed "unsupported" outcome if not: request 4 shows a legal value can misstate the request. Keep the raw output, so a parsing problem can be diagnosed later: request 2 shows the text the envelope reshaped.

The stop reason has already been checked here, but it belongs in the list because request 5 shows that `length` can leave a valid-looking prefix. After execution, verify the effect independently, which this experiment did not test.
:::

## Sources

- [[repo:experiments/serving-boundary/README.md|Experiment: one model, three interfaces to a color lookup]], with [[repo:experiments/serving-boundary/probe.py|the probe]] and [[repo:experiments/serving-boundary/observed.json|the committed result]].
- [Ollama release source at commit `30c3903`](https://github.com/ollama/ollama/tree/30c390384e20333b67cadab60da5bcb669407f01), in particular [route selection](https://github.com/ollama/ollama/blob/30c390384e20333b67cadab60da5bcb669407f01/server/routes.go#L2358-L2387), [render and parser selection](https://github.com/ollama/ollama/blob/30c390384e20333b67cadab60da5bcb669407f01/server/routes.go#L2679-L2744), [tool argument extraction](https://github.com/ollama/ollama/blob/30c390384e20333b67cadab60da5bcb669407f01/tools/tools.go#L127-L159) and [backend schema handling](https://github.com/ollama/ollama/blob/30c390384e20333b67cadab60da5bcb669407f01/llm/llama_server.go#L1532-L1553).
- The [llama3.2:1b model listing](https://ollama.com/library/llama3.2:1b).
- Anthropic documentation: [strict tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use), [tool definitions and choice](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools), [streaming](https://platform.claude.com/docs/en/build-with-claude/streaming) and [structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs).
- Anthropic Python SDK pinned 9 December 2026: [tool parameter](https://github.com/anthropics/anthropic-sdk-python/blob/f08ef408fd1c9593e454e1b7ac2ec8ecd19d4529/src/anthropic/types/tool_param.py), [partial-JSON delta type](https://github.com/anthropics/anthropic-sdk-python/blob/f08ef408fd1c9593e454e1b7ac2ec8ecd19d4529/src/anthropic/types/input_json_delta.py), and [usage and stop fields](https://github.com/anthropics/anthropic-sdk-python/blob/f08ef408fd1c9593e454e1b7ac2ec8ecd19d4529/src/anthropic/types/message.py#L86-L139).
