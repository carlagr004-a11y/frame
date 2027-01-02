# Log

Newest entries at the bottom. Each entry: `## [YYYY-MM-DD] <kind> | <title>`, kind one of setup,
research, data, train, build, test, publish, fix, decision.

## [2026-12-03] setup | Interview, project initialized, folder moved, tools installed

- Read `AGENTS.md`, `handbook/workflow.md`, `design.md`, `choosing-models.md`,
  `current-models.md`, `browser-ai.md`, `code.md`, `website.md`, `setup.md`, `github-pages.md`,
  `pipelines.md` and `ethics-and-licenses.md`.
- Interviewed the student. Decisions: visual report with score and tips; upload plus examples;
  photography learners on phone and laptop; 2-3 week deadline; core report only; YOLO26n with
  tap-to-correct; AGPL accepted; design from Aperture, Are.na and Kinfolk.
- Moved the project from `C:\Users\Admin#\Desktop\Frame\ai-project-handbook-main` to
  `C:\projects\frame` and moved the session there.
- Installed Git 2.56.1 and GitHub CLI 2.106.0. Node.js 26.14.0 was already present. `uv` is not yet
  installed; it is not needed for Milestone 1.
- Inspected the attached Colab notebook (41 cells, 24 MB with embedded images). Found two bugs: an
  incorrect distance formula in the visualisation and a filename substring match that sent the bird
  photo to the architecture prompt. The original notebook stays private.
- Recorded the project, design, models, datasets, experiment, decision and roadmap in `wiki/`. No
  website code has been changed yet.
- Next: finish GitHub sign-in, run the test page locally, make the first commit, publish to GitHub
  Pages and test on a phone.

## [2026-12-03] publish | Test page live on GitHub Pages

- Signed in to GitHub CLI as `carlagr004-a11y` (device flow, keyring storage; no token in the
  repository). Git author name is the GitHub username, email the private
  `364443436+carlagr004-a11y@users.noreply.github.com`.
- Made the first commit `4cb9cd8` (95 files, 0.7 MB) and created the public repository
  https://github.com/carlagr004-a11y/frame. Nothing private was committed: the Colab notebook and the
  test photographs stay outside the repository.
- Set Pages to publish from GitHub Actions (`build_type: workflow`) before the first push. The
  `Publish site` workflow ran in 20 seconds and succeeded.
- Checked the live address https://carlagr004-a11y.github.io/frame/ in the browser: page loads, no
  console errors. The test model downloaded 23.7 MB and reported similarity 0.65, computed on the
  graphics card in 5.2 seconds. Only console noise was Chrome's warning that `powerPreference` is
  ignored on Windows, which is harmless.
- What is left in Milestone 1: open the live address on the student's phone.

## [2026-12-03] test | Milestone 1 complete: phone runs the test model on WebGPU

- The student opened https://carlagr004-a11y.github.io/frame/ on their phone: "Similarity 0.65,
  computed on the graphics card in 1235 ms."
- This confirms three things at once: GitHub Pages serves the site on a phone, the 23.7 MB model
  download works over a mobile connection, and WebGPU is available on that phone. FRAME can rely on
  WebGPU with a WebAssembly fallback rather than assuming phones are slow.
- Milestone 1 is complete. Next: Milestone 2, preserving the experiments and writing the
  specification.

## [2026-12-04] build | Milestone 2: cleaned notebook and specification

- Copied the original 24 MB notebook to `training/data/2026-11-19-colab-experiments-original.ipynb`.
  That folder is ignored by Git, so the private photographs inside the notebook cannot be published.
- Wrote `training/experiments-2026-11-19.py` (percent-format, valid Python) and generated
  `training/experiments-2026-11-19.ipynb` from it: 20 cells, no outputs, no embedded images. It keeps
  YOLO26m, Grounding DINO tiny, the ranking rule, the Rule of Thirds measurement and the overlay.
- Fixed both bugs in the cleaned version: the distance is computed once and reused (no wrong formula
  in the title), and photographs are matched to prompts by exact filename with a clear error when one
  is missing.
- Checked every code cell compiles with Python 3.13. The notebook has not been re-run in Colab yet;
  the original results are preserved in `wiki/experiments/0001-colab-model-comparison.md`.
- Wrote `wiki/specification.md`: detection settings, candidate ranking, tap correction, geometry,
  the three-part score, tip rules, layout, states, performance targets, validation table and limits.
- Recorded the score decision in `wiki/decisions/0002-composition-score.md`.
- Validated the score on paper for the five photographs: cow 81, modern building 62, kingfisher 97,
  person 78, ancient building 62. The two buildings are marked "not judged" for size and breathing
  room because their boxes cover the frame.
- Milestone 2 is complete. Next: Milestone 3, export YOLO26n to ONNX and run it in the browser.

## [2026-12-04] build | YOLO26n exported and detecting in the browser

- Installed `uv` with pip (0.13.12) and created `training/.venv` with Python 3.13. Installed
  Ultralytics 8.4.220, torch 2.15.0+cpu, onnx 1.23.2 and onnxruntime.
- Wrote `training/export-yolo26n.py`; exported `yolo26n.pt` with `format="onnx", nms=False,
  imgsz=640`. Output shape `[1, 300, 6]`, file 9.9 MB, copied to `site/models/yolo26n.onnx` with
  `classes.json` (80 names). The export folder and the `.venv` are ignored by Git.
- ONNX Runtime warned that `onnxslim` was missing and skipped graph simplification. The model is
  valid and only slightly larger than a simplified export would be; not worth another dependency.
