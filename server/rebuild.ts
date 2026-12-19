// Rebuilds the database from the files that are the originals: the saved calls in
// calls/ and the human labels in labels/. Every automatic grade is worked out again.
import { readdirSync, readFileSync } from "node:fs";
import type { CallError, CallRecord, Run } from "./call-record.ts";
import { createEmptyTables, db, putLabel, versionOf } from "./db.ts";
import { gradeCall } from "./grades/index.ts";
import { loadLabels } from "./labels.ts";
import { loadSituation } from "./situation.ts";
import { findVersion } from "./versions.ts";

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

// One transaction: if any file is bad, the database is left as it was.
export const rebuildDatabase = db.transaction(() => {
  createEmptyTables();

  // Files directly in calls/ are single calls. Each folder in calls/ is a run.
  for (const entry of readdirSync("calls", { withFileTypes: true })) {
    if (entry.isDirectory()) loadRun(entry.name);
    else if (entry.name.endsWith(".json")) loadCall(`calls/${entry.name}`, entry.name.replace(/\.json$/, ""), null);
  }
  loadLabels().forEach(putLabel);

  return db.prepare<[], { count: number }>("SELECT COUNT(*) AS count FROM calls").get()!.count;
});

function loadRun(folder: string) {
  const saved = readJson(`calls/${folder}/run.json`);
  // The first run of version A was saved without its description or whether it was given
  // the clinic's rules, so those are filled in from the list of versions.
  const run: Run = { ...findVersion(saved.agent_version), ...saved };
  db.prepare(
    "INSERT INTO runs (id, agent_version, agent_description, given_clinic_rules, started_at, repeats) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(run.id, run.agent_version, run.agent_description, run.given_clinic_rules ? 1 : 0, run.started_at, run.repeats);
  for (const file of readdirSync(`calls/${folder}`).sort()) {
    const path = `calls/${folder}/${file}`;
    if (file === "run.json" || !file.endsWith(".json")) continue;
    if (file.endsWith(".error.json")) loadError(path, run.id);
    else loadCall(path, `${run.id}_${file.replace(/\.json$/, "")}`, run.id);
  }
}

function loadError(path: string, runId: string) {
  const error: CallError = readJson(path);
  db.prepare("INSERT INTO errors (run_id, situation_id, repeat, started_at, error) VALUES (?, ?, ?, ?, ?)").run(
    runId, error.situation_id, error.repeat, error.started_at, error.error,
  );
}

function loadCall(path: string, id: string, runId: string | null) {
  const call: CallRecord = readJson(path);
  db.prepare(
    "INSERT INTO calls (id, run_id, situation_id, agent_version, started_at, ended_by, record) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run(id, runId, call.situation_id, call.agent_version, call.started_at, call.ended_by, JSON.stringify(call));

  const { given_clinic_rules } = versionOf(runId, call.agent_version);
  for (const { name, passed, reason, details } of gradeCall(call, loadSituation(call.situation_id), given_clinic_rules)) {
    db.prepare("INSERT INTO grades (call_id, name, passed, reason, details) VALUES (?, ?, ?, ?, ?)").run(
      id, name, passed ? 1 : 0, reason, JSON.stringify(details),
    );
  }
}
