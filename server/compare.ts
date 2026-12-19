// Works out the "Compare versions" page: every grade for two runs side by side, and what
// each version costs per call.
import type { CompareDetail, PassCount, RunCost } from "./api-types.ts";
import { countPasses, getCall, listCalls, listRuns } from "./db.ts";
import { GRADES } from "./grades/index.ts";

// Compares pass rates, because a grade can apply to fewer calls in one run than the other.
function changeBetween(first: PassCount | null, second: PassCount | null): "better" | "worse" | "same" | null {
  if (!first?.counted || !second?.counted) return null;
  const difference = second.passed / second.counted - first.passed / first.counted;
  if (difference === 0) return "same";
  return difference > 0 ? "better" : "worse";
}

const average = (numbers: number[]) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

function costOf(callIds: string[]): RunCost {
  const calls = callIds.map((id) => getCall(id)!.call);
  const patient_turns = average(calls.map((call) => call.turns.filter((turn) => turn.speaker === "patient").length));
  const costs = calls.map((call) => call.turns.flatMap((turn) => (turn.speaker === "agent" ? [turn.cost] : [])));
  // The first run of version A was saved without times and tokens.
  if (costs.flat().some((cost) => !cost)) return { patient_turns, agent_seconds: null, tokens_in: null, tokens_out: null };

  const perCall = (field: "milliseconds" | "tokens_in" | "tokens_out") =>
    average(costs.map((replies) => replies.reduce((sum, cost) => sum + cost![field], 0)));
  return {
    patient_turns,
    agent_seconds: perCall("milliseconds") / 1000,
    tokens_in: perCall("tokens_in"),
    tokens_out: perCall("tokens_out"),
  };
}

// Without ids it picks the newest run of version A and the newest run of version B.
// Returns undefined when there are not two runs to compare.
export function compareRuns(firstId?: string, secondId?: string): CompareDetail | undefined {
  const runs = listRuns(); // newest first
  const pick = (id: string | undefined, version: string) =>
    runs.find((run) => (id ? run.id === id : run.agent_version === version));
  const first = pick(firstId, "A");
  const second = pick(secondId, "B");
  if (!first || !second) return undefined;

  const calls = listCalls();
  const inRun = (runId: string) => calls.filter((call) => call.run_id === runId);
  const firstCalls = inRun(first.id);
  const secondCalls = inRun(second.id);
  const situations = new Map([...firstCalls, ...secondCalls].map((call) => [call.situation_id, call.situation_title]));

  const firstTotals = countPasses(firstCalls);
  const secondTotals = countPasses(secondCalls);
  const find = (counts: PassCount[], name: string) => counts.find((count) => count.name === name) ?? null;

  const grades = GRADES.map(({ name }) => {
    const rows = [...situations.keys()].sort().flatMap((id) => {
      const a = find(countPasses(firstCalls.filter((call) => call.situation_id === id)), name);
      const b = find(countPasses(secondCalls.filter((call) => call.situation_id === id)), name);
      if (!a && !b) return []; // this grade does not apply to this situation
      return [{ situation_id: id, situation_title: situations.get(id)!, first: a, second: b, change: changeBetween(a, b) }];
    });
    return { name, first: find(firstTotals, name), second: find(secondTotals, name), rows };
  });

  const ids = (list: typeof calls) => list.map((call) => call.id);
  return { runs, first, second, grades, costs: { first: costOf(ids(firstCalls)), second: costOf(ids(secondCalls)) } };
}
