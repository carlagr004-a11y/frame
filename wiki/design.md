# Design

The student's design inputs and decisions (`handbook/design.md` describes how to collect them). Fill
this page in before writing any CSS.

## References

Links and descriptions are saved in `raw/design/2026-12-03-references.md`. Screenshots were captured on
2026-12-29 at laptop and phone width; they are in `raw/design/references-2026-12-29/` and described in
`raw/design/2026-12-29-reference-notes.md`.

- **Aperture Magazine** (https://aperture.org/): editorial photography layouts, strong typography,
  image-focused presentation, sophisticated use of whitespace.
- **Are.na** (https://www.are.na/): minimal interface, neutral colours, modular grid, calm
  presentation of visual content.
- **Kinfolk** (https://www.kinfolk.com/): restrained colour palette, generous spacing, elegant
  typography, understated visual identity.

Overall direction: editorial photography combined with a clean, functional interface. Images are the
main visual focus; the interface remains quiet and unobtrusive.

## Words

Should feel: precise, editorial, minimal, artistic, sophisticated.
Should not feel: corporate, playful, futuristic.

## Constraints

Photography learners on phones and laptops; responsive from 320 px; keyboard accessible; sufficient
contrast; no generic AI-site look. English for the first version. The photograph is the main content.

## Typography, colour, layout

Chosen direction (2026-12-29): **A — Spread**, built into the real page at `site/detect.html`.
**Arial** (bold for the title, regular/medium/bold for buttons, labels, data and running text) is
the main typeface; it replaced Archivo for text after the phone test, and the title "Read the
composition" was changed from Bodoni Moda to Arial bold at the student's request on the same day.
Bodoni Moda (serif) remains for the score, the italic report band and small serif accents (tip
numbers, the empty-state line and the FRAME footer mark). `--sans` is
`Arial, "Arimo", "Helvetica Neue", Helvetica, sans-serif`: Arimo (Google Fonts, metrically
compatible with Arial) is the fallback on phones that do not have Arial installed, such as Android.
Warm paper, near-black ink and one vermilion accent, with the photograph as the main colour.
Colours, font stacks and spacing live in CSS custom properties in `:root`; overlay colours use
`--ov-*` tokens that `site/detect.js` reads from the stylesheet, so the canvas drawing follows the
same palette and sans font as the page.

Final colour tokens:

- Page: `--paper #f1ece2`, `--paper-2 #e6dfd1`, `--ink #151410`, `--ink-soft #514b40`,
  `--rule #c7beac`, `--accent #b83b24`, `--accent-text #fff8ef`, `--stage #221b15`.
- Overlay: `--ov-line #fff8ea`, `--ov-casing rgba(21, 20, 16, 0.72)`,
  `--ov-other rgba(255, 248, 234, 0.9)`, `--ov-accent #d94626`, `--ov-tag #b83b24`,
  `--ov-tag-text #fff8ef`.
- All text colour pairs pass 4.5:1; the lowest is accent on paper at 4.83:1 (checked in the
  mockups).

Layout:

- Laptop: asymmetric magazine spread. Photo plate on the left (about 1.58 shares of the width),
  non-sticky analysis sidebar on the right, masthead above, hairline rules and numbered sections.
  The plate is centred on a dark stage and its width is capped so a tall photo does not push the
  report far down the page.
- Phone (960 px and below): one column, plate first. At 600 px and below the controls stack to full
  width and padding narrows to 1.05rem.
- The empty plate is a 3:2 dark stage with "Your photograph will appear here."; no sample photo is
  embedded in the real page.
- Sidebar section numbers are CSS counters (`counter(section, decimal-leading-zero)`), so hidden
  sections renumber automatically (the no-detection report shows 01–03).

## Directions explored (2026-12-29)

Three static direction mockups were built temporarily with the real coffee example report (cup
chosen, score 88, breakdown, tips, limits, credits). Screenshots at 1440 px and 390 px are kept in
`raw/design/directions-2026-12-29/` (full pages and three-panel phone sheets). The mockup pages and
their copied test photo were removed from `site/` before publishing; only the screenshots in
`raw/design/` remain.

- **A — Spread** (`a-spread.html`, after Aperture): asymmetric magazine spread; large Bodoni Moda
  headline and score; photo as the main plate on the left with a narrow report column on the right;
  Archivo for data; warm newsprint, ink, vermilion accent; numbered sections and hairline rules.
- **B — Index** (`b-index.html`, after Are.na): compact modular grid with visible 1px rules; photo and
  numbered cells (subject, score, breakdown, suggestions, notes); Newsreader title with IBM Plex Sans
  and Plex Mono labels; warm grey-cream paper, ink, deep forest green accent; 88% meter.
- **C — Quiet page** (`c-quiet.html`, after Kinfolk): generous whitespace, light Cormorant Garamond
  title and score, centred opening, Work Sans for data; soft cream, ink, muted ochre accent; report
  in two calm columns after the photograph.

All three use serif titles with clean sans data, warm paper, ink and one accent. Checked: fonts load,
text pairs pass 4.5:1 contrast, no sideways scrolling at 320 px (wide list empty), overlay labels use
the same real measurements. The student chose **A — Spread** on 2026-12-29 and it is now the real
page.

## Chosen direction built into the real page (2026-12-29)

Final screenshots (regenerated with Arial body text) are in `raw/design/final-2026-12-29/`:
`empty-laptop-1440.png`, `empty-phone-390.png`, `laptop-1440-top.png`, `laptop-1440-full.png`,
`phone-390-top.png`, `phone-390-full.png`, `phone-320-long-name.png`, `phone-390-blank.png`.

Phone review (2026-12-29): the student opened the live page on their phone. The mode line said
**processor** and the detector found the object in **517 ms**. They liked the layout, found the text
size comfortable, and asked for the text font to be changed to Arial, then for the title to be Arial
bold as well. Checked locally after the changes: title (weight 700), body, controls, candidate rows
and tips use Arial on Windows; Arimo loads on demand as the fallback for phones without Arial;
canvas labels use the same stack; the title wraps to two lines at 1440, 390 and 320 px with no
overflow; layout still has no overflow at any of those widths. The score remains Bodoni Moda.

Checked on the local server in Chromium (graphics card) and headless Chrome (processor):

- Coffee test photo: three objects, cup chosen, score 88, breakdown 47.7/60 + 25.0/25 + 15.0/15,
  measurements, four tips, caption "cup — coffee.jpg". Table scores 62 with size and breathing room
  marked "not judged" in accent; spoon scores 87; returning to cup restores 88.
- Point mode: tapping or the arrow keys moves the point (Shift moves faster); a point inside a box
  still moves the point in point mode; a blank image enters point mode by tapping and shows
  "59.2 / 60" with no total. With no detected boxes and a point placed the button reads
  "Move the point"; activating it by keyboard focuses the photograph with the accent outline.
- No-detection state: candidate list empty, score panel and Breakdown/Measurements hidden, two tips
  shown, section numbers read 01–03.
- Layout: no horizontal overflow or out-of-view elements at 1440, 390 and 320 px, including a long
  file name (65 characters) that wraps in the caption and file control. Stage sizes: 781 × 521 px
  on a 1440 px laptop, 356 × 238 px at 390 px, 286 × 191 px at 320 px. A window resize redraws the
  overlay so its screen-pixel sizes stay right when a phone is rotated.
- Accessibility: keyboard order reaches the photo control (accent ring on the label), canvas (accent
  ring on the stage), candidate rows, point-mode link, grid checkbox, "How this is measured" and
  License, all with visible accent focus rings. On phones, buttons, candidate rows, action buttons,
  the checkbox label and the summary are at least 44 px tall; exceptions are the inline License link
  and the summary on desktop (34 px, its text is a normal desktop link size). A
  `prefers-reduced-motion` rule removes transitions. `[hidden]` is forced to `display: none` so the
  flex/grid layout does not override it.
- Console clean (no script errors); `node tools/test-composition.mjs` 19/19;
  `node tools/check-site.mjs` passes.

### Study 02 — Symmetry on the same page (2026-12-29)

After Study 01 and the Arial changes were live, the student chose a second study: mirror symmetry
of the whole photograph around the vertical centre line, switchable on the same page (see
`decisions/0003-symmetry-study.md`). It adds no model and no download.

Design decisions:

- **Study switch**: two adjacent rectangular index tabs above the plate, joined in a 1 px ink
  frame: "01 Rule of Thirds" and "02 Symmetry". The number is Bodoni Moda italic in the accent
  colour; the label is Arial uppercase with the section-title letter-spacing. The active tab fills
  ink with paper text, the inactive tab stays transparent. Each is 44 px tall. It reads as a
  running head or index pair rather than a pill toggle, matching the Spread layout. At 320 px the
  pair fits on one row (286 x 46 px).
- **Copy per study**: the switch updates the kicker ("Study No. 02 — Symmetry"), standfirst, empty
  hint, mode line in the controls, utility line at the top right ("Symmetry · no model needed"),
  canvas label and help, and the footer (a no-model privacy and limits paragraph replaces the
  YOLO26n credits). In Study 02 the model button and download progress disappear and the
  photograph chooser works without loading the model.
- **Mirror axis overlay**: a full-height dashed vermilion line down the centre (`--ov-accent`
  `#d94626` over `--ov-casing`), with a small filled tag "mirror axis" (`--ov-tag #b83b24`, text
  `--ov-tag-text #fff8ef`, 5.4:1) placed just right of the axis near the top and flipped to the
  left when it would cross the right edge or leave the canvas, so narrow photos get it on the
  left. Dash, line widths, padding and text scale with the overlay scale so the line keeps the
  same screen weight from phone to laptop. It uses the same `readStyle()` `--ov-*` tokens and
  `--sans` stack as the Study 01 overlay.
- **Axis toggle**: a "Show the mirror axis" checkbox in the Symmetry report (checked by default,
  accent fill, 44 px target), shown once a photograph is measured; switching it off leaves the
  photograph on its own.
- **Report**: the same Spread sidebar and CSS-counter numbering (01 Symmetry report,
  02 Breakdown, 03 Measurements, 04 Suggestions), Bodoni Moda score, two breakdown rows, one
  measurement line, three or four tips, and an expandable "How symmetry is measured" that states
  the vertical-axis limit and the blank-photo case. Before a photo is loaded the first section
  shows a short "No photograph yet." message.
- **Non-interactive plate**: in Study 02 the canvas has no crosshair cursor, no tab stop and no
  pointer or arrow-key handling; the photo can only be swapped or the axis toggled. Study 01 keeps
  its crosshair and tab stop only while its own report is showing.

Final screenshots in `raw/design/final-2026-12-29/` (regenerated 2026-12-30 with the individual,
measured tips on `detect.html?v=13`):

- `symmetry-empty-laptop-1440.png`, `symmetry-empty-phone-390.png`, `symmetry-empty-phone-320.png`
- `symmetry-laptop-1440-top.png`, `symmetry-laptop-1440-full.png`,
  `symmetry-laptop-1440-mirror.png`
- `symmetry-phone-390.png`, `symmetry-phone-320-long-name.png`,
  `symmetry-phone-390-portrait.png`, `symmetry-phone-390-blank.png`

Checked locally on `detect.html?v=12` (in-app Chromium with graphics card, headless Chrome on the
processor, and the automated layout script):

- Coffee photo in Study 02 with no model loaded: score 58, "Loose symmetry: the halves echo each
  other in part.", Mirror shapes 31.2 / 70 (0.45), Tone balance 26.3 / 30 (6.2%), three tips,
  status "Left and right halves compared in N ms on this device.", run meta "Measured in N ms"
  (1-7 ms), caption `coffee.jpg`; axis and tag drawn, toggle off/on redraws them (pixel checks).
- Synthetic photos: exactly mirrored coffee 100 (three tips), flat white 100 with the low-detail
  tip, 400 x 600 portrait mirror 100; at 390 px the portrait displays 356 x 535 px inside its
  column with no overflow.
- Switching: to Study 01 without a model, the photo stays and the status reads "Photograph ready.
  Load the model to analyse it."; loading the model there analyses the photo at once (portrait:
  1 "sports ball", 2781 ms). With the model loaded, coffee is unchanged at 88 (3 objects, cup
  chosen, 47.7/60 + 25.0/25 + 15.0/15, four tips, 2588 ms), and each study restores its own
  report, status, caption and overlay when switching back and forth.
- Background detection: a detection finishing while Study 02 is showing leaves the Symmetry
  report, caption, status, overlay and cursor untouched; switching to Study 01 then shows the
  waiting result (2 objects, cup chosen, 87). Checked twice with MutationObserver; no stray clicks.
- Keyboard: Enter on the switch changes study; in Study 02 Tab goes studies → photo button (accent
  ring on the label) → axis checkbox → measurement note, skipping the canvas; Space toggles the
  axis, Enter opens "How symmetry is measured"; in Study 01 Tab reaches the canvas and ArrowRight
  starts point mode (43.0/60). Visible accent focus rings on all controls.
- Layout and motion at 1440, 390 and 320 px: no horizontal overflow or out-of-view elements,
  including the long file name; study switch 44 px tall on one row at 320 px; canvas 781 x 521,
  356 x 238 and 286 x 191 px; the portrait fits its column; reduced motion removes the switch and
  control transitions; console clean in-app, headless log only the known favicon 404.
- Automated checks: `node tools/test-symmetry.mjs` 14/14, `node tools/test-composition.mjs`
  19/19, `node tools/check-site.mjs` passes; `site/` holds 9.5 MB.
- Live check (2026-12-30, commit `11fc731`, `detect.html?v=12` at an 849 px window): coffee in
  Study 02 without the model scored 58 (31.2/70 + 26.3/30, three tips, 10 ms); Study 01 coffee 88
  with 3 objects and cup chosen (3484 ms, graphics card); a second photo (bird) gave 42 in
  Symmetry and 87 in Study 01; axis toggle drew and cleared the overlay; no console errors or
  sideways scroll.
- Phone feedback (2026-12-30): the study switch was easy to find and tap, the score and wording
  worked well, and the measurement felt instant. The student likes the suggestions and that they
  are theoretical, but finds them repetitive from photo to photo; they asked for individual,
  photograph-specific suggestions alongside the theoretical ones, for both studies.

Individual, measured tips checked locally on `detect.html?v=13` (2026-12-30):

- Study 01 coffee: score 88 (3 objects, cup chosen, 47.7/60 + 25.0/25 + 15.0/15), four tips in the
  new voice: covers 26.5% of the frame (comfortable size, 8–40%); nearest intersection top-left
  0.136 of the diagonal away, move about 16% of the width left and 2% of the height up, or centre
  deliberately; a strong-frame experiment line (total >= 80); reminder. Headless Chrome on the
  processor: 388–405 ms; in-app graphics card: 5791 ms.
- Study 01 point mode (blank photo, tap at 72% / 30%): 58.5/60, three tips; strength tip names
  the top-right intersection and the 5% / 3% gap from the exact crossing. Point at the centre:
  41.5/60, move about 17% left and 17% up. Blank photo with no detection: two tips.
- Study 01 portrait mirror (400 x 600): model found one tiny "sports ball" (0.1% of the frame);
  score 67 with the measured size tip (how many times wider and taller to reach 8%), general
  size principle, reminder. The wording uses the linear factor sqrt(0.08 / area), not the area
  factor, so it does not exaggerate the zoom needed.
- Study 02 coffee without the model: score 58 (31.2/70 + 26.3/30, 6.2%), four tips: loose band;
  right half brighter 42% against 35%, costs 3.7 of the 30 tone points; mirror line about 2% left
  of centre, cropping about 5% off the right edge lifts the match from 0.45 to 0.56; reminder.
  Measured 47 ms in-app (256 px sample with the shifted-axis search), 3–18 ms headless.
- Study 02 synthetics: exactly mirrored coffee 100, four tips (35% both sides, every third 1.00);
  flat white 100, three tips (band, low-detail, reminder; tone tip skipped at 30/30); portrait
  mirror 100, four tips (29% both sides, every third 1.00); blank.png 47 (low-detail branch,
  three tips). Axis toggle off/on redraws; study switch restores each study's own report, caption
  and score. No horizontal overflow at 1440, 390 or 320 px; Study 02 canvas still has no tab stop.
- Automated checks: `node tools/test-composition.mjs` 26/26, `node tools/test-symmetry.mjs`
  17/17, `node tools/check-site.mjs` passes (site 9.6 MB); layout script at `v=13` regenerated
  all screenshots and found no overflow or out-of-view elements at 1440, 390, 320 px; reduced
  motion still removes transitions. In-app console clean; headless log only the known favicon
  404.
- Live check (2026-12-30, commit `b4483d7`, `detect.html?v=13`): live Symmetry coffee 58 with
  four measured tips and 43 ms; live Study 01 coffee 88 (cup, 3 objects, 3235 ms, graphics card)
  with four measured tips; no console errors or sideways scroll; `composition.js?v=13` and
  `symmetry.js?v=13` both served with the measured wording.

Plain-language tips checked locally on `detect.html?v=14` (2026-12-30):

- Second phone feedback: the individual tips were more useful, but the wording was too technical
  for everyone. The student asked for understandable suggestions, with individual ones starting
  warmly like "it's a very strong start, but you could still improve this or that"; some general
  suggestions may stay theoretical.
- Study 01 coffee (cup, 88): tips now read "The subject takes up a comfortable share of the
  picture — big enough to read clearly, with room to breathe.", "It's a very strong start, but you
  could still move the subject about a sixth of the picture to the left and a touch up to land on
  the top-left sweet spot — or centre it on purpose and let symmetry do the work.", "A strong
  frame like this can take small experiments...", and the reminder. No percentages or distances
  remain in the tips; those numbers stay in the breakdown and measurement lines.
- Study 02 coffee (58): loose band; "It's a promising start, but you could even out the light:
  the right half is clearly brighter than the left half..."; "You could also crop a small sliver
  off the right edge to centre the mirror line: it sits a tiny bit to the left of centre...";
  reminder. Mirrored coffee and portrait mirror (100): band, positive balanced-light line, "The
  mirror also holds up all the way from top to bottom...", reminder. Flat white (100) and
  blank.png (47): three tips on the low-detail branch. Axis toggle and study switch still work;
  in-app console clean.
- Automated checks: `node tools/test-composition.mjs` 30/30 (warm openers, band thresholds, point
  mode, plain tips free of `%`, "diagonal" and measurement words), `node tools/test-symmetry.mjs`
  21/21 (band openers, balanced-light crop lead, strip wording, no digits in any tip);
  `node tools/check-site.mjs` passes (site 9.6 MB). Layout script at `v=14` regenerated all
  screenshots in `raw/design/final-2026-12-29/`: no overflow at 1440, 390 or 320 px, long name
  fits, reduced motion clean, headless only the known favicon 404.
- Live check (2026-12-30, commit `0515e55`, `detect.html?v=14`, 849 px): both live modules served
  the plain wording; Symmetry coffee 58 with four plain tips in 21 ms; Study 01 coffee 88 after
  loading the model (cup, 3 objects, 3339 ms, graphics card) with four plain tips; no console
  errors or sideways scroll.

### Study 03 — Palette and six looks (2027-01-02)

After the plain-language tips went live, the student asked for a third study about colour: read
the palette and try filter looks on the photograph (decision 0006). It shares the page and the
Spread layout, needs no model and adds no score.

Design decisions:

- **Third index tab**: "03 Palette" joins the two rectangular index tabs above the plate (three
  joined tabs in a 1 px ink frame on a laptop). At 600 px and below the tabs become a
  three-column grid with the number stacked over the label so all three stay 44 px tall and fit
  the 286 px phone column (94.8 x 56.6 px each at 320 px).
- **Report without a score**: 01 Palette report opens with the Bodoni Moda italic character line
  ("Warm and vivid, with one main colour and very strong contrast."), then a thin bordered swatch
  bar whose segments match the percentages, then up to five swatch rows (chip, colour name,
  right-aligned percentage). Fine print underneath says it is a reading, not a verdict and colour
  is a matter of taste. 02 Colour measurements keeps the same breakdown rows as the other
  studies (Warmth, Colour strength, Contrast, Colour range) with the exact numbers in the
  reasons. 03 Suggestions has three or four tips in the shared numbered style, opening with a
  strength and ending with the reminder. The expandable "How the palette is measured" explains
  the sample, recipes, saved JPEG and honest limits.
- **Look strip under the plate**: the six looks and Original sit in a labelled group directly
  below the caption, not in the sidebar, so on a phone the preview and the buttons that change it
  stay together. Original is selected at the start. Unselected chips are transparent with an ink
  border (not the hairline rule, for contrast); the selected chip fills ink with paper text, the
  same pressed treatment as the study tabs. Chips wrap into three or four neat rows at 320 px and
  are at least 44 px tall. "Save this look (JPEG)" sits below the chips and appears only for a
  non-original look, full width at 600 px and below.
- **Preview replaces overlays**: in Study 03 the plate shows the photograph with the chosen look
  applied and nothing else — no grid, boxes or axis. The original pixels are never changed; each
  look is cached as its own canvas. The caption becomes "{Name} look — file.jpg" and the run meta
  stays "Measured in N ms".
- **Shared accessibility tidy-up**: while checking Study 03, three small existing issues were
  fixed globally: `<summary>` toggles are at least 44 px tall at every width (0.85rem padding,
  the phone-only override removed); footer links get a 44 px tap area with padding and negative
  margin; the look chips use an ink border when unselected. The study tabs stack their number and
  label on phones. All targets in the automated check are at least 44 px at 1440, 390 and 320 px.
- **Title area simplified (2027-01-02, student request)**: the small red "Study No. 01 — Rule of
  Thirds" line above "Read the composition" is removed on every study, so the title stands alone.
  The explanation under the title is now one general description of FRAME that stays the same
  across all three studies: "Use FRAME to help you correct and improve your photo composition.
  Choose a photograph and explore the studies below — everything runs on this device." It names
  no single study; the names live on the three tabs. The earlier per-study kicker and standfirst
  described in the Study 02 notes are no longer on the page.

Final screenshots in `raw/design/palette-2027-01-02/`: `palette-empty-laptop-1440.png`,
`palette-empty-phone-390.png`, `palette-empty-phone-320.png`,
`palette-coffee-original-laptop-1440.png`, `palette-coffee-warm-laptop-1440.png`,
`palette-coffee-bw-laptop-1440.png`, `palette-coffee-original-phone-390.png`,
`palette-coffee-vivid-phone-390.png`, `palette-coffee-vivid-phone-320.png`,
`palette-blank-phone-390.png`, `palette-flat-phone-390.png`, `palette-portrait-phone-390.png`,
`palette-long-name-phone-320.png`, `palette-regression-thirds-coffee-1440.png`,
`palette-regression-palette-cool-1440.png`.

Checked locally on `detect.html?v=15` (headless Chrome CDP script, 177/177 checks; unit checks
26 + 30 + 21; `node tools/check-site.mjs` passes, site 9.6 MB; re-run on `detect.html?v=16` after
the title-area change: 180/180):

- Coffee at laptop width: character line "Warm and vivid, with one main colour and very strong
  contrast.", swatches terracotta 32%, orange 30%, charcoal 17%, deep red 11%, peach 10%,
  measured in 35–36 ms. Tips: the affirmative opener, Muted ("...so the muted look could soften
  them for a quieter, film-like feel. Worth trying."), "You could also try the Warm look: the
  photo already leans warm...", reminder.
- Previews measured from canvas pixels: Black and white has zero channel difference; Warm is
  warmer and Cool cooler than Original; Muted lowers chroma; Vivid raises it; High contrast
  widens the tone range; all six hashes differ from Original and from each other; switching back
  to Original restores the original hash; re-selecting a cached look gives identical pixels.
- Saving: Warm downloads `coffee-warm.jpg` (72,859 bytes, JPEG markers at both ends); the long
  name saves as `...-2026-12-29-warm.jpg`; the button resets to "Save this look (JPEG)" and Save
  disappears for Original. Captions and status lines change as specified.
- Keyboard: Enter on the focused Muted chip selects it with a solid 2 px accent outline; tab
  order starts 01, 02, 03, then the photo button, the seven look chips and Save; the canvas has
  no tab stop and no crosshair in Study 03.
- Switching: coffee's Muted look survives a round trip to Symmetry and back; Study 01 without
  the model hides its report; after the model loads in the background on the processor (3
  objects, cup), switching to Palette and choosing Cool is not disturbed, and switching back to
  Study 01 shows its report again.
- Phone 390 and 320: no sideways scroll or out-of-view elements; three study tabs fit in one
  row; look chips wrap cleanly; blank.png gives the high-contrast and vivid tips, flat-white.png
  gives three tips and one cream swatch, portrait-mirror.png gives warm then black and white.
  Reduced motion zeroes transitions; console only the known favicon 404.
- Live check (2027-01-02, commits `1c5c653` and `16d9ae9`, `detect.html?v=16`, 36/36 checks):
  live modules served; no study line above the title and the same general explanation on every
  snapshot at 985 and 390 px; coffee palette 34 ms with Terracotta 32% first and four tips; Warm
  look saved as `coffee-warm.jpg` (72,859 bytes, valid JPEG); Black and white zero channel
  difference; Original restores the exact hash; Enter selects Muted with a solid 2 px accent
  outline; Symmetry coffee 58, Palette keeps Muted; Study 01 without the model asks for it and
  after loading scores 88 (3 objects, 366 ms, processor); Cool survives a round trip; phone 390
  has no sideways scroll, all targets at least 44 px and keeps Cool. Console only the known
  `favicon.ico` 404. Live screenshots: `live-v16-laptop-985.png`, `live-v16-thirds-985.png`,
  `live-v16-phone-390.png`.
- Phone check (2027-01-02): the student tried the live page on their phone and said it works
  really well.

## Decisions

- 2026-12-03: direction taken from Aperture, Are.na and Kinfolk; no CSS written yet.
- 2026-12-29: the student chose to start with three directions from the references, one per
  reference, shown as phone and laptop screenshots with real FRAME content. Type: serif titles and
  score, clean sans for buttons, labels and numbers. Colour: warm paper, near-black ink and one
  restrained accent, so the photograph carries most of the colour. Not corporate, playful or
  futuristic.
- 2026-12-29: three directions (Spread, Index, Quiet page) built and shown; the student chose
  **A — Spread**. Built into `site/detect.html` with tokens above; no sticky sidebar.
- 2026-12-29: temporary direction pages were removed from `site/` (and excluded from the local
  commit) before publishing so the mockups and their copied test photo are not on the public site;
  their screenshots remain in `raw/design/directions-2026-12-29/`.
- 2026-12-29: after the phone test (processor, 517 ms, layout liked, size comfortable), the student
  asked to change the text font to Arial. Body and interface text switched from Archivo to Arial;
  Arimo is loaded as the fallback where Arial is not installed.
- 2026-12-29: the student also asked for the title "Read the composition" in Arial bold, so `h1` now
  uses `--sans` at weight 700 (line-height 0.95, letter-spacing -0.02em). Bodoni Moda stays for the
  score, italic report band and small serif accents. Final screenshots regenerated.
- 2026-12-29: Study 02 (mirror symmetry of the whole photograph around the vertical centre) added
  on the same page, no model. Styled as two index tabs above the plate; axis in dashed vermilion
  with dark casing and a "mirror axis" tag, flipped to the left on narrow photos; toggle inside
  the Symmetry report; same Spread sections, score style and overlay font stack.
- 2026-12-29: in Study 02 the plate is non-interactive (no crosshair, no tab stop) and background
  Study 01 detections never overwrite the active report; switching keeps the photograph and each
  study's own report, status, caption and overlay. Switching to Study 01 without the model keeps
  the photograph and asks for the model; with the model ready it analyses at once.
- 2026-12-30: suggestions keep the general principles and add individual, measured advice for the
  photograph in front of the reader, after phone feedback that the tips felt repetitive. Study 01
  tips give direction and distance to the nearest intersection, the subject's area and edge
  margins; Study 02 tips give which half is brighter and by how much, and either the best shifted
  mirror line with the crop that centres it or the weakest third. Still four short steps in box
  mode (three in point mode, two with no detection; Study 02 three or four), always ending with
  the rule-of-thumb reminder; no wording treats the score as a verdict. Details in decision 0004.
- 2026-12-30: after a second phone check, the measured tips read too technically. All individual
  suggestions were rewritten in everyday words (no percentages, distances, tone points or match
  scores in the tips; those stay in breakdown and measurements). The first suggestion opens with
  a band-based warm line ("It's a very strong start, but you could still ..."), the second with
  "You could also ...". Band lines, general principles and closing reminders stay theoretical.
  Details in decision 0005.
- 2027-01-02: Study 03 (colour palette and six looks) added on the same page, no model and no
  colour score. Three index tabs; report with character line, swatch bar and list, four
  measurement rows, three or four suggestions to try and an expandable method/limits note; look
  strip under the plate caption (Original plus six looks), ink-bordered chips, ink fill for the
  selected look, and a save button that appears only for a non-original look. Shared fixes:
  44 px summary toggles at every width and footer link tap areas. Details in decision 0006.
- 2027-01-02: at the student's request, the red "Study No. …" line above the title was removed
  and the explanation under the title became one general description of FRAME for all studies
  ("Use FRAME to help you correct and improve your photo composition. Choose a photograph and
  explore the studies below — everything runs on this device."), with study names only on the
  tabs.
