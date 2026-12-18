// The shapes the server sends to the app. Both sides import these types, so a
// change to one that breaks the other shows up in npm run typecheck.
import type { CallError, CallRecord, Run } from "./call-record.ts";
import type { RightResult } from "./grades/right-result.ts";
import type { PolicyRule } from "./policy.ts";
import type { Situation } from "./situation.ts";

export type Grade = RightResult & { name: string };

// GET /api/runs: one entry per run
export type RunSummary = Run & {
  pass_counts: { name: string; passed: number; graded: number }[]; // one per grade
  errors: number; // calls that broke, so they have no grade
};

// One row of GET /api/calls
export type CallSummary = {
  id: string;
  run_id: string | null; // null for a single call made outside a run
  situation_id: string;
  situation_title: string;
  agent_version: string;
  started_at: string;
  ended_by: CallRecord["ended_by"];
  grades: Grade[];
};

// GET /api/runs/:id
export type RunDetail = {
  run: Run;
  situations: { situation: Situation; calls: CallSummary[]; errors: CallError[] }[];
};

// GET /api/calls/:id
export type CallDetail = {
  run_id: string | null;
  call: CallRecord;
  situation: Situation;
  policy_rules: PolicyRule[]; // the rules this situation points to, with their text
  situation_changed: boolean | null; // null when the call has no saved fingerprint
  grades: Grade[];
};
