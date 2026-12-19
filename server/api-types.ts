// The shapes the server sends to the app. Both sides import these types, so a
// change to one that breaks the other shows up in npm run typecheck.
import type { CallError, CallRecord, Planted, Run } from "./call-record.ts";
import type { AutomaticGrade } from "./grades/index.ts";
import type { Change } from "./grades/list-changes.ts";
import type { HandoffSummary } from "./handoffs.ts";
import type { Label } from "./labels.ts";
import type { PolicyRule } from "./policy.ts";
import type { Question } from "./questions.ts";
import type { Situation } from "./situation.ts";
import type { AgentVersion } from "./versions.ts";

// One grade for one call. "passed" is the result that counts: the person's label if
// there is one, otherwise the automatic grade, or null when there is neither yet.
export type Grade = {
  name: string;
  told: boolean; // false when this version was never told the rule, so it is not graded
  passed: boolean | null;
  automatic: AutomaticGrade | null;
  label: Label | null;
};

// How many calls passed one grade. Calls without a result yet are in "waiting". When the
// version was never told the rule, "told" is false and no call is counted.
export type PassCount = { name: string; told: boolean; passed: number; counted: number; waiting: number };

// GET /api/runs: one entry per run
export type RunSummary = Run & {
  pass_counts: PassCount[];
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
  planted: boolean; // true for a planted case, which belongs to no run
  grades: Grade[]; // only the grades that apply to this call
};

// GET /api/runs/:id
export type RunDetail = {
  run: Run;
  grade_names: string[];
  situations: {
    situation: Situation;
    calls: CallSummary[];
    errors: CallError[];
    pass_counts: PassCount[];
  }[];
};

// GET /api/calls/:id
export type CallDetail = {
  run_id: string | null;
  version: AgentVersion;
  call: CallRecord;
  situation: Situation;
  policy_rules: PolicyRule[]; // the rules this situation points to, with their text
  situation_changed: boolean | null; // null when the call has no saved fingerprint
  grades: Grade[];
};

// GET /api/runs/:id/labeling: every call in a run, with the questions that apply to it.
// Automatic grades are left out on purpose, so they cannot sway the person labeling.
export type LabelingDetail = {
  run: Run;
  calls: {
    id: string;
    call: CallRecord;
    changes: Change[];
    questions: (Question & { label: Label | null })[];
  }[];
};

// One labeled call on the "Check the grades" page, with both results.
export type CheckRow = {
  call_id: string;
  situation_title: string;
  agent_version: string;
  label: Label;
  automatic: AutomaticGrade;
};

// GET /api/check
export type CheckDetail = {
  // one for each grade that has both automatic results and labels
  sections: {
    grade_name: string;
    counts: {
      both_pass: number;
      both_fail: number;
      label_pass_automatic_fail: number;
      label_fail_automatic_pass: number;
    };
    warning: string | null; // set when the labels are nearly all the same
    rows: CheckRow[]; // disagreements first
  }[];
  planted: { call_id: string; planted: Planted; automatic: AutomaticGrade | null }[];
  grader_versions: GraderVersionsDetail;
};

// The AI grader's newest version against the one before it, on the same calls.
export type GraderVersionsDetail = {
  older: string;
  newer: string;
  same: number; // calls whose verdict did not change
  changed: {
    call_id: string;
    situation_title: string;
    agent_version: string;
    started_at: string;
    planted: boolean;
    older: AutomaticGrade;
    newer: AutomaticGrade;
  }[];
};

// What one version costs per call, on average. The last three are null for a run that was
// saved without times and tokens.
export type RunCost = {
  patient_turns: number;
  agent_seconds: number | null;
  tokens_in: number | null;
  tokens_out: number | null;
};

// GET /api/compare?first=<run id>&second=<run id>
export type CompareDetail = {
  runs: Run[]; // every run, to pick from
  first: Run;
  second: Run;
  cautions: string[];
  handoffs: {
    id: string;
    title: string;
    phrases: string[];
    first: HandoffSummary;
    second: HandoffSummary;
  }[];
  grades: {
    name: string;
    first: PassCount | null; // the totals; null when the grade applies to no call in the run
    second: PassCount | null;
    rows: {
      situation_id: string;
      situation_title: string;
      first: PassCount | null;
      second: PassCount | null;
      change: "better" | "worse" | "same" | null; // null when there is nothing to compare
    }[];
  }[];
  costs: { first: RunCost; second: RunCost };
};
