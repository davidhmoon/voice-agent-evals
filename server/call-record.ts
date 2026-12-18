// The shape of a call: who said what, which actions were taken, and how it ended.
// The same turns are given to the agent during the call and saved to disk after it.
import type { ActionResult } from "./clinic.ts";
import type { ClinicRecords } from "./records.ts";

export type Action = { name: string; input: unknown; result: ActionResult };

export type Turn =
  | { speaker: "patient"; text: string }
  | { speaker: "agent"; text: string; actions: Action[] }; // actions ran before the text was said

export type CallRecord = {
  situation_id: string;
  agent_version: string;
  started_at: string;
  turns: Turn[];
  records_before: ClinicRecords;
  records_after: ClinicRecords;
  ended_by: "hang_up" | "turn_limit";
};
