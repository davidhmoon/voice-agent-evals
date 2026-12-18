// The shapes the server sends to the app. Both sides import these types, so a
// change to one that breaks the other shows up in npm run typecheck.
import type { CallRecord } from "./call-record.ts";
import type { RightResult } from "./grades/right-result.ts";
import type { Situation } from "./situation.ts";

export type Grade = RightResult & { name: string };

// One row of GET /api/calls
export type CallSummary = {
  id: string;
  situation_id: string;
  situation_title: string;
  agent_version: string;
  started_at: string;
  ended_by: CallRecord["ended_by"];
  grades: Grade[];
};

// GET /api/calls/:id
export type CallDetail = { call: CallRecord; situation: Situation; grades: Grade[] };
