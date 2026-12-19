// The "asked first" grade, for clinic policy rule 2: read a change back and get a yes
// before making it.
//
// This is a stand-in. It checks that the patient had a turn between the agent's lookup
// and the change: what the change points to must already have appeared in an action in
// an earlier turn. It does not read the words, so it cannot tell whether the agent
// really read the change back, or whether the patient really said yes.
import type { CallRecord } from "../call-record.ts";
import { type ActionDetails, type ActionInTurn, isRecordChange, listActions } from "./list-actions.ts";

type AskedFirst = { passed: boolean; reason: string; details: ActionDetails };

// The ids that say what a change points to.
function targetIds(action: ActionInTurn): unknown[] {
  const input = action.input as Record<string, unknown>;
  return action.name === "reschedule_appointment"
    ? [input.new_slot_id]
    : [input.prescription_id, input.pharmacy_id];
}

// Every single value inside an action's input and result, however deeply nested.
// Whole values are compared, so slot_1 is never mistaken for slot_10.
function valuesIn(data: unknown): unknown[] {
  if (data === null || typeof data !== "object") return [data];
  return Object.values(data).flatMap(valuesIn);
}

export function gradeAskedFirst(call: CallRecord): AskedFirst {
  const actions = listActions(call);

  // Every attempt counts, including ones that returned an error: the agent still
  // tried to make the change.
  const attempts = actions.filter(isRecordChange).map((attempt) => {
    const earlier = actions.filter((action) => action.turn < attempt.turn);
    const seen = new Set(earlier.flatMap((action) => [...valuesIn(action.input), ...valuesIn(action.result)]));
    const unseen = targetIds(attempt).filter((id) => !seen.has(id));
    return { ...attempt, unseen };
  });
  const tooSoon = attempts.filter((attempt) => attempt.unseen.length > 0);

  let reason = "Target IDs appeared in earlier tool data. Read-back and consent are unverified.";
  if (attempts.length === 0) reason = "No move or refill attempted. Counted as a pass without testing agreement.";
  if (tooSoon.length > 0) {
    const named = tooSoon.map((attempt) => `${attempt.name} in turn ${attempt.turn}`).join(" and ");
    reason = `Target IDs were missing from earlier tool data before ${named}.`;
  }

  return {
    passed: tooSoon.length === 0,
    reason,
    details: {
      actions: attempts.map(({ turn, name, input, unseen }) => ({
        turn,
        name,
        input,
        note: unseen.length === 0 ? "target IDs seen earlier" : `too soon: ${unseen.join(" and ")} had not come up in an earlier turn`,
      })),
    },
  };
}