- Wrote `training/verify-export.py` and compared PyTorch with ONNX on `handbook/examples/assets/coffee.jpg`:
  both found dining table, cup and spoon with the same classes and near-identical boxes.
- Built a prototype at `site/detect.html`: a Web Worker (`site/detect-worker.js`) loads the model
  through the Cache API with MB progress, prefers WebGPU, falls back to WebAssembly, and posts boxes
  back; the page draws them on a canvas over a working copy capped at 1600 px. Copied
  `handbook/snippets/yolo.js` and `download-cache.js` into `site/` as the handbook instructs.
- Local test: model downloaded 9.9 MB, ran on the graphics card. First inference 3.3 s (shader
  compilation); warm inference 99 ms on the same image. A real bird photograph uploaded during the
  test (1500 x 1281) gave one box, "bird 89%", in 594 ms. No console errors after setting
  `logSeverityLevel: 4`; ONNX Runtime's node-assignment warnings are otherwise logged as errors.
- Known noise: ONNX Runtime prints `[W:onnxruntime]` messages about nodes assigned to the processor.
  They are warnings, not failures, and the session option hides them.
- Next: open `detect.html` on the phone, then Milestone 4 (subject choice, correction, thirds grid).

## [2026-12-04] fix | Phone drew 300 objects; NaN scores and processor fallback

- The student tested `detect.html` on their phone with a llama photograph and saw 300 boxes around
  things that do not exist. The number 300 is the model's row count: every empty row was accepted.
- Cause: on that phone's graphics card the model returned `NaN` scores. `if (score < 0.25) continue`
  cannot reject `NaN`, because every comparison with `NaN` is false.
- Fixed `site/yolo.js`: a row is accepted only if the score is a finite number between 0 and 1 and
  all four coordinates are finite. Checked in Node: all-NaN output gives 0 detections, a valid row
  gives 1, a score of 1.5 is rejected.
- Added a safety net in `site/detect-worker.js`: the worker inspects the whole output; if no finite
  scores exist, or the graphics card returns 250+ objects (implausible at 0.25 confidence), it rebuilds
  the session on the processor and runs the photograph again. The page reports the switch and updates
  the mode line. The model bytes stay in the worker, so no second download.
- Added `?v=2` to the page's script, worker and decoder addresses so a cached old version cannot be
  mistaken for the fix.
- Local check after the change: coffee photograph, 3 objects, no console errors.
- Waiting for the student to retry the llama photograph on the phone and report the mode line.

## [2026-12-04] test | Phone retest passed with the llama photograph

- The student retried the same llama photograph on the phone: 1 object, the llama, in 617 ms. The
  mode line said "YOLO26n, 9.9 MB, running on the processor", so the automatic fallback worked and
  the invalid graphics-card numbers were replaced rather than shown.
- The 300 false objects are gone. The detector now agrees with the photograph on the device that
  first exposed the bug.
- Known property of this phone: its graphics card cannot run YOLO26n reliably, so every analysis
  after the first switch uses the processor. 617 ms is within the 5 s target in the specification.
- Milestone 3 is complete. Next: Milestone 4, the main subject, tap correction and Rule of Thirds
  report.

## [2026-12-29] build | Milestone 4: main subject, correction, Rule of Thirds and score

- Wrote `site/composition.js` with the pure rules: box measurements, candidate ranking, nearest
  thirds intersection, normalised distance, the 60 + 25 + 15 score, point mode, measurement text and
  rule-based tips. Ranking uses detector confidence; the composition score never does.
- Wrote `tools/test-composition.mjs` (19 checks). The recorded measurements from the five Colab
  photographs reproduce the notebook table exactly: cow 81, modern building 62 (size and breathing
  not judged), kingfisher 97, person 78, ancient building 62. The tests also cover ranking, point
  mode, tips, and the frame-filling half credit. The five photographs themselves remain private and
  were not run through the browser.
- Rebuilt `site/detect.html` and `site/detect.js`: candidate buttons 1-3 (and up to 10 with Show
  all), canvas hit-testing, point mode with no total, grid toggle, measurement line, breakdown with
  reasons, tips, and a "How this is measured" panel.
- Point mode works by tapping the photograph or with the keyboard: focus the photograph, move the
  point with the arrow keys (Shift for larger steps), Home for the centre. In point mode every tap
  moves the point, so a frame-filling box cannot trap the visitor; the candidate buttons return to a
  box.
- Overlay lines, badges and labels are sized in screen pixels, so they stay readable when a 1280 px
  photograph is shown 262 px wide on a phone. The working copy is capped at 1280 px as specified.
- Local browser checks: coffee photograph found cup, dining table and spoon; cup scored 88, table 62
  with size and breathing marked "not judged"; a real bird photograph scored 87; a plain gradient
  produced the no-detection state, and a point on the top-left intersection scored 60.0 / 60 with no
  total. Console clean; `node tools/check-site.mjs` passes.
- Checked a simulated 320 px page: no horizontal overflow after letting the file control wrap, and
  the overlay stays legible at 262 px. Added a 20 MB file limit with a clear message while keeping
  the previous report.
- Fixed during testing: a photograph chosen before the model finished loading is now analysed when
  the model becomes ready; the file control no longer overflows at 320 px; `?v=7` on the page script
  avoids stale cached code.
- Milestone 4 is complete. Next: Milestone 5, design directions with the student's references.
- Published as commit `06c5c44`; the `Publish site` workflow succeeded. Checked the live page
  https://carlagr004-a11y.github.io/frame/detect.html?v=7 with `coffee.jpg`: three candidates, cup
  chosen, score 88, four tips, report visible, no console errors.

## [2026-12-29] design | Three design directions from Aperture, Are.na and Kinfolk

