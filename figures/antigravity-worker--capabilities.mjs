import path from 'node:path';
import { readJSON, cellGrid } from '../build/lib/chart.mjs';

// What each ACP agent reported in reply to the same credential-free initialize request,
// and what the next session/new request returned. Read from the committed results
// experiments/closed-workers/agy.json and adapter.json (produced by fixture.py).
export default function ({ repo }) {
  const dir = path.join(repo, 'experiments/closed-workers');
  const agy = readJSON(path.join(dir, 'agy.json'));
  const ada = readJSON(path.join(dir, 'adapter.json'));
  const workers = [agy, ada];

  const states = {
    yes: { name: 'Present', cls: 's1' },
    off: { name: 'Reported false', cls: 's-muted', inside: 'c-label' },
    err: { name: 'Error', cls: 's2' },
    absent: { name: 'Not in reply', cls: 'empty', inside: 'c-label-2' },
  };

  const has = (obj, key) => obj != null && Object.prototype.hasOwnProperty.call(obj, key);
  const prompt = (w, key) => {
    const p = w.capabilities.promptCapabilities || {};
    if (!has(p, key)) return { state: 'absent', text: 'not listed', tip: `promptCapabilities.${key} absent` };
    return p[key]
      ? { state: 'yes', text: 'true', tip: `promptCapabilities.${key} = true` }
      : { state: 'off', text: 'false', tip: `promptCapabilities.${key} = false` };
  };
  const session = (w, key) =>
    has(w.capabilities.sessionCapabilities, key)
      ? { state: 'yes', text: 'listed', tip: `sessionCapabilities.${key} present` }
      : { state: 'absent', text: 'not listed', tip: `sessionCapabilities.${key} absent` };

  const spec = [
    ['ACP protocol version', (w) => ({ state: w.protocol === 1 ? 'yes' : 'err', text: `version ${w.protocol}` })],
    ['Image in prompts', (w) => prompt(w, 'image')],
    ['Embedded context in prompts', (w) => prompt(w, 'embeddedContext')],
    ['Audio in prompts', (w) => prompt(w, 'audio')],
    ['Load a session', (w) => (w.capabilities.loadSession
      ? { state: 'yes', text: 'true', tip: 'loadSession = true' }
      : { state: 'absent', text: 'not listed' })],
    ['List sessions', (w) => session(w, 'list')],
    ['Resume a session', (w) => session(w, 'resume')],
    ['Close a session', (w) => session(w, 'close')],
    ['Additional directories', (w) => session(w, 'additionalDirectories')],
    ['Fork a session', (w) => session(w, 'fork')],
    ['MCP servers over HTTP or SSE', (w) => {
      const m = w.capabilities.mcpCapabilities;
      return m && m.http && m.sse
        ? { state: 'yes', text: 'true', tip: 'mcpCapabilities.http and .sse = true' }
        : { state: 'absent', text: 'not listed', tip: 'mcpCapabilities absent' };
    }],
    ['Authentication methods', (w) => (w.auth_methods.length
      ? { state: 'yes', text: `${w.auth_methods.length} listed`, tip: w.auth_methods.join(', ') }
      : { state: 'absent', text: 'empty list', tip: 'authMethods = []' })],
    ['session/new, no credentials', (w) => (w.new_session === 'session_id_returned'
      ? { state: 'yes', text: 'session ID returned' }
      : { state: 'err', text: `error ${w.new_session}`, tip: `${w.new_session}: ${w.error_message}` })],
  ];

  const rows = spec.map(([label]) => ({ label }));
  const cells = spec.map(([, f]) => workers.map((w) => f(w)));
  const cols = [
    { label: [`Antigravity ${agy.agent.version}`, 'native agy acp'] },
    { label: [`Claude Code via adapter ${ada.agent.version}`, 'claude-agent-acp'] },
  ];
  const out = cellGrid({ rows, cols, cells, states, cellH: 30, colHeaderH: 44, labelWidth: 220 });
  return {
    ...out,
    source: 'Data: <code>experiments/closed-workers/agy.json</code> and <code>experiments/closed-workers/adapter.json</code>',
  };
}
