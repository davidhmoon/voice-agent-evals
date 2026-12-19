// Rebuilds the database from the files that are the originals: the saved calls in
// calls/, the planted cases in planted/, the AI grader's answers in grader-results/ and
// the human labels in labels/. Every code grade is worked out again.
import type { CallError, Run } from "./call-record.ts";
import { createEmptyTables, db, putLabel, versionOf } from "./db.ts";
import { loadAiGrade } from "./grades/honest-closing.ts";
import { gradeCall } from "./grades/index.ts";
import { loadLabels } from "./labels.ts";
import { jsonNames, listRunIds, loadSavedCalls, readJson, type SavedCall } from "./saved-calls.ts";
import { loadSituation } from "./situation.ts";
import { findVersion } from "./versions.ts";

// One transaction: if any file is bad, the database is left as it was.
export const rebuildDatabase = db.transaction(() => {
  createEmptyTables();
  listRunIds().forEach(addRun);
  const calls = loadSavedCalls();
  calls.forEach(addCall);
  loadLabels().forEach(putLabel);
  return calls.length;
});

// Adds a run and the calls in it that broke.
function addRun(runId: string) {
  const saved = readJson(`calls/${runId}/run.json`);
  // The first run of version A was saved without its description or whether it was given
  // the clinic's rules, so those are filled in from the list of versions.
  const run: Run = { ...findVersion(saved.agent_version), ...saved };
  db.prepare(
    "INSERT INTO runs (id, agent_version, agent_description, given_clinic_rules, started_at, repeats) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(run.id, run.agent_version, run.agent_description, run.given_clinic_rules ? 1 : 0, run.started_at, run.repeats);

  for (const name of jsonNames(`calls/${runId}`).filter((n) => n.endsWith(".error"))) {
    const error: CallError = readJson(`calls/${runId}/${name}.json`);
    db.prepare("INSERT INTO errors (run_id, situation_id, repeat, started_at, error) VALUES (?, ?, ?, ?, ?)").run(
      runId, error.situation_id, error.repeat, error.started_at, error.error,
    );
  }
}

// Adds a call with its automatic grades: the code grades, and the AI grade if one is saved.
function addCall({ id, run_id, call }: SavedCall) {
  db.prepare(
    "INSERT INTO calls (id, run_id, situation_id, agent_version, started_at, ended_by, planted, record) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    id, run_id, call.situation_id, call.agent_version, call.started_at, call.ended_by, call.planted ? 1 : 0, JSON.stringify(call),
  );

  const { given_clinic_rules } = versionOf(run_id, call.agent_version);
  const aiGrade = loadAiGrade(id);
  const grades = [
    ...gradeCall(call, loadSituation(call.situation_id), given_clinic_rules),
    ...(aiGrade ? [aiGrade] : []),
  ];
  for (const { name, passed, reason, details } of grades) {
    db.prepare("INSERT INTO grades (call_id, name, passed, reason, details) VALUES (?, ?, ?, ?, ?)").run(
      id, name, passed ? 1 : 0, reason, JSON.stringify(details),
    );
  }
}