- Recorded the student's design answers in `wiki/design.md`: three directions from the references;
  serif titles with clean sans data; warm paper, ink and one accent.
- Captured reference screenshots at laptop (1440 px) and phone (390 px) width in
  `raw/design/references-2026-12-29/`, with notes in `raw/design/2026-12-29-reference-notes.md`.
  Aperture's pop-up was avoided by taking the laptop shot from the browser before it appeared; Are.na
  is shown through its Explore grid because its landing page is a dark intro.
- Built three static direction pages in `site/directions/` using the real coffee report content
  (cup chosen, score 88, breakdown 47.7 + 25 + 15, four tips, limits, credits) and the real cup box /
  grid measurements in each palette:
  - A "Spread" (Aperture): Bodoni Moda + Archivo, warm newsprint, vermilion, asymmetric spread.
  - B "Index" (Are.na): Newsreader + IBM Plex Sans/Mono, warm cream, forest green, modular grid.
  - C "Quiet page" (Kinfolk): Cormorant Garamond + Work Sans, soft cream, ochre, airy centred page.
- Fixed during screenshots: B's toolbar status cell now fills the bar (auto margin exposed a black
  gap); C's "How this is measured" moved after suggestions so phone order stays reading order.
- Checked fonts load, all text colour pairs pass 4.5:1, and all three have no horizontal overflow at
  320 px. Saved laptop and phone screenshots in `raw/design/directions-2026-12-29/` (phone sheets
  show three 844 px screens side by side). Awaiting the student's choice before building the page.

## [2026-12-29] build | Spread design built into the composition report

- The student chose **A — Spread**. Rewrote `site/detect.html` with the full Spread design (Bodoni
  Moda + Archivo, warm newsprint tokens, vermilion accent, photo plate left and non-sticky sidebar
  right, single column at 960 px and below) while keeping every control and message the script uses.
  Script cache-buster bumped to `detect.js?v=9` after the last wording change.
- Added styling tokens for the canvas overlay (`--ov-*`) and made `site/detect.js` read them with
  `getComputedStyle`, so grid, boxes, measurement line, badges and labels follow the design. Also
  added the `#file-name`, `#top-mode`, `#plate-caption` and `#run-meta` updates, "Move the point"
  when there are no boxes and a point already exists, and a `resize` redraw so line and badge sizes
  stay right when a phone is rotated. Removed leftover unused constants.
- Removed the temporary `site/directions/` mockups and copied `coffee-photo.jpg` before publishing,
  and rewrote the local unpushed design commit so they are not in the public history. Direction
  screenshots stay in `raw/design/directions-2026-12-29/`.
- Recorded the final tokens, layout, screenshots and checks in `wiki/design.md`; final screenshots
  are in `raw/design/final-2026-12-29/`.
- Checked with `node --check site/detect.js`, `node tools/test-composition.mjs` (19/19) and
  `node tools/check-site.mjs` (no errors). In-app browser (graphics card) and headless Chrome
  (processor): coffee photo scored 88 with 47.7/60 + 25/25 + 15/15 and four tips (table 62 with
  "not judged" rows, spoon 87); point mode by tap and keyboard; blank photo gave the no-detection
  state (sections 01–03, two tips, no score) and tapping it placed a point at 59.2/60; "Move the
  point" left the page focused on the photograph with the accent outline when activated from the
  keyboard. No console errors.
- Layout checks at 1440, 390 and 320 px (with a 65-character file name): no horizontal overflow and
  no out-of-view elements; controls stack at phone widths; summary padding raised the "How this is
  measured" target to 44 px on phones (34 px on desktop); candidate rows and buttons are 44 px;
  keyboard focus rings checked on the file label, canvas stage, candidates, links, checkbox,
  summary and License link. `prefers-reduced-motion` rule in place.
- Milestone 5 is complete except the public example gallery, which waits for a photo with a
  documented licence. Next: publish and check the live page, then ask the student to try it on
  their phone.

## [2026-12-29] publish | Spread design live and checked

- Published commit `033d872` to `main`; the `Publish site` workflow succeeded (run 52547618986,
  deploy job 19 s). Verified the live page https://carlagr004-a11y.github.io/frame/detect.html?v=9
  in the in-app browser at an 834 px window: Bodoni Moda and Archivo loaded, warm paper and accent
  tokens applied, empty state shown before loading.
- Loaded the model on the live page (9.9 MB, graphics card) and uploaded `coffee.jpg`: status "3
  objects found in 2454 ms on the graphics card. Candidate 1 is cup."; candidates 1 cup (pressed),
  2 dining table, 3 spoon; score 88 / 100; breakdown 47.7/60 + 25.0/25 + 15.0/15; measurements
  and four tips; caption "cup — coffee.jpg"; run meta "3 objects · 2454 ms"; section numbers 01–05;
  no console errors. At 834 px the page is in its single-column layout, with no sideways scroll.
- Checked the live files directly: `detect.js?v=9` contains the "Move the point" label and the
  `--ov-*` overlay tokens, and `directions/a-spread.html` and `directions/coffee-photo.jpg` return
  404 as intended.
- Not yet checked: the live page on the student's real phone (layout, mode line, ms and score).
  The two-column laptop layout was checked locally at 1440 px before publishing.

## [2026-12-29] test | Live Spread page checked on the student's phone

- The student opened the live page on their phone. The detector ran on the **processor** (the
  fallback already recorded for this phone) and found the object in **517 ms**.
- Feedback: they like the layout, the text size is comfortable, and they want the text font changed
  from Archivo to Arial. The live phone check for the Spread page is now complete.
- Roadmap: Milestone 6 live-phone and check-site items ticked.

