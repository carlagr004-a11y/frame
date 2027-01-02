# 0006: Study 03 — colour palette and six looks

Date: 2027-01-02

## Context

After the plain-language tips for Studies 01 and 02 went live, the student asked for a third
study about colour: reading a photograph's palette and trying filter "looks" on it. The idea
fits FRAME's setup because colour can be read from pixels alone, with no model and no download,
so the study works on the same page beside the other two.

Options put to the student, with a recommendation:

- **What the study does:** read the palette and try looks (recommended and chosen); palette
  reading only; looks only.
- **How many looks:** six simple looks (recommended and chosen: Black and white, Warm, Cool,
  Muted, Vivid, High contrast); a larger set with fine adjustments; or no saving.
- **How colour advice is worded:** suggestions to try (recommended and chosen) — a reason from
  the measurements plus "Worth trying.", with no score, because colour is a matter of taste;
  alternatively a colour score, or no suggestions at all.

## Decision

- **Third study on the same page.** `detect.html` gets a third index tab "03 Palette"
  (`#study-palette`, accessible label "Study 03: Colour palette"). It uses no model and no
  download, works before the model is loaded, and shares the photograph, plate and study
  switching with Studies 01 and 02.
- **Pure module.** All colour maths and wording live in `site/palette.js` (no DOM): 256 px sample
  analysis (`analysePalette`), look recipes (`applyLook`, `LOOKS`, `ORIGINAL`), colour naming,
  bands, leads, breakdown and tips. `tools/test-palette.mjs` checks it (26 checks).
- **What is measured.** Warmth (mean red minus mean blue, -1 to +1), colour strength (mean
  channel spread, 0 to 1), contrast (5th to 95th percentile of luminance, 0 to 1), colour range
  (hue concentration of noticeably coloured pixels, plus the share that is noticeably coloured),
  and up to five dominant swatches found by a small deterministic k-means in RGB. Percentages
  are whole numbers that add up to 100 by largest remainder. Swatches get plain names from HSL
  rules (terracotta, warm grey, muted brown, deep blue and so on).
- **No colour score.** The report has an italic character line ("Warm and vivid, with one main
  colour and very strong contrast."), the swatch bar and list, and four measurement rows with
  numbers in the reasons. There is no score, no points and no "good/bad colour" label. Fine
  print says "This is a reading, not a verdict. Colour is a matter of taste; the suggestions
  only name looks worth trying."
- **Six looks plus Original.** Black and white, Warm, Cool, Muted, Vivid, High contrast, in
  that order, each a short, explainable pixel recipe (see specification 17.4). Original is the
  default and returns the untouched working copy. The strip sits below the plate caption so the
  preview and its controls stay together on a phone. Buttons are built from the module's list
  so names and recipes cannot drift apart.
- **Preview and save.** The working copy (long edge at most 1280 px) is read once; each look is
  applied by the same `applyLook` for the preview and the saved JPEG, and its canvas is cached
  per look until a new photograph. "Save this look (JPEG)" appears only for a non-original look
  and saves `toBlob('image/jpeg', 0.92)` from that cached canvas as `{name}-{slug}.jpg` (name
  trimmed, forbidden filename characters replaced, at most 80 characters). The original file is
  never changed and nothing is uploaded.
- **Suggestions to try, not verdicts.** Three or four plain-language tips: a positive highlight
  of what the palette already does (colour strength, variety, contrast), one or two looks worth
  trying with a reason from the measurements and "Worth trying.", and always the closing
  reminder "Colour is a matter of taste, not a rule: compare a look with the original and keep
  what suits your eye." Flat pictures (contrast under 0.03) get three tips saying the looks
  would change very little. Tips contain no digits, no `%`, no "should", "you must" or "this is
  wrong", and no measurement words. A rich, coherent one-family colour photograph is not told
  to go black and white. Black and white, muted, vivid, high contrast, warm and cool each score
  a candidate strength from band thresholds; the two strongest are suggested, with a fallback
  "compare the original with one of the other looks" line when only one candidate is strong.
- **Gentle near warm skin-like tones.** `skinShare` counts pixels in a broad warm-skin colour
  range (hue 5-45 degrees, moderate saturation and brightness). It is used only to keep advice
  gentle: vivid is scaled down and worded as a gentle lift, cool is weakened, warm is slightly
  stronger on neutral photos. This is a colour test, not face or skin detection, and the
  details and limits say so.
- **Honest limits on the page.** The expandable "How the palette is measured" section explains
  the measurements, the recipes and the saved JPEG, states there is no colour score, and says
  FRAME does not recognise objects, faces or skin and does not know how the photograph was lit
  or edited. The footer adds a Study 03 privacy line: no model, no download, nothing uploaded.
- **Shared accessibility fixes made while checking Study 03.** A `<summary>` is at least 44 px
  tall at every width (padding 0.85rem, replacing the phone-only override); footer links get a
  44 px tap area through padding and negative margin; look buttons have an ink border when
  unselected and ink fill with paper text when selected; at 600 px and below the three study
  tabs become a three-column grid with the number stacked over the label, and the save button
  is full width. Cache-busters bumped to `v=15`.

## Consequences

- Study 03 works offline of any model, in a few milliseconds on a 256 px sample, and adds
  about 700 lines of pure code plus page wiring. `site/` grows only marginally; the YOLO26n
  download is unchanged.
- The suggestions are deliberately modest: they name a look, a reason and "Worth trying.", and
  the original may suit the photograph best. There is no colour score to misunderstand.
- Look recipes are simple and fixed; they are not a full photo editor (no sliders, no crop, no
  brush) and the saved JPEG is re-encoded at quality 0.92 at the working-copy size, not the
  original file size. Swatch names and percentages are approximate readings of a 256 px sample.
- If a recipe, threshold or wording changes, update `site/palette.js`,
  `tools/test-palette.mjs`, `wiki/specification.md` section 17, `wiki/design.md` and this note
  together.
