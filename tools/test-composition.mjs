// Checks the composition maths against the paper validation in wiki/specification.md.
// Run with:  node tools/test-composition.mjs

import assert from 'node:assert/strict';

import {
  buildTips,
  measureBox,
  measurementSentence,
  nearestThird,
  rankCandidates,
  scoreBox,
  scoreMeasurements,
  scorePoint,
  thirdPoints,
} from '../site/composition.js';

let checks = 0;
function check(name, fn) {
  fn();
  checks += 1;
  console.log(`ok ${checks} - ${name}`);
}

const close = (actual, expected, tolerance = 0.05) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${expected}, got ${actual}`,
  );
};

check('paper validation: cow 81', () => {
  const score = scoreMeasurements({ d: 0.1264, area: 0.054, margin: 0.3365 });
  close(score.placement, 49.3);
  close(score.size, 16.9);
  close(score.breathing, 15);
  assert.equal(score.total, 81);
  assert.equal(score.sizeJudged, true);
});

check('paper validation: modern building 62, size and breathing not judged', () => {
  const score = scoreMeasurements({ d: 0.1654, area: 0.984, margin: 0.0025 });
  close(score.placement, 41.8);
  assert.equal(score.size, 12.5);
  assert.equal(score.breathing, 7.5);
  assert.equal(score.total, 62);
  assert.equal(score.frameFilling, true);
  assert.equal(score.sizeJudged, false);
  assert.equal(score.breathingJudged, false);
});

check('paper validation: kingfisher 97', () => {
  const score = scoreMeasurements({ d: 0.07, area: 0.1561, margin: 0.0905 });
  close(score.placement, 56.7);
  close(score.size, 25);
  close(score.breathing, 15);
  assert.equal(score.total, 97);
});

check('paper validation: person against a wall 78', () => {
  const score = scoreMeasurements({ d: 0.1111, area: 0.1931, margin: 0.0015 });
  close(score.placement, 51.8);
  close(score.size, 25);
  close(score.breathing, 0.8, 0.1);
  assert.equal(score.total, 78);
});

check('paper validation: ancient building 62', () => {
  const score = scoreMeasurements({ d: 0.1656, area: 0.9665, margin: 0.0055 });
  close(score.placement, 41.7);
  assert.equal(score.size, 12.5);
  assert.equal(score.breathing, 7.5);
  assert.equal(score.total, 62);
  assert.equal(score.sizeJudged, false);
});

check('a centred subject is about 0.167 from every intersection', () => {
  const nearest = nearestThird({ x: 500, y: 400 }, 1000, 800);
  close(nearest.normalizedDistance, 0.1667, 0.001);
});

check('a subject on an intersection has distance 0 and full placement', () => {
  const score = scorePoint({ x: 1000 / 3, y: 800 / 3 }, 1000, 800);
  close(score.d, 0, 0.0001);
  close(score.placement, 60, 0.001);
});

check('four intersections are returned in the documented order', () => {
  const points = thirdPoints(900, 600);
  assert.deepEqual(
    points.map((point) => point.name),
    ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
  );
  assert.deepEqual([points[3].x, points[3].y], [600, 400]);
});

check('box measurement normalises area, centre and margin', () => {
  const measured = measureBox({ x1: 100, y1: 100, x2: 300, y2: 200 }, 1000, 1000);
  close(measured.area, 0.02);
  assert.deepEqual(measured.center, { x: 200, y: 150 });
  close(measured.margin, 0.1);
});

check('person outranks chair when every other thing is equal', () => {
  const candidates = rankCandidates(
    [
      { x1: 400, y1: 400, x2: 600, y2: 600, score: 0.8, label: 'chair' },
      { x1: 400, y1: 400, x2: 600, y2: 600, score: 0.8, label: 'person' },
    ],
    1000,
    1000,
  );
  assert.equal(candidates[0].label, 'person');
  assert.equal(candidates[0].rank, 1);
  assert.ok(candidates[0].rankingScore > candidates[1].rankingScore);
});

check('a box over 70% of the frame loses size weight in the ranking', () => {
  const candidates = rankCandidates(
    [
      { x1: 0, y1: 0, x2: 500, y2: 1000, score: 0.8, label: 'person' },
      { x1: 0, y1: 0, x2: 900, y2: 1000, score: 0.8, label: 'person' },
    ],
    1000,
    1000,
  );
  const half = candidates.find((candidate) => candidate.area === 0.5);
  const most = candidates.find((candidate) => candidate.area === 0.9);
  assert.ok(half.rankingScore > most.rankingScore);
});

check('scoreBox matches scoreMeasurements for the same box', () => {
  const box = { x1: 300, y1: 250, x2: 450, y2: 400 };
  const score = scoreBox(box, 1000, 800);
  const again = scoreMeasurements({ d: score.d, area: score.area, margin: score.margin });
  close(score.placement, again.placement, 0.0001);
  assert.equal(score.total, again.total);
});

check('frame-filling boxes keep half credit for the two unjudged parts', () => {
  const score = scoreMeasurements({ d: 0.1, area: 0.95, margin: 0 });
  assert.equal(score.size, 12.5);
  assert.equal(score.breathing, 7.5);
});

check('tips for a strong photograph name a strength and stay at four or fewer', () => {
  const score = scoreBox({ x1: 300, y1: 200, x2: 500, y2: 500 }, 1000, 800);
  const tips = buildTips({ mode: 'box', score });
  assert.ok(tips.length >= 3 && tips.length <= 4);
  assert.match(tips[0], /intersection/);
  assert.ok(tips.every((tip) => !/confidence/i.test(tip)));
});

check('tips for a frame-filling box explain what was not judged', () => {
  const score = scoreBox({ x1: 0, y1: 0, x2: 1000, y2: 800 }, 1000, 800);
  const tips = buildTips({ mode: 'box', score });
  assert.ok(tips.length >= 3 && tips.length <= 4);
  assert.ok(tips.some((tip) => /not judged/.test(tip)));
});

check('point mode never shows a total and explains the missing parts', () => {
  const score = scorePoint({ x: 500, y: 400 }, 1000, 800);
  assert.equal(score.total, undefined);
  const tips = buildTips({ mode: 'point', score });
  assert.equal(tips.length, 3);
  assert.ok(tips.some((tip) => /Size and breathing room need a subject outline/.test(tip)));
});

check('no detections gives an explanation and an invitation to tap', () => {
  const tips = buildTips({ mode: 'none' });
  assert.equal(tips.length, 2);
  assert.match(tips[0], /80 everyday things/);
  assert.match(tips[0], /Tap the subject/);
});

check('measurement sentence reports the nearest point and area', () => {
  const score = scoreBox({ x1: 300, y1: 200, x2: 500, y2: 500 }, 1000, 800);
  const sentence = measurementSentence(score, true);
  assert.match(sentence, /Nearest intersection: top-left/);
  assert.match(sentence, /Subject area: 7\.5%/);
});

check('measurement sentence in point mode says area is not measured', () => {
  const score = scorePoint({ x: 500, y: 400 }, 1000, 800);
  const sentence = measurementSentence(score, false);
  assert.match(sentence, /No box, so the subject area is not measured/);
});

console.log(`\n${checks} checks passed.`);