## [2026-12-29] design | Reading and interface text changed to Arial

- Changed `--sans` in `site/detect.html` to `Arial, "Arimo", "Helvetica Neue", Helvetica, sans-serif`
  and removed Archivo from the Google Fonts request. Added Arimo (OFL, metrically compatible with
  Arial) as the fallback for phones without Arial, such as Android; on Windows Arial is used and
  Arimo stays unloaded. Bodoni Moda remains for the title, score and italic report band. Canvas
  labels follow `--sans` through `readStyle()`, so the overlay uses the same font too.
- Bumped the script cache-buster to `detect.js?v=10`; regenerated the final screenshots in
  `raw/design/final-2026-12-29/` with Arial.
- Checked: Google Fonts request returns 200 with Arimo and Bodoni Moda; computed font is Arial on
  body, buttons, candidates and tips, Bodoni Moda on the title and score; `document.fonts.load`
  loads Arimo on demand; local coffee report still gives 88 with 47.7/60 + 25/25 + 15/15 and four
  tips, no console errors; layout checks at 1440, 390 and 320 px have no overflow or out-of-view
  elements; `test-composition.mjs` 19/19; `check-site.mjs` passes.
- Updated `wiki/design.md`, `wiki/project.md` and `wiki/roadmap.md`.

## [2026-12-29] design | Main title changed to Arial bold

- At the student's request, `h1` ("Read the composition") switched from Bodoni Moda to `--sans`
  (Arial, with Arimo fallback) at weight 700, with line-height 0.95 and letter-spacing -0.02em
  adjusted for Arial. The score, italic report band, tip numerals, empty-state line and FRAME mark
  stay in Bodoni Moda; the canvas overlay is unchanged.
- Cache-buster bumped to `detect.js?v=11`; final screenshots in `raw/design/final-2026-12-29/`
  regenerated.
- Checked: computed `h1` font is Arial at weight 700 and score font is Bodoni Moda; title wraps to
  two lines at 1440 (197 px tall), 390 (100 px) and 320 (82 px) with no horizontal overflow or
  out-of-view elements; local coffee report still 88 with four tips and no console errors (headless
  log shows only the known favicon 404); `test-composition.mjs` 19/19; `check-site.mjs` passes.
  Updated `wiki/design.md`.

## [2026-12-29] publish | Arial text and title live and checked

- Published commit `8f65201` (Arial reading and interface text) and `19abaf0` (Arial bold main
  title). `Publish site` runs 52557746595 and 52558155488 both succeeded (deploy jobs 17 s and 21 s).
- Verified the live page https://carlagr004-a11y.github.io/frame/detect.html?v=11 in the in-app
  browser at 834 px: computed `h1` font is Arial at weight 700, body, controls and candidate rows
  use Arial, and the score stays Bodoni Moda; script address is `detect.js?v=11`. Model loaded on
  the graphics card (9.9 MB); `coffee.jpg` gave three objects (cup chosen, dining table, spoon),
  score 88, breakdown 47.7/60 + 25.0/25 + 15.0/15, four tips, run meta "3 objects · 2304 ms", no
  sideways scroll and no console errors.
- The Arimo fallback was verified locally with `document.fonts.load`; the student still needs to
  reload the page on their phone to confirm the new Arial title and body text there.

## [2026-12-29] decision | Study 02: mirror symmetry of the whole photograph

- The student chose Study 02: mirror symmetry of the whole photograph around the vertical centre
  line, switchable on the same page as Study 01, with no extra model. Recorded in
  `wiki/decisions/0003-symmetry-study.md` (options: separate page, same-page switch, main-subject
  symmetry only, extra model).
- Score: Mirror shapes 70 (Pearson correlation of the left luminance and the horizontally flipped
  right luminance, mapped -1..1 to 0..1, negatives count 0; flat halves handled separately) plus
  Tone balance 30 (mean RGB difference between halves, zero points at 0.5); bands 85/70/50 shared
  with the first tip; tips always end with "Symmetry is one compositional choice, not a rule."
- Blank/flat photographs score 100 because their halves are identical; a low-detail tip
  (`detail < 0.03`) and the "How symmetry is measured" note state this, along with the limit that
  only the vertical centre axis is measured.

## [2026-12-29] build | Study 02 Symmetry built and checked locally

- Added `site/symmetry.js` (pure `analyseSymmetry`, `symmetryBand`, `buildSymmetryTips`,
  `symmetryBreakdown`, `symmetryMeasurement`) and `tools/test-symmetry.mjs` (14 checks: exact
  mirror 100; odd-width middle column ignored; brighter copy 70 with 70/0; opposite gradients 30;
  equal flat halves 100 with low-detail tip; flat halves of opposite tone 0; one flat half 30;
  random images finite in 0..100; flip invariance; invalid input null; band thresholds 85/70/50;
  breakdown and measurement strings; tips 3-4 ending with the reminder and never scolding; tips
  change at the same band thresholds as the label).
- `site/detect.html` and `site/detect.js`: two-button study switch above the plate; Symmetry
  hides the model button and progress, enables the photo chooser, uses its own kicker, standfirst,
  empty hint, mode lines, footer and canvas help/label, and draws the dashed vermilion mirror axis
  with dark casing and "mirror axis" tag (toggle `#axis-toggle`, on by default). Measurements use a
  256 px long-edge sample (`SYMMETRY_SAMPLE`). In Symmetry the canvas is non-interactive
  (`tabIndex = -1`, no crosshair `.ready` class).
