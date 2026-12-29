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
