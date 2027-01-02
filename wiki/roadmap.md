# Roadmap

Tick an item only when it works and was checked. Add new items as they come up; later ideas go under
"Later".

## Milestone 1: the publishing path works

- [x] Interview completed; decisions recorded in `wiki/project.md`
- [x] Design references and words recorded
- [x] Project moved to `C:\projects\frame` (short path, no `#`)
- [x] Node.js present; Git and GitHub CLI installed
- [x] GitHub sign-in complete (account `carlagr004-a11y`)
- [x] `wiki/` initialized and first commit made
- [x] Test page runs locally with `node tools/serve.mjs`
- [x] `node tools/check-site.mjs` passes
- [x] GitHub Pages switched on; test page opens at
  https://carlagr004-a11y.github.io/frame/ on the laptop, model runs
- [x] Test page opened on a phone: model ran on the graphics card in 1235 ms

## Milestone 2: experiments preserved, specification written

- [x] Original notebook and private photos stored outside git (or in `training/data/`)
- [x] Cleaned code-only notebook committed to `training/`
- [x] `wiki/experiments/0001-colab-model-comparison.md` complete
- [x] Model licenses and versions recorded in `wiki/models.md`
- [x] Test-photo sources and permissions recorded in `wiki/datasets.md`
- [x] Specification: detection, subject ranking, tap correction, RoT math, score, tips
- [x] Score formula validated on paper against the five test photos

## Milestone 3: first detection in the browser

- [x] YOLO26n exported to ONNX
- [x] Model under 50 MB added to `site/models/`
- [x] Prototype page and Web Worker run ONNX Runtime Web 1.31.1
- [x] Letterboxing, decoding and NMS adapted from `handbook/snippets/yolo.js`
- [x] Progress and WebGPU/WebAssembly mode shown
- [x] Boxes work on one photo on laptop and phone: llama photograph, 1 box, 617 ms, processor

## Milestone 4: main subject and Rule of Thirds

- [x] Heuristic ported to JavaScript (`site/composition.js`)
- [x] Tap-to-correct for candidate selection and no-detection photos (buttons, canvas tap, keyboard point)
- [x] Subject box/marker, grid, intersections, nearest point and line drawn
- [x] Normalized distance and score breakdown computed
- [x] Formula reproduces the notebook table for all five test photos (checked with the recorded
  measurements; the photos stay private)
- [x] Model confidence kept separate from composition quality

## Milestone 5: report and design

- [x] Two or three design directions shown as phone and laptop screenshots
- [x] Chosen direction built with CSS custom properties (A — Spread, 2026-12-29)
- [x] Result panel: annotated photo, score, breakdown, 3-4 tips, limits, credits
- [ ] Public example gallery with own or openly licensed photos (blocked: handbook coffee photo
  source/licence not documented; no sample photo is embedded in the page meanwhile)
- [x] 320 px, keyboard, contrast and reduced-motion checks

## Study 02: Symmetry on the same page (added 2026-12-29)

- [x] Student chose mirror symmetry of the whole photograph around the vertical centre, switchable
  on the same page as Study 01
- [x] Pure symmetry module `site/symmetry.js` and checks in `tools/test-symmetry.mjs` (14 at first, 17 with individual tips)
- [x] Score 70 mirror shapes + 30 tone balance, bands, breakdown, measurement, 3-4 tips
- [x] Study switch on `detect.html`: shared photograph, per-study copy/status/report, Symmetry
  works without a model
- [x] Mirror axis overlay with dark casing, "mirror axis" tag and show/hide toggle
- [x] Local browser checks: no-model measurement, switching both ways, model load, background
  detection isolation, keyboard, axis toggle, 1440/390/320 layout, portrait, blank and mirrored
  photos
- [x] Wiki decision note 0003, specification (section 16) and design updated
- [x] Live page checked after publishing (2026-12-30)
- [x] Tried on the student's phone (2026-12-30): switch easy, score and wording clear, instant;
  student asked for individual, photo-specific tips alongside the theoretical ones
