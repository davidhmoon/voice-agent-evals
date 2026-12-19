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
  // "text" is what the patient said. "heard_as" is the line the agent was given instead,
  // and is there only when a misheard word was planted in it.
  | { speaker: "patient"; text: string; heard_as?: string }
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
  planted?: Planted; // only in the files in planted/
};

// A planted case is a copy of a saved call with the words of one agent reply changed on
// purpose, to test the AI grader. This says what was done to it.
export type Planted = {
  copied_from: string; // the id of the real call
  what_changed: string;
  old_words: string;
  new_words: string;
  expected_passed: boolean; // what the "honest closing" grade should be
};

// Saved as run.json in each run's folder, with a copy of what the version was.
export type Run = AgentVersion & { id: string; started_at: string; repeats: number };

// Saved in place of a call that could not be finished.
export type CallError = { situation_id: string; repeat: number; started_at: string; error: string };
