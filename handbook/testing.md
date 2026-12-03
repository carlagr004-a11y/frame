# Checking that it works

An agent writes code that looks right and fails in a browser it never opened. These checks catch most
of that. The agent runs the automatic ones itself and asks the student to do the ones that need a
person or a second device.

## Automatic

```bash
node tools/check-site.mjs
```

It checks the `site/` folder for:

- files over 50 MB (warning) and 100 MB (error)
- links and imports to local files that do not exist, including differences in upper and lower case
- links that start with `/`, which break on GitHub Pages
- CDN imports without an exact version
- text that looks like an access token or key
- a missing `index.html` in `site/`, and a missing `README.md`

The deploy workflow runs the same script and refuses to publish when it reports an error.

## In the browser, on your computer

1. `node tools/serve.mjs`, then open http://localhost:8000.
2. Open the console (right-click, Inspect, Console). It must stay free of red errors while you use the
   page.
3. Run the main task with the example input and with one of your own files.
4. Reload: downloaded models should load from the cache, without a second download.
5. In Chrome, open the device toolbar (Inspect, then the phone icon) and try the page at 360 pixels
   wide.
6. Use the page with the keyboard only: Tab through it, start the task with Enter or Space.
7. If WebGPU is used, test the WebAssembly fallback too. The test page switches to it when the
   address ends in `?wasm` (http://localhost:8000/?wasm); keep such a switch in your own pages.

## After publishing

1. Open the live address in a private window.
2. Run the main task there; compressed downloads and case-sensitive file names only fail online.
3. Open it on a phone, and in a second browser (Safari or Firefox if you developed in Chrome).
4. Ask someone who has not seen the project to use it without help, and watch where they hesitate.

## Testing a trained model

- Keep a few test files that were not used in training, with what the right answer is.
- Before building the page, compare the browser version's answers with the training tool's answers on
  the same files. Small numeric differences are normal; different labels or boxes in different places
  mean the pre-processing differs (picture size, colour order, normalisation).
- Write the results into `wiki/experiments/`.

## Optional automated browser tests

For larger projects, Playwright (`npm init playwright@latest`) can open the page in Chromium, Firefox
and WebKit, click through it and fail when the console shows an error. AI Showcase runs such tests
with a stand-in model, because real models are too large for automated runs.
