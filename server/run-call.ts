// The terminal command: npm run call -- <situation id>
// Runs one call against version A, prints it as readable lines, and saves the record under calls/.
import type { CallRecord } from "./call-record.ts";
import { runCall } from "./runner.ts";
import { fileTime, saveOnce } from "./save.ts";
import { loadSituation } from "./situation.ts";
import { findVersion } from "./versions.ts";

function printCall(call: CallRecord) {
  console.log(`\nSituation ${call.situation_id}, agent ${call.agent_version}, started ${call.started_at}\n`);
  for (const turn of call.turns) {
    if (turn.speaker === "agent") {
      for (const { name, input, result } of turn.actions) {
        console.log(`    [action] ${name} ${JSON.stringify(input)}`);
        console.log(result.ok ? `    [result] ${JSON.stringify(result.data)}` : `    [error]  ${result.error}`);
      }
    }
    if (turn.speaker === "patient" && turn.heard_as) {
      console.log(`PATIENT SAID: ${turn.text}\nAGENT HEARD: ${turn.heard_as}\n`);
    } else {
      console.log(`${turn.speaker.toUpperCase()}: ${turn.text}\n`);
    }
  }
  console.log(`Call ended by: ${call.ended_by === "hang_up" ? "hang-up" : "turn limit"}`);
}

const situationId = process.argv[2];
if (!situationId) {
  console.error("Usage: npm run call -- <situation id>");
  process.exit(1);
}

const call = await runCall(loadSituation(situationId), findVersion("A"));
printCall(call);

const path = `calls/${fileTime(call.started_at)}_${call.situation_id}_${call.agent_version}.json`;
saveOnce(path, call);
console.log(`Saved to: ${path}`);
