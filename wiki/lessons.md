# Lessons

Problems met in this project and how they were solved, written so that another student could avoid
them. The teacher collects these to improve the handbook.

## A filename substring sent a photo to the wrong prompt

The architecture run stored prompts in a dictionary keyed by photo name and looked them up with a
partial name. The key `"13.32.59"` also matched the kingfisher photo `"13.32.593"`, so a bird was
asked about arches and columns. Fix: match the exact filename, and stop with a clear error listing
any photo that has no prompt. Never match user files by substring.

## A drawing showed a different distance than the table

The table computed `sqrt(dx^2 + dy^2)`. The title on the drawn image recomputed it as
`sqrt(dx^2 + dy)`, missing a square and the square root. The table was right, the picture was wrong,
and nobody noticed until the code was read line by line. Fix: compute a value once, store it, and let
every display use the stored value.

## A notebook grew to 24 MB because of embedded pictures

Colab keeps every shown image inside the `.ipynb`. Five phone photos with plots turned a small
experiment into a file too large to commit and impossible to publish safely. Fix: keep the original
private, commit a code-only copy with outputs cleared, and record the results as a table in the wiki.

## "300 objects" on a phone because NaN passed every comparison

The detector's end-to-end output always has 300 rows, one per possible object. Empty rows have a
score of 0, so the code skipped them with `if (score < threshold) continue;`. On one phone's graphics
card the half-precision model returned `NaN` ("not a number") instead of scores. Every comparison
with `NaN` is false, so `NaN < 0.25` was false too, and all 300 rows were drawn as objects.

Fix: require a real probability, `Number.isFinite(score) && score >= 0 && score <= 1`, before
accepting a row. On top of that, the worker now checks the whole output, and if the graphics card
produced nonsense it rebuilds the session on the processor and runs again, telling the visitor. A
plausibility check catches finite but meaningless results (250 or more objects at 0.25 confidence).

Lesson: when a value comes from a model or a device, test that it is a number before comparing it.
`NaN` silently defeats every filter written as `value < limit`.

## A test page is worth publishing before the real work

The first milestone published the handbook's test page and ran a small model on a phone. It found no
problems, but it proved the whole path (Git, Actions, Pages, phone, WebGPU) while nothing depended on
it. If it had failed later, the failure would have been mixed up with the project's own bugs.

