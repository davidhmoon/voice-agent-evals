// The terminal command: npm run run -- --agent A --repeats 2
// Plays every situation that many times, a few calls at a time, and saves each call
// under calls/<run id>/. A call that breaks is saved as a small error file instead.
import { parseArgs } from "node:util";
import { AGENT_VERSION } from "./agent.ts";
import type { CallError, Run } from "./call-record.ts";
import { gradeCall } from "./grades/index.ts";
import { runCall } from "./runner.ts";
import { fileTime, saveOnce } from "./save.ts";
import { listSituationIds, loadSituation } from "./situation.ts";

const CALLS_AT_ONCE = 4;

const { values } = parseArgs({
  options: { agent: { type: "string" }, repeats: { type: "string", default: "1" } },
});
const repeats = Number(values.repeats);
if (values.agent !== AGENT_VERSION || !Number.isInteger(repeats) || repeats < 1) {
  console.error(`Usage: npm run run -- --agent ${AGENT_VERSION} --repeats 2`);
  process.exit(1);
}

const started_at = new Date().toISOString();
const run: Run = { id: `${fileTime(started_at)}_${AGENT_VERSION}`, agent_version: AGENT_VERSION, started_at, repeats };
const folder = `calls/${run.id}`;

// Load every situation first, so a mistake in a file stops the run before any call is made.
const situations = listSituationIds().map(loadSituation);
const waiting = situations.flatMap((situation) =>
  Array.from({ length: repeats }, (_, i) => ({ situation, repeat: i + 1 })),
);

saveOnce(`${folder}/run.json`, run);
console.log(`Run ${run.id}: ${waiting.length} calls, ${CALLS_AT_ONCE} at a time.\n`);

// Each worker takes the next waiting call until none are left.
async function worker() {
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    const { situation, repeat } = next;
    const name = `${situation.id}_${repeat}`;
    const callStartedAt = new Date().toISOString();
    try {
      const call = await runCall(situation);
      saveOnce(`${folder}/${name}.json`, call);
      const failed = gradeCall(call, situation).filter((grade) => !grade.passed);
      console.log(`${failed.length === 0 ? "PASS " : "FAIL "} ${name}`);
      for (const grade of failed) console.log(`        ${grade.name}: ${grade.reason}`);
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      const callError: CallError = { situation_id: situation.id, repeat, started_at: callStartedAt, error };
      saveOnce(`${folder}/${name}.error.json`, callError);
      console.log(`ERROR ${name}: ${error}`);
    }
  }
}
await Promise.all(Array.from({ length: CALLS_AT_ONCE }, worker));

console.log(`\nSaved in ${folder}/`);
