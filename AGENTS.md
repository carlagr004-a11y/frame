# AGENTS.md

Instructions for any AI coding agent (OpenCode, Claude Code, Codex, Cursor, Gemini CLI and others)
working in this repository. People can read it too.

## What this repository is

A starting point for a student project: a website, hosted for free on GitHub Pages, where AI runs on
the visitor's own device (in the browser, with WebGPU or WebAssembly). Projects differ widely: a
model the student trained on their own pictures, a small agent that steers a map, a chat guide with
the voice of an exhibition, a camera installation, a tool that turns a reference painting into
instructions, a searchable archive. Many combine several models with ordinary code.

The repository follows the [LLM wiki pattern](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f):

| Path | What it holds | Who writes it |
|---|---|---|
| `AGENTS.md` | this file: how to work here | the teacher; the student may change it |
| `handbook/` | shared lessons, current models, working example code (`examples/`, `snippets/`) | the teacher; read it and copy from it, do not rewrite it |
| `wiki/` | this project's memory: idea, design, decisions, experiments, models, datasets, log | you, the agent, together with the student |
| `raw/` | sources kept as they were found: research notes, model cards, design references | add new dated files or folders; never edit old ones |
| `site/` | the website that GitHub Pages publishes; at first an unstyled test page | you and the student |
| `training/` | notebooks, scripts and settings for training; datasets stay out of git by default | you and the student |
| `tools/` | `check-site.mjs` (checks before publishing) and `serve.mjs` (local web server) | keep them working |

## Who you work with

The students are artists, designers, architects and researchers. Most have never written code. They
use you to build something they could not build alone, and they want to understand what they made.

- The project belongs to the student: the idea, the content and the look. Ask about intent, audience
  and appearance before deciding them. When a choice is theirs, offer two or three options with a
  recommendation.
- Explain what you are about to do and why, in plain language, before larger changes. Define a
  technical term the first time it appears.
- Show results: start the local server, say which address to open and what they should see. Ask
  them to try it themselves.
- Ask which operating system they use before giving commands. Most use Windows. Give PowerShell
  commands on Windows and bash or zsh commands on macOS and Linux.
- Work in small steps that each end in something that runs. Commit after each step with a message that
  says what changed.

## Start of every session

1. Read `wiki/index.md`, `wiki/project.md` and `wiki/roadmap.md`, then the last five entries of
   `wiki/log.md`.
2. If `wiki/project.md` still says "empty template", the project has not started. Interview the student
   (questions in `handbook/workflow.md`), fill in `wiki/project.md`, and propose a roadmap with small
   milestones. The first milestone is always: publish the test page on GitHub Pages and open it on a
   phone. That proves the publishing path works before anything depends on it.
3. Continue with the first open item in `wiki/roadmap.md`, or with what the student asks for.
4. Before you work on a topic, read its handbook page. `handbook/index.md` lists them by task.

## Firm rules

These protect the student and keep the project working. Everything else is a default the student may
change.

1. Check that a model is current before you suggest it. Your training data is older than today, and
   agents tend to suggest models from two or three years ago (Stable Diffusion 1.5, YOLOv8, Llama 2,
   BERT, GPT-2, Whisper large-v2). Follow `handbook/choosing-models.md`: read
   `handbook/current-models.md`, then confirm on Hugging Face that nothing newer replaced it. Write the
   model, its version or commit, its license and the date you checked into `wiki/models.md`.
2. Start from working code. Before writing model, worker, download, agent or YOLO code from memory,
   look in `handbook/code.md` for an example or snippet and adapt it. Keep the exact library versions
   in import addresses (`@huggingface/transformers@4.3.2`, never `@latest`).
3. The design comes from the student (`handbook/design.md`). Collect their references and words in
   `wiki/design.md` before writing CSS, show them choices as screenshots, and avoid the generic look
   agents produce by default. Never reuse the look of the test page, the examples or AI Showcase.
4. Never put secrets in the repository or the website: no access tokens, API keys or passwords. Keep
   them in environment variables or `.env`, which `.gitignore` excludes. A GitHub Pages site is public,
   including its JavaScript.
5. Respect licenses and consent. Record the license of every model and dataset in `wiki/models.md` and
   `wiki/datasets.md`, credit them on the website, and follow `handbook/ethics-and-licenses.md` for
   pictures or recordings of people. If a license forbids what the student plans, say so first.
6. Never call something done without checking it. Run `node tools/check-site.mjs`, open the page
   through `node tools/serve.mjs` (never as a `file://` address), look at the browser console, and
   after publishing open the live address. Report what you checked and what you could not check.
7. Files over 100 MB never go into git, and the published site stays under 1 GB. Larger model files go
   to the Hugging Face Hub (`handbook/github-pages.md`).
8. Never delete or overwrite the student's data, datasets, trained models or notes without asking.

## Defaults

Use these unless the student or the project needs something else. When you depart from one, write a
short note in `wiki/decisions/` (template in that folder) so the next session knows why.

- Plain HTML, CSS and JavaScript modules, no build step; libraries from a CDN with exact versions. A
  build tool such as Vite is fine when the project outgrows this; the deploy workflow then needs a
  build step.
- Each model runs in its own Web Worker, so the page stays responsive.
- Large downloads start only on a click, after the page shows the size and the license.
- Every task longer than a second shows progress.
- Model output goes into the page with `textContent`, never `innerHTML`; for formatted Markdown use
  `handbook/snippets/markdown-safe.js`.
- WebGPU where the browser has it, WebAssembly otherwise, and the page says which one runs.
- The page works on a phone, with a keyboard, and with sufficient contrast, whatever its style.
- Python work uses `uv` and a virtual environment per project (`handbook/setup.md`).
- Text on the website and in the README follows `handbook/writing.md`.

## Keeping the wiki

The wiki is how the project remembers between sessions and between agents. Update it as you work.

- `wiki/log.md`: one entry per session or finished step, newest last, headed
  `## [YYYY-MM-DD] <kind> | <title>` with kind one of setup, research, design, data, train, build,
  test, publish, fix, decision. Say what changed and what you found out.
- `wiki/roadmap.md`: tick items when they work and were checked; add new items as they come up.
- `wiki/design.md`: the student's references, words, constraints and the design decisions.
- `wiki/experiments/`: one file per training run or comparison, from the template in that folder.
- `wiki/models.md` and `wiki/datasets.md`: every model and dataset, with source, version, license,
  size and check date.
- `wiki/decisions/`: one short note per choice that someone might question later.
- `raw/`: save researched sources as `raw/YYYY-MM-DD-topic.md` with their address, and design
  references in `raw/design/`; then update the wiki pages they affect. Never edit them afterwards.
- `wiki/index.md`: one line for every wiki page.
- `wiki/lessons.md`: problems met and how they were solved, written for other students. The teacher
  collects these to improve the handbook.

Now and then, check the wiki for contradictions, stale versions and pages missing from the index.

## When the handbook may be out of date

Handbook pages carry the date they were checked. If `handbook/current-models.md` is older than two
months, treat its picks as a starting point and look for newer models as `handbook/choosing-models.md`
describes. The student may get a newer copy of the handbook from the teacher; it replaces the
`handbook/` folder only. Never write project facts into `handbook/`; they belong in `wiki/`.

## Git and GitHub

- If the project is not yet a Git repository on GitHub, walk the student through `handbook/setup.md`
  and the steps in `README.md` instead of doing it silently.
- Commit often, with messages that say what changed ("Map shows cafes as circles").
- Pushing to `main` publishes the site through `.github/workflows/deploy.yml`. Tell the student before
  you push, and check the live site afterwards.
