import { Diagram } from '../build/lib/diagram.mjs';

// Times from 04-building-on-existing-agents/github-action-case.md, "One observable event"
// (GitHub's public records, 12 March 2026, UTC). The summary comment has no recorded time.
const T = { start: '05:17:25', comment: '05:20:42', end: '05:21:58' };
const sec = (t) => { const [h, m, s] = t.split(':').map(Number); return h * 3600 + m * 60 + s; };
const dur = (a, b) => { const d = sec(b) - sec(a); return `${Math.floor(d / 60)} min ${d % 60} s`; };

export default function () {
  const d = new Diagram(680, 286);
  const t0 = sec('05:17:00'), t1 = sec('05:22:00');
  const x0 = 50, x1 = 650;
  const X = (t) => x0 + ((sec(t) - t0) / (t1 - t0)) * (x1 - x0);
  const axisY = 150;

  // running job band
  d.raw(`<rect class="d-box muted" x="${X(T.start)}" y="${axisY - 14}" width="${X(T.end) - X(T.start)}" height="28" rx="4"/>`, 'region');
  d.text((X(T.start) + X(T.end)) / 2, axisY + 4.5, 'review job running', { kind: 'd-small', anchor: 'middle' });

  // axis and minute ticks
  d.line([[x0, axisY + 24], [x1, axisY + 24]], { kind: 'strong' });
  for (let m = 17; m <= 22; m++) {
    const t = `05:${m}:00`;
    d.line([[X(t), axisY + 20], [X(t), axisY + 28]], { kind: 'strong' });
    d.text(X(t), axisY + 44, t.slice(0, 5), { kind: 'd-small', anchor: 'middle' });
  }

  // events above the band
  const ev = (t, label, sub, kind, anchor) => {
    const x = X(t);
    d.line([[x, 50], [x, axisY - 14]], { kind: 'dashed' });
    d.dot(x, axisY, { r: 5, kind });
    d.text(x + (anchor === 'end' ? -6 : anchor === 'start' ? 6 : 0), 22, label, { kind: 'd-text bold', anchor, size: 13 });
    d.text(x + (anchor === 'end' ? -6 : anchor === 'start' ? 6 : 0), 40, sub, { kind: 'd-small', anchor });
  };
  ev(T.start, `${T.start} job starts`, 'head 8b7fe18', '', 'start');
  ev(T.comment, `${T.comment} inline comment`, 'public on GitHub', 'accent', 'end');
  ev(T.end, `${T.end} job ends`, 'success', 'green', 'end');

  // durations below the axis
  const br = (a, b, y, label) => {
    d.line([[X(a), y - 6], [X(a), y], [X(b), y], [X(b), y - 6]], { kind: 'strong' });
    d.text((X(a) + X(b)) / 2, y + 16, label, { kind: 'd-label', anchor: 'middle' });
  };
  br(T.start, T.comment, axisY + 72, `${dur(T.start, T.comment)} until the comment is public`);
  br(T.comment, T.end, axisY + 72, dur(T.comment, T.end));
  d.text(X(T.start), axisY + 124, 'Not shown: the bot summary comment, posted before the job ended (its time is not recorded).', { kind: 'd-small' });

  return d.render(`Timeline of the 12 March 2026 review job: starts ${T.start}, inline comment public ${T.comment}, job ends ${T.end}.`);
}
