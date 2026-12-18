# Standing rules

These apply to every step of this project.

1. Stack: TypeScript everywhere. React with Vite for the app, Express for the server, better-sqlite3 with plain SQL for the database. No other framework.
2. Code style: plain functions and small files. Every file starts with a short comment saying what it is for.
3. Libraries: use what is in package.json. vitest may be added for tests. If something else is truly needed, make the simplest reasonable choice without stopping to ask, and say so in the summary.
4. The API key is in .env as ANTHROPIC_API_KEY. Only server-side code reads it. Never print it, never commit it, never put it in browser code.
5. Models: claude-haiku-5-5 for the agent and the AI patient. claude-sonnet-5-5 for the AI grader. Do not change these names.
6. Every call ends when the patient hangs up or after 12 turns.
7. Saved calls are never edited. Grades are recomputed from the saved calls.
8. Made-up data only. No real patient, provider or insurer information anywhere.
9. The _brief folder is never committed.
10. Do only the step asked. Add nothing that was not asked for.
11. After each step: stop and summarize in plain English, three lines for each file added or changed, then a line saying how to see it working, then any choices I should know about. Append the same summary to NOTES.md.
12. Commit and push after every step, with NOTES.md in the same commit.
13. DECISIONS.md and LOG.md are in my words. When I give text for them, add it word for word.
14. Use plain words in everything a person reads: the app, the notes, and the reasons grades give.

NOTES.md describes every file. Read it before changing code if you are unsure where something lives.

## Also

- No classes and no ORM: plain objects as well as plain functions.
- Read .env with Node's built-in .env support.
- Read the installed SDK's types before writing code against it.
- On small details, make the simplest reasonable choice without stopping to ask.