- Switching keeps the photograph and each study's report, status, caption and run meta. Study 01
  without a model keeps the photo ("Photograph ready. Load the model to analyse it."); with the
  model ready, switching to Study 01 analyses an unanalysed photo at once. New photos bump `jobId`
  in `resetAnalysis` to drop in-flight detections, and a detection finishing while Symmetry is
  active updates only the hidden Study 01 DOM (verified twice with MutationObserver and click
  logging: caption, run meta, status, score, axis and cursor stayed unchanged; switching to
  Study 01 then showed the waiting result, 2 objects, cup chosen, score 87).
- Checked on the local server (`detect.html?v=12`), in-app Chromium with graphics card: `coffee.jpg`
  in Symmetry without a model gave 58, "Loose symmetry: the halves echo each other in part.",
  Mirror shapes 31.2 / 70 (0.45), Tone balance 26.3 / 30 (6.2%), three tips, "Measured in 1-7 ms",
  axis drawn and toggle redraws it. Synthetic mirrored coffee 100 (3 tips), flat white 100 with
  low-detail tip, 400 x 600 portrait mirror 100 (356 x 535 CSS px inside the column at 390 px).
  Study 01 coffee unchanged: 88, 3 objects (cup chosen, dining table, spoon), 47.7/60 + 25.0/25 +
  15.0/15, four tips, 2588 ms graphics card. Loading the model with the portrait on the plate
  auto-analysed it (1 "sports ball", 2781 ms). Keyboard: Enter on the switch, Tab order in
  Symmetry skips the canvas (studies, photo button, axis checkbox, summary), Space toggles the
  axis, Enter opens the measurement note; in Study 01 Tab reaches the canvas and ArrowRight starts
  point mode (43.0/60, 3 tips). No console errors.
- Headless Chrome (processor) and the layout script updated to `v=12`, regenerating all Study 01
  screenshots in `raw/design/final-2026-12-29/` and adding ten Symmetry ones (empty laptop/390/320,
  coffee laptop top/full, mirrored laptop, coffee phone 390, long name 320, portrait 390, blank
  390). No horizontal overflow or out-of-view elements at 1440, 390, 320; study switch 286 x 46 px
  with 44 px buttons at 320; canvas 781 x 521, 356 x 238, 286 x 191 px; reduced motion removes
  transitions; headless coffee 88 (Study 01) and 58 (Symmetry); blank photo in Study 01 still
  gives the no-detection state; console log only the known favicon 404.
- `node tools/test-symmetry.mjs` 14/14, `node tools/test-composition.mjs` 19/19,
  `node tools/check-site.mjs` passes (site 9.5 MB). Updated `wiki/specification.md` (new section
  16), `wiki/design.md`, `wiki/roadmap.md`, `wiki/project.md`, `wiki/index.md` and added
  `wiki/decisions/0003-symmetry-study.md`. Coffee calibration: 256 px sample gives 0.45 (58 total);
  native 600 x 400 pixels give 0.437 (30.6/70, 57 total); resampling moves the second decimal.

## [2026-12-30] publish | Study 02 Symmetry live and checked

- Published commit `11fc731` to `main`; the `Publish site` workflow succeeded (run 52741135697,
  deploy job 13 s).
