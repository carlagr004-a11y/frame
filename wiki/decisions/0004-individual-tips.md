# 0004: Individual, measured tips alongside the general ones

Date: 2026-12-30

## Context

After trying Study 02 on their phone, the student said the score, wording and speed worked well
and liked that the suggestions were theoretical, but found they repeated themselves from photo to
photo. They asked for individual, photograph-specific suggestions alongside the theoretical ones,
for both Study 01 (Rule of Thirds) and Study 02 (Symmetry).

Options considered:

- Replace the general tips with only measured ones. Rejected: the student asked to keep the
  theoretical advice alongside the individual advice, and the general sentence teaches the
  principle behind the number.
- Keep the current rules and add one extra measured tip. Rejected: it would often repeat what the
  measurement line already says, or push past four short suggestions.
- Rebuild the same three or four tip slots so each one carries a measured detail from this
  photograph and its general principle in the same sentence (chosen). The reminder stays last.

## Decision

- **Study 01 (Rule of Thirds)**
  - `measureBox` also returns `edges { left, right, top, bottom }` (fractions of the side they
    belong to). `nearestThird` also returns `offsetX` and `offsetY`: how far the point must move
    to reach the intersection (fractions of frame width/height; positive is right and down).
  - Box mode always gives four tips: a measured strength (nearest intersection gap, size area,
    closest edge and its margin, frame-filling, small-subject, or the measured fallback), then up
    to two measured problems in the order placement, size, edges, then an ending.
  - Problem thresholds now match the strength rows: placement when `placement < 48` (about
    `d > 0.134`; before it was `d > 0.10`), size when `area < 0.08` or `area >= 0.40` (the 5-8%
    band gets a gentle nudge to 8%; >= 90% explains that size was not judged), edges when any
    edge gap is under 3% and the box is under 90% of the frame. Each tight edge is named with its
    margin, closest first.
  - When the subject is under 5% of the frame, the tip says how many times wider and taller it
    would need to appear to reach 8%, using the linear factor `sqrt(0.08 / area)` rather than the
    area factor.
  - Endings: no problems gives a second measured strength ("covers X% ... keeps Y% clear at the Z
    edge") plus the "Keep this framing..." experiment; one problem gives the measured problem
    plus the experiment line when `total >= 80`, otherwise the general principle for that problem
    type (placement, size or edge); two or more problems give the first two measured problems and
    the closing reminder. The general principle is written into each measured tip.
  - Point mode keeps three tips, now with the direction and distance to the nearest intersection
    (or a measured strength). No detections keeps two tips.
- **Study 02 (Symmetry)**
  - `analyseSymmetry` also returns `meanLeft` and `meanRight` (mean luminance 0-1), `bands` (the
    mirror-shape score for the top, middle and bottom horizontal thirds, skipping empty ones),
    and `axisShift`: the best shifted vertical mirror axis among integer column shifts from 2% to
    8% of the width each way, compared over the widest equal span (the same as cropping twice the
    shift off the opposite edge). It is kept only when the shifted match is at least 0.3 and
    improves on the centred match by at least 0.05, and holds `{ columns, shift, structure,
    improvement }`.
  - The first tip is still the general line for the score band (40-49 adds the loose-symmetry
    sentence). Low-detail images (`detail < 0.03`) give three or four tips: band, low-detail tip,
    a measured tone tip only when tone points are under 27, and the reminder.
  - Normal-detail images give four tips: band, measured tone tip, measured location tip, closing
    reminder. The tone tip names the brighter half, average brightness of each half, the tone
    difference and points lost, or says the light is nearly balanced / the halves differ in
    colour when brightness is similar (under 2 percentage points apart).
  - The location tip prefers a found shifted mirror line and says which way it sits and how much
    to crop off the opposite edge (with the expected lift in mirror match). Otherwise it names
    the strongest and weakest third when they differ by at least 0.15, or says the match is even
    all the way down, low all the way down, or high in every third.
  - `buildSymmetryTips` still works on minimal result objects: absent measured fields fall back
    to the general sentences.
- The closing reminders are unchanged ("A composition score is a rule of thumb..." and "Symmetry
  is one compositional choice, not a rule...").

## Consequences

- Reports keep their four-suggestion shape (three in point mode, two with no detection; three or
  four in Symmetry) but now tell the reader something about their own photograph: a direction and
  distance, a size or edge margin, which half is brighter, which third is weakest, or how far the
  mirror line sits from centre.
- Measured tips depend on the working resolution: on coffee the 256 px browser sample reports the
  mirror line about 2% left of centre with a crop of about 5% (match 0.45 to 0.56); native 600 x
  400 pixels reports about 2% left with a crop of about 4% (0.44 to 0.56). The score and band are
  unchanged.
- The shifted-axis search adds work: coffee measures in 3-18 ms in headless Chrome and 47 ms in
  the in-app browser, still effectively instant on the page.
- If the thresholds or wording feel wrong in testing, change `site/composition.js`,
  `site/symmetry.js`, `tools/test-composition.mjs`, `tools/test-symmetry.mjs`,
  `wiki/specification.md` (sections 9 and 16) and this note together.
