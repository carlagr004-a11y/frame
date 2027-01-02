# Project

Status: 2027-01-02. Milestones 1-5 complete: detection, main-subject correction, Rule of Thirds overlay, score, tips and the Spread design run at `detect.html`; Study 02 (Symmetry, no model needed) and Study 03 (Colour palette and six looks, no model needed) are on the same page and live and checked. The title area now has no study line above "Read the composition" and one general FRAME explanation for all studies. The public example gallery is still open pending licensed photos. Milestone 6, testing and documentation, is in progress.

Repository: https://github.com/carlagr004-a11y/frame (public, AGPL-3.0 planned)
Live site: https://carlagr004-a11y.github.io/frame/ (GitHub Pages, published from `main` via GitHub Actions)

## Idea

FRAME is a browser-based AI photography composition analyzer with three studies on one page. In
Study 01, a visitor uploads a photograph and receives a visual composition report: the main subject
outlined, a rule-of-thirds grid with measurements, a score with a breakdown, and short suggestions
for improvement. Study 02 compares the left and right halves of the whole photograph around the
vertical centre line and scores mirror symmetry, with no model needed. Study 03 reads the
photograph's colour palette, shows its main colours as swatches, suggests looks worth trying with
no colour score, and previews six looks (Black and white, Warm, Cool, Muted, Vivid, High contrast)
with an optional JPEG save; it also needs no model. All analysis runs in the visitor's browser;
photographs never leave the device.

## What a visitor does

1. Chooses an example photograph or uploads one from their device.
2. Sees the photograph analysed in the browser.
3. Reads the annotated result: main subject, thirds grid, nearest intersection, score and tips.
4. Can correct the main subject by tapping another detected candidate, or by tapping the subject when
   the detector finds nothing.
5. Can switch to Study 02 — Symmetry, which draws the mirror axis and reports how closely the two
   halves mirror each other, with a breakdown, measurements and tips. It works before the model is
   loaded.
6. Can switch to Study 03 — Palette, which reads the colours, shows the main colours as swatches,
   four colour measurements and plain-language suggestions of looks worth trying, and previews
   Original plus six looks under the photograph. A non-original look can be saved as a new JPEG on
   the device. It also works without the model.

## Input and output

Input: one photograph (JPEG, PNG or WebP), from a file picker/drag-and-drop or a built-in example.
No camera capture in the first version.

Output: the photograph with overlays (subject outline, thirds grid, intersections), a composition
score out of 100, a breakdown of the measurements behind it, and 3-4 short suggestions. The report
states that the score is a heuristic, not a verdict. Study 02 adds a symmetry score out of 100 with
its breakdown and 3-4 suggestions; Study 03 adds a character line, up to five colour swatches, four
colour measurements, 3-4 suggestions to try and an optional saved JPEG of a previewed look, with no
colour score.

## Audience and devices

Photography learners, from beginners to hobbyists. They open FRAME on a phone after shooting and on a
laptop at home. The core experience must work at 320 px wide and on desktop, with keyboard access.

## Models and data, first thoughts

- Browser detector: YOLO26n exported to ONNX, run with ONNX Runtime Web in a Web Worker. Chosen for
  size (5.5 MB `.pt`; about 10 MB ONNX) and speed on phones. License AGPL-3.0; the site code is
  published under AGPL-3.0.
- Study 02 (Symmetry) needs no model: `site/symmetry.js` compares a 256 px sample of the
  photograph's pixels in the page in a few milliseconds.
- Study 03 (Palette) needs no model either: `site/palette.js` reads warmth, colour strength,
  contrast, colour range and up to five swatches from a 256 px sample, and applies six simple look
  recipes to the working copy for preview and JPEG saving (`detect.html?v=16`).
- Main subject: a JavaScript port of the student's heuristic (confidence, size, position, semantics),
  plus tap-to-correct. YOLO26n knows 80 everyday classes; it cannot detect buildings, arches or
  balconies. Those are a later milestone.
- Tested in Colab: YOLO26m (Ultralytics 8.4.215), Florence-2-base (transformers 4.49.0), Grounding
  DINO tiny (transformers 4.53.3). See `wiki/experiments/0001-colab-model-comparison.md`.
- Test data: five photographs used in Colab, some sourced from the internet. They stay private in
  `training/data/`; public examples will be the student's own or openly licensed, with credit.
- No custom training in the first version. Architecture detection later may use OWLv2 or a custom
  YOLO26n trained on an architecture dataset.

## Training computer

Acer Aspire A517-53G, Intel Core i7-1260P, 16 GB RAM, NVIDIA GeForce RTX 2050 with 4 GB graphics
memory, Windows 11 Home. Fine for browser testing and small exports; heavier training and model
experiments run in Google Colab.

## Look and feel

Precise, editorial, minimal, artistic, sophisticated. Not corporate, playful or futuristic.
References: Aperture Magazine (editorial photography layouts, strong typography, whitespace), Are.na
(minimal interface, neutral colours, modular grid), Kinfolk (restrained palette, generous spacing,
elegant typography). The photograph is the main visual event; the interface stays quiet.

## Deadline and must-haves

Due in 2-3 weeks. The submitted version contains the core report: upload and examples, main
subject detection with tap correction, rule-of-thirds overlay and measurements, score with breakdown,
short tips, phone and laptop support, credits and limits. Study 02 (mirror symmetry of the whole
photograph) and Study 03 (colour palette and six preview looks) were added beyond the first scope
on the same page. Architecture detection, secondary subjects, camera capture and further
composition rules are later milestones.