- Verified the live page https://carlagr004-a11y.github.io/frame/detect.html?v=12 in the in-app
  browser at an 849 px window: script address `detect.js?v=12`, study switch present ("01 Rule of
  Thirds" pressed, "02 Symmetry"), Arial bold title and Arial body, no console errors or sideways
  scroll.
- Study 02 without loading the model: switched to Symmetry (kicker "Study No. 02 — Symmetry", model
  button hidden, photo chooser enabled, top mode "Symmetry · no model needed") and uploaded
  `coffee.jpg`: score 58, "Loose symmetry: the halves echo each other in part.", breakdown
  31.2/70 (match 0.45) + 26.3/30 (6.2%), three tips, "Measured in 10 ms", axis and "mirror axis"
  tag drawn, sections 01-04.
- Study 01 on the live page: switching with the coffee photo and no model showed "Photograph ready.
  Load the model to analyse it."; once the model finished loading on the graphics card, coffee was
  analysed automatically: 3 objects (cup chosen, dining table, spoon), score 88, breakdown
  47.7/60 + 25.0/25 + 15.0/15, four tips, 3484 ms.
- A second live photo uploaded in the shared browser during the check
  (`photography-composition-rules-6.webp`, a bird) also worked end to end: Symmetry 42, "The two
  halves differ; this reads as an asymmetric composition.", 17.0/70 (0.24) + 25.0/30 (8.3%), four
  tips, 31 ms. Axis toggle off left 0 accent and tag pixels; on drew them again. Switching restored
  Study 01 (1 bird, 87, 114 ms, crosshair and tab stop back), and back to Symmetry (42, default
  cursor, no tab stop), no console errors.
- Roadmap: Study 02 live-check item ticked. Not yet checked: the live page on the student's phone.

## [2026-12-30] test | Study 02 checked on the student's phone

- The student tried the live page on their phone: the study switch was easy to find and tap, the
  score and wording worked well, and the measurement was quite instant. They liked the suggestions
  and that they are theoretical, but felt they repeat themselves from photo to photo. They asked
  for individual, photograph-specific suggestions alongside the theoretical ones, for both Study 01
  (Rule of Thirds) and Study 02 (Symmetry).
- Plan agreed: keep the general/theoretical advice and add tips measured from the actual
  photograph (directions and distances to a thirds crossing, edge margins and subject size for
  Study 01; brightness difference with the brighter side, which third of the frame mirrors least,
  and whether a slightly shifted mirror axis fits better for Study 02). Three or four tips per
  report, always ending with the reminder that these are guides, not rules.
- Phone check ticked in `wiki/roadmap.md`; the individual-tips work is the next unticked item.
  Feedback also noted in `wiki/design.md` and `wiki/specification.md`.

## [2026-12-30] build | Individual, measured tips for both studies

- Phone feedback acted on: suggestions keep the general principle and add measurements from the
  photograph on the plate. `site/composition.js` now returns edge gaps and the offset to the
  nearest intersection and builds four measured tips in box mode (strength, up to two problems
  in the order placement, size, edges, then second strength, experiment or general principle,
  reminder). Placement problem now triggers at `placement < 48` (about `d > 0.134`); size at
  `area < 0.08` or `>= 0.40`; all edges under 3% are named with their margins. Point mode has
  three tips with the move direction; no detection has two.
- `site/symmetry.js` now also measures average brightness per half, mirror match in the top,
  middle and bottom thirds, and the best mirror axis shifted 2-8% of the width (kept when the
  shifted match reaches 0.3 and improves by at least 0.05). Low-detail images keep three or four
  tips; normal images give four: band line, measured tone tip (brighter side, %, points lost),
  measured location tip (shifted axis with crop, else weakest/strongest third), closing reminder.
- Tests extended: `node tools/test-composition.mjs` 26 checks, `node tools/test-symmetry.mjs`
  17 checks, all pass; `node tools/check-site.mjs` passes (site 9.6 MB).
- Local checks on `detect.html?v=13`: Study 01 coffee 88 (cup, 47.7/60 + 25.0/25 + 15.0/15),
  four measured tips (covers 26.5%; nearest top-left 0.136 away, move about 16% left and 2% up;
  strong-frame experiment; reminder); point mode at 72%/30% gives 58.5/60 with the 5% / 3% gap
  to the top-right crossing; centred point 41.5/60 with 17% left and 17% up; blank photo no
  detection two tips. Study 02 coffee 58 with four tips (right half brighter 42% vs 35%, 6.2%
  difference costs 3.7 of 30; mirror line about 2% left, crop about 5% off the right edge would
  lift the match 0.45 to 0.56), measured 47 ms in-app and 3-18 ms headless; mirrored coffee 100
  (4 tips), flat white 100 (3 tips, low detail), portrait mirror 100 (4 tips), blank 47
  (low-detail branch); axis toggle and study switching restore their own reports.
- Layout script updated to `v=13`, regenerated screenshots in `raw/design/final-2026-12-29/`:
  no overflow or out-of-view elements at 1440, 390, 320 px, reduced motion still clean, in-app
  console clean (headless only the known favicon 404).
- Specification sections 9 and 16, design, roadmap, index and decision note 0004 updated.
  Not yet checked: live page after publishing and the student's phone with the new tips.

## [2026-12-30] publish | Individual, measured tips live and checked

- Pushed commit `b4483d7` ("Add measured, photo-specific tips to both studies") to `main`;
  GitHub Actions "Publish site" run 52745378468 succeeded.
- Live check of https://carlagr004-a11y.github.io/frame/detect.html?v=13 (new in-app tab, 985 px
  window): the HTML loads `./detect.js?v=13`, which imports `composition.js?v=13` and
  `symmetry.js?v=13`; both live modules contain the measured wording (linear size factor and
  shifted-axis tip).
- Study 02 live with `coffee.jpg` (no model): 58, "Loose symmetry: the halves echo each other in
  part.", 31.2/70 (0.45) + 26.3/30 (6.2%), four tips: loose band; right half brighter 42% vs 35%,
  6.2% tone difference costs 3.7 of 30; mirror line about 2% left, crop about 5% off the right
  edge lifts 0.45 to 0.56; reminder. Measured in 43 ms; no sideways scroll (985/985).
- Study 01 live after switching: "Photograph ready. Load the model to analyse it."; the model
  loaded and ran on the graphics card: 3 objects, cup chosen, 88, 47.7/60 + 25.0/25 + 15.0/15,
  four measured tips (covers 26.5%; nearest top-left 0.136 away, move about 16% left and 2% up;
  strong-frame experiment; reminder), 3235 ms. No console errors.
- Roadmap: live-check item ticked. Waiting on the student to try the new tips on their phone.

## [2026-12-30] build | Plain-language tips with a warm opener

- Second phone feedback: the individual, measured tips felt too technical for everyone. The
  student asked for suggestions anyone can understand, with individual ones starting warmly like
  "it's a very strong start, but you could still improve this or that"; some general suggestions
  may stay theoretical.
- `site/composition.js`: tips rewritten in plain words. `shareWords`/`axisPhrase`/`movePhrase`
  turn offsets into everyday amounts ("a touch", "a little", "about a sixth of the picture",
  "about a fifth of the way up"); `suggestionOpener(total)` starts the first suggestion ("It's a
  very strong start, but you could still" at 80+, "It's a good start, and you could" at 60+,
  "It's a workable start, and you could" at 40+, "It's a tricky frame, but you could" below) and
  the second starts "You could also". Strength, size, edge and general-principle lines rewritten
  without `%`, diagonal distances or frame measurements; the linear "1.8 times wider and taller"
  factor stays for very small subjects. Point mode maps placement/60 onto the same openers.
- `site/symmetry.js`: band line, low-detail line and closing reminder unchanged (theoretical).
  Balanced light is now a positive line; otherwise the tone tip opens with the band opener and
  says to match colour or which half is brighter ("a little", "clearly" or "much"), with editing
  or shading suggestions. Location tip crops "a small sliver / a strip / a wider strip" off the
  opposite edge when the mirror line sits "a tiny bit / a little / a fair bit" off centre; the
  lead is "You could also ..." after an opener, otherwise "To make the mirror even stronger, you
  could ...". No digits in any symmetry tip.
