# Style brief for vanGogh figures

Prepend this brief to each figure's own brief (frame size, purpose, content, layout) when asking vanGogh's Codex runtime to design a book figure. The per-figure briefs used for the Devin chapter follow the same pattern: a frame size, one sentence on what the reader must grasp, then the boxes, arrows and notes.

```text
You are designing one technical figure for a printed-style engineering book about AI agent harnesses (a chapter deconstructing Devin, Cognition's autonomous coding agent). The reader is an engineer who wants to understand how the system works from first principles at a glance. Clarity beats decoration: every shape must carry meaning, and the eye should follow the flow without effort.

OUTPUT
- Make exactly ONE top-level frame named "Figure", of exactly the size given below. Put everything inside it. Delete or do not create anything else on the page.
- Frame fill: #fcfbf9 (the book's paper colour). No border on the frame.
- Name every layer meaningfully (e.g. "box: Primary agent", "arrow: brief", "label: brief").

TYPOGRAPHY (DM Sans only; it is installed)
- Box title: DM Sans 14px, weight 600, colour #1c1c1b. Emphasised box (the one in focus): weight 700.
- Box sub-lines: DM Sans 12px, weight 400, colour #5c5a56, line height 16px.
- Arrow labels and notes: DM Sans 12px, weight 400, colour #5c5a56.
- Panel (region) labels: DM Sans 11.5px, weight 600, UPPERCASE, letter spacing 5%, colour #5c5a56, placed top-left inside the panel with 14px padding.
- Never use text smaller than 11px. Never let text auto-wrap: break lines explicitly with newlines and size each text box to fit its longest line. Centre text inside boxes.
- Use plain Latin characters only: no arrows like "->" glyphs, no Greek, no emoji, no icons made of characters.

SHAPES AND COLOURS (these meanings are used across the whole book; use them exactly)
- Default box: fill #ffffff, stroke #a9a49b 1.25px, corner radius 8.
- muted (context, background components, memory): fill #f4f2ee, stroke #a9a49b.
- accent (the model / the agent / the thing in focus): fill #e8f0fb, stroke #1d5bb8.
- warm (the user, humans, external authority, inputs from outside): fill #fbeee6, stroke #b5532b.
- green (a verifier/check, durable or authoritative state, the workspace): fill #e9f4ea, stroke #2f7d3a.
- red (a failure, an attack, a wrong result): fill #fbeae7, stroke #c23b2e.
- ghost (optional or hypothetical): no fill, dashed stroke #a9a49b (dash 4, gap 3).
- Panels / regions that group boxes: fill #f1eee8, no stroke, corner radius 12.
- Arrows: 1.5px lines, colour #5c5a56 (red arrows #c23b2e, blue #1d5bb8 where stated), round joins, a small solid triangular arrowhead (about 8x8px) at the target. Prefer straight or orthogonal (right-angle) routes with gently rounded corners. Dashed arrows use dash 5, gap 4. Build each arrow as a vector path plus a separate small filled triangle vector for its head.
- Small numbered step badges are allowed where the figure is a sequence: a 20px circle filled #1c1c1b with a white 11px weight-700 number.
- No shadows, no gradients, no blur, no images, no decorative icons or illustrations.

LAYOUT RULES
- Leave at least 20px between boxes and keep a 16px margin inside the frame edges.
- Arrows must never cross text or pass under a box. Arrow labels sit in clear space next to their arrow, never on top of a line or another label.
- Align boxes to a clean grid; equalise sizes of sibling boxes; keep consistent spacing.
- Box titles are short; a box has a title and at most two sub-lines.
- Read direction: left to right, top to bottom, unless the figure is a loop.

THE FIGURE
```
