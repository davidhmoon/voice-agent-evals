# Notes

A plain-English summary of every file, added step by step.

## Step 0: project setup

**.gitignore**
- Lists the files and folders git must never commit.
- Covers installed packages, the API key file, local database files and the private brief.
- It was created before the first commit, so none of these are in the history.

**.env** (local only, never committed)
- Holds the Claude API key as `ANTHROPIC_API_KEY`.
- Only server-side code reads it, through Node's built-in `--env-file` support.
- The browser app never sees this file or the key.

**DECISIONS.md**
- A running log of the choices made during the project.
- Starts with the date and time the clock started.
- Meant to be read alongside the code to explain why things are the way they are.

**NOTES.md**
- This file: three lines on each file added or changed, grouped by step.
- Updated at the end of every step, in the same commit as the code.
- Meant as a quick review sheet before the follow-up interview.

See it working: `git log --stat` and `gh repo view --web`
