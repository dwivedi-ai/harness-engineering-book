import { Diagram } from '../build/lib/diagram.mjs';

// The four stages a tool call passes through, with what each stage carried in the
// serving-boundary run (experiments/serving-boundary/observed.json and probe.py), and
// which stages each of the five requests exercised.
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default function () {
  const d = new Diagram(900, 476);
  const W = 148;
  const C = [92, 272, 452, 632, 812]; // column centres: request, render, decode, parse, accept
  const L = (i) => C[i] - W / 2;

  d.region({ x: 8, y: 8, w: 168, h: 238, label: 'Your harness' });
  d.region({ x: 188, y: 8, w: 528, h: 238, label: 'Ollama 0.32.1 server' });
  d.region({ x: 728, y: 8, w: 164, h: 238, label: 'Your harness' });

  const top = 40, bh = 62;
  d.box('req', { x: L(0), y: top, w: W, h: bh, text: 'Request', sub: ['messages and a', 'tool declaration'] });
  d.box('ren', { x: L(1), y: top, w: W, h: bh, text: 'Render', sub: ['chat template', 'messages to text'] });
  d.box('dec', { x: L(2), y: top, w: W, h: bh, text: 'Decode', sub: ['model weights,', 'optional schema'], kind: 'accent' });
  d.box('par', { x: L(3), y: top, w: W, h: bh, text: 'Parse', sub: ['tool-call parser', 'text to tool_calls'] });
  d.box('acc', { x: L(4), y: top, w: W, h: bh, text: 'Accept', sub: ['validate and', 'decide to run'] });
  d.arrow('req.right', 'ren.left');
  d.arrow('ren.right', 'dec.left');
  d.arrow('dec.right', 'par.left');
  d.arrow('par.right', 'acc.left');

  // what each stage carried in the run
  const py = 120, ph = 112;
  const panel = (i, lines, kind = 'muted') => {
    d.box(`p${i}`, { x: L(i), y: py, w: W, h: ph, kind, text: '' });
    lines.forEach(([t, mono], k) => {
      const cls = mono ? 'd-label d-mono' : 'd-small';
      d.raw(`<text class="${cls}" x="${C[i]}" y="${py + 22 + k * 17}" text-anchor="middle"${mono ? ' style="font-size:11.5px"' : ''}>${esc(t)}</text>`);
    });
    d.line([[C[i], top + bh], [C[i], py]], { kind: 'dashed' });
  };
  panel(0, [['structured JSON', false], ['lookup_swatch', true], ['color enum:', false], ['["blue", "red"]', true], ['asked for magenta', false]]);
  panel(1, [['one text string', false], ['894 bytes with', false], ['the tool, 245', false], ['without it', false], ['tool is now text', false]]);
  panel(2, [['generated text', false], ['"name":', true], ['"lookup_swatch"', true], ['"color":', true], ['"magenta"', true]]);
  panel(3, [['structured call', false], ['tool_calls:', true], ['lookup_swatch', true], ['{color: magenta}', true], ['done_reason: stop', true]]);
  panel(4, [['not run in the', false], ['experiment; a', false], ['schema check here', false], ['would reject', false], ['magenta', true]], 'ghost');

  // which stages each request exercised
  const ly = 276;
  d.text(8, ly - 12, 'Stages each request exercised, and what came back', { kind: 'd-label', size: 12.5 });
  const rows = [
    ['1. chat with the tool', 1, 3, 'call, magenta, stop'],
    ['2. raw generation', 2, 2, 'text, magenta, stop'],
    ['3. chat, no tools', 1, 2, 'prose, length'],
    ['4. chat, schema format', 1, 2, 'JSON, red, stop'],
    ['5. schema, 1 token', 1, 2, '"{" + newline, length'],
  ];
  rows.forEach(([label, a, b, res], k) => {
    const y = ly + k * 36;
    d.text(L(0), y + 19, label, { kind: 'd-label' });
    for (let i = a; i <= b; i++) {
      const kind = i === 2 && (k === 3 || k === 4) ? 'accent' : '';
      d.raw(`<rect class="d-box ${kind}" x="${L(i) + 6}" y="${y + 4}" width="${W - 12}" height="22" rx="5"/>`, 'node');
      const t = i === 1 ? (k === 0 ? 'with the tool' : 'no tools') : i === 2 ? (k === 1 ? "on request 1's prompt" : k >= 3 ? 'under the schema' : 'unconstrained') : 'parsed';
      d.raw(`<text class="d-small" x="${C[i]}" y="${y + 19}" text-anchor="middle">${esc(t)}</text>`);
      if (i < b) d.line([[L(i) + W - 6, y + 15], [L(i + 1) + 6, y + 15]], {});
    }
    d.text(L(4) + 4, y + 19, res, { kind: 'd-label' });
  });
  d.h = ly + rows.length * 36 + 8;
  return d.render('Diagram of the four stages a tool call passes through: the harness sends messages and a tool declaration; the Ollama server renders them to text with the chat template; the model decodes, optionally under a schema; the server parses the text into a structured tool call; the harness must accept or reject it. In the run, the tool declaration became text in an 894-byte prompt, the model generated JSON naming magenta, the parser returned a structured call with magenta and a normal stop, and no acceptance check ran. A lower panel shows which stages each of the five requests exercised: request 1 used render, decode and parse; request 2 used decode only, on the prompt rendered for request 1; requests 3 to 5 used render and decode without tools, with 4 and 5 decoding under the schema.');
}
