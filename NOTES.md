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

## Slice 1a: one call in the terminal

**package.json** (and package-lock.json, which npm writes)
- Lists the installed packages: the Anthropic SDK and zod, plus tsx, TypeScript and Node types for development.
- `npm run call -- <situation id>` runs one call. Node's `--env-file` option loads the key from `.env`.
- `npm run typecheck` checks the types without running anything.

**tsconfig.json**
- TypeScript settings, with strict checking on.
- tsx runs the code directly, so nothing is compiled to disk.
- Imports name the real file (`./clinic.ts`), the same style the Vite template uses.

**server/records.ts**
- The shapes of the clinic's records: patients, appointments, slots, prescriptions and pharmacies.
- Zod checks them when a situation is loaded, and the TypeScript types come from the same definitions.
- Adds two lists the actions fill in: refill requests and handoffs to staff.

**server/clinic.ts**
- `buildClinic` copies a situation's starting records, so every call starts clean.
- The seven actions are plain functions inside it, and each returns a result or an error.
- The records are private to that function, so only the actions can change them. `snapshot()` gives out a copy.

**server/tools.ts**
- Describes each action to the model: name, purpose and required inputs.
- Checks the model's inputs with zod before running an action, because a model can send anything.
- Bad inputs and unknown action names come back as errors the agent can react to, not crashes.

**server/call-record.ts**
- The shape of a saved call: turns, actions, records before and after, and how it ended.
- Each agent turn carries the actions taken before that reply.
- The same turns are passed to the agent during the call, so there is one format, not two.

**server/agent.ts**
- The stand-in AI, version A: a short system prompt and claude-haiku-5-5.
- `runAgent` asks the model, runs any actions it wants, returns the results, and repeats until it answers in plain text.
- It is the only file that talks to the AI. It stops with an error after 10 model calls for one reply.

**server/situation.ts**
- The shape of a test situation file.
- `loadSituation` reads one from `situations/` and checks it, so a typo fails straight away.
- `expected_changes` lists every field that should differ. Anything not listed must stay the same.

**server/runner.ts**
- Plays the scripted patient's lines against the agent and builds the call record.
- The last scripted line is the hang-up signal, so the agent does not answer it.
- Without a hang-up, the call stops after 12 turns. One turn is a patient line plus the agent's reply.

**server/run-call.ts**
- The terminal command: runs one call, prints it and saves it.
- Saves to `calls/`, with the start time, situation and agent version in the file name.
- Refuses to overwrite an existing file, because saved calls are the originals.

**situations/reschedule-simple.json**
- Nora Whitfield (made up) moves an appointment to Tuesday, January 19 at 2:30 PM.
- Includes near misses: an open slot 30 minutes earlier, and the same time with another provider.
- "Today" is fixed at 2027-01-11, so the situation means the same thing whenever it runs.

**calls/2026-12-18T21-46-11-141Z_reschedule-simple_A.json**
- The first real call, saved exactly as it happened.
- The records changed in the three expected ways and no others.
- The agent moved the appointment without reading the details back first, so the patient's "go ahead" came after the change.

See it working: `npm run call -- reschedule-simple` (makes real API calls and saves a new file each time)
