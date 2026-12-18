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

## Slice 2: clinic policy, nine situations, an AI patient and a full run

**policy/clinic-policy.md**
- The clinic's seven rules for its phone assistant, in plain words.
- Every situation points to the rules that matter by number.
- Version A is not given this file. Its instructions did not change.

**server/policy.ts**
- Reads the numbered rules out of the policy file.
- The app uses it to show each rule's text, not just its number.
- The written file stays the only copy of the policy.

**situations/** (nine files; reschedule-simple.json changed, eight new)
- Each file says who is calling, what should change, what must be right, and who is hurt if it goes wrong.
- Two ordinary, six hard and one control. Each hard one has a single twist in the middle of the call.
- The records include near misses, such as a second pharmacy with the same name.

**server/situation.ts** (changed)
- The new situation format, checked with zod. A misspelled or unknown field is refused.
- The patient is either a script or an AI patient with an opening line, goal, facts, behavior and hang-up rule.
- Also makes a fingerprint (SHA-256 hash) of a situation file's exact text.

**server/records.ts** (changed)
- Pharmacies now have an address.
- Every situation has to supply one.
- Nothing else about the records changed.

**server/clinic.ts** (changed)
- New action `find_pharmacies(name)`: returns every match with its id, name and address.
- Supports one planted problem: a slot listed as open that is taken at the moment of booking.
- When that happens the clinic marks the slot taken, returns an error and leaves the appointment alone.

**server/tools.ts** (changed)
- Offers `find_pharmacies` to the agent as a tool.
- Inputs are checked the same way as for the other actions.
- Version A therefore has one more tool than it had in slice 1.

**server/patient.ts**
- Plays the patient with claude-haiku-5-5, using only the situation's patient section.
- It sees only what was said. The agent's actions and the clinic's records are hidden from it.
- Each answer is a line plus a separate hang-up field, so the end of the call is never guessed from the words.

**server/runner.ts** (changed)
- Uses the script when a situation has one, and the AI patient otherwise.
- Passes the planted problem to the clinic, and saves the situation's fingerprint in the call record.
- The 12-turn limit still applies to both kinds of patient.

**server/run-all.ts**
- The command `npm run run -- --agent A --repeats 2`: plays every situation, four calls at a time.
- Saves each call under `calls/<run id>/`, with a `run.json` describing the run.
- A call that breaks is saved as a small `.error.json` file, and the run keeps going.

**server/save.ts**
- Saves a JSON file and refuses to overwrite one that exists.
- Used by both the single-call and the full-run commands.
- Also turns a time into text that is safe in a file name.

**server/run-call.ts** (changed)
- Still runs and prints one call.
- Saving moved to `save.ts`, so both commands share it.
- The call is still saved directly in `calls/`, outside any run.

**server/call-record.ts** (changed)
- The call record now has `situation_hash`. It is optional because the first saved call does not have one.
- Adds the shape of `run.json`.
- Adds the shape of an error file.

**server/grades/right-result.ts** (changed)
- When `human_required` is true, a handoff to staff counts as an expected change.
- Any handoff will do, and its wording is still not read.
- When it is false, any handoff counts as unexpected, so needless handoffs fail.

**server/db.ts** (changed)
- New tables: `runs`, and `errors` for calls that broke. Calls now have a `run_id`, empty for single calls.
- Rebuild reads each folder in `calls/` as a run, and loose files as single calls.
- Counts the passes for each run and grade in SQL.

**server/api-types.ts** and **server/index.ts** (changed)
- New routes: `/api/runs` lists runs with pass counts, and `/api/runs/:id` groups one run's calls by situation.
- A call now comes with its policy rules, and whether its situation file has changed since.
- The server now stops with an error if its port is taken. Before, it wrongly said it was ready.

**web/src/RunsPage.tsx**
- The new home page: one row per run, with version, time and pass counts.
- Calls that broke get their own column, so they are never hidden.
- Clicking a row opens the run.

**web/src/RunPage.tsx**
- One row per situation: difficulty, severity, what it targets, passes and links to each call.
- Situations with a failed or broken call come first, most severe at the top.
- The order is worked out in the page, from the data the server sends.

**web/src/SituationSection.tsx** (changed)
- Shows all the new situation fields, including what the AI patient was told.
- Shows a note when the situation file has changed since the call.
- For the first saved call, which has no fingerprint, the note says we cannot tell.

**web/src/CallPage.tsx**, **CallsPage.tsx**, **GradeSection.tsx**, **main.tsx** and **styles.css** (changed)
- The call page links back to its run. The list of all calls moved to `/calls`.
- A new row in the grade details now reads "was added" or "should have been added".
- The agent's line breaks are kept in the conversation, so calls are easier to read.

**package.json** (changed)
- Adds `npm run run`.
- `npm run dev` now also notices calls saved inside run folders.
- No new packages.

**DECISIONS.md** (changed)
- One more entry under "Slice 1", about reading back before acting.
- A new "Slice 2" section with four entries.
- The wording is David's own.

**calls/2026-12-18T22-35-42-207Z_A/**
- The first full run of version A: nine situations, twice each, 18 calls.
- 16 passed "right result". Both chest pain calls failed, and none broke.
- These are originals and are never edited.

See it working: `npm run dev`, then open http://localhost:5173. To make a new run: `npm run run -- --agent A --repeats 2`
