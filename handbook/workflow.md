# From an idea to a published site

## Questions for the first session

The agent asks these before writing code and records the answers in `wiki/project.md`. Short answers
are fine; "I don't know yet" is an answer too.

1. What should a visitor be able to do on the site, in one or two sentences?
2. What goes in (a photo, a drawing, a text, a sound, the webcam) and what comes out (boxes on the
   picture, a label, a new picture, written instructions, a score)?
3. Who is it for, and on which devices will they open it (phone, laptop, a gallery screen)?
4. Does a model exist that already does this, or does it need your own data? What data do you have,
   or could you collect, and who holds the rights to it?
5. Which computer do you train on: its operating system, graphics card and memory? (Windows: Settings,
   System, Display, Advanced display, or Task Manager, Performance. macOS: Apple menu, About This Mac.)
6. What should it look and feel like? Collect pictures, sites, posters, sketches and words
   (`design.md`); they go into `wiki/design.md` and `raw/design/`.
7. When is it due, and what must be ready by then?

## Phases

Each phase ends with something that works and a log entry. Phases overlap; small projects skip some.

1. Publish the test page. Before any project work, push the folder to GitHub and open the test page
   on GitHub Pages and on a phone. This catches account and settings problems while nothing depends on
   them yet.
2. Try existing models. Run the current models for the task (`current-models.md`) on your own
   examples, in a notebook, a local app, a Hugging Face Space or a quick test page. Write down where
   they fail. The failures tell you whether you need training at all, and what your data must cover.
3. Collect and prepare data (`training/datasets.md`). Start small: 20 to 50 examples show whether the
   idea works before you label 500.
4. Train (`training/overview.md`). Run a short training first to check the whole path, then the real
   one. Record every run in `wiki/experiments/`.
5. Export and test the model outside the website: same inputs, compare outputs with the training
   tool's own predictions.
6. Design with the student (`design.md`): references, two or three directions, a choice. Then build
   the website around the model: input, progress, result, explanation, credits.
7. Test (`testing.md`) on at least two browsers and a phone, then publish and test the live address.
8. Document: README with what it does, how it was made, the model and dataset licenses, and the
   limits you found.

## What finished means

- The live site opens on a phone and a laptop, and the main task works on both (or the page says why
  a device cannot run it).
- `node tools/check-site.mjs` passes.
- The browser console shows no errors during normal use.
- The page names each model, its license, the dataset and its source.
- The README explains the project to someone who has not seen it, and `wiki/` describes how it was
  made and what was learned.
- Nothing secret, private or unlicensed is in the repository's history.

## Scope

Projects grow. A site that does one thing reliably is better than one that does four things half. When
a new idea comes up, the agent adds it to the roadmap as a later item and finishes the current one
first.
