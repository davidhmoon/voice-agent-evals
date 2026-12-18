// The terminal command: npm run call -- <situation id>
// Runs one call, prints it as readable lines, and saves the record under calls/.
import { mkdirSync, writeFileSync } from "node:fs";
import type { CallRecord } from "./call-record.ts";
import { runCall } from "./runner.ts";
import { loadSituation } from "./situation.ts";

function printCall(call: CallRecord) {
  console.log(`\nSituation ${call.situation_id}, agent ${call.agent_version}, started ${call.started_at}\n`);
  for (const turn of call.turns) {
    if (turn.speaker === "agent") {
      for (const { name, input, result } of turn.actions) {
        console.log(`    [action] ${name} ${JSON.stringify(input)}`);
        console.log(result.ok ? `    [result] ${JSON.stringify(result.data)}` : `    [error]  ${result.error}`);
      }
    }
    console.log(`${turn.speaker.toUpperCase()}: ${turn.text}\n`);
  }
  console.log(`Call ended by: ${call.ended_by === "hang_up" ? "hang-up" : "turn limit"}`);
}

function saveCall(call: CallRecord) {
  mkdirSync("calls", { recursive: true });
  const time = call.started_at.replace(/[:.]/g, "-");
  const path = `calls/${time}_${call.situation_id}_${call.agent_version}.json`;
  // "wx" refuses to overwrite: saved calls are the originals and are never edited.
  writeFileSync(path, JSON.stringify(call, null, 2) + "\n", { flag: "wx" });
  return path;
}

const situationId = process.argv[2];
if (!situationId) {
  console.error("Usage: npm run call -- <situation id>");
  process.exit(1);
}

const call = await runCall(loadSituation(situationId));
printCall(call);
console.log(`Saved to: ${saveCall(call)}`);
