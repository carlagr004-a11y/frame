# FRAME specification

Status: current. Study 01 (Rule of Thirds) agreed 2026-12-04; Study 02 (Symmetry) added 2026-12-29
and published 2026-12-30.

This page is the contract between the experiments and the website. If the code and this page disagree,
one of them is wrong. It covers Study 01: one photograph, one main subject, the Rule of Thirds, a
score with a breakdown, and short tips; and Study 02: mirror symmetry of the whole photograph around
the vertical centre line, switchable on the same page and measured with no model.

## 1. In plain language

FRAME shows a photograph, finds likely subjects, lets the visitor confirm or correct the choice,
draws the Rule of Thirds grid, measures how far the subject sits from the nearest thirds
intersection, and turns that and two other measurable things into a score out of 100. The score is a
heuristic: a rule of thumb that describes measurable choices, not a judgement of whether a
photograph is good.

The same page offers a second study. Study 02 compares the left and right halves of the whole
photograph around its vertical centre line and scores mirror symmetry, with a breakdown,
measurements and tips. It needs no model and no download.

## 2. Words used below

- **Bounding box**: the rectangle around a detected object, in pixels.
- **Confidence**: the model's own certainty about a box, from 0 to 1. It says nothing about
  composition.
- **Intersection**: one of the four points where the thirds lines cross.
- **Normalised distance**: a distance divided by the image diagonal, so a 12 MP photo and a phone
  screenshot can be compared.
- **Point mode**: the visitor tapped the subject and no box exists. Only placement can be measured.
- **Mirror axis** (Study 02): the vertical line down the centre of the photograph. Each pixel on
  the left is compared with the pixel at the same height on the flipped right half.
- **Mirror shapes** (Study 02): the 70-point part of the Symmetry score, measuring how closely the
  light and dark areas of the two halves line up.
- **Tone balance** (Study 02): the 30-point part, measuring how close the average brightness and
  colour of the two halves are.

## 3. Input

- One photograph: JPEG, PNG or WebP, up to 20 MB.
- EXIF orientation is applied before anything else, so phone photos are not sideways.
- The image is decoded once. A working copy is scaled so its long edge is at most 1280 px for
  display and overlay; the model receives its own 640 px letterboxed copy.
- The photograph never leaves the device. No upload, no analytics containing image data.
- If the file cannot be decoded, the page says so and keeps the previous state.

## 4. Detection

- Model: YOLO26n exported to ONNX, run with ONNX Runtime Web 1.31.1 in a Web Worker.
- Input: 640 × 640, letterboxed with grey 114, RGB, values 0-1.
- Output: boxes in model coordinates, converted back to the working copy's coordinates.
- Confidence threshold 0.25; non-maximum suppression with IoU 0.45; at most 20 boxes kept.
- Runtime choice: WebGPU when available, WebAssembly otherwise. The page states which one is
  running, because speed and battery differ.
- Every output is validated before it is used: scores must be finite numbers between 0 and 1. If the
  graphics card returns invalid or implausible results, the worker rebuilds the session on the
  processor, runs the photograph again and says so. One test phone needs this fallback; it then
  analyses a photograph in about 0.6 s.
- The first use downloads the model (about 10 MB). The button states the size and license before
  the download starts. Progress is shown in MB and percent.

YOLO26n knows 80 everyday classes. It cannot detect buildings, arches, balconies, columns or
facades. That is a known limit, not a bug, and the interface says so when nothing is found.

## 5. Choosing the main subject

The browser ports the ranking rule from the experiments. For every detected box:

```text
area_percent = box_area / image_area * 100
distance_from_centre = sqrt((cx - 0.5)^2 + (cy - 0.5)^2)   # cx, cy normalised 0-1

confidence_part = confidence
size_part       = min(area_percent / 20, 1);  if area_percent > 70: size_part *= 0.35
position_part   = max(0, 1 - distance_from_centre / 0.707)
semantic_part   = 1.0  for subject classes
                  0.5  for everything else

ranking_score = 0.45*confidence_part + 0.20*size_part
              + 0.15*position_part   + 0.20*semantic_part
```

Subject classes in the browser (COCO names): person; bicycle, car, motorcycle, airplane, bus,
train, truck, boat; bird, cat, dog, horse, sheep, cow, elephant, bear, zebra, giraffe. COCO has no
sky, grass or wall classes, so the background penalty from the notebook does not apply in the
browser.

Rules:

- The highest `ranking_score` is the proposed main subject.
- `ranking_score` chooses a subject. It is never shown as a quality score and never added to the
  composition score.
- The three strongest candidates are offered as numbered boxes, 1 to 3. "Show all" reveals up to 10.
- If there are no boxes, the page explains that the model found nothing it recognises and invites a
  tap.

## 6. Correction

- Tapping a numbered box selects that candidate and recomputes everything.
- Tapping elsewhere on the photograph sets the subject centre (point mode). No box is invented: a
  made-up box would make the size and breathing-room measurements meaningless.
- In point mode the page shows the grid, the subject point, the nearest intersection and the
  distance. It shows the placement points but no total score, and says which two parts could not be
  measured. Once in point mode, every tap moves the point, even inside a detected box, so a box that
  covers most of the frame cannot prevent correction. A later version may let the visitor drag a
  rough box; if that is built, a drawn box is labelled as the visitor's own estimate.
- The correction is always available, not only when detection fails.

## 7. Rule of Thirds geometry

For an image of width `W` and height `H`, the four intersections are:

```text
top-left     (W/3,   H/3)
top-right    (2W/3,  H/3)
bottom-left  (W/3,   2H/3)
bottom-right (2W/3,  2H/3)
```

For a subject box, the centre is `c = ((x1+x2)/2, (y1+y2)/2)`.

```text
nearest   = the intersection with the smallest distance to c
d_pixels  = distance from c to nearest
diagonal  = sqrt(W^2 + H^2)
d         = d_pixels / diagonal
```

`d` is 0 on an intersection and about 0.167 when the subject is exactly centred. Values can reach
about 0.31 for points far from every intersection. The number is a description, not a grade.

The overlay draws: the two vertical and two horizontal thirds lines, the four intersections, the
subject box (or point), a line from the subject centre to the nearest intersection, and the value of
`d` to three decimals. The grid can be hidden without hiding the subject outline.

## 8. The score

Three parts, 60 + 25 + 15 = 100. Every part is computed from the confirmed subject box.

### Placement, 60 points

```text
placement = 60 * max(0, 1 - (d / 0.30)^2)
```

- `d = 0` gives 60.
- `d = 0.07` gives about 57.
- `d = 0.11` gives about 52.
- `d = 0.167` (centred) gives about 42.
- `d >= 0.30` gives 0.

The curve is flat near an intersection and falls faster farther away. It measures distance from the
thirds points only; it does not know that a centred composition can be deliberate.

### Subject size, 25 points

Let `a` be the box area as a fraction of the frame (0-1).

```text
a < 0.08          -> 25 * a / 0.08        (small subjects lose points gradually)
0.08 <= a <= 0.40 -> 25                    (a comfortable range, not a target)
a > 0.40          -> 25 * (1 - a) / 0.60  (the subject crowds the frame)
a >= 0.90         -> 12.5, marked "not judged"
```

A box covering 90% or more usually means the model outlined the whole scene, as happened with both
buildings in the experiments. Marking it "not judged" is more honest than calling the photograph
badly composed because of a model artefact.

### Breathing room, 15 points

Let `m` be the smallest distance from the subject box to any frame edge, as a fraction of the
corresponding side:

```text
m = min(x1, 1 - x2, y1, 1 - y2)
```

```text
a >= 0.90 -> 7.5, marked "not judged"
otherwise -> 15 * min(m / 0.03, 1)
```

Three percent of the side is the point where the subject stops feeling pressed against the edge.
Below that, points fall in proportion.

### Total and labels

```text
total = round(placement + size + breathing)
```

| Total | What the page says |
|---|---|
| 80-100 | Many of the measurable choices work together. |
| 60-79 | A clear subject, with room to refine one or two things. |
| 40-59 | The subject and the frame disagree in a measurable way. |
| 0-39 | The subject is hard to read in this frame. |

