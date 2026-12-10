import path from 'node:path';
import { Diagram } from '../build/lib/diagram.mjs';
import { readJSON, dataTable } from '../build/lib/chart.mjs';

// Which of the 60 cohorts each observation channel contained (experiments/analytical-work).
export default function ({ repo }) {
  const ci = readJSON(path.join(repo, 'experiments/analytical-work/observed.json')).chart_inspection;
  const n = ci.row_count;
  const labels = Array.from({ length: n }, (_, i) => `cohort-${String(i + 1).padStart(3, '0')}`);
  const shown = new Set(ci.row_labels_shown_by_inspect_chart);
  const found = new Set(JSON.parse(ci.full_relation_filter.replace(/'/g, '"')));
  const channels = [
    { name: 'Result event', has: (i) => i < ci.rows_in_result_event },
    { name: 'Saved chart context', has: (i) => i < ci.rows_in_chart_registry },
    { name: 'Report inspect_chart', has: (i) => shown.has(labels[i]) },
    { name: 'Full-table query, count > 0', has: (i) => found.has(labels[i]) },
  ];
  const witness = n - 1; // cohort-060 is the only nonzero count in the fixture
  const LW = 210, CW = 9, GAP = 2, CH = 22, ROWGAP = 16, TOP = 6;
  const d = new Diagram(900, TOP + channels.length * (CH + ROWGAP) + 70);
  channels.forEach((c, r) => {
    const y = TOP + r * (CH + ROWGAP);
    const count = labels.filter((_, i) => c.has(i)).length;
    d.text(LW - 12, y + CH / 2 + 4, `${c.name} (${count})`, { kind: 'd-label', anchor: 'end' });
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = LW + i * (CW + GAP);
      const vis = c.has(i);
      if (vis) s += `<rect class="${i === witness ? 's2' : 's1'}" x="${x}" y="${y}" width="${CW}" height="${CH}" rx="2"/>`;
      else s += `<rect x="${x + 0.75}" y="${y + 0.75}" width="${CW - 1.5}" height="${CH - 1.5}" rx="2" style="fill:none;stroke:${i === witness ? 'var(--series-2)' : 'var(--series-muted)'};stroke-width:1.5"/>`;
    }
    d.raw(s);
  });
  const axisY = TOP + channels.length * (CH + ROWGAP) + 2;
  for (const i of [0, 4, 49, 59]) d.text(LW + i * (CW + GAP) + CW / 2, axisY, labels[i].slice(-3), { kind: 'd-tiny', anchor: 'middle' });
  const ly = axisY + 34;
  d.raw(`<rect class="s1" x="${LW}" y="${ly - 10}" width="10" height="12" rx="2"/>`);
  d.text(LW + 16, ly, 'row contained (count 0)', { kind: 'd-label' });
  d.raw(`<rect class="s2" x="${LW + 190}" y="${ly - 10}" width="10" height="12" rx="2"/>`);
  d.text(LW + 206, ly, 'cohort 060 contained (count 1)', { kind: 'd-label' });
  d.raw(`<rect x="${LW + 420}" y="${ly - 10}" width="10" height="12" rx="2" style="fill:none;stroke:var(--series-muted);stroke-width:1.5"/>`);
  d.text(LW + 436, ly, 'not contained', { kind: 'd-label' });
  const svg = d.render('Four rows of 60 cells. The result event contains all 60 cohorts, the saved chart context the first 50, the report inspection the first 5, and the full-table query for positive counts returns only cohort 060.');
  const table = dataTable(['Observation channel', 'Rows contained', 'Includes cohort 060'],
    channels.map((c) => [c.name, String(labels.filter((_, i) => c.has(i)).length), c.has(witness) ? 'yes' : 'no']), { numeric: [1] });
  return { svg, table, source: 'Data: <code>experiments/analytical-work/observed.json</code>, field <code>chart_inspection</code>.' };
}
