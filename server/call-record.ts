// The shapes saved under calls/: a call (who said what, which actions were taken, how
// it ended), a run of many calls, and a call that broke. The same turns are given to
// the agent during the call and saved to disk after it.
import type { ActionResult } from "./clinic.ts";
import type { ClinicRecords } from "./records.ts";

export type Action = { name: string; input: unknown; result: ActionResult };

export type Turn =
  | { speaker: "patient"; text: string }
  | { speaker: "agent"; text: string; actions: Action[] }; // actions ran before the text was said

export type CallRecord = {
  situation_id: string;
  situation_hash?: string; // fingerprint of the situation file; missing in the first saved call
  agent_version: string;
  started_at: string;
  turns: Turn[];
  records_before: ClinicRecords;
  records_after: ClinicRecords;
  ended_by: "hang_up" | "turn_limit";
};

// Saved as run.json in each run's folder.
export type Run = { id: string; agent_version: string; started_at: string; repeats: number };

// Saved in place of a call that could not be finished.
export type CallError = { situation_id: string; repeat: number; started_at: string; error: string };
