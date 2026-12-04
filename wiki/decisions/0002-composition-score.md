# 0002: Composition score built from three measurable parts

Date: 2026-12-04

## Context

The report needs a number out of 100 that a beginner can read in a second but can also question.
Options considered: placement only (simple, but ignores a tiny subject or one pressed against the
edge); placement, size and breathing room (three measurable parts, still explainable); adding visual
balance and negative space (richer, but needs more experiments than the deadline allows).

The score must not reuse the model's confidence: confidence says how sure the detector is, not how
well the photograph is composed.

## Decision

- Placement 60 points, subject size 25, breathing room 15.
- Placement uses the Rule of Thirds distance from the experiments: `60 * max(0, 1 - (d/0.30)^2)`.
- Size rewards 8-40% of the frame, tapers below and above, and marks boxes of 90% or more as
  "not judged" because those boxes usually outline the whole scene.
- Breathing room uses the smallest margin to an edge, with 3% of the side as the full-credit point;
  frame-filling boxes are also marked "not judged".
- Point mode (a tap without a box) shows placement only and no total, rather than inventing a box.
- The total is always shown with its breakdown and the sentence "a rule of thumb, not a verdict".

## Consequences

- Every point can be traced to a measurement, and the site can show which part cost points.
- Centred compositions lose placement points by design. The tip says that centring can be
  deliberate, so the number does not pretend to be a verdict.
- Photographs whose subject fills the frame (both buildings in the experiments) cannot be judged on
  size or breathing room. They receive half credit for those parts and a visible "not judged" label.
- The formula was validated on paper against the five experiment photographs; the browser will
  produce different boxes with YOLO26n, so the numbers will differ from the Colab run.
- If the score feels wrong in testing, change the curve or weights here first, then in the code.
