# Building the website

## Files

The test page in `site/` uses plain HTML, CSS and JavaScript modules. GitHub Pages serves the folder
as it is; there is no build step to break. A project usually grows into:

| File | Holds |
|---|---|
| `site/index.html` | the page: content, controls, the places where results appear |
| `site/style.css` | the look, from the student's design (`design.md`) |
| `site/main.js` | what happens on the page: controls, showing results, messages to the workers |
| `site/worker.js` (one per model) | the model: loading it and running it |
| `site/lib/` | snippets copied from `handbook/snippets/` |
| `site/models/`, `site/data/` | your own small model files (under 100 MB each) and data files |

More pages are more HTML files (`site/about.html`), linked from `index.html`. Use relative links
(`./about.html`, `./models/best.onnx`), never ones starting with `/`: the site lives at
`https://<user>.github.io/<repository>/`, so `/models/best.onnx` points outside it.

A build tool (Vite) becomes worth it when the project uses many npm packages or several developers.
Then the deploy workflow needs `npm ci` and `npm run build`, and it publishes `dist/` instead of
`site/`.

## What every AI page needs

1. A sentence on what the page does and what the visitor should try.
2. An input: a file picker or drop zone, the camera, the microphone, a text field, a map, a drawing
   area. Always offer an example, so the page works without the visitor's own files.
3. A model button that names the size and license before downloading.
4. Progress for anything slower than a second: the download, the model loading, each computation.
5. The result, and the input next to it so the visitor can compare.
6. Limits: what the model gets wrong, what it was trained on, that results are guesses. Gaze Analyst
   calls its detections "hypotheses to be read critically".
7. Credits: model, dataset, licenses, your name.
8. Errors in words a visitor understands ("This browser has no WebGPU, so the model runs on the
   processor and takes about 20 seconds"), never only in the console.

## Showing results

- Pictures: draw on a `<canvas>` over or next to the input. Models work at a fixed size (YOLO26 at
  640 x 640 with grey bars, called letterboxing), so coordinates must be converted back to the
  picture's size. Let visitors open a result large and save it (`snippets/files.js`).
- Text: stream it as it is written, so the visitor sees progress; format Markdown only through
  `snippets/markdown-safe.js`.
- Maps: markers and areas from the results, with the data's source credited (`data-and-maps.md`).
- Sound: play it, and show what was heard or said as text too.
- Agents: show each tool call and result, so visitors see what the model asked for.

## Phones and accessibility

The look is the student's (`design.md`); these requirements hold for every look. Check from a
320-pixel-wide phone upwards, in portrait and landscape.

- Text contrast at least 4.5 to 1 against its background; buttons and their borders at least 3 to 1.
- Every control works with the keyboard (Tab, Enter, Space) and has a visible focus outline.
- Buttons and links at least 24 by 24 pixels; 44 is better on phones.
- Pictures have `alt` text; results that appear later are announced with `aria-live="polite"`.
- Respect `prefers-reduced-motion` (no needless animation) and `prefers-color-scheme` (dark mode),
  or at least keep text readable in both.
- Real `<button>` elements for actions and `<label>` elements for inputs.

Chrome's Lighthouse (Inspect, Lighthouse) and the free axe DevTools extension list most problems.

## Text on the page

Keep explanations short and concrete, and follow `writing.md`. If the site has several languages,
keep all text in one file per language instead of spreading it through the code.
