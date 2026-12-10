import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Diagram } from '../build/lib/diagram.mjs';

// Claude Code 2.1.340 against a scripted model: experiments/closed-workers/messages.json.
// Each row is one proposed tool call traced through exposure, resolution and effect.
export default function ({ repo }) {
  const m = JSON.parse(readFileSync(join(repo, 'experiments/closed-workers/messages.json'), 'utf8'));
  const exposed = (t) => (m.advertised_tools[t] || []).length > 0;
  const hostDecision = (t) => (m.permission_decisions.find((p) => p.tool === t) || {}).decision;
  const turn = Object.fromEntries(m.cli_results.map(([t, status, isError]) => [t, isError ? 'error' : status]));
  // Guard the claims the figure makes.
  if (!exposed('Read') || exposed('Write') || !exposed('Bash')) throw new Error('permission-reach: tool exposure changed');
  if (hostDecision('Bash') !== 'deny' || hostDecision('Read') || hostDecision('Write')) throw new Error('permission-reach: host decisions changed');
  if (m.created_file !== false || m.result_seen_by_provider.Read !== true) throw new Error('permission-reach: effects changed');
  if (!['Read', 'Write', 'Bash'].every((t) => turn[t] === 'success')) throw new Error('permission-reach: turn results changed');

  const d = new Diagram(900, 380);
  const cols = [
    { x: 0, w: 130, head: 'Model proposes' },
    { x: 154, w: 140, head: '1. Exposure' },
    { x: 318, w: 160, head: '2. Resolution' },
    { x: 502, w: 130, head: 'Host callback' },
    { x: 656, w: 150, head: '3. Effect' },
    { x: 830, w: 70, head: 'Turn' },
  ];
  cols.forEach((c) => d.text(c.x + c.w / 2, 18, c.head, { kind: 'd-region-label', anchor: 'middle' }));

  const rows = [
    {
      id: 'r', call: ['Read', 'a scratch ledger'],
      exp: ['on the tool list', '', ''], res: ['runtime ran it', 'without asking', ''],
      host: ['never asked', 'ghost'], eff: ['file read; marker', 'returned to model', 'green'],
    },
    {
      id: 'w', call: ['Write', 'a new file'],
      exp: ['not on the list', 'tool error:', 'no such tool'], res: ['not reached', '', 'ghost'],
      host: ['never asked', 'ghost'], eff: ['no file', '', 'green'],
    },
    {
      id: 'b', call: ['Bash', 'write a marker'],
      exp: ['on the tool list', '', ''], res: ['runtime asked', 'the host', ''],
      host: [`host: ${hostDecision('Bash')}`, 'warm'], eff: ['no marker; denial', 'returned to model', 'green'],
    },
  ];

  const y0 = 40, h = 84, gap = 22;
  rows.forEach((r, i) => {
    const y = y0 + i * (h + gap);
    const sub = (arr) => arr.filter(Boolean);
    d.box(`${r.id}c`, { ...pos(cols[0], y, h), text: r.call[0], sub: r.call[1], kind: 'accent', bold: true });
    d.box(`${r.id}e`, { ...pos(cols[1], y, h), text: r.exp[0], sub: sub([r.exp[1], r.exp[2]]), kind: r.id === 'w' ? 'muted' : '', size: 13 });
    d.box(`${r.id}r`, { ...pos(cols[2], y, h), text: r.res[0], sub: sub([r.res[1]]), kind: r.res[2] || '', size: 13 });
    d.box(`${r.id}h`, { ...pos(cols[3], y, h), text: r.host[0], kind: r.host[1], size: 13, bold: r.host[1] === 'warm' });
    d.box(`${r.id}f`, { ...pos(cols[4], y, h), text: r.eff[0], sub: sub([r.eff[1]]), kind: r.eff[2], size: 13 });
    d.box(`${r.id}t`, { ...pos(cols[5], y, h), text: turn[r.call[0]], kind: 'muted', size: 13 });
    d.arrow(`${r.id}c.right`, `${r.id}e.left`);
    if (r.id !== 'w') d.arrow(`${r.id}e.right`, `${r.id}r.left`);
    if (r.id === 'b') d.arrow(`${r.id}r.right`, `${r.id}h.left`);
  });
  const yb = y0 + 3 * h + 2 * gap + 30;
  d.text(450, yb, 'Only the Bash request reached the host. All three turns still ended in success.', { kind: 'd-small', anchor: 'middle' });

  return d.render('Three tool calls proposed by a scripted model to Claude Code 2.1.340. Read was on the tool list and ran without asking the host. Write was not on the tool list and returned a tool error. Bash was on the list, the runtime asked the host, the host denied it, and no marker was created. All three turns ended in success.');
}

function pos(c, y, h) {
  return { x: c.x, y, w: c.w, h };
}
