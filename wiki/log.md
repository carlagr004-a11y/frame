# Log

Newest entries at the bottom. Each entry: `## [YYYY-MM-DD] <kind> | <title>`, kind one of setup,
research, data, train, build, test, publish, fix, decision.

## [2026-12-03] setup | Interview, project initialized, folder moved, tools installed

- Read `AGENTS.md`, `handbook/workflow.md`, `design.md`, `choosing-models.md`,
  `current-models.md`, `browser-ai.md`, `code.md`, `website.md`, `setup.md`, `github-pages.md`,
  `pipelines.md` and `ethics-and-licenses.md`.
- Interviewed the student. Decisions: visual report with score and tips; upload plus examples;
  photography learners on phone and laptop; 2-3 week deadline; core report only; YOLO26n with
  tap-to-correct; AGPL accepted; design from Aperture, Are.na and Kinfolk.
- Moved the project from `C:\Users\Admin#\Desktop\Frame\ai-project-handbook-main` to
  `C:\projects\frame` and moved the session there.
- Installed Git 2.56.1 and GitHub CLI 2.106.0. Node.js 26.14.0 was already present. `uv` is not yet
  installed; it is not needed for Milestone 1.
- Inspected the attached Colab notebook (41 cells, 24 MB with embedded images). Found two bugs: an
  incorrect distance formula in the visualisation and a filename substring match that sent the bird
  photo to the architecture prompt. The original notebook stays private.
- Recorded the project, design, models, datasets, experiment, decision and roadmap in `wiki/`. No
  website code has been changed yet.
- Next: finish GitHub sign-in, run the test page locally, make the first commit, publish to GitHub
  Pages and test on a phone.

## [2026-12-03] publish | Test page live on GitHub Pages

- Signed in to GitHub CLI as `carlagr004-a11y` (device flow, keyring storage; no token in the
  repository). Git author name is the GitHub username, email the private
  `364443436+carlagr004-a11y@users.noreply.github.com`.
- Made the first commit `4cb9cd8` (95 files, 0.7 MB) and created the public repository
  https://github.com/carlagr004-a11y/frame. Nothing private was committed: the Colab notebook and the
  test photographs stay outside the repository.
- Set Pages to publish from GitHub Actions (`build_type: workflow`) before the first push. The
  `Publish site` workflow ran in 20 seconds and succeeded.
- Checked the live address https://carlagr004-a11y.github.io/frame/ in the browser: page loads, no
  console errors. The test model downloaded 23.7 MB and reported similarity 0.65, computed on the
  graphics card in 5.2 seconds. Only console noise was Chrome's warning that `powerPreference` is
  ignored on Windows, which is harmless.
- What is left in Milestone 1: open the live address on the student's phone.

## [2026-12-03] test | Milestone 1 complete: phone runs the test model on WebGPU

- The student opened https://carlagr004-a11y.github.io/frame/ on their phone: "Similarity 0.65,
  computed on the graphics card in 1235 ms."
- This confirms three things at once: GitHub Pages serves the site on a phone, the 23.7 MB model
  download works over a mobile connection, and WebGPU is available on that phone. FRAME can rely on
  WebGPU with a WebAssembly fallback rather than assuming phones are slow.
- Milestone 1 is complete. Next: Milestone 2, preserving the experiments and writing the
  specification.
