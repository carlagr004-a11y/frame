# 0003: Mirror symmetry as Study 02 on the same page

Date: 2026-12-29

## Context

After Study 01 (Rule of Thirds on a detected main subject), the student wanted a second
composition study: **mirror symmetry of the whole photograph** around the vertical centre line.
Options considered:

- A separate page for symmetry. Clean address, but it would duplicate the photograph chooser,
  design and state, and lose the photograph when moving between studies.
- A switch between studies on the same page (chosen). One photograph, one set of controls, one
  design; the visitor can compare what each study says about the same frame.
- Measuring symmetry of the main subject box only. Rejected: symmetry in photography is mostly
  about the whole frame (buildings, reflections, corridors), and the model cannot detect
  architecture anyway.
- Using an extra model (segmentation or depth). Rejected: mirror symmetry needs only the pixels,
  so Study 02 works without a download and without a model.

## Decision

- Study 02 measures **left/right mirror symmetry around the vertical centre line** of the whole
  photograph, from a 256 px long-edge sample of the working copy. No model, no download.
- Score out of 100, two parts:
  - **Mirror shapes, 70 points**: Pearson correlation between the luminance of the left half and
    the horizontally flipped right half, mapped from -1..1 to 0..1 (negative correlation counts as
    0). If both halves are flat, `1 - |meanL - meanR| / 0.35` (identical flat halves mirror
    perfectly); if only one half is flat, structure is 0.
  - **Tone balance, 30 points**: average R, G and B of each half; the mean absolute difference
    divided by 3 is the tone difference, and `tone = clamp(1 - diff / 0.5, 0, 1)`.
  - Total: `round(clamp(70 * structure + 30 * tone, 0, 100))`.
- Bands: 85-100 strong, 70-84 clear, 50-69 loose, 0-49 asymmetric. The same thresholds pick the
  first tip. Tips are three or four sentences and always end with "Symmetry is one compositional
  choice, not a rule. Off-centre and asymmetric photographs can be strong too."
- A blank or single-colour photograph scores 100 because its halves are identical; a low-detail
  tip (`detail < 0.03`) replaces the camera-square advice, and "How symmetry is measured" on the
  page explains this. Detail is the root mean of the two halves' luminance variances.
- Both studies live on `detect.html` with a two-button study switch (`aria-pressed`), default
  Study 01. The photograph stays on the plate when switching; each study keeps its own report,
  status, caption and run meta.
- Symmetry needs no model: in Study 02 the model button and progress are hidden and the photo
  chooser is enabled. Switching to Study 01 without a model keeps the photograph and asks for
  the model; if the model is ready and the photograph has not been analysed there yet, analysis
  starts at once.
- A detection finishing while Study 02 is showing updates only the hidden Study 01 DOM; it never
  overwrites the active Symmetry report, status, caption or overlay.
- Overlay: a dashed vermilion mirror axis with dark casing and a "mirror axis" tag, on by default
  and switchable with "Show the mirror axis". The canvas is not interactive in Study 02 (no
  crosshair cursor, no tab stop).
- Limits stated on the page: only the vertical centre axis is measured; off-centre axes, rotation
  and diagonal or radial symmetry are not.

## Consequences

- Every photograph can be measured in milliseconds, even before the model is downloaded, and the
  same function (`site/symmetry.js`) is pure and unit-tested on synthetic images.
- The same photograph can score low in Study 01 and high in Study 02 (or the reverse). That is
  the point: the page presents each as a rule of thumb, and the reports never mix.
- Fine differences in resampling change the second decimal of the correlation slightly: on the
  test coffee photo the 256 px sample gives 0.45 (31.2/70, total 58) and native 600 x 400 pixels
  give 0.437 (30.6/70, total 57). Band labels and tips do not change.
- A blank or flat photograph gets 100, which can look odd; the low-detail tip and the explanation
  are always available so the number is not misleading on its own.
- If the weights, thresholds or wording feel wrong in testing, change `site/symmetry.js`,
  `tools/test-symmetry.mjs` and this note together.
