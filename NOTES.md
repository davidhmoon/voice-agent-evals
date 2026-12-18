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

## Slice 1b: grade the saved call and show it on a screen

**server/grades/right-result.ts**
- The "right result" grade: lists every record field that differs after the call and compares that with `expected_changes`.
- Returns pass or fail, a one-line reason, and two lists: expected changes that are missing, and changes nobody expected.
- It never reads the conversation. It also skips a handoff's reason and summary, because the agent writes those.

**server/db.ts**
- Two SQLite tables, calls and grades, in plain SQL.
- `rebuildDatabase` empties them, loads every file in `calls/`, grades each call and stores both.
- The file `evals.db` is not committed, because it can always be rebuilt from `calls/` and `situations/`.

**server/api-types.ts**
- The shapes of the two answers the server sends to the app.
- The server and the app both import them, so a mismatch shows up in `npm run typecheck`.
- Types only: no server code ends up in the browser.

**server/index.ts**
- Rebuilds the database, then starts Express with the two routes, for this computer only.
- `/api/calls` lists every call with its grades. `/api/calls/:id` returns one call, its situation and its grades.
- It never talks to the AI, so it does not load the API key.

**server/situation.ts** (changed)
- Now also exports the type of one expected change.
- The grade and the app use it.
- Nothing about loading a situation changed.

**web/vite.config.ts**
- Runs the app on port 5173 and passes `/api` requests to the server on port 3001.
- The browser only talks to one address.
- If port 5173 is busy it stops with an error, so the address never changes quietly.

**web/index.html**
- The one HTML page the app is drawn into.
- Sets the browser tab title.
- Loads `main.tsx`.

**web/src/main.tsx**
- Starts React and sets up the two pages with react-router-dom.
- `/` is the calls page and `/calls/:id` is the call page.
- The header link goes back to the calls page.

**web/src/useApi.ts**
- A small hook that loads JSON and returns either the data or an error.
- Both pages use it.
- If the page changes before the answer arrives, the late answer is ignored.

**web/src/CallsPage.tsx**
- The table of calls: situation, agent version, time and one column per grade.
- Clicking anywhere on a row opens the call.
- The title is also a real link, so it works from the keyboard.

**web/src/PassMark.tsx**
- The pass or fail mark used on both pages.
- Uses a word and a symbol as well as a color.
- Takes one prop, `passed`.

**web/src/CallPage.tsx**
- Loads one call and puts the four sections in order.
- Shows a clear message if the call does not exist.
- Each section is its own file.

**web/src/GradeSection.tsx**
- Section (a): the grade, its reason and its details.
- Lists the expected changes that did not happen.
- Lists the unexpected changes, with the old and new value.

**web/src/SituationSection.tsx**
- Section (b): the test situation's title and id.
- Says whether a human is required.
- Lists the expected changes to the records.

**web/src/Conversation.tsx**
- Section (c): every line in order.
- Each action is shown above the reply it led to, with its input and its result or error.
- Errors are red. The last line says how the call ended.

**web/src/RecordsSection.tsx**
- Section (d): every clinic table before and after the call, side by side.
- A value that differs is highlighted on both sides, and a new row is highlighted in full.
- It compares the two copies itself, so the marks do not depend on the grade.

**web/src/styles.css**
- All the styling, in one plain CSS file.
- Light background, bordered tables, and one highlight color for changed values.
- No UI library.

**package.json** and **tsconfig.json** (changed)
- `npm run dev` starts the server and the app together, and stopping it stops both.
- The server restarts when its code, a saved call or a situation changes, so a new call shows up after a page refresh.
- The type check now covers the app as well as the server.

**DECISIONS.md** (changed)
- Added the "Slice 1" heading.
- Records why the call record keeps everything.
- The wording is David's own.

See it working: `npm run dev`, then open http://localhost:5173
