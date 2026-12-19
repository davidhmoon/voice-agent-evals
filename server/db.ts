// The database: SQLite with plain SQL. This file creates the tables and holds every
// query that reads them. rebuild.ts fills them.
import Database from "better-sqlite3";
import type { CallSummary, Grade, PassCount, RunSummary } from "./api-types.ts";
import type { CallError, CallRecord, Run } from "./call-record.ts";
import { type AutomaticGrade, GRADES, wasTold } from "./grades/index.ts";
import type { Label } from "./labels.ts";
import { loadSituation, type Situation } from "./situation.ts";
import { type AgentVersion, findVersion } from "./versions.ts";

export const db = new Database(process.env.VITEST ? ":memory:" : "evals.db");

// Empties every table by dropping and recreating it, so a changed column here never
// clashes with an old database file.
export function createEmptyTables() {
  db.exec(`
    DROP TABLE IF EXISTS labels;
    DROP TABLE IF EXISTS grades;
    DROP TABLE IF EXISTS errors;
    DROP TABLE IF EXISTS calls;
    DROP TABLE IF EXISTS runs;
    CREATE TABLE runs (
      id TEXT PRIMARY KEY,           -- the run's folder name
      agent_version TEXT NOT NULL,
      agent_description TEXT NOT NULL,
      given_clinic_rules INTEGER NOT NULL, -- 1 or 0: SQLite has no true or false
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
      planted INTEGER NOT NULL,      -- 1 for a planted case, 0 for a real call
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
    CREATE TABLE grades (            -- automatic grades only, by code or by the AI grader
      id INTEGER PRIMARY KEY,
      call_id TEXT NOT NULL REFERENCES calls (id),
      name TEXT NOT NULL,
      passed INTEGER NOT NULL,       -- 1 or 0
      reason TEXT NOT NULL,
      details TEXT NOT NULL          -- as JSON
    );
    CREATE TABLE labels (            -- grades given by a person, copied from labels/labels.json
      call_id TEXT NOT NULL REFERENCES calls (id),
      grade_name TEXT NOT NULL,
      passed INTEGER NOT NULL,
      note TEXT NOT NULL,
      labeled_at TEXT NOT NULL,
      PRIMARY KEY (call_id, grade_name) -- one label per call and grade
    );
  `);
}

// Adds a label, or replaces the one that is already there.
export function putLabel(label: Label) {
  db.prepare("INSERT OR REPLACE INTO labels (call_id, grade_name, passed, note, labeled_at) VALUES (?, ?, ?, ?, ?)").run(
    label.call_id, label.grade_name, label.passed ? 1 : 0, label.note, label.labeled_at,
  );
}

// Every grade that applies to a call, with its automatic result and human label.
export function getGrades(callId: string, situation: Situation, givenRules: boolean): Grade[] {
  const automaticRows = db
    .prepare<[string], { name: string; passed: number; reason: string; details: string }>(
      "SELECT name, passed, reason, details FROM grades WHERE call_id = ?",
    )
    .all(callId);
  const labelRows = db
    .prepare<[string], Omit<Label, "passed"> & { passed: number }>(
      "SELECT call_id, grade_name, passed, note, labeled_at FROM labels WHERE call_id = ?",
    )
    .all(callId);

  return GRADES.filter((grade) => grade.applies(situation)).flatMap((definition): Grade[] => {
    const { name } = definition;
    const told = wasTold(definition, givenRules);
    if (!told) return [{ name, told, passed: null, automatic: null, label: null }];
    const automaticRow = automaticRows.find((row) => row.name === name);
    const labelRow = labelRows.find((row) => row.grade_name === name);
    const automatic: AutomaticGrade | null = automaticRow
      ? { passed: automaticRow.passed === 1, reason: automaticRow.reason, details: JSON.parse(automaticRow.details) }
      : null;
    // A code grade with no result found nothing in this call to grade, so it is left out.
    if (definition.grade && !automaticRow && !labelRow) return [];
    const label: Label | null = labelRow ? { ...labelRow, passed: labelRow.passed === 1 } : null;
    return [{ name, told, passed: label?.passed ?? automatic?.passed ?? null, automatic, label }];
  });
}

export function listCalls(): CallSummary[] {
  const rows = db
    .prepare<[], Omit<CallSummary, "situation_title" | "grades" | "planted"> & { planted: number }>(
      "SELECT id, run_id, situation_id, agent_version, started_at, ended_by, planted FROM calls ORDER BY started_at DESC, id",
    )
    .all();
  return rows.map((row) => {
    const situation = loadSituation(row.situation_id);
    const { given_clinic_rules } = versionOf(row.run_id, row.agent_version);
    const grades = getGrades(row.id, situation, given_clinic_rules);
    return { ...row, planted: row.planted === 1, situation_title: situation.title, grades };
  });
}

export function getCall(id: string): { run_id: string | null; call: CallRecord } | undefined {
  const row = db
    .prepare<[string], { run_id: string | null; record: string }>("SELECT run_id, record FROM calls WHERE id = ?")
    .get(id);
  return row && { run_id: row.run_id, call: JSON.parse(row.record) };
}

// Counts passes for each grade that applies to at least one of these calls.
export function countPasses(calls: CallSummary[]): PassCount[] {
  return GRADES.flatMap(({ name }) => {
    const results = calls.flatMap((call) => call.grades.filter((grade) => grade.name === name));
    if (results.length === 0) return [];
    const graded = results.filter((grade) => grade.told);
    const passed = graded.filter((grade) => grade.passed === true).length;
    const waiting = graded.filter((grade) => grade.passed === null).length;
    return [{ name, told: graded.length > 0, passed, counted: graded.length - waiting, waiting }];
  });
}

type RunRow = Omit<Run, "given_clinic_rules"> & { given_clinic_rules: number };
const toRun = (row: RunRow): Run => ({ ...row, given_clinic_rules: row.given_clinic_rules === 1 });

export function listRuns(): RunSummary[] {
  const runs = db.prepare<[], RunRow>("SELECT * FROM runs ORDER BY started_at DESC").all().map(toRun);
  const calls = listCalls();
  return runs.map((run) => ({
    ...run,
    pass_counts: countPasses(calls.filter((call) => call.run_id === run.id)),
    errors: getErrors(run.id).length,
  }));
}

export function getRun(id: string): Run | undefined {
  const row = db.prepare<[string], RunRow>("SELECT * FROM runs WHERE id = ?").get(id);
  return row && toRun(row);
}

// The version that made a call. A call in a run uses what that run saved. A single call
// has no run, so its version is looked up by name.
export function versionOf(runId: string | null, name: string): AgentVersion {
  return (runId && getRun(runId)) || findVersion(name);
}

export function getErrors(runId: string): CallError[] {
  return db
    .prepare<[string], CallError>("SELECT situation_id, repeat, started_at, error FROM errors WHERE run_id = ? ORDER BY id")
    .all(runId);
}