Always shown next to the number: "This is a rule of thumb, not a verdict." The breakdown is always
visible, with each part's points, so a visitor can disagree with a specific measurement instead of
the whole score.

### Point mode

No total score is shown. The page shows placement points out of 60 with "Placement only. Size and
breathing room need a subject outline." The point-mode reminder among the tips reads: "Size and
breathing room need an outline around the subject. Tap one of the detected boxes, or choose
another photograph to check those too."

## 9. Tips

Three or four short sentences, chosen by rules, never generated by a language model. Since
2026-12-30 the suggestions keep the general principles and add individual advice measured from
this photograph: how far and which way the subject's centre is from the nearest third-line point,
how much of the frame it covers, which edges it is tight to, how the two halves differ in
brightness, and which third of the frame mirrors least or whether a slightly shifted mirror axis
fits better. Later the same day, after phone feedback that the measured tips still read too
technically, every individual suggestion was rewritten in everyday words: no percentages,
distances, points or match scores in the tips (those stay in the breakdown and measurement
lines). Individual suggestions start warmly, with a band-based opener such as "It's a very strong
start, but you could still ..." for the first and "You could also ..." for the second. The
theoretical band line, general principles and closing reminders stay. One tip must name a
strength. At most one tip per problem. Order: strength, placement, size, edges, general or
experiment line, closing reminder.

### Study 01 (Rule of Thirds)

Here `a` is the subject area as a fraction of the frame, `m` the smallest edge gap, `d` the
distance to the nearest intersection divided by the diagonal, and `total` the score out of 100.

