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
  const score = scorePoint({ x: 510, y: 400 }, 1000, 800);
  assert.equal(score.total, undefined);
  const tips = buildTips({ mode: 'point', score });
  assert.equal(tips.length, 3);
  assert.match(tips[0], /Nearest intersection: top-right/);
  assert.match(tips[0], /Moving the point about 16% of the frame width right and 17% of the height up/);
  assert.match(tips[0], /or place it at the centre deliberately/);
  assert.ok(tips.some((tip) => /Size and breathing room need a subject outline/.test(tip)));
  assert.match(tips[2], /rule of thumb/);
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

check('box measurement reports each edge gap', () => {
  const measured = measureBox({ x1: 100, y1: 100, x2: 300, y2: 200 }, 1000, 1000);
  close(measured.edges.left, 0.1);
  close(measured.edges.right, 0.7);
  close(measured.edges.top, 0.1);
  close(measured.edges.bottom, 0.8);
  close(measured.margin, 0.1);
});

check('nearest third reports the move needed to reach it', () => {
  const nearest = nearestThird({ x: 250, y: 230 }, 900, 600);
  assert.equal(nearest.name, 'top-left');
  close(nearest.offsetX, 50 / 900, 0.0001);
  close(nearest.offsetY, -30 / 600, 0.0001);
});

check('measured tips give directions, a size factor and the closest edge', () => {
  const score = scoreBox({ x1: 400, y1: 300, x2: 600, y2: 400 }, 1000, 800);
  const tips = buildTips({ mode: 'box', score });
  assert.equal(tips.length, 4);
  assert.match(tips[0], /breathing room/);
  assert.match(tips[0], /closest side is the top, 37\.5% of the frame height away/);
  assert.match(tips[1], /Nearest intersection: top-right/);
  assert.match(tips[1], /Moving the subject about 17% of the frame width right and 10% of the height up/);
  assert.match(tips[1], /or centre it deliberately/);
  assert.match(tips[2], /2\.5% of the frame/);
  assert.match(tips[2], /8–40% range/);
  assert.match(tips[2], /about 1\.8 times wider and taller/);
  assert.match(tips[3], /rule of thumb/);
});

check('measured tips name each tight edge with its margin', () => {
  const score = scoreBox({ x1: 10, y1: 600, x2: 400, y2: 790 }, 1000, 800);
  const tips = buildTips({ mode: 'box', score });
  assert.equal(tips.length, 4);
  assert.match(tips[0], /covers 9\.3% of the frame/);
  assert.match(tips[1], /bottom-left/);
  assert.match(tips[1], /about 13% of the frame width right and 20% of the height up/);
  assert.match(
    tips[2],
    /tight to the left edge \(1\.0% of the frame width\) and the bottom edge \(1\.2% of the frame height\)/,
  );
  assert.match(tips[2], /unless the tight crop is intentional/);
  assert.match(tips[3], /rule of thumb/);
});

check('a comfortable frame uses a second measured strength and the experiment tip', () => {
  const score = scoreBox({ x1: 183.33, y1: 106.67, x2: 483.33, y2: 426.67 }, 1000, 800);
  assert.equal(score.total, 100);
  const tips = buildTips({ mode: 'box', score });
  assert.equal(tips.length, 4);
  assert.match(tips[0], /top-left intersection/);
  assert.match(tips[1], /12\.0% of the frame/);
  assert.match(tips[1], /13\.3% of the height clear at the top edge/);
  assert.match(tips[2], /Keep this framing/);
  assert.match(tips[3], /rule of thumb/);
});

check('a single size problem below 80 keeps the general principle', () => {
  const score = scoreBox({ x1: 30, y1: 24, x2: 830, y2: 724 }, 1000, 800);
  assert.equal(score.total, 79);
  const tips = buildTips({ mode: 'box', score });
  assert.equal(tips.length, 4);
  assert.match(tips[0], /top-left intersection/);
  assert.match(tips[1], /70\.0% of the frame, above the 8–40% range/);
  assert.match(tips[2], /8–40% size range is a guide/);
  assert.match(tips[3], /rule of thumb/);
});

check('every box report has three or four unique tips ending with the reminder', () => {
  const boxes = [
    { x1: 400, y1: 300, x2: 600, y2: 400 },
    { x1: 10, y1: 600, x2: 400, y2: 790 },
    { x1: 183.33, y1: 106.67, x2: 483.33, y2: 426.67 },
    { x1: 30, y1: 24, x2: 830, y2: 724 },
    { x1: 0, y1: 0, x2: 1000, y2: 800 },
    { x1: 300, y1: 200, x2: 500, y2: 500 },
  ];
  for (const box of boxes) {
    const tips = buildTips({ mode: 'box', score: scoreBox(box, 1000, 800) });
    assert.ok(tips.length >= 3 && tips.length <= 4, `got ${tips.length} tips`);
    assert.equal(new Set(tips).size, tips.length);
    assert.match(tips.at(-1), /^A composition score is a rule of thumb/);
    assert.ok(tips.every((tip) => !/confidence|you must|this is wrong/i.test(tip)));
  }
});

console.log(`\n${checks} checks passed.`);