- [x] Individual tips alongside the general ones, for Study 01 and Study 02 (student request
  2026-12-30): measured directions, sizes, edges, tone balance, weakest third and shifted axis;
  26 composition checks and 17 symmetry checks pass; checked locally on `detect.html?v=13`
- [x] Live page with individual tips checked after publishing (2026-12-30, `detect.html?v=13`)
- [x] Student tried the individual tips on their phone (2026-12-30): specific and useful, but the
  wording felt too technical; asked for plain-language suggestions, with individual ones opening
  warmly ("it's a very strong start, but you could still ...")
- [x] Plain-language tips, same day: individual suggestions rewritten without numbers or
  measurement words, warm band opener for the first and "You could also ..." for the second,
  theoretical band lines/general principles/reminders kept; 30 composition checks and 21 symmetry
  checks pass; checked locally on `detect.html?v=14`
- [x] Live page with plain-language tips checked after publishing (2026-12-30, `detect.html?v=14`)
- [x] Student tried the plain-language tips on their phone (2027-01-02): the page works really
  well on the phone

## Study 03: Colour palette and six looks (added 2027-01-02)

- [x] Student chose: read the palette and try looks; six simple looks (Black and white, Warm,
  Cool, Muted, Vivid, High contrast); suggestions to try with a reason and "Worth trying.", no
  colour score
- [x] Pure palette module `site/palette.js`: 256 px sample, warmth, colour strength, contrast,
  colour range, up to five named swatches, bands, character line, breakdown, plain-language tips;
  six look recipes and `applyLook`
- [x] Checks `tools/test-palette.mjs` (26 checks); 30 composition and 21 symmetry checks still pass
- [x] Third study tab "03 Palette" on `detect.html`, no model, shared photograph and study
  switching; palette report with swatch bar/list, four measurement rows, tips and expandable
  method/limits
- [x] Look strip below the plate caption (Original plus six looks), cached preview canvases, Save
  this look (JPEG) for non-original looks with a clean download name, hidden for Original
- [x] Local browser checks on `detect.html?v=15` (177/177): preview pixels for every look and
  Original, caching, keyboard, saved JPEGs and long name, study switching, background detection
  isolation, 1440/390/320 layout, blank/flat/portrait photos, reduced motion; re-run on
  `detect.html?v=16` after the title-area change (180/180, including no study line above the
  title and one general explanation on every study); screenshots in `raw/design/palette-2027-01-02/`
- [x] Shared accessibility tweaks: 44 px summary toggles at every width, 44 px footer link tap
  area, ink-bordered unselected look chips, stacked three-column study tabs at 600 px and below
- [x] Wiki decision note 0006, specification (section 17), design, project, log and index updated
- [x] Live page checked after publishing (2027-01-02, `detect.html?v=16`, commit `16d9ae9`;
  36/36 live checks at 985 and 390 px)
- [x] Tried on the student's phone (2027-01-02): works really well on the phone

## Milestone 6: test, document, publish

- [ ] Tested on Chrome/Edge and phone, WebGPU and WebAssembly
- [ ] Five private experiment photos tried in the browser; note how YOLO26n boxes differ from the
  Colab boxes
- [ ] At least ten photographs tried; failures recorded in `wiki/lessons.md`
- [x] `node tools/check-site.mjs` passes; console clean
- [ ] README, AGPL-3.0 LICENSE, model/dataset credits, limits
- [x] Live site opened on phone; Actions run checked

## Later

- Architecture detection (OWLv2 in the browser, or a custom YOLO26n trained on architecture data).
- Secondary subjects and relationships between them.
- More composition checks: horizon level, visual balance, leading lines, headroom.
- Symmetry on other axes or at off-centre positions (horizontal, diagonal, radial), and a live
  camera symmetry preview reusing `site/symmetry.js`.
- Camera capture; save/share the annotated result.
- More languages; a larger user test with photography students.
