// Plays one test situation against the agent and returns the full call record.
import { AGENT_VERSION, runAgent } from "./agent.ts";
import type { CallRecord, Turn } from "./call-record.ts";
import { buildClinic } from "./clinic.ts";
import { nextPatientLine } from "./patient.ts";
import { type Situation, situationHash } from "./situation.ts";

const MAX_TURNS = 12; // one turn is a patient line and the agent's reply to it

// A scripted patient says its lines in order, and the last one is the hang-up.
function nextScriptedLine(script: string[], turn: number) {
  return { line: script[turn], hang_up: turn === script.length - 1 };
}

export async function runCall(situation: Situation): Promise<CallRecord> {
  const { patient } = situation;
  const clinic = buildClinic(situation.starting_records, situation.planted_problems);
  const situation_hash = situationHash(situation.id);
  const started_at = new Date().toISOString();
  const records_before = clinic.snapshot();
  const turns: Turn[] = [];
  let ended_by: CallRecord["ended_by"] = "turn_limit";

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const { line, hang_up } =
      "script" in patient ? nextScriptedLine(patient.script, turn) : await nextPatientLine(patient, turns);
    turns.push({ speaker: "patient", text: line });

    // The patient is gone after a hang-up, so the agent does not get to answer.
    if (hang_up) {
      ended_by = "hang_up";
      break;
    }

    const { reply, actions } = await runAgent(turns, clinic);
    turns.push({ speaker: "agent", text: reply, actions });
  }

  return {
    situation_id: situation.id,
    situation_hash,
    agent_version: AGENT_VERSION,
    started_at,
    turns,
    records_before,
    records_after: clinic.snapshot(),
    ended_by,
  };
}
