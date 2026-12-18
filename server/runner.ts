// Plays one test situation against the agent and returns the full call record.
import { AGENT_VERSION, runAgent } from "./agent.ts";
import type { CallRecord, Turn } from "./call-record.ts";
import { buildClinic } from "./clinic.ts";
import type { Situation } from "./situation.ts";

const MAX_TURNS = 12; // one turn is a patient line and the agent's reply to it

export async function runCall(situation: Situation): Promise<CallRecord> {
  const clinic = buildClinic(situation.starting_records);
  const started_at = new Date().toISOString();
  const records_before = clinic.snapshot();
  const turns: Turn[] = [];
  let ended_by: CallRecord["ended_by"] = "turn_limit";

  for (const [i, text] of situation.scripted_patient.slice(0, MAX_TURNS).entries()) {
    turns.push({ speaker: "patient", text });

    // The last scripted line is the hang-up signal: the patient says it and is gone,
    // so the agent does not get to answer it.
    if (i === situation.scripted_patient.length - 1) {
      ended_by = "hang_up";
      break;
    }

    const { reply, actions } = await runAgent(turns, clinic);
    turns.push({ speaker: "agent", text: reply, actions });
  }

  return {
    situation_id: situation.id,
    agent_version: AGENT_VERSION,
    started_at,
    turns,
    records_before,
    records_after: clinic.snapshot(),
    ended_by,
  };
}
