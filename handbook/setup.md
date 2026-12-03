# Setting up your computer

Checked on 2026-11-26. Versions change; install the current version of each tool unless a page names
an exact one.

## What you need

| Tool | What it does | Needed for |
|---|---|---|
| Git | saves versions of your project and sends them to GitHub | everything |
| A GitHub account | stores the project online, publishes the website | everything |
| Node.js (LTS version; 26 on 2026-11-26) | runs `tools/serve.mjs` and `tools/check-site.mjs` | the website |
| Chrome or Edge | the browser with the best WebGPU support for testing | the website |
| A coding agent (OpenCode, Claude Code, Codex or another) | writes and runs code with you | everything |
| An editor, for example Visual Studio Code | lets you read and change files yourself | optional, recommended |
| uv | installs Python and Python packages, one separate environment per project | training on your own computer |
| GitHub CLI (`gh`) | lets the agent create repositories and check publishing from the terminal | optional |

Training in Google Colab or Kaggle needs only a browser and a Google or Kaggle account.

## Windows

Open PowerShell (Start menu, type "PowerShell") and install with winget, which comes with Windows 10
and 11:

```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id astral-sh.uv -e
winget install --id Microsoft.VisualStudioCode -e
winget install --id GitHub.cli -e
```

Close and reopen PowerShell afterwards, so it finds the new programs. Check with `git --version`,
`node --version` and `uv --version`.

Things that differ on Windows:

- Paths use backslashes (`site\models`); Git, Node and Python accept forward slashes too.
- Avoid spaces and non-Latin characters in project folder names, and keep projects out of OneDrive
  folders (Documents and Desktop are often synced), because syncing locks files during training.
- If PowerShell refuses to run a script ("running scripts is disabled on this system"), run
  `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.
- Long paths: Python packages sometimes exceed the old 260-character limit. Keep the project near the
  top of the drive (for example `C:\projects\my-project`).
- Line endings: `.gitattributes` in this repository makes Git store files with Unix line endings, so
  scripts work on every system.

## macOS

Open Terminal (Applications, Utilities). Install the Apple command-line tools, which include Git:

```bash
xcode-select --install
```

Then install Node.js LTS from https://nodejs.org and uv:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

With Homebrew installed, `brew install node uv gh` does the same.

## Linux

Use your distribution's packages for Git (`sudo apt install git` on Ubuntu), Node.js LTS from
https://nodejs.org or through a version manager such as fnm, and uv with the same install script as on
macOS.

## Git and GitHub, once

```bash
git config --global user.name "Your Name"
git config --global user.email "the-email-of-your-github-account@example.com"
gh auth login
```

`gh auth login` opens the browser to connect your GitHub account. Without `gh`, Git asks for your
login the first time you push; GitHub Desktop is another way to sign in.

## Python for training (uv)

uv installs the Python version a project needs and keeps its packages in a `.venv` folder inside the
project, so projects do not break each other. The same commands work in PowerShell and in Terminal:

```bash
cd training
uv venv --python 3.12
uv pip install ultralytics
uv run python train.py
```

`uv run` uses the project's environment without activating it. Python 3.12 is the safe choice in
late 2026, because training libraries support it first.

### PyTorch and the graphics card

Most training tools need PyTorch, and PyTorch comes in a different build for each kind of graphics
card. A wrong build trains on the processor, many times slower, without any error message.

- NVIDIA on Windows or Linux: install the CUDA build. `uv pip install torch torchvision
  --torch-backend=auto` picks it from your driver. Or copy the command from
  https://pytorch.org/get-started/locally/ (torch 2.15.0 offered CUDA 13.2 and 13.4 builds for
  Windows on 2026-11-26). Update the NVIDIA driver first.
- Apple silicon Mac: the normal build uses the graphics cores through "MPS". MLX (Apple's own
  framework) is often faster for language models.
- AMD or Intel graphics, or no graphics card: training large models locally is slow or unsupported.
  Use Colab or Kaggle (`training/overview.md`).

Check which device PyTorch sees:

```bash
uv run python -c "import torch; print(torch.__version__, torch.cuda.is_available(), torch.backends.mps.is_available())"
```

On an NVIDIA computer the second value must be `True`, on a Mac the third.

## Hugging Face account

Many models and datasets live on https://huggingface.co. You need an account to upload your own model
or to download "gated" models (those that ask you to accept terms). Create an access token under
Settings, Access Tokens, and log in once with `uvx hf auth login`. The token stays on your computer;
never put it in the project.
