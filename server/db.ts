// The database: SQLite with plain SQL. It is only a copy of calls/ plus the grades
// worked out from it, so it can be deleted and rebuilt at any time.
import { readdirSync, readFileSync } from "node:fs";
import Database from "better-sqlite3";
import type { CallSummary, Grade, RunSummary } from "./api-types.ts";
import type { CallError, CallRecord, Run } from "./call-record.ts";
import { gradeRightResult } from "./grades/right-result.ts";
import { loadSituation } from "./situation.ts";

const db = new Database("evals.db");

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

// Empties every table by dropping and recreating it, so a changed column here never
// clashes with an old database file. Then loads and grades every saved call.
// It is one transaction: if any file is bad, the database is left as it was.
export const rebuildDatabase = db.transaction(() => {
  db.exec(`
    DROP TABLE IF EXISTS grades;
    DROP TABLE IF EXISTS errors;
    DROP TABLE IF EXISTS calls;
    DROP TABLE IF EXISTS runs;
    CREATE TABLE runs (
      id TEXT PRIMARY KEY,           -- the run's folder name
      agent_version TEXT NOT NULL,
      started_at TEXT NOT NULL,
      repeats INTEGER NOT NULL       -- how many times each situation was played
    );
    CREATE TABLE calls (
      id TEXT PRIMARY KEY,           -- made from the folder and file name
      run_id TEXT REFERENCES runs (id), -- empty for a single call made outside a run
      situation_id TEXT NOT NULL,
      agent_version TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_by TEXT NOT NULL,
      record TEXT NOT NULL           -- the whole call record, as JSON
    );
    CREATE TABLE errors (            -- calls that broke and have no record to grade
      id INTEGER PRIMARY KEY,
      run_id TEXT NOT NULL REFERENCES runs (id),
      situation_id TEXT NOT NULL,
      repeat INTEGER NOT NULL,
      started_at TEXT NOT NULL,
      error TEXT NOT NULL
    );
    CREATE TABLE grades (
      id INTEGER PRIMARY KEY,
      call_id TEXT NOT NULL REFERENCES calls (id),
      name TEXT NOT NULL,
      passed INTEGER NOT NULL,       -- 1 or 0: SQLite has no true or false
      reason TEXT NOT NULL,
      details TEXT NOT NULL          -- as JSON
    );
  `);

  // Files directly in calls/ are single calls. Each folder in calls/ is a run.
  for (const entry of readdirSync("calls", { withFileTypes: true })) {
    if (entry.isDirectory()) loadRun(entry.name);
    else if (entry.name.endsWith(".json")) loadCall(`calls/${entry.name}`, entry.name.replace(/\.json$/, ""), null);
  }
  return db.prepare<[], { count: number }>("SELECT COUNT(*) AS count FROM calls").get()!.count;
});

function loadRun(folder: string) {
  const run: Run = readJson(`calls/${folder}/run.json`);
  db.prepare("INSERT INTO runs (id, agent_version, started_at, repeats) VALUES (?, ?, ?, ?)").run(
    run.id, run.agent_version, run.started_at, run.repeats,
  );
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

  const { passed, reason, details } = gradeRightResult(call, loadSituation(call.situation_id));
  db.prepare("INSERT INTO grades (call_id, name, passed, reason, details) VALUES (?, ?, ?, ?, ?)").run(
    id, "right result", passed ? 1 : 0, reason, JSON.stringify(details),
  );
}

export function listRuns(): RunSummary[] {
  const runs = db.prepare<[], Run>("SELECT id, agent_version, started_at, repeats FROM runs ORDER BY started_at DESC").all();
  const countPasses = db.prepare<[string], RunSummary["pass_counts"][number]>(`
    SELECT grades.name, SUM(grades.passed) AS passed, COUNT(*) AS graded
    FROM grades JOIN calls ON calls.id = grades.call_id
    WHERE calls.run_id = ?
    GROUP BY grades.name
  `);
  return runs.map((run) => ({ ...run, pass_counts: countPasses.all(run.id), errors: getErrors(run.id).length }));
}

export function getRun(id: string): Run | undefined {
  return db.prepare<[string], Run>("SELECT id, agent_version, started_at, repeats FROM runs WHERE id = ?").get(id);
}

export function getErrors(runId: string): CallError[] {
  return db
    .prepare<[string], CallError>("SELECT situation_id, repeat, started_at, error FROM errors WHERE run_id = ? ORDER BY id")
    .all(runId);
}

type GradeRow = { name: string; passed: number; reason: string; details: string };

export function getGrades(callId: string): Grade[] {
  const rows = db
    .prepare<[string], GradeRow>("SELECT name, passed, reason, details FROM grades WHERE call_id = ? ORDER BY id")
    .all(callId);
  return rows.map((row) => ({ ...row, passed: row.passed === 1, details: JSON.parse(row.details) }));
}

export function listCalls(): CallSummary[] {
  const rows = db
    .prepare<[], Omit<CallSummary, "situation_title" | "grades">>(
      "SELECT id, run_id, situation_id, agent_version, started_at, ended_by FROM calls ORDER BY started_at DESC",
    )
    .all();
  return rows.map((row) => ({
    ...row,
    situation_title: loadSituation(row.situation_id).title,
    grades: getGrades(row.id),
  }));
}

export function getCall(id: string): { run_id: string | null; call: CallRecord } | undefined {
  const row = db
    .prepare<[string], { run_id: string | null; record: string }>("SELECT run_id, record FROM calls WHERE id = ?")
    .get(id);
  return row && { run_id: row.run_id, call: JSON.parse(row.record) };
}
