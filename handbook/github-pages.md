# Publishing on GitHub Pages

Checked on 2026-11-26.

## Turning it on

1. Push the repository to GitHub (public; Pages is free for public repositories).
2. On GitHub: Settings, Pages, Build and deployment, Source: "GitHub Actions".
3. Every push to `main` now runs `.github/workflows/deploy.yml`: it runs `tools/check-site.mjs` and
   publishes the `site/` folder. Watch it under the repository's Actions tab; a red cross means it
   failed, and the log says why.
4. The site appears at `https://<user>.github.io/<repository>/` a minute after the workflow finishes.

Use "GitHub Actions" as the source. The other option, "Deploy from a branch", only publishes the
repository root or a `docs/` folder and runs Jekyll over the files, which hides folders whose names
start with `_`.

With the GitHub CLI, the agent can check from the terminal: `gh run list` shows the last workflow
runs, `gh run view <id> --log-failed` shows why one failed.

## Limits

| Limit | Value | Consequence |
|---|---|---|
| One file in git | 100 MB (GitHub warns from 50 MB) | larger models go to Hugging Face |
| Published site | 1 GB | a few small models at most |
| Traffic | about 100 GB per month (soft limit) | fine for class projects |
| Deploy time | 10 minutes | no long build steps |
| HTTP headers | cannot be set | no multi-threaded WebAssembly (`browser-ai.md`) |
| Repository | public, or private with a paid plan | everything in it is visible, including its history |

Git keeps every version of every file. A 40 MB model committed ten times takes 400 MB in the history,
even if only the last version is published. Commit model files only when they change for a reason.

## Where model files live

| Model | Put it |
|---|---|
| Your own, under about 50 MB (a YOLO26n export is about 10 MB) | in `site/models/`, committed to git |
| Your own, larger | in your own Hugging Face model repository, loaded from there |
| Someone else's | load it from its Hugging Face repository, pinned to a commit |

To upload to Hugging Face: create a model repository on huggingface.co (New, Model), then

```bash
uvx hf upload <user>/<model-name> path/to/model.onnx model.onnx
```

and load it from `https://huggingface.co/<user>/<model-name>/resolve/<commit>/model.onnx`. Hugging
Face allows other websites to load public files. Write a model card (README.md in that repository) with
the training data, the license and the limits.

## Problems seen before

- The site shows a 404 page: Pages is not switched on, the workflow failed, or the address is missing
  the repository name.
- Works locally, missing online: the file name's case differs (`Model.onnx` versus `model.onnx`).
  Windows and macOS ignore case, GitHub Pages does not. `tools/check-site.mjs` finds these.
- Works locally, missing online: a link starts with `/`. Use relative links.
- Works locally, fails online with "offset is out of bounds" or a broken progress bar: own download
  code trusted `Content-Length` (`browser-ai.md`).
- An old version keeps appearing: the browser cached it. Reload with Ctrl+Shift+R (Cmd+Shift+R on a
  Mac) or open a private window.