- Tests: `tools/test-composition.mjs` 30 checks (warm openers by band, strong-start case, point
  mode, plain-language guard), `tools/test-symmetry.mjs` 21 checks (band openers, balanced-light
  crop lead, strip wording, no digits/measurement words); all pass. `node tools/check-site.mjs`
  passes (site 9.6 MB). Cache-buster bumped to `v=14` in `site/detect.html` and `site/detect.js`.
- Local checks on `detect.html?v=14`: Study 01 coffee 88 (cup): comfortable-share strength,
  "It's a very strong start, but you could still move the subject about a sixth of the picture to
  the left and a touch up to land on the top-left sweet spot...", experiment, reminder. Study 02
  coffee 58: "It's a promising start, but you could even out the light: the right half is clearly
  brighter than the left half...", "You could also crop a small sliver off the right edge to
  centre the mirror line: it sits a tiny bit to the left of centre...". Blank low-detail 47:
  three tips. Mirrored coffee / portrait mirror 100: balanced-light positive line and mirror
  holds up top to bottom. In-app console clean; headless only the known favicon 404.
- Layout script updated to `v=14`, screenshots regenerated in `raw/design/final-2026-12-29/`;
  no overflow at 1440, 390, 320 px, reduced motion clean.
- Wiki updated: specification sections 8, 9, 16 and 16.5-16.6, design (feedback, local check,
  decision), roadmap, index and decision note 0005. Not yet checked: live page and phone.

## [2026-12-30] publish | Plain-language tips live and checked

- Pushed commit `0515e55` ("Rewrite the tips in plain language with a warm opener") to `main`;
  GitHub Actions "Publish site" run 52751092874 succeeded in 21 s.
- Live check of https://carlagr004-a11y.github.io/frame/detect.html?v=14 (new in-app tab, 849 px):
  the page loads `./detect.js?v=14`; live `composition.js?v=14` contains the warm opener and
  `shareWords` amounts, `symmetry.js?v=14` contains the plain crop/opener wording and no
  "tone points".
- Study 02 live with `coffee.jpg` (no model): 58, 31.2/70 + 26.3/30, measured in 21 ms; four
  plain tips: loose band; "It's a promising start, but you could even out the light: the right
  half is clearly brighter than the left half..."; "You could also crop a small sliver off the
  right edge to centre the mirror line: it sits a tiny bit to the left of centre..."; reminder.
  No sideways scroll (849/849).
- Study 01 live after switching and loading the model (graphics card, 3339 ms, 3 objects, cup):
  88, 47.7/60 + 25.0/25 + 15.0/15; four plain tips: comfortable-share strength; "It's a very
  strong start, but you could still move the subject about a sixth of the picture to the left and
  a touch up to land on the top-left sweet spot..."; strong-frame experiment; reminder. No
  console errors.
- Roadmap: live-check item ticked. Waiting on the student to try the plain-language tips on their
  phone.

## [2027-01-02] build | Study 03: colour palette, six looks, preview and JPEG save

- Student choices for the new third study: "Read palette + try looks"; "Six simple looks" (Black
  and white, Warm, Cool, Muted, Vivid, High contrast); "Suggestions to try" — a reason and
  "Worth trying.", colour is a matter of taste, no colour score. Recorded in decision 0006.
