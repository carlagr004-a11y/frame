# Working with a coding agent

Checked on 2026-11-26.

## Which agents read these instructions

OpenCode, Codex and Cursor read `AGENTS.md` by themselves. Claude Code reads `CLAUDE.md`, which in
this repository points to `AGENTS.md`. With any other agent, start the first message with "Read
AGENTS.md". In OpenCode, `/init` can rewrite `AGENTS.md` for you; do not run it here, because this
file is already written for your project.

## Asking for things

- Describe what you want to see or do, not how to code it: "When I type a neighbourhood, move the map
  there and mark the libraries."
- Give examples: a sketch, a screenshot of a site you like, three sample pictures, a sample of the
  text you want out.
- One request at a time. "Add the edge layer" and then, once it works, "now the colour palette".
- Ask for explanations whenever you want them: "Explain what you just changed as if I had never
  programmed." You will need to explain your project at the end.
- Ask the agent to check its work: "Start the server and tell me what I should see." Then look
  yourself.

## When something breaks

1. Copy the full error text (from the terminal or from the browser console: right-click the page,
   Inspect, Console) and paste it to the agent. A screenshot helps for visual problems.
2. If the agent tries the same fix twice without success, stop it. Ask it to write what it tried into
   `wiki/log.md`, then start a new session and say "Read the wiki; the last entry describes a problem
   we could not fix."
3. Look in `troubleshooting.md`; many errors have happened before.
4. Go back to the last working state with Git (below) and try a different route.

Long sessions fill the agent's memory (its context window) and it starts to forget earlier
instructions. A new session that starts from the wiki often works better than a long one.

## Safety

- The agent runs commands on your computer. Read what it wants to run before you approve, and ask if a
  command deletes or moves files you care about.
- Never paste passwords or access tokens into the chat. If a tool needs a Hugging Face token, put it in
  an environment variable or in `.env` yourself.
- The agent can be wrong about facts, especially versions and model names. `choosing-models.md`
  describes how to check.

## Git in short

Git keeps every saved state ("commit") of your project, so you can always go back. GitHub stores a
copy online and publishes the site.

| You want to | Command |
|---|---|
| See what changed | `git status` |
| Save the current state | `git add -A` then `git commit -m "What changed"` |
| Send it to GitHub (and publish) | `git push` |
| Get changes made elsewhere | `git pull` |
| See earlier states | `git log --oneline` |
| Throw away changes since the last commit | `git restore .` (careful: this cannot be undone) |
| Undo a commit that was already pushed | `git revert <commit id>` |

These commands are the same in PowerShell, Terminal and bash. If you prefer buttons, GitHub Desktop
(Windows and macOS) does the same things.

Ask your agent to commit after each working step. Then a failed experiment costs you one step, never
the project.
