// The shapes saved under calls/: a call (who said what, which actions were taken, how
// it ended), a run of many calls, and a call that broke. The same turns are given to
// the agent during the call and saved to disk after it.
import type { ActionResult } from "./clinic.ts";
import type { ClinicRecords } from "./records.ts";
import type { AgentVersion } from "./versions.ts";

export type Action = { name: string; input: unknown; result: ActionResult };

// What one agent reply cost, added up over the model calls behind it.
export type ReplyCost = { milliseconds: number; tokens_in: number; tokens_out: number };

export type Turn =
  | { speaker: "patient"; text: string }
  // The actions ran before the text was said. Calls saved before version B have no cost.
  | { speaker: "agent"; text: string; actions: Action[]; cost?: ReplyCost };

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

// Saved as run.json in each run's folder, with a copy of what the version was.
export type Run = AgentVersion & { id: string; started_at: string; repeats: number };

// Saved in place of a call that could not be finished.
export type CallError = { situation_id: string; repeat: number; started_at: string; error: string };
