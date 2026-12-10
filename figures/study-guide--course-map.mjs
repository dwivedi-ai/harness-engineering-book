// The course at a glance: one question runs through every lesson; the lessons build
// toward a capstone whose three attacks reuse Lessons 1, 4, 5 and 6.
// Content: 06-study-guide/learning-path.md (lesson table and capstone).
import { Diagram } from '../build/lib/diagram.mjs';

export default function () {
  const d = new Diagram(900, 344);
  d.box('q', {
    x: 0, y: 0, w: 900, h: 56, kind: 'warm', bold: true,
    text: 'One question in every lesson',
    sub: 'What observation would convince you that the user actually received the result they asked for?',
    subSize: 13,
  });

  const W = 204, H = 92, X = (i) => i * 232, Y1 = 96, Y2 = 244;
  const stages = [
    ['f', 'Before you start', ['what a harness is, the loop,', 'where capability comes from;', 'keep the glossary open'], 'muted', X(0), Y1],
    ['l1', 'Lesson 1', ['Trace one edit from the', 'request to the delivered', 'artifact'], '', X(1), Y1],
    ['l2', 'Lesson 2', ['Decide which loop', 'you own'], '', X(2), Y1],
    ['l3', 'Lesson 3', ['Evaluate an apparent', 'improvement'], '', X(3), Y1],
    ['l4', 'Lesson 4', ['Design a verifier that', 'disagrees for the', 'right reason'], '', X(3), Y2],
    ['l5', 'Lesson 5', ['Locate state and', 'authority'], '', X(2), Y2],
    ['l6', 'Lesson 6', ['Design for the moment', 'the process dies'], '', X(1), Y2],
    ['cap', 'Capstone', ['Write an architecture decision,', 'then attack it with what', 'Lessons 1, 4, 5 and 6 taught'], 'accent', X(0), Y2],
  ];
  for (const [id, t, sub, kind, x, y] of stages) d.box(id, { x, y, w: W, h: H, text: t, sub, kind, bold: true });

  d.arrow('f.right', 'l1.left');
  d.arrow('l1.right', 'l2.left');
  d.arrow('l2.right', 'l3.left');
  d.arrow('l3.bottom', 'l4.top');
  d.arrow('l4.left', 'l5.right');
  d.arrow('l5.left', 'l6.right');
  d.arrow('l6.left', 'cap.right');
  return d.render('Course map: one question across all lessons; foundations, then Lessons 1 to 6, then a capstone that reuses Lessons 1, 4, 5 and 6.');
}
