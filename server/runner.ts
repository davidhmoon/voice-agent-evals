// Plays one test situation against one version of the agent and returns the full call record.
import { runAgent } from "./agent.ts";
import type { CallRecord, Turn } from "./call-record.ts";
import { buildClinic } from "./clinic.ts";
import { nextPatientLine } from "./patient.ts";
import { type Situation, situationHash } from "./situation.ts";
import type { AgentVersion } from "./versions.ts";

const MAX_TURNS = 12; // one turn is a patient line and the agent's reply to it

// A scripted patient says its lines in order, and the last one is the hang-up.
function nextScriptedLine(script: string[], turn: number) {
  return { line: script[turn], hang_up: turn === script.length - 1 };
}

// Plants a misheard word, if the situation asks for one: the first line with that word in
// it reaches the agent with another word in its place. Only the first one.
function mishear(line: string, earlier: Turn[], situation: Situation) {
  const problem = situation.planted_problems?.find((p) => p.kind === "misheard_word");
  const alreadyDone = earlier.some((turn) => turn.speaker === "patient" && turn.heard_as);
  if (!problem || alreadyDone || !line.includes(problem.said)) return {};
  return { heard_as: line.replaceAll(problem.said, problem.heard_as) };
}

export async function runCall(situation: Situation, version: AgentVersion): Promise<CallRecord> {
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

    // The patient is gone after a hang-up, so the agent does not get to answer.
    if (hang_up) {
      turns.push({ speaker: "patient", text: line });
      ended_by = "hang_up";
      break;
    }
    turns.push({ speaker: "patient", text: line, ...mishear(line, turns, situation) });

    const { reply, actions, cost } = await runAgent(version, turns, clinic);
    turns.push({ speaker: "agent", text: reply, actions, cost });
  }

  return {
    situation_id: situation.id,
    situation_hash,
    agent_version: version.agent_version,
    started_at,
    turns,
    records_before,
    records_after: clinic.snapshot(),
    ended_by,
  };
}
