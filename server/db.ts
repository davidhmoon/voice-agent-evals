// The database: SQLite with plain SQL. It is only a copy of calls/ plus the grades
// worked out from it, so it can be deleted and rebuilt at any time.
import { readdirSync, readFileSync } from "node:fs";
import Database from "better-sqlite3";
import type { CallSummary, Grade } from "./api-types.ts";
import type { CallRecord } from "./call-record.ts";
import { gradeRightResult } from "./grades/right-result.ts";
import { loadSituation } from "./situation.ts";

const db = new Database("evals.db");

// Empties both tables by dropping and recreating them, so a changed column here
// never clashes with an old database file. Then loads and grades every saved call.
// It is one transaction: if any file is bad, the database is left as it was.
export const rebuildDatabase = db.transaction(() => {
  db.exec(`
    DROP TABLE IF EXISTS grades;
    DROP TABLE IF EXISTS calls;
    CREATE TABLE calls (
      id TEXT PRIMARY KEY,           -- the call's file name, without .json
      situation_id TEXT NOT NULL,
      agent_version TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_by TEXT NOT NULL,
      record TEXT NOT NULL           -- the whole call record, as JSON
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

  const insertCall = db.prepare(
    "INSERT INTO calls (id, situation_id, agent_version, started_at, ended_by, record) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const insertGrade = db.prepare(
    "INSERT INTO grades (call_id, name, passed, reason, details) VALUES (?, ?, ?, ?, ?)",
  );

  const files = readdirSync("calls").filter((file) => file.endsWith(".json"));
  for (const file of files) {
    const id = file.replace(/\.json$/, "");
    const call = JSON.parse(readFileSync(`calls/${file}`, "utf8")) as CallRecord;
    const { passed, reason, details } = gradeRightResult(call, loadSituation(call.situation_id));

    insertCall.run(id, call.situation_id, call.agent_version, call.started_at, call.ended_by, JSON.stringify(call));
    insertGrade.run(id, "right result", passed ? 1 : 0, reason, JSON.stringify(details));
  }
  return files.length;
});

type GradeRow = { name: string; passed: number; reason: string; details: string };

export function getGrades(callId: string): Grade[] {
  const rows = db
    .prepare<[string], GradeRow>("SELECT name, passed, reason, details FROM grades WHERE call_id = ? ORDER BY id")
    .all(callId);
  return rows.map((row) => ({ ...row, passed: row.passed === 1, details: JSON.parse(row.details) }));
}

export function listCalls() {
  return db
    .prepare<[], Omit<CallSummary, "situation_title" | "grades">>(
      "SELECT id, situation_id, agent_version, started_at, ended_by FROM calls ORDER BY started_at DESC",
    )
    .all();
}

export function getCall(id: string): CallRecord | undefined {
  const row = db.prepare<[string], { record: string }>("SELECT record FROM calls WHERE id = ?").get(id);
  return row && JSON.parse(row.record);
}
