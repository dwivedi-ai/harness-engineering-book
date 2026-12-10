import { Diagram } from '../build/lib/diagram.mjs';

// Paths of a finding in the December 2026 claude-code-action source (pinned d305b0f), as
// reconstructed in 04-building-on-existing-agents/github-action-case.md, steps 1-5.
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default function () {
  const X = { gh: 62, wr: 214, se: 380, mc: 548, bu: 700, cl: 838 };
  const d = new Diagram(900, 800);
  const head = (id, x, text, sub, kind, w = 132) => d.box(id, { x: x - w / 2, y: 0, w, h: 50, text, sub, kind, bold: true, size: 13.5 });
  head('h1', X.gh, 'GitHub', 'PR and API', 'warm', 124);
  head('h2', X.wr, 'Action wrapper', 'run.ts', '', 140);
  head('h3', X.se, 'Claude Code', 'session via SDK', 'accent', 140);
  head('h4', X.mc, 'Inline-comment', 'MCP server', '', 140);
  head('h5', X.bu, 'Runner buffer', 'local JSONL file', 'muted', 136);
  head('h6', X.cl, 'Classifier', 'Haiku', 'muted', 120);

  // text with a background halo, so labels stay readable where they cross a lifeline
  const ht = (x, y, t, kind = 'd-label', anchor = 'start') =>
    d.raw(`<text class="${kind}" x="${x}" y="${y}" text-anchor="${anchor}" paint-order="stroke" style="stroke:var(--bg);stroke-width:4px;stroke-linejoin:round">${esc(t)}</text>`);

  let y = 76;
  const msg = (from, to, line1, line2, { reply = false, kind = '', gapAfter } = {}) => {
    const two = !!line2;
    const top = y;
    const ay = y + (two ? 35 : 19);
    const x1 = X[from], x2 = X[to];
    const dir = x2 > x1 ? 1 : -1;
    d.arrow([x1 + dir * 4, ay], [x2 - dir * 4, ay], { kind: [reply ? 'dashed' : '', kind].join(' ').trim() });
    const lx = Math.min(x1, x2) + 10;
    ht(lx, top + 10, line1, 'd-label');
    if (two) ht(lx, top + 25, line2, 'd-small');
    y = ay + (gapAfter ?? 12);
    return ay;
  };
  const note = (x, w, lines, kind = 'muted') => {
    const h = 14 + lines.length * 16;
    d.box(`n${y}`, { x: x - w / 2, y, w, h, kind, text: '', r: 6 });
    lines.forEach((t, i) => d.text(x, y + 19 + i * 16, t, { kind: 'd-small', anchor: 'middle' }));
    y += h + 12;
  };

  msg('gh', 'wr', 'pull request opened', 'job starts on a runner');
  note(X.wr, 196, ['checks actor and trigger', 'OIDC token to GitHub App token', 'installs the PR-scoped server']);
  msg('wr', 'se', 'prompt, options, model', 'consumes the SDK query() stream', { gapAfter: 22 });

  // confirmed path
  msg('se', 'mc', 'inline comment, confirmed', null);
  msg('mc', 'gh', 'create review comment', 'at the supplied commit, or the current head', { kind: 'green' });
  msg('gh', 'mc', 'comment ID and URL', null, { reply: true, kind: 'green' });
  const pub = msg('mc', 'se', 'ID and URL', null, { reply: true, gapAfter: 22 });
  ht(X.se + 10, pub + 17, 'public now, session still running', 'd-small');
  y += 12;

  // unconfirmed path
  msg('se', 'mc', 'inline comment, not confirmed', null);
  msg('mc', 'bu', 'append entry', null);
  msg('mc', 'se', 'success, buffered: true', 'nothing sent to GitHub', { reply: true, gapAfter: 22 });

  // session ends
  const endS = msg('se', 'wr', 'result message', 'session ends', { reply: true, kind: 'thick', gapAfter: 16 });
  d.line([[0, y], [900, y]], { kind: 'dashed' });
  ht(8, y - 6, 'after the session', 'd-small');
  y += 14;

  // finalizer
  note(X.wr, 196, ['finalizer runs if a session was', 'attempted, classification is on and', 'a GitHub credential exists', '(worker success not required)'], 'warm');
  msg('wr', 'bu', 'read eligible entries', 'entries marked false are left out');
  msg('wr', 'cl', 'comment bodies only', 'only if an API key is in the inputs');
  msg('cl', 'wr', 'real feedback or test call, per body', null, { reply: true, gapAfter: 18 });
  const last = msg('wr', 'gh', 'post each kept comment', 'rejected post: logged count drops', { kind: 'green' });

  for (const k of Object.keys(X)) d.line([[X[k], 50], [X[k], last + 20]], { kind: 'dashed' });
  d.h = last + 26;
  return d.render('Sequence reconstructed from the December 2026 source: a confirmed inline comment is posted to GitHub during the session and returns an ID and URL; an unconfirmed one is appended to a runner-local buffer and acknowledged as buffered; after the session ends, the finalizer reads the buffer, optionally asks a Haiku classifier about the bodies, and posts the kept comments.');
}