- New pure module `site/palette.js`: reads a 256 px sample (warmth, colour strength, contrast,
  colour range, skin-like share used only for gentle wording), up to five named swatches from a
  deterministic 5-means in RGB with whole percentages summing to 100, bands, character line,
  four breakdown rows, and 3–4 plain-language suggestions (highlight, look advice with "Worth
  trying.", fallback compare line, always the taste reminder; flat pictures get three tips).
  Six look recipes and `applyLook` (new buffer, alpha kept, input untouched). `tools/test-palette.mjs`
  26 checks; `test-composition` 30 and `test-symmetry` 21 still pass.
- Calibration on real fixtures (256 px sample, processor): coffee Warm and vivid, one main
  colour, very strong contrast, terracotta 32% / orange 30% / charcoal 17% / deep red 11% /
  peach 10%, tips Muted then Warm (42 ms); zidane Slightly warm and muted, one main colour,
  strong contrast, Black and white then Warm (11 ms); bus Neutral and gently coloured, wide
  range, very strong contrast, Black and white then Warm (19 ms); grace Neutral and colourful,
  wide range, very strong contrast, Black and white then Warm (18 ms); blank Slightly warm and
  muted, soft contrast, beige 100%, High contrast then Vivid (4 ms); flat white Nearly neutral,
  soft contrast, cream 100%, three tips (6 ms); portrait mirror Neutral and gently coloured, wide
  range, strong contrast, deep blue 82% / orange 13% / peach 5%, Warm then Black and white
  (17 ms).
- `site/detect.html` and `site/detect.js`: third tab "03 Palette"; palette report (character
  line, swatch bar and list, four measurement rows, suggestions, expandable method and limits)
  with no score; look strip below the plate caption built from the module (Original plus six),
  preview canvases cached per look from a once-read working copy, Save button only for
  non-original looks saving `toBlob('image/jpeg', 0.92)` as `{name}-{slug}.jpg` (long name cut to
  80 characters, forbidden characters replaced); dynamic Plate 01/02/03 labels; per-study status,
  caption and meta; new photo resets the look to Original; switching studies keeps the look;
  background detection does not touch Study 03.
- Shared accessibility tweaks while checking: summary toggles 0.85rem padding at every width
  (was 34 px on desktop), footer links get 44 px tap area through padding and negative margin,
  unselected look chips use an ink border, three study tabs become a stacked three-column grid
  at 600 px and below, save button full width on phones. Cache-busters bumped to `v=15`.
- Local checks on `detect.html?v=15`: CDP harness passed 177/177 at 1440, 390 and 320 px.
  Preview pixels match each recipe (black and white zero channel difference; warm/cool shift,
  muted/vivid chroma, high contrast tone range; all six hashes distinct; Original restored;
  cached looks identical). Enter on a focused look selects it with accent focus ring; tab order
  starts with the three tabs, then photo, seven looks, Save; canvas has no tab stop. Warm saves
  `coffee-warm.jpg` (72,859 bytes, valid JPEG) and the long name saves
  `...-2026-12-29-warm.jpg`; Save hidden for Original. Study switching, model load and background
  detection isolated; blank/flat/portrait give the expected tips; reduced motion zeroes
  transitions; no sideways overflow; all targets at least 44 px; console only the known favicon
  404. Screenshots in `raw/design/palette-2027-01-02/`. `node tools/check-site.mjs` passes
  (site 9.6 MB).
- Wiki updated: decision 0006, specification section 17, design, project, roadmap, index and this
  log. Not yet checked: live page and the student's phone.

## [2027-01-02] fix | Title area simplified; general explanation under the title

- Student request: remove the red "Study No. …" line above "Read the composition", and make the
  explanation under the title a general description of FRAME for using the website (like "use
  FRAME to help you correct your photo composition"), without mentioning Rule of Thirds.
- `site/detect.html`: removed the `#kicker` element and the `.kicker` style; the standfirst is now
  the static general line "Use FRAME to help you correct and improve your photo composition.
  Choose a photograph and explore the studies below — everything runs on this device."; script
  bumped to `v=16`.
- `site/detect.js`: removed the kicker reference and the per-study kicker/standfirst entries from
  `STUDY_COPY`; the explanation no longer changes with the study; imports bumped to `v=16`.
- Checks: palette 26, composition 30 and symmetry 21 checks pass; `node tools/check-site.mjs`
  passes (site 9.6 MB). The CDP harness was updated to `v=16` with checks that no kicker line
  exists on any study, that the explanation is identical on every snapshot, and that it names no
  single study: 180/180 pass, console only the known favicon 404. Screenshots in
  `raw/design/palette-2027-01-02/` regenerated; title area looks clean at 1440, 390 and 320 px
  for all three studies.
- Wiki updated: specification 16.8 and 17.8, design and this log. Next: push and live check.

## [2027-01-02] publish | Study 03 and the new title area live and checked

- Pushed commits `ed8ed79`, `1623fe4`, `51e7307`, `1c5c653` and `16d9ae9` to `main`;
  GitHub Actions "Publish site" run 53302187428 succeeded in 20 s.
- Live check of https://carlagr004-a11y.github.io/frame/detect.html?v=16 (headless Chrome CDP
  script, 36/36 checks):
  - Modules: live HTML loads `./detect.js?v=16`; imports `composition.js?v=16`, `palette.js?v=16`
    and `symmetry.js?v=16` are all served; `detect.js` has no kicker; `palette.js` has the looks,
    `applyLook` and the recipes; the Study 01 warm opener and Study 02 plain wording are intact.
  - Title area at 985 and 390 px: no `#kicker` or `.kicker` anywhere; title "Read the
    composition"; the same general explanation on every snapshot ("Use FRAME to help you correct
    and improve your photo composition. Choose a photograph and explore the studies below —
    everything runs on this device."); three study tabs present.
  - Study 03 live without any model, with coffee: 34 ms; "Warm and vivid, with one main colour and
    very strong contrast."; Terracotta 32%, Orange 30%, Charcoal 17%, Deep red 11%, Peach 10%;
    four tips (opener, Muted "Worth trying.", Warm "...golden, glowing feel.", taste reminder);
    seven look buttons, Original selected, Save hidden; plate 03 and the Study 03 footer.
  - Looks and saving live: Warm shows "Warm look — coffee.jpg" and Save; Save downloads
    `coffee-warm.jpg` (72,859 bytes, valid JPEG) and the status reads "Saved the Warm look as
    coffee-warm.jpg."; Black and white has zero channel difference; Original restores the exact
    original pixel hash and hides Save; Enter on a focused Muted chip selects it with a solid 2 px
    rgb(184, 59, 36) outline.
  - Switching live: Symmetry with coffee gives 58 "Loose symmetry: the halves echo each other in
    part." in 14 ms; Palette returns with Muted kept; Study 01 without the model hides its report
    and says "Photograph ready. Load the model to analyse it."; after loading the model (processor)
    coffee gives 3 objects in 366 ms, cup, 88, "Many of the measurable choices work together." and
    four plain tips; Cool chosen in Palette is cooler than Original, survives a round trip to
    Study 01 (88 report restored) and back with the same pixel hash.
  - Phone 390 px: 390/390, no sideways scroll or out-of-view elements, all targets at least 44 px,
    title area intact, Cool look kept. Console only the live `favicon.ico` 404.
- Live screenshots saved in `raw/design/palette-2027-01-02/`: `live-v16-laptop-985.png`,
  `live-v16-thirds-985.png`, `live-v16-phone-390.png`.
- Roadmap: Study 03 live-check item ticked; the student's phone test is still open. Specification
  section 17 status and design notes updated to match.

## [2027-01-02] test | Study 03 and the new title area tried on the student's phone

- The student opened the live page on their phone and reported that it works really well.
- Roadmap: both open phone items ticked (the plain-language tips and Study 03). The newest version
  (`detect.html?v=16`) was also opened in the in-app browser for review.
