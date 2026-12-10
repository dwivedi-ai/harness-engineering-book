import path from 'node:path';
import { readJSON, hgroup } from '../build/lib/chart.mjs';

// Language probabilities fixed by the probe (experiments/embodied/probe.py, line 66).
const LANG_DONE = 0.08;
const LABELS = {
  'both present': 'Both blocks detected',
  'red absent from detections': 'Red block not detected',
  'both absent from detections': 'Neither block detected',
};

export default function ({ repo }) {
  const obs = readJSON(path.join(repo, 'experiments/embodied/observed.json'));
  const rows = obs.saycan.map((c) => ({
    label: LABELS[c.case],
    values: [Number((LANG_DONE * c.affordance['done()']).toFixed(4)), c.scores['done()']],
  }));
  const fmt = (v) => String(Number(v.toFixed(3)));
  const out = hgroup({
    rows,
    series: [{ name: 'Raw score for "done" (language times affordance)', cls: 's-muted' }, { name: 'Normalized score for "done"', cls: 's1' }],
    max: 1,
    format: fmt,
    axisTitle: 'Score',
    barHeight: 16,
  });
  return { ...out, source: 'Data: <code>experiments/embodied/observed.json</code> (affordances and normalized scores); raw score = fixed language probability 0.08 from <code>probe.py</code> times the recorded affordance.' };
}
