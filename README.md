# AI project handbook

A starting point for building your own AI project as a website: a model you trained or chose runs in
the visitor's browser, on their own device, and GitHub Pages hosts the site for free. You build it
together with an AI coding agent such as OpenCode, Claude Code or Codex.

The folder holds:

- `handbook/`: lessons from earlier projects, for you and your agent. Which models are current, how to
  train them, how to run them in a browser, how to publish, what usually goes wrong, and working
  example code.
- `wiki/`: your project's own notebook, which your agent keeps up to date as you work.
- `site/`: an unstyled test page that checks your device and runs one small model. It becomes your
  project.

`AGENTS.md` tells the agent how to use all of this. You do not need to read it, but you may change it.

## Start a project

1. Unzip the folder somewhere without spaces or special characters in its path, outside OneDrive or
   iCloud folders (for example `C:\projects\my-project` or `~/projects/my-project`). Rename the folder
   to your project's name.
2. Install the tools for your computer: `handbook/setup.md` lists them for Windows, macOS and Linux.
3. Create a free account on [github.com](https://github.com).
4. Open the folder in your coding agent and write something like:

   > Read AGENTS.md. I want to start my project. Interview me about my idea, then help me put this
   > folder on GitHub and publish the test page.

   The agent will run `git init`, create a public repository on GitHub (GitHub Pages is free for
   public repositories) and push the folder there. You can also do this with GitHub Desktop: "Add an
   existing repository", then "Publish repository" with "Keep this code private" unticked.
5. In your repository on GitHub, open Settings, then Pages, and set "Source" to "GitHub Actions". The
   next push publishes the site at `https://<your-user-name>.github.io/<repository-name>/`.

## Continue a project

Open the folder in your agent and write "Read AGENTS.md and continue with the roadmap", or describe
what you want to do next. The agent reads the wiki to find out where you stopped.

## Run things on your computer

```bash
node tools/serve.mjs
```

Then open http://localhost:8000 in Chrome or Edge. Opening `site/index.html` by double-clicking it does
not work, because browsers block workers and model downloads from `file://` pages.

The working examples in the handbook:

```bash
node tools/serve.mjs handbook/examples
```

Before you publish:

```bash
node tools/check-site.mjs
```

## A newer handbook

AI models change every few months. When your teacher hands out a newer version, replace only the
`handbook/` folder; your `wiki/`, `site/` and `training/` folders stay as they are.

## For the teacher

Make the ZIP for students from the repository, without the Git history:

```bash
git archive --format=zip --prefix=ai-project/ -o ai-project.zip HEAD
```
