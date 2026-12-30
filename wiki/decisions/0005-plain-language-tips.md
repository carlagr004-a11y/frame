# 0005: Plain-language tips with a warm opener

Date: 2026-12-30

## Context

After the individual, measured tips went live (decision 0004), the student tried them on their
phone. They found the photo-specific advice more useful, but the wording — percentages, distances,
tone points, mirror-match scores — felt too technical for everyone. They asked for suggestions
anyone can understand, with individual ones starting warmly, like "it's a very strong start, but
you could still improve this or that". Some general suggestions may stay theoretical.

Options considered:

- Simplify the numbers by rounding them (for example "about 16%" instead of "16.2%"). Rejected:
  the tips would still read like measurements, and the breakdown already holds the exact numbers.
- Remove the individual tips and return to general advice. Rejected: the student liked having
  suggestions about their own photograph.
- Keep the same rules, thresholds and tip slots, but rewrite the individual suggestions in
  everyday words with a band-based opener (chosen). The breakdown, measurement lines, scoring and
  general/theoretical lines stay as they are.

## Decision

- **Numbers stay in breakdown and measurements, not in tips.** Study 01 tips no longer mention
  `%`, diagonal distance, frame width/height, tone points or match scores. Study 02 tips contain
  no digits at all.
- **Plain moves (Study 01).** `shareWords(fraction)` turns a move into everyday amounts: under
  1.5% left out, then "a touch", "a little", "about a tenth", "about a sixth", "about a fifth",
  "about a quarter", "about a third", "nearly half". Horizontal moves say "to the left/right"
  (fractions add "of the picture"); vertical moves say "up/down" (fractions add "of the way").
  Example: "about a sixth of the picture to the left and a touch up".
- **Warm openers.** The first individual suggestion starts with `suggestionOpener(total)`:
  - Study 01: `>= 80` "It's a very strong start, but you could still"; 60-79 "It's a good start,
    and you could"; 40-59 "It's a workable start, and you could"; below 40 "It's a tricky frame,
    but you could". Point mode maps `placement / 60 * 100` onto the same bands.
  - Study 02: `>= 85` "It's a very strong start, but you could still"; 70-84 "It's a good start,
    but you could"; 50-69 "It's a promising start, but you could"; below 50 "It's a tricky picture
    to balance, but you could".
  - The second individual suggestion starts "You could also ...". In Study 02, when the light is
    already balanced the tone line is a positive statement with no opener, and the crop or third
    suggestion starts "To make the mirror even stronger, you could ...".
- **What stays theoretical.** Study 02's first line (the band description, including the
  loose-symmetry sentence for 40-49), the general principles kept for single problems below 80 in
  Study 01, the experiment and "Keep this framing" lines, the no-detection explanation and both
  closing reminders remain general advice.
- **Wording specific to the studies.**
  - Study 01 strengths: "Your subject sits close to the {nearest} sweet spot — the spot is just
    {move} from your subject." / "right on the {nearest} sweet spot"; comfortable share of the
    picture; breathing room on every side with the closest edge named; frame-filling and
    small-subject lines as before (without percentages).
  - Study 01 problem actions: move/nudge the subject onto the named sweet spot or centre it on
    purpose; step closer or crop in (with the linear factor "about 1.8 times wider and taller"
    kept for very small subjects); step back or wider crop; give the subject a little more room at
    the named tight edges; frame-filling explains that size and breathing room are not judged.
  - Study 02 tone: balanced light is a positive line; otherwise the tip says to match the colour
    on both sides, or to even out the light and names which half is brighter ("a little",
    "clearly" or "much" brighter), with darkening/brightening while editing, or shading one side
    when taking the picture. A no-means fallback stays general.
  - Study 02 location: if a shifted mirror line was found, crop "a small sliver", "a strip" or "a
    wider strip" off the opposite edge because the line sits "a tiny bit", "a little" or "a fair
    bit" to one side of centre; otherwise recompose or crop toward the strongest third; otherwise
    descriptive lines for a mirror that holds up top to bottom, is faint throughout, or is fairly
    even.
- **Safety and tone tests.** The test suites now reject digits in Study 02 tips, `%`, "diagonal",
  "tone points", "mirror match", "out of 1", confidence, "you must" and "this is wrong" in Study
  01 tips, and check openers by score band.

## Consequences

- Reports keep their shape (four tips in box/normal-detail mode, three in point mode and low
  detail, two with no detection) and keep the general/theoretical voice alongside the individual
  one.
- The tips are shorter and easier to read on a phone; the exact measurements remain one section
  away in Breakdown and Measurements, labelled in the technical units.
- `shareWords`, the openers and the lead phrase are display helpers only: scoring, thresholds and
  measured fields are untouched, so calibration tables in the specification stay valid.
- If the wording or band thresholds feel off in testing, change `site/composition.js`,
  `site/symmetry.js`, both test scripts, `wiki/specification.md` (sections 9 and 16.5) and this
  note together.
