// Works out the "Compare versions" page: every grade for two runs side by side, and what
// each version costs per call.
import type { CompareDetail, PassCount, RunCost } from "./api-types.ts";
import { countPasses, getCall, listCalls, listRuns } from "./db.ts";
import { GRADES } from "./grades/index.ts";
import type { CallRecord } from "./call-record.ts";
import { summarizeHandoffs } from "./handoffs.ts";
import { loadSituation, situationHash } from "./situation.ts";

// Do not rank partial results or compare different denominators.
function changeBetween(first: PassCount | null, second: PassCount | null): "better" | "worse" | "same" | null {
  if (!first?.counted || !second?.counted || first.counted !== second.counted || first.waiting || second.waiting) return null;
  const difference = second.passed / second.counted - first.passed / first.counted;
  if (difference === 0) return "same";
  return difference > 0 ? "better" : "worse";
}

const average = (numbers: number[]) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

function costOf(calls: CallRecord[]): RunCost {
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
  if (!firstCalls.length || !secondCalls.length) return undefined;
  const situations = new Map([...firstCalls, ...secondCalls].map((call) => [call.situation_id, call.situation_title]));

  const records = new Map([...firstCalls, ...secondCalls].map(({ id }) => [id, getCall(id)!.call]));
  const cautions: string[] = [];
  if (first.errors || second.errors) cautions.push("Some attempts ended in errors. See each run for details.");
  const handoffs: CompareDetail["handoffs"] = [];
  for (const id of [...situations.keys()].sort()) {
    const situation = loadSituation(id);
    const hash = situationHash(id);
    const attempts = (items: typeof calls) => items.filter((item) => item.situation_id === id)
      .map((item) => ({ id: item.id, call: records.get(item.id)! }));
    const a = attempts(firstCalls);
    const b = attempts(secondCalls);
    if (a.length !== first.repeats || b.length !== second.repeats || a.length !== b.length) {
      cautions.push(situation.title + " has missing or unequal samples.");
    } else if ([...a, ...b].some(({ call }) => call.situation_hash !== hash)) {
      cautions.push(situation.title + " has a missing or different scenario fingerprint.");
    }
    if (situation.human_required) {
      handoffs.push({
        id, title: situation.title,
        phrases: (situation.handoff_must_mention ?? []).map((words) => words.join(" or ")),
        first: summarizeHandoffs(a, situation),
        second: summarizeHandoffs(b, situation),
      });
    }
  }

  const firstTotals = countPasses(firstCalls);
  const secondTotals = countPasses(secondCalls);
  const find = (counts: PassCount[], name: string) => counts.find((count) => count.name === name) ?? null;

  const grades = GRADES.map(({ name }) => {
    const rows = [...situations.keys()].sort().flatMap((id) => {
      const a = find(countPasses(firstCalls.filter((call) => call.situation_id === id)), name);
      const b = find(countPasses(secondCalls.filter((call) => call.situation_id === id)), name);
      if (!a && !b) return []; // this grade does not apply to this situation
      const change = cautions.length || name === "handoff note" ? null : changeBetween(a, b);
      return [{ situation_id: id, situation_title: situations.get(id)!, first: a, second: b, change }];
    });
    return { name, first: find(firstTotals, name), second: find(secondTotals, name), rows };
  });

  const cost = (list: typeof calls) => costOf(list.map((item) => records.get(item.id)!));
  return { runs, first, second, grades, handoffs, cautions, costs: { first: cost(firstCalls), second: cost(secondCalls) } };
}