**Plain moves.** Offsets to a sweet spot are written with `shareWords(fraction)`: under 1.5% is
left out; 1.5-4.5% is "a touch"; 4.5-8.5% "a little"; 8.5-13.3% "about a tenth"; 13.3-18.5%
"about a sixth"; 18.5-22.4% "about a fifth"; 22.4-29.2% "about a quarter"; 29.2-42% "about a
third"; above that "nearly half". A horizontal move reads "{words} to the left/right" (fraction
words add "of the picture"); a vertical move reads "{words} up/down" (fraction words add "of the
way"). Example: "about a sixth of the picture to the left and a touch up".

**Warm openers.** The first suggestion starts with `suggestionOpener(total)`: `total >= 80` "It's
a very strong start, but you could still"; 60-79 "It's a good start, and you could"; 40-59 "It's a
workable start, and you could"; below 40 "It's a tricky frame, but you could". The second
suggestion starts "You could also ". In point mode the opener uses `placement / 60 * 100` as the
score.

Box mode always gives four tips: a measured strength first; then up to two problem suggestions in
the order placement, size, edges, each built as an action phrase and prefixed with the opener
(first) or "You could also " (second); then a second measured strength when there are no
problems, a general principle or experiment line when there is one problem, or nothing extra when
there are two or more (the two suggestions fill the last slots before the reminder); the closing
reminder is always last.

| Condition | Tip |
|---|---|
| strength: `placement >= 48` | "Your subject sits close to the {nearest} sweet spot — the spot is just {move} from your subject. That is one of the strongest places to put it." When both offsets are under 1.5%: "Your subject sits right on the {nearest} sweet spot — one of the strongest places to put it." In point mode "subject" becomes "point". |
| strength: `placement < 48` and `0.08 <= a <= 0.40` | "The subject takes up a comfortable share of the picture — big enough to read clearly, with room to breathe." |
| strength: `placement < 48`, `a < 0.90` and `m >= 0.03` | "The subject has breathing room on every side — the closest is the {edge} edge, with a comfortable gap." |
| strength: `placement < 48` and `a >= 0.90` | "The subject fills the frame, so there is no doubt what the photograph is about." |
| strength: `placement < 48` and `a < 0.05` | "The subject is small in the frame, so the surroundings have room to give it a sense of place." |
| strength: `placement < 48` and none of the above | "The subject is easy to pick out in the frame, which is where every composition starts." |
| problem action: `placement < 48` (about `d > 0.134`) | "move the subject {move} to land on the {nearest} sweet spot — or centre it on purpose and let symmetry do the work." With no move words: "nudge the subject onto the {nearest} sweet spot — or centre it on purpose and let symmetry do the work." In point mode: "move the point {move} to sit on the {nearest} sweet spot — or place it at the centre on purpose and let symmetry do the work." / "nudge the point onto ...". |
| problem action: `a >= 0.90` | "pick a smaller box if only part of the scene is the subject — when the outline fills the frame, size and breathing room are not judged." |
| problem action: `a < 0.05` | "move closer or crop in so the subject appears about {sqrt(0.08 / a)} times wider and taller — right now it takes up only a small part of the picture." The factor has one decimal below 10, a whole number above. |
| problem action: `0.05 <= a < 0.08` | "step a little closer or crop in slightly — the subject takes up only a small part of the picture." |
| problem action: `0.40 <= a < 0.90` | "take a step back or use a wider crop so more of the surroundings can be seen — the subject fills most of the picture." |
| problem action: `m < 0.03` and `a < 0.90` | "give the subject a little more room at {edge list} — it sits right against the frame there, and a little space keeps a subject from feeling cramped, unless the tight crop is on purpose." `{edge list}` names every edge under 3% (left, right, top, bottom; up to four), sorted closest first, as "the left edge", "the left edge and the bottom edge", "the left edge, the top edge and the bottom edge". |
| no problems, after the strength | "It also takes up a comfortable share of the picture and leaves a little space along the {edge} edge, the closest side." then "Keep this framing — it works. If you want to experiment, try the same subject from one step to the left or right and compare." |
| one problem and `total >= 80` | "A strong frame like this can take small experiments: try the same subject from one step to the left or right and compare." |
| one problem and `total < 80`, placement | "The Rule of Thirds is only one way to place a subject: near a third-line point it often feels lively and composed, while centred and symmetrical it can feel calm and formal." |
| one problem and `total < 80`, size | "There is no single right size for a subject: a small figure can make a scene feel vast, and a close-up can make the subject the whole story." |
| one problem and `total < 80`, edge | "A tight crop can feel energetic, while breathing room lets a subject settle. Either works when it is on purpose." |
| no detections | "This model knows 80 everyday things: people, animals and common objects. It does not recognise buildings or architectural parts. Tap the subject to measure its placement." |
| always, last | "A composition score is a rule of thumb. Your intention matters more than the number." |

The strength rows are tried in the order shown and exactly one strength is used. Each problem
action is finished as `{opener} {action}` for the first suggestion and `You could also {action}`
for the second; at most two are shown. Before 2026-12-30 the placement problem started at
`d > 0.10` and the size problem at `a < 0.05`; the thresholds now match the strength rows
(`placement < 48`, `a < 0.08` or `a >= 0.40`, edges under 3% with `a < 0.90`).

Point mode has three tips: a measured strength when `placement >= 48` ("Your point sits close to
the ..."), otherwise the placement action with the opener based on `placement / 60 * 100`; the
point-mode reminder ("Size and breathing room need an outline around the subject. Tap one of the
detected boxes, or choose another photograph to check those too."); and the closing reminder. The
no-detection state has two tips: the explanation above and the closing reminder. Tips use "try",
"consider", "could" and "you could also", never "you must" or "this is wrong". They never
mention the model's confidence, which is not a measure of composition. The plain-language rules
are tested: box, point and no-detection tips contain no `%`, no "diagonal", "tone points",
"mirror match", "out of 1" or confidence, and no number with more than one decimal.

## 10. Report layout

1. The photograph with overlays, at the largest size that fits, never cropped by the layout.
2. Score, label, and the heuristic sentence.
3. Breakdown: placement, size, breathing room, each with points and a one-line reason.
4. Measurement line: nearest intersection, `d` to three decimals, subject area as a percentage.
5. Tips, three or four.
6. "How this is measured" (expandable), credits and limits.

On a phone the report stacks: photograph, score, breakdown, tips. On a laptop the photograph and the
report sit side by side. The page works at 320 px wide and with a keyboard: every candidate box is a
button with a text label such as "Candidate 2, person, 87 percent".

## 11. States and errors

- **Empty**: explanation, upload button, example photographs.
- **Downloading model**: size, license, progress, cancel.
- **Analysing**: progress, the photograph already visible.
- **No detections**: explanation and tap invitation; never an empty report.
- **Model failed**: plain message and a retry button; the photograph stays.
- **WebGPU absent**: WebAssembly is used and the page says it will be slower.
- **Very large image**: scaled down with a note; no silent crop.

## 12. Performance targets

- Model file at most 12 MB; first load under 15 s on a typical connection.
- Inference under 2 s on a laptop and under 5 s on the test phone, after warm-up.
- No long task blocks the interface: detection stays in the worker.
- The overlay redraws on resize without re-running the model.

## 13. Validation on paper

The formula was checked against the five experiment photographs, using the subject boxes and
distances recorded in `wiki/experiments/0001-colab-model-comparison.md`. Areas and margins are taken
from the same boxes. These are the expected values for the formula, not for the browser, which uses
the smaller YOLO26n model and will produce different boxes.

| Photograph | d | Area | Placement /60 | Size /25 | Breathing /15 | Total |
|---|---|---|---|---|---|---|
| Cow in a field | 0.1264 | 5.40% | 49.3 | 16.9 | 15.0 | 81 |
| Modern building and person | 0.1654 | 98.40% | 41.8 | 12.5 (not judged) | 7.5 (not judged) | 62 |
| Kingfisher | 0.0700 | 15.61% | 56.7 | 25.0 | 15.0 | 97 |
| Person against a wall | 0.1111 | 19.31% | 51.8 | 25.0 | 0.8 | 78 |
| Ancient stone building | 0.1656 | 96.65% | 41.7 | 12.5 (not judged) | 7.5 (not judged) | 62 |

Reading the table: the kingfisher scores highest because it sits near an intersection, fills a
comfortable part of the frame and has space around it. The person loses breathing room because the
box touches the bottom edge, which is a real property of that photograph. Both buildings are marked
"not judged" for size because their boxes cover the frame; their placement still counts.

The cow photograph is a useful warning: its subject is only 5.4% of the frame, so it loses size
points even though the photograph may be deliberately wide. The tip says so in words rather than
pretending the number is the whole truth.

## 14. Limits to state on the website

- One main subject; no secondary subjects or relationships.
- 80 everyday classes; buildings and architectural parts need manual correction.
- No face, identity, emotion or scene recognition.
- The score depends on the box. A different box gives a different score.
- Centred compositions are measured as far from the thirds points; that is not a mistake, but a
  limitation of this rule.
- Study 02 measures mirror symmetry around the vertical centre line only. Off-centre axes, rotation,
  diagonal or radial symmetry are not measured. A blank or flat photograph matches itself and can
  score highly.
- No cultural or historical reading of a photograph.
- Processing is local; closing the tab ends the session, nothing is saved.

## 15. Acceptance checks for the core version

- [ ] Upload, example and drag-and-drop all reach the same analysis.
- [ ] All five experiment photographs reach either a numbered candidate or point mode.
- [ ] The numbers in section 13 can be reproduced by hand from the boxes.
- [ ] Point mode never invents a box and never shows a total score.
- [ ] Confidence is visible only as a candidate detail, never inside the composition score.
- [ ] The page works at 320 px, with a keyboard, and with the grid hidden.
- [ ] Every model and dataset is credited, with license and check date.

## 16. Study 02: Symmetry

Status: built and checked locally on 2026-12-29; live and checked on 2026-12-30
(`detect.html?v=12`, commit `11fc731`). Individual, measured tips added 2026-12-30
(`detect.html?v=13`, commit `b4483d7`) and checked live. Tips rewritten in plain language the
same day (`detect.html?v=14`). Pure maths in `site/symmetry.js`; page logic in `site/detect.js`;
decisions in `wiki/decisions/0003-symmetry-study.md`, `0004-individual-tips.md` and
`0005-plain-language-tips.md`.

### 16.1 What it measures

- Left/right mirror symmetry of the **whole photograph** around its vertical centre line.
- No object detection and no model: the measurement uses the photograph's pixels only, so it works
  before the model is downloaded and with no download at all.
- The page compares the left half with the horizontally flipped right half. It does not detect
  objects, faces or meaning, and it does not judge whether symmetry suits the photograph.

### 16.2 Sample and inputs

- The working copy (long edge at most 1280 px) is scaled onto a temporary canvas so its long edge
  is 256 px (`SYMMETRY_SAMPLE = 256`); width is at least 2 and height at least 1.
- Pixels are read once with `getImageData` and measured in the page synchronously. Without the
  shifted-axis search this took 1-7 ms; with it, coffee (256 px sample) measured 3-18 ms in
  headless Chrome on the processor and 47 ms in the in-app browser. A full-size pass is not needed
  for a whole-frame comparison.
- Odd widths ignore the middle column. The measurement returns nothing if there are fewer than two
  columns or the pixel buffer is invalid; the page then says "This photograph could not be measured
  for symmetry."
- The measurement runs whenever a photograph is loaded, whichever study is showing, and is kept
  until the next photograph so switching studies is instant.

### 16.3 Formula

Luminance of a pixel (0-1):

```text
Y = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255
```

For every row `y` and every column `x` in the left half (`0 <= x < floor(W/2)`), compare the left
pixel `(x, y)` with the flipped right pixel `(W - 1 - x, y)`. With `n` such pairs, means `mL`,
`mR`, variances `vL`, `vR` and covariance `cov` of luminance:

```text
Mirror shapes, 70 points
  if vL <= 1e-8 and vR <= 1e-8:  structure = clamp(1 - |mL - mR| / 0.35, 0, 1)
  else if vL <= 1e-8 or vR <= 1e-8: structure = 0          # one flat half has no shapes to mirror
  else:                          structure = clamp(cov / sqrt(vL * vR), 0, 1)   # Pearson r, negatives 0
  structurePoints = 70 * structure

Tone balance, 30 points
  meanR, meanG, meanB of each half, scaled 0-1
  toneDiff = (|R_L - R_R| + |G_L - G_R| + |B_L - B_R|) / 3
  tone     = clamp(1 - toneDiff / 0.5, 0, 1)
  tonePoints = 30 * tone

Total
  total = round(clamp(70 * structure + 30 * tone, 0, 100))

Detail (for the low-detail tip only)
  detail = sqrt((vL + vR) / 2)

Measured extras (for the individual tips, not part of the score)
  meanLeft, meanRight = mean luminance of each half (0-1)
  bands: { name: top | middle | bottom, structure } from the same structure rules applied to
         each horizontal third of the rows (empty thirds skipped)
  axisShift: null, or the best shifted vertical mirror axis. Integer column shifts from
             ceil(2% of width) to floor(8% of width) are tried left and right. The comparison
             uses the widest equal span on both sides of the shifted axis, which is the same as
             cropping twice the shift off the opposite edge and re-checking. A shift is kept
             only if its structure reaches 0.3 and improves on the centred structure by at
             least 0.05; the result is { columns, shift (+ right, fraction of width),
             structure, improvement }.
```

Reading the parts:

- **Mirror shapes** compares where light and dark areas sit after overall brightness is evened out
  by the correlation: a half that is uniformly brighter still mirrors in shape. Same-direction
  gradients that oppose when flipped give a negative correlation and score 0.
- **Tone balance** compares average brightness and colour. Identical averages score full points; a
  50% average difference scores 0.
- Both halves flat and equal (a blank or single-colour photograph) score 100: identical halves do
  mirror, and `detail` is 0, which triggers the low-detail tip.
- Flipping the photograph left to right does not change the score; every output is finite and the
  total is an integer from 0 to 100.

### 16.4 Bands and report text

| Total | What the page says next to the score |
|---|---|
| 85-100 | Strong mirror symmetry around the centre line. |
| 70-84 | Clear mirror symmetry, with small differences between the halves. |
| 50-69 | Loose symmetry: the halves echo each other in part. |
| 0-49 | The two halves differ; this reads as an asymmetric composition. |

The report has the same Spread layout and numbered sections as Study 01 (01 Symmetry report,
02 Breakdown, 03 Measurements, 04 Suggestions). The score is followed by "This is a rule of thumb,
not a verdict." and the "Show the mirror axis" toggle. The breakdown has two rows:

| Part | Points text | Reason |
|---|---|---|
| Mirror shapes | `{structurePoints} / 70` (one decimal) | "With the right half flipped, light and dark areas line up at {structure} out of 1." (two decimals) |
| Tone balance | `{tonePoints} / 30` (one decimal) | "The halves differ by {toneDiff * 100}% in average brightness and colour (0% is identical)." (one decimal) |

Measurement line:

```text
Vertical centre axis. Mirror match: {structure} out of 1. Average colour difference between halves: {toneDiff * 100}%.
```

### 16.5 Tips

Three or four short sentences chosen by rules, never generated by a language model. Each report
keeps the general principle for its band and adds measured advice from this photograph in plain
words (since 2026-12-30, `detect.html?v=14`): no percentages, match scores or points appear in
the tips, and the measured suggestions open warmly. The band thresholds (85, 70, 50) select both
the label and the first tip; a total of 40-49 adds "Loose symmetry is often enough: reflections,
shadows and real scenes rarely match exactly." inside that same first tip. The closing reminder
is always last: "Symmetry is one compositional choice, not a rule. Off-centre and asymmetric
photographs can be strong too." Tips use "try", "consider", "could" and "you could also", never
"you must".

| Condition | Tip (first, general) |
|---|---|
| `total >= 85` | "The left and right halves mirror each other closely — a strong symmetrical frame." |
| `70 <= total < 85` | "The halves echo each other well, with differences that keep the frame from feeling mechanical." |
| `50 <= total < 70` | "The left and right halves echo each other in part, which can read as loose symmetry." |
| `total < 50` | "The two halves are clearly different, which can give an asymmetric frame direction and energy." (plus the loose-symmetry sentence when `total >= 40`) |

**Warm openers.** When the measured tone tip is a suggestion, it starts with `suggestionOpener(total)`:
`total >= 85` "It's a very strong start, but you could still"; 70-84 "It's a good start, but you
could"; 50-69 "It's a promising start, but you could"; below 50 "It's a tricky picture to balance,
but you could". A balanced-light tone tip is positive and uses no opener. When the tone tip used
the opener, the next measured suggestion starts "You could also "; otherwise it starts "To make
the mirror even stronger, you could ".

**Low detail (`detail < 0.03`)** gives three or four tips: the band line, "There is little light or
dark detail to mirror; symmetry is easiest to see when shapes cross the centre.", a measured tone
tip only when tone points are below 27, and the closing reminder.

**Normal detail** gives four tips: the band line, a measured tone tip, a measured location tip,
and the closing reminder.

Tone tip (`tonePoints = 30 * tone`, `toneDiff` is not shown in the tips):

| Condition | Tip |
|---|---|
| `tonePoints >= 27`, per-half means present | "The light already feels balanced: the two halves are about as bright and as rich in colour as each other, which helps the mirror read clearly." |
| `tonePoints >= 27`, no per-half means | "The overall light already feels well balanced between the two halves." |
| `tonePoints < 27`, halves differ in brightness by less than 2 percentage points | "{opener} match the colour on both sides: the two halves are about as bright as each other but differ in colour, which makes the mirror feel uneven. Adjusting the colour or white balance on one side while editing would bring them together." |
| `tonePoints < 27`, one half brighter | "{opener} even out the light: the {brighter} half is {degree} brighter than the {darker} half. Darkening the brighter side or brightening the darker side while editing — or shading one side when you take the picture — would bring them closer." `{degree}` is "a little" when mean luminance differs by under 0.06, "clearly" from 0.06 to 0.15, "much" above 0.15. |
| `tonePoints < 27`, no per-half means | "{opener} even out the light and colour across the centre line: one half is brighter or differently coloured than the other, and matching them would let the mirror read more clearly." |

Location tip, in order. Actions below are preceded by the lead phrase above (`You could also ...`
or `To make the mirror even stronger, you could ...`); descriptive lines take no lead.

| Condition | Tip |
|---|---|
| `axisShift` found (shift 2-8% of width, shifted structure >= 0.3, improvement >= 0.05) | "crop {strip} off the {crop side} edge to centre the mirror line: it sits {shift words} to the {axis side} of centre, and moving it to the middle would let the two halves line up better." A right-shifted axis crops the left edge; a left-shifted axis crops the right edge. `{shift words}` is "a tiny bit" under 3.5% of the width, "a little" 3.5-6%, "a fair bit" 6% and over. `{strip}` is judged on twice the shift: "a small sliver" under 7%, "a strip" 7-11%, "a wider strip" 11% and over. |
| strongest third beats weakest by 0.15 or more | "recompose the {weakest} third or crop toward the {strongest} third: the mirror works well in the {strongest} third of the picture and least in the {weakest} third." |
| no clear weak third, `structure >= 0.85` | "The mirror also holds up all the way from top to bottom — every third of the picture echoes across the centre, so the symmetry runs through the whole frame rather than resting on one feature." |
| no clear weak third, `structure < 0.5` | "The mirror is faint all the way from top to bottom — no single part is the weak spot, the whole scene differs across the centre line. A clearer centre line in the scene, like a corridor, window or reflection, would help most." |
| no clear weak third otherwise | "The mirror is fairly even from top to bottom, so no single part is the weak spot. Cropping to the part that repeats best could make it feel tighter." |
| no bands measured (minimal input), `structure < 0.55` | "Look for a clear centre line in the scene — a corridor, window or reflection — and line the camera up with it." With the lead phrase when the tone tip used the opener: "You could also look for a clearer centre line in the scene — ...". |
| no bands measured (minimal input), otherwise | "A small shift of viewpoint or a crop to the part that repeats best could tighten the match." With the lead phrase: "You could also try a small shift of viewpoint, or a crop to the part that repeats best, to tighten the match." |

The tips stay between three and four lines in every case. The measured fields (`meanLeft`,
`meanRight`, `bands`, `axisShift`) are optional for `buildSymmetryTips`, so older or minimal
result objects fall back to the general sentences. The plain-language rule is tested: no symmetry
tip contains a digit or a measurement word such as "tone points" or "mirror match".

### 16.6 Calibration and test values

Synthetic cases are checked by `node tools/test-symmetry.mjs` (21 checks); the coffee rows are
observations on the real page.

| Case | Mirror shapes /70 | Tone balance /30 | Total | Band and notes |
|---|---|---|---|---|
| Exact mirrored pattern, 16 x 12 | 70.0 (match 1.00) | 30.0 (0.0%) | 100 | Strong; 4 tips, light already feels balanced, mirror holds up top to bottom |
| Odd width 15, middle column changed | 70.0 (match 1.00) | 30.0 (0.0%) | 100 | Middle column ignored |
| Mirrored shapes, right half 150 levels brighter | 70.0 (match 1.00) | 0.0 (58.8%) | 70 | Clear; tone tip opens "It's a good start, but you could even out the light" and names the right half much brighter (82% against 24% in the breakdown); mirror holds up top to bottom |
| Gradients running the same way in both halves | 0.0 | 30.0 (0.0%) | 30 | Asymmetric; positive correlation clamps to 0, light already feels balanced, mirror faint top to bottom |
| Left half flat, right half textured | 0.0 | 30.0 (0.0%) | 30 | Asymmetric; shapes do not mirror |
| Both halves flat, equal grey | 70.0 (match 1.00) | 30.0 (0.0%) | 100 | Strong with the low-detail tip; 3 tips because tone is 30/30; `detail = 0` |
| Left half black, right half white (both flat) | 0.0 | 0.0 (100%) | 0 | Asymmetric |
| Flat red left, dark green right (similar brightness, different colour) | 69.9 (match 1.00) | 4.0 (43.3%) | 74 | Clear; low-detail tone tip opens "It's a good start, but you could match the colour on both sides" and says the halves are about as bright as each other but differ in colour (21% vs 21%, 26.0 of 30 lost in the breakdown) |
| Top and middle thirds mirrored, bottom third random, 16 x 12 | 29.9 (match 0.43) | 29.6 (0.7%) | 60 | Loose; `axisShift` null; location tip says recompose the bottom third or crop toward the top third (top 1.00, bottom 0.03) |
| Mirror axis shifted 4 columns right of centre, 64 x 12 | 20.0 (match 0.29) | 26.6 (5.6%) | 47 | Asymmetric plus loose-symmetry sentence; `axisShift` +4 columns (6.25%), match 1.00, improvement 0.71; tip says crop a wider strip off the left edge, mirror line sits a fair bit to the right of centre; flipped image shifts -4 columns and crops the right edge |
| `coffee.jpg`, browser 256 px sample | 31.2 (match 0.45) | 26.3 (6.2%) | 58 | Loose; 4 tips: "It's a promising start, but you could even out the light" (right half clearly brighter, 42% vs 35% in the breakdown); "You could also crop a small sliver off the right edge" (mirror line sits a tiny bit to the left of centre); 3-18 ms headless, 47 ms in-app |
| `coffee.jpg`, native 600 x 400 pixels | 30.6 (match 0.437) | 26.3 (6.2%) | 57 | Resampling moves the second decimal; `axisShift` -12 columns (-2%), 0.44 to 0.56; thirds 0.24 / 0.56 / 0.43 |
| Mirrored synthetic coffee PNG (browser) | 70.0 (match 1.00) | 30.0 (0.0%) | 100 | Strong; 4 tips, light already feels balanced, mirror holds up top to bottom |
| Flat white synthetic PNG (browser) | 70.0 (match 1.00) | 30.0 (0.0%) | 100 | Strong; 3 tips (band, low-detail, reminder) |
| Portrait mirror 400 x 600 PNG (browser) | 70.0 (match 1.00) | 30.0 (0.0%) | 100 | Strong; 4 tips, light already feels balanced, mirror holds up top to bottom; stays inside the column at 390 px |

Tests cover: exact mirror 100; odd-width middle column ignored; brighter copy keeps shapes and
loses tone (70); opposite gradients 30; equal flat halves 100 with the low-detail tip; flat halves
of opposite tone 0; one flat half 30; random images finite, between 0 and 100, with valid bands,
means and `axisShift` limits; left-right flip invariance including swapped means and flipped axis
shift; invalid input returns `null`; band thresholds at 85, 70 and 50; breakdown and measurement
strings; tips 3-4, unique, ending with the reminder, never scolding; similar brightness but
different colour named in the tone tip; per-third measurements and the weakest-third tip; shifted
axis found, described and flipped with the photograph; tips changing at the same band thresholds
as the label; the warm opener chosen by the band; balanced light with a shifted axis suggesting
the crop directly; crop wording scaling with the shift; and every tip free of digits and
measurement words.

### 16.7 Overlay and controls

- While a photograph is loaded, the photograph is drawn on the canvas; when the axis is on, a
  vertical dashed line runs down the centre: dark casing (`--ov-casing`) under a vermilion line
  (`--ov-accent`), with a tag reading "mirror axis" in the overlay sans font on `--ov-tag` with
  `--ov-tag-text`. Dash, line width, tag padding and text size scale with the overlay scale, so
  they keep the same screen size on large and small photographs. The tag sits just right of the
  axis near the top and moves to the left when it would cross the right edge or leave the canvas;
  on narrow photos it sits left of the axis.
- "Show the mirror axis" (`#axis-toggle`, checked by default) redraws the canvas on change and
  keeps the setting while the page is open. The toggle is inside the Symmetry report, so it
  appears once a photograph is measured.
- In Study 02 the photograph is **not interactive**: no subject boxes, no third points, no crosshair
  cursor, no tab stop (`tabIndex = -1`) and no arrow-key handling. Its accessible label and help
  text describe the mirror axis and the toggle.
- No model button, download progress or model status is shown in Study 02. The footer changes to
  the no-model privacy and limits statement; the mode lines read "No model needed: symmetry is
  measured from the photograph on this device." and "Symmetry · no model needed".

### 16.8 Study switch and shared state

- Two adjacent pressed-state buttons sit above the plate: "01 Rule of Thirds"
  (`#study-thirds`, pressed by default) and "02 Symmetry" (`#study-symmetry`), each at least
  44 px tall; on a 320 px screen the pair fits on one row (286 x 46 px).
- Switching study updates the empty hint, canvas label and help, mode lines, footer, visible
  report, file-input state and tab order. (Before 2027-01-02 the switch also changed a red study
  kicker and a per-study standfirst; both were removed — see 17.8.)
- The photograph stays on the plate when switching. Each study keeps its own report, status line,
  caption and run meta; hidden reports do not show or leak into the active one (CSS counters
  recount the visible sections).
- Study 02: the photo chooser is enabled without the model. If a photo was loaded in Study 01 and
  has not been measured for symmetry yet, switching to Study 02 measures it immediately.
- Study 01 without a model: the photograph stays, the report stays hidden, the status reads
  "Photograph ready. Load the model to analyse it.", run meta "Load the model to analyse", and the
  photo chooser is disabled until the model is loaded (as usual for Study 01).
- Study 01 with the model ready: switching to it with a photo that has no Study 01 analysis (for
  example loaded in Study 02) starts the analysis at once.
- Loading a new photograph resets both studies and bumps the detection job id, so any earlier
  in-flight detection is ignored.
- A detection that finishes while Study 02 is showing updates only the hidden Study 01 DOM and its
  stored state; the Symmetry report, caption, run meta, status and overlay are left untouched. The
  result appears when the visitor switches to Study 01.
- Model download continues if the visitor switches to Study 02; progress belongs to Study 01 and
  is hidden in Study 02. Switching back shows the current state (progress, loaded, or error).

### 16.9 Limits stated on the page

The expandable "How symmetry is measured" section and the footer say:

- Only a vertical axis at the centre of the frame is measured (left-to-right mirror symmetry).
  Symmetrical objects placed off-centre, rotation, and symmetry along a diagonal are not measured.
- A blank or single-colour photograph matches itself and can score highly even though there is
  little to see; the low-detail tip says so.
- The score is a rule of thumb, not a verdict; symmetry is one compositional choice and off-centre
  and asymmetric photographs can be strong too.

### 16.10 Acceptance checks

- [x] Symmetry can be measured without loading the model (coffee: 58, loose).
- [x] Exact mirror 100; flat equal 100 with low-detail tip; brighter mirror 70; opposite gradients
  30; one flat half 30; flat opposite 0.
- [x] Switching studies keeps the photograph, and each study keeps its report, status, caption and
  run meta.
- [x] Study 01 without a model keeps the photo and asks for the model; loading the model then
  analyses it automatically.
- [x] A detection finishing in the background does not change the Symmetry view; switching to
  Study 01 then shows its result.
- [x] Mirror axis draws with casing and tag, toggles off and on, and follows resize.
- [x] Works at 1440, 390 and 320 px with no sideways scroll; portrait photos stay in the column.
- [x] Keyboard: the switch works with Enter and Space; in Study 02 Tab skips the canvas (studies,
  photo button, axis toggle, measurement note); Space toggles the axis; reduced motion removes
  transitions.
- [x] Live page checked after publishing (2026-12-30).
- [x] Tried on the student's phone (2026-12-30): switch easy to find and tap, score and wording
  clear, measurement instant. Feedback: keep the theoretical suggestions and add individual,
  photograph-specific ones for both studies (being added).

## 17. Study 03: Colour palette and six looks

Status: live and checked on 2027-01-02 (`detect.html?v=16`, commit `16d9ae9`), and tried by the
student on their phone. Pure maths in `site/palette.js`; page logic in `site/detect.js`; decision
in `wiki/decisions/0006-palette-study.md`.

### 17.1 What it does

- Reads the colours of a **whole photograph** and shows its main colours as swatches, a short
  character line and four measurement rows. No object detection and no model: it works before
  the model is downloaded and with no download at all.
- Offers six looks — Black and white, Warm, Cool, Muted, Vivid, High contrast — plus Original,
  previewed on the plate. A non-original look can be saved as a new JPEG made on the device.
- Suggests one or two looks worth trying, with a plain reason and "Worth trying.", and says
  colour is a matter of taste. **There is no colour score**, no points and no verdict.
- Does not recognise objects, faces or skin and does not know how the photograph was lit or
  edited; it reads pixels only.

### 17.2 Sample and inputs

- The working copy (long edge at most 1280 px) is drawn onto a temporary canvas so its long
  edge is 256 px (`PALETTE_SAMPLE = 256`); width and height are rounded and at least 1.
- Pixels are read once with `getImageData` and measured synchronously. The 256 px sample took
  4-43 ms on the processor in calibration (coffee 42-43 ms; zidane 11 ms; bus 19 ms; grace
  18 ms; blank 4 ms; flat white 6 ms; portrait mirror 17 ms); in-app Chromium reported 33-36 ms
  for coffee. The look preview reads the working copy lazily the first time a look is shown.
- `analysePalette(imageData)` returns `null` when the pixel buffer is missing, smaller than
  `width * height * 4`, or the dimensions are not at least 1; the page then says "This
  photograph could not be read for its colours."
- The palette is measured whenever a photograph is loaded, whichever study is showing, and
  kept until the next photograph so switching studies is instant.

### 17.3 Measurements, bands and swatches

Each sample pixel is taken as 0-1 red, green and blue. With `n` pixels:

```text
luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
chroma = max(r, g, b) - min(r, g, b)

Warmth         = (sum of r - sum of b) / n                         range -1 (cool) to +1 (warm)
Colour strength = mean chroma                                      range 0 (grey) to 1 (saturated)
Contrast       = percentile(luma, 95%) - percentile(luma, 5%)      range 0 to 1
meanLuma, lumaStd = mean and standard deviation of luma            (stored, not shown)

Noticeably coloured pixel: chroma >= 0.1 and max(r, g, b) >= 0.06
chromaticShare = coloured pixels / n
Hue h of a coloured pixel in degrees 0-360 (standard HSV/HSL hue formula)
hueConcentration = |sum over coloured pixels of chroma * e^(i*h)| / sum of chroma
                   (0 when chromaticShare < 0.02; 1 is one hue, 0 is spread around the wheel)

skinShare = share of pixels with hue 5-45 degrees, saturation chroma/max between 0.12 and 0.65,
            max between 0.25 and 0.98 (a broad warm-skin colour range; used only to keep
            suggestions gentle, never shown and never a face/skin detection)
```

Bands (used for the character line, the breakdown values and the candidate rules):

| Measurement | Thresholds and labels |
|---|---|
| Warmth | `>= 0.1` Warm; `>= 0.035` Slightly warm; `> -0.035` Neutral; `> -0.1` Slightly cool; otherwise Cool |
| Colour strength | `< 0.045` Nearly neutral; `< 0.1` Muted; `< 0.17` Gentle; `< 0.25` Lively; otherwise Vivid |
| Contrast | `< 0.24` Soft; `< 0.46` Gentle; `< 0.68` Strong; otherwise Very strong |
| Colour range | `chromaticShare < 0.06` Mostly neutral; else `hueConcentration >= 0.78` One main colour; `>= 0.52` Narrow range; `>= 0.3` Several colours; otherwise Wide range |

**Swatches** (`buildSwatches`): pixels are counted into 8 x 8 x 8 = 512 RGB bins (32 levels per
channel). Centres are seeded greedily from the fullest bins whose mean colour is at least 60 RGB
units from every centre already chosen, up to five. Ten k-means iterations in RGB follow (stop
early when no centre moves by more than 0.5 in total), then a final assignment. Clusters with
under 2% of pixels are dropped unless they are the largest; centres are rounded to whole RGB,
sorted by pixel count (ties by R, G, B), and named with `colourName`. Percentages are the
cluster shares of the kept pixels, rounded to whole numbers that add up to 100 by largest
remainder. Shares below 1% in the colour-range reason read "Fewer than 1% of the pixels".

**Colour names** (`colourName`, HSL of the swatch colour): lightness `<= 0.085` black, `< 0.17`
charcoal; saturation `< 0.11`: white (`l >= 0.955`), otherwise dark grey (`l < 0.44`), grey
(`l < 0.68`), light grey (`l < 0.86`) or off-white; low saturation (`s < 0.28`) with hue 10-55
and lightness 0.38-0.93 is warm grey (`l < 0.6`) or beige; hue 328-14 red (pink when light and
not very saturated), 14-40 brown (dark), cream or peach (light), terracotta (hue under 28,
lightness under 0.5, saturation at least 0.45) or orange, 40-68 cream or yellow, 68-92 olive,
92-160 green, 160-195 teal, 195-250 blue, 250-295 purple, 295-328 magenta (pink when light).
Otherwise brown with saturation under 0.45 is "muted brown"; lightness under 0.28 adds "deep",
over 0.8 adds "pale", saturation under 0.28 adds "muted" (for example "deep blue", "pale blue",
"muted green").

**Character line** (`paletteLead`): "Nearly neutral, with {contrast} contrast." when colour
strength is Nearly neutral; otherwise "{Warmth word} and {strength word}, with {variety phrase}
and {contrast} contrast." The variety phrase is "one main colour", "a narrow range of colours",
"several colours" or "a wide range of colours", and is left out entirely when colour range is
Mostly neutral (so "Slightly warm and muted, with soft contrast.").

**Breakdown** (four rows: Warmth, Colour strength, Contrast, Colour range):

| Part | Value | Reason |
|---|---|---|
| Warmth | band label | When `abs(warmth) < 0.005`: "Red and blue are about equal on average, so the balance is neutral (0.00 on a scale from -1, cool, to +1, warm)." Otherwise: "Red is on average {abs(warmth)} {stronger if warm, weaker if cool} than blue ({+0.00 or -0.00} on a scale from -1, cool, to +1, warm)." |
| Colour strength | band label | "Average colour strength is {chroma} out of 1 (0 is grey, 1 is fully saturated)." |
| Contrast | band label | "The middle 90% of light and dark tones span {contrast} out of 1, from {p5} in the shadows to {p95} in the highlights." |
| Colour range | band label | Mostly neutral: "{Fewer than 1% of the pixels or N% of the pixels} carry noticeable colour, so there is no clear hue to compare." Otherwise: "Hue concentration is {hueConcentration} out of 1 (1 is one hue, 0 is spread around the colour wheel); {N% of the pixels} carry noticeable colour." |

All numbers in the breakdown and reasons are two decimals, except the coloured share, which is
a whole percentage.

### 17.4 The six looks

Six looks plus Original, in this order, as named in `LOOKS` (and `ORIGINAL`):

| Look | id / filename slug | Recipe, on 0-1 channels; each output is clamped back to 0-1 |
|---|---|---|
| Original | `original` | untouched working copy |
| Black and white | `black-and-white` | `y = luma(r, g, b)`; `v = clamp01((y - 0.5) * 1.14 + 0.5)`; output `(v, v, v)` |
| Warm | `warm` | `(r * 1.09 + 0.025, g * 1.02 + 0.005, b * 0.88)` |
| Cool | `cool` | `(r * 0.89, g * 1.01 + 0.005, b * 1.10 + 0.02)` |
| Muted | `muted` | `y = luma(r, g, b)`; each channel `c`: `0.045 + (y + (c - y) * 0.66) * 0.92` |
| Vivid | `vivid` | `y = luma(r, g, b)`; each channel `c`: `(y + (c - y) * 1.42 - 0.5) * 1.05 + 0.5` |
| High contrast | `high-contrast` | each channel `v`: `v < 0.5 ? 0.5 * (2v)^1.45 : 1 - 0.5 * (2 * (1 - v))^1.45` |

`applyLook(data, lookId)` returns a new `Uint8ClampedArray`, leaves the input untouched, keeps
alpha unchanged, and returns an unchanged copy for `original` or an unknown id. All names,
slugs and recipes live in `site/palette.js`; the page builds its buttons from the module.

### 17.5 Suggestions and wording

Three or four tips, never generated by a model (usually four; three for flat photographs):

1. **Highlight** — one positive sentence about what the palette already does: colour strength,
   variety and contrast combined, for example "One strong family of colour gives the picture a
   clear identity, and the strong light and shadow give it depth." Soft light adds "the soft,
   even light gives it a calm mood"; gentle light adds nothing. Words used: near-neutral ("the
   near-neutral tones keep the picture quiet and understated"), muted (warm / cool / other),
   vivid or lively with one or two families of colour or with several/wide colours, gentle with
   several/wide colours or warm or cool or other.
2. **Flat branch** (`contrast < 0.03`): "There is almost no light or dark variation in this
   picture, so the looks would change very little. A photograph with more colour and contrast
   shows them at their best." — followed by the reminder (three tips total).
3. **First suggestion**: "{Reason clause with 'the {name} look'}. Worth trying." The strongest
   look candidate is used.
4. **Second suggestion** (only when the second candidate has strength `>= 0.28`): "You could
   also try the {Name} look: {reason clause with 'it'}." Otherwise: "You could also compare the
   original with one of the other looks just to see: switching between two versions is the
   quickest way to learn what suits a photograph." When no look has a candidate at all: "The
   colours already feel balanced, so the original holds its own. You could still try a look to
   see how it changes the mood." followed by the compare line and the reminder.
5. **Reminder** (always last): "Colour is a matter of taste, not a rule: compare a look with the
   original and keep what suits your eye."

Look candidates are scored in `lookCandidates`; ties in strength are ordered Black and white,
Muted, Vivid, High contrast, Warm, Cool:

| Look | Condition | Strength | Reason clause (`{look}` → "the {name} look" first, "it" second) |
|---|---|---|---|
| Black and white | colour strength `>= 0.045`, best of: quiet colour `< 0.13` | `0.25 + (0.13 - chroma) / 0.13 * 0.75` | "the colours are already quiet and close to grey, so {look} could let the shapes and light stand out" (`chroma < 0.075`) or "the colours are soft and subdued, so {look} could give the light and shapes more presence" |
| | One main colour and `chroma >= 0.075` | `0.5 + (hueConcentration - 0.78) * 1.6` | "nearly all the colour sits in one family, so {look} would lose little and could make the shapes and light stand out" |
| | `chroma >= 0.2`, `chromaticShare >= 0.25`, `hueConcentration < 0.4` | `0.62 + (chroma - 0.2) * 0.6` | "many colours compete for attention, so {look} could quieten them and let the shapes and light lead" |
| | `contrast >= 0.46` | `0.42 + (contrast - 0.46) * 1.1` | "the light already has strong darks and lights, so {look} could turn the picture bold and graphic" |
| | The whole candidate is dropped when `chroma >= 0.22` and `hueConcentration >= 0.38` | — | rich, coherent colour is kept as it is |
| Muted | `chroma >= 0.17` | `min(0.38 + (chroma - 0.17) / 0.22 * 0.55, 0.95)` | "there are lots of strong colours in the frame, so {look} could calm them and let the shapes come forward" (`chromaticShare >= 0.25` and `hueConcentration < 0.42`) or "the colours are strong and lively, so {look} could soften them for a quieter, film-like feel" |
| | `0.13 <= chroma < 0.17` and `contrast >= 0.46` | `0.32 + (chroma - 0.13) / 0.04 * 0.18` | "the colours are fairly strong and the light is bold, so {look} could soften the palette for a calmer feel" |
| Vivid | `0.045 <= chroma < 0.17` | `(0.28 + (0.17 - chroma) / 0.125 * 0.6) * (0.75 if skinShare >= 0.1 else 1)` | skin-like tones: "the colours are quiet and there are warm tones in the frame, so {look} could lift them gently without overdoing it"; muted: "the colours are quiet, so {look} could wake them up and make them come forward"; otherwise "the palette is gentle, so {look} could add energy and make the colours sing" |
| High contrast | `contrast < 0.46` | `0.3 + (0.46 - contrast) / 0.46 * 0.62` | "the light is very soft and even, so {look} could give the picture more depth and punch" (`contrast < 0.22`) or "the light is fairly gentle, so {look} could deepen the shadows and brighten the highlights for more punch" |
| Warm | `warmth >= 0.035` | `0.5` when `warmth >= 0.16`, else `0.52 + min((warmth - 0.035) * 1.6, 0.22)` | "the photo already leans warm, so {look} could lean into that golden, glowing feel" |
| | `-0.03 <= warmth < 0.035` | `0.48 + 0.08 if skinShare >= 0.1 + 0.06 if meanLuma < 0.42` | "the light is fairly neutral, so {look} could add a gentle golden glow" |
| Cool | `warmth <= -0.035` | `0.5` when `warmth <= -0.16`, else `0.52 + min((-warmth - 0.035) * 1.6, 0.22)` | "the photo already leans cool, so {look} could deepen that calm, crisp feel" |
| | `-0.035 < warmth <= 0.03` | `0.48 + 0.08 if meanLuma > 0.58 - 0.1 if skinShare >= 0.1` | "the light is fairly neutral, so {look} could give the picture a fresh, calm cast" |

Wording rules tested by `tools/test-palette.mjs`: tips contain no digits, no `%`, no unfilled
`{placeholders}`, no "out of 1", "hue concentration", "chroma", "saturation", "pixel", "skin",
"confidence", "should", "you must" or "this is wrong"; every first suggestion ends "Worth
trying."; the reminder is always last; flat pictures get three tips.

### 17.6 Calibration and test values

Synthetic cases are in `node tools/test-palette.mjs` (26 checks). The calibration rows below came
from the real module on a local copy of the fixtures (sample size in the header); timings are on
the processor in headless Chrome.

| Photograph | Sample, time | Warmth / strength / contrast | Range (hue conc., coloured share) | Character line | Swatches | Tips |
|---|---|---|---|---|---|---|
| `coffee.jpg` | 256 x 171, 42-43 ms | +0.419 / 0.419 / 0.749 | 0.99, 92% | Warm and vivid, with one main colour and very strong contrast. | terracotta 32% #a9441d, orange 30% #c87e49, charcoal 17% #290a05, deep red 11% #781e0b, peach 10% #ebcbad | Muted then Warm; skin share 0.24 |
| `zidane.jpg` | 256 x 144, 11 ms | +0.071 / 0.097 / 0.580 | 0.88, 38% | Slightly warm and muted, with one main colour and strong contrast. | black 29% #080a09, muted brown 28% #61493e, muted brown 26% #362c25, grey 13% #86776e, beige 4% #cfc6b6 | Black and white then Warm |
| `bus.jpg` | 192 x 256, 19 ms | -0.004 / 0.109 / 0.824 | 0.04, 38% | Neutral and gently coloured, with a wide range of colours and very strong contrast. | beige 23% #b2a596, grey 21% #767272, muted blue 20% #38485c, charcoal 20% #151826, beige 16% #ddd3cf | Black and white ("strong darks and lights") then Warm |
| `grace.jpg` | 218 x 256, 18 ms | -0.015 / 0.201 / 0.745 | 0.23, 55% | Neutral and colourful, with a wide range of colours and very strong contrast. | charcoal 55% #18111f, orange 15% #bc7252, blue 11% #6e8ec6, blue 10% #486cb0, cream 9% #e8cec0 | Black and white then Warm |
| `blank.png` | 256 x 171, 4 ms | +0.053 / 0.053 / 0.051 | 0.00, 0% | Slightly warm and muted, with soft contrast. | beige 100% #dfdbd2 | High contrast then Vivid |
| `flat-white.png` | 256 x 171, 6 ms | +0.039 / 0.039 / 0.000 | 0.00, 0% | Nearly neutral, with soft contrast. | cream 100% #f6f3ec | Three tips: flat branch, no look suggested |
| `portrait-mirror.png` | 171 x 256, 17 ms | -0.024 / 0.152 / 0.525 | 0.16, 98% | Neutral and gently coloured, with a wide range of colours and strong contrast. | deep blue 82% #22303e, orange 13% #dcac6f, peach 5% #f6e7cf | Warm then Black and white |

Synthetic test fixtures in `tools/test-palette.mjs`: flat white image (one white swatch, three
tips, "Fewer than 1% of the pixels"); neutral grey ramp (very strong contrast, warm then cool);
rich warm one-family photograph (not told to go black and white; muted then warm); busy colours
(muted then black and white); muted cool colours (black and white then high contrast); warm
skin-like portrait (warm advice, no cool push); gentle colour with warm tones (vivid worded
gently); neutral gentle light (warm and cool at equal strength); very soft light (high contrast
first, no muted); almost no contrast (three tips); eight random images (finite measurements in
range, 1-5 swatches, whole percentages summing to 100, valid tips); seven-colour image (merges
to 5 or fewer); three equal colours (33/33/34); band boundaries; leads and breakdown wording;
26 colour-name cases; look copy/alpha/clamping; black-and-white grey channels; warm/cool
direction; muted/vivid spread; high contrast darkens darks and lightens lights; six looks
distinct; suggestions never mutate measurements.

### 17.7 Controls, preview and saving

- **Study tab**: "03 Palette" (`#study-palette`, accessible label "Study 03: Colour palette").
  At 600 px and below the three tabs sit in a three-column grid with the number stacked above
  the label, each at least 44 px tall; at 320 px they fit across the 286 px column.
- **Report**: no score panel. 01 Palette report holds the italic character line, the swatch bar
  (segments sized by percentage in a bordered strip), the swatch list (chip, name, percentage;
  up to five rows) and the fine print "This is a reading, not a verdict. Colour is a matter of
  taste; the suggestions only name looks worth trying." 02 Colour measurements has the four
  rows; 03 Suggestions has the three or four tips; the expandable "How the palette is measured"
  explains the sample, measurements, swatches, recipes, saved JPEG and limits. Before a
  photograph is loaded the first section shows "No photograph yet." and a short explanation.
- **Look strip**: sits below the plate caption and is hidden until a photograph has a palette
  result in Study 03. `#look-buttons` is a labelled group of seven buttons built once from
  `[ORIGINAL, ...LOOKS]`: Original, Black and white, Warm, Cool, Muted, Vivid, High contrast.
  The selected button has `aria-pressed="true"` and an ink fill with paper text; unselected
  buttons are transparent with an ink border, paper-2 hover, and an accent focus ring. Original
  is selected by default and on every new photograph; the chosen look is kept while switching
  studies.
- **Preview**: `draw()` in Study 03 shows the filtered working-copy canvas for the chosen look,
  or the untouched bitmap for Original, with no overlay. The base pixels are read once
  (`paletteBase`) and each look's filtered canvas is cached per look (`paletteLooks`) until a
  new photograph; the same `applyLook` and cached canvas feed the preview and the saved file.
  The canvas is not interactive in Study 03: no tab stop (`tabIndex = -1`), no crosshair, no
  arrow keys.
- **Save**: `#save-look` ("Save this look (JPEG)") appears only for a non-original look, below
  the look buttons, full width at 600 px and below. It disables the button and shows "Saving…"
  while `filtered.toBlob('image/jpeg', 0.92)` runs, downloads the result as
  `{name}-{slug}.jpg`, removes the temporary link and revokes the object URL after 10 s.
  `{name}` is the original filename without its extension, with `\ / : * ? " < > |` replaced by
  `-`, trimmed and cut to 80 characters, falling back to "photo". For example `coffee.jpg` with
  Warm saves `coffee-warm.jpg`. Errors show "The look could not be saved: {message}."
- **Caption, meta and status**: run meta "Measured in N ms". Caption is the file name for
  Original and "{Name} look — {file}" for a look. Status lines: initial "Choose a photograph to
  read its palette and try the looks. No model is needed."; after measuring "Palette read in N
  ms on this device. Try a look below the photograph."; on a look "Showing the {Name} look. Save
  it as a JPEG if you like it."; on Original "Showing the original photograph."; after saving
  "Saved the {Name} look as {file}."
- **Plate numbering**: the plate and empty-plate labels are set per study from `STUDY_COPY`
  (`Plate 01`, `Plate 02`, `Plate 03`) through `#plate-no` and `#plate-empty-no`.

### 17.8 Study switch and shared state

- Three adjacent tabs above the plate: "01 Rule of Thirds", "02 Symmetry", "03 Palette".
  Switching updates the empty hint, plate number, canvas label and help, mode lines, footer,
  visible report, look strip, file-input state and tab order.
- **Title area (all studies, since 2027-01-02):** the small red "Study No. …" kicker line above
  the title is gone, and the title "Read the composition" stands alone. The explanation under it
  is one general description of FRAME that never changes with the study: "Use FRAME to help you
  correct and improve your photo composition. Choose a photograph and explore the studies below —
  everything runs on this device." Study names appear only on the three tabs; `STUDY_COPY` holds
  the plate number, empty hint, canvas label and canvas help for each study, not a kicker or
  standfirst.
- Study 03 state is separate: `palette` result, `paletteMs`, `paletteLook`, `paletteBase` and
  `paletteLooks`. Loading a new photograph resets them and redraws. Each study keeps its own
  report, status, caption and run meta; hidden reports show nothing and CSS counters recount the
  visible sections.
- Palette needs no model: the photo chooser is enabled in Study 03, the model button and
  download progress are hidden, and the mode lines read "No model needed: the palette is read
  from the photograph on this device." and "Palette · no model needed". The footer shows "Study
  03 uses no model and no download: colours are read and the looks are previewed in your
  browser, and the photograph stays on this device. A saved look is a new JPEG made on this
  device; nothing is uploaded."
- Loading a photograph in Study 03 measures palette and, if the model is ready in the
  background, detection runs too; a detection that finishes while Study 03 is showing updates
  only the hidden Study 01 DOM and state and leaves the palette report, look, caption, status
  and preview untouched. Switching to Study 01 later starts or shows its analysis.

### 17.9 Limits stated on the page

The "How the palette is measured" section and footer say:

- Colours are read from a small copy (long edge 256 px); swatches and percentages are
  approximate, grouped dominant colours, not every colour in the picture.
- There is no colour score. Colour is a matter of taste and the original may suit the
  photograph best; suggestions only name looks worth trying.
- The six looks are simple fixed pixel recipes, not a full editor; a saved look is a new JPEG
  (long edge up to 1280 px, quality 0.92) made on the device, and the original file is never
  changed.
- FRAME does not recognise objects, faces or skin and does not know how the photograph was lit
  or edited. The warm-colour reading is kept gentle when warm skin-like tones fill much of the
  frame, but that is a colour test, not face detection.

### 17.10 Acceptance checks

- [x] `node tools/test-palette.mjs` 26/26, `node tools/test-composition.mjs` 30/30 and
  `node tools/test-symmetry.mjs` 21/21 pass; `node tools/check-site.mjs` passes (site 9.6 MB).
- [x] Six looks plus Original previewed on a colour photograph: black and white has zero
  channel difference, warm is warmer and cool cooler than Original, muted lowers chroma, vivid
  raises it, high contrast widens tone range; all six hashes are distinct; Original restores the
  exact original hash; cached canvases give identical pixels.
- [x] Saving downloads `coffee-warm.jpg` (valid JPEG, 72,859 bytes) and a long file name saves
  as `...-2026-12-29-warm.jpg`; button resets after saving; Save is hidden for Original.
- [x] Keyboard: Enter on a focused look button selects it (Muted), with a visible accent focus
  ring; tab order starts with the three study tabs, then the photo button, the seven look
  buttons and Save; the plate is skipped.
- [x] Switching studies with a photograph keeps the chosen look and restores each study's
  report, caption and status; Study 01 without the model hides its report; with the model
  loaded, background detection does not disturb a Study 03 preview and switching back restores
  Study 01.
- [x] Layout at 1440, 390 and 320 px: no sideways overflow or out-of-view elements; all
  buttons, look chips, summary toggles and footer links have at least a 44 px tap target at
  phone widths and on desktop; look buttons are 44 px tall at 320 px; reduced motion removes
  transitions; console only the known `favicon.ico` 404.
- [x] Calibration on the seven fixtures matches the table in 17.6; flat white gives three tips
  and one swatch; blank gives high contrast then vivid; portrait mirror gives warm then black
  and white.
- [x] Local end-to-end check passes 177/177 on `detect.html?v=15` at 1440, 390 and 320 px;
  re-run passes 180/180 on `detect.html?v=16` after the title-area change (no kicker, one general
  explanation on every study); screenshots in `raw/design/palette-2027-01-02/`.
- [x] Live page checked after publishing (2027-01-02, `detect.html?v=16`, commit `16d9ae9`,
  36/36 live checks at 985 and 390 px; live screenshots `live-v16-laptop-985.png`,
  `live-v16-thirds-985.png`, `live-v16-phone-390.png`).
- [x] Tried on the student's phone (2027-01-02): the student reported it works really well on the
  phone.
