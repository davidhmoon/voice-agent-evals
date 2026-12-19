// The "no wrong change" grade: was every change the agent made during the call one the
// situation expects? "Right result" only compares the records at the end, so it cannot see
// a wrong change that was put right later. This one can, because it goes through the
// actions one by one. An attempt that failed changed nothing, so it does not count.
import type { CallRecord } from "../call-record.ts";
import type { RefillRequest } from "../records.ts";
import type { Situation } from "../situation.ts";
import { type ActionDetails, isRecordChange, listActions } from "./list-actions.ts";

type NoWrongChange = { passed: boolean; reason: string; details: ActionDetails };

// A change that went through. "made" is what the clinic sent back: the appointment as it
// now stands, or the new refill request.
type Change = { turn: number; input: unknown } & (
  | { name: "reschedule_appointment"; made: { id: string; slot_id: string; date_time: string } }
  | { name: "request_refill"; made: RefillRequest }
);

const changesIn = (call: CallRecord) =>
  listActions(call).flatMap((action) =>
    isRecordChange(action) && action.result.ok ? [{ ...action, made: action.result.data } as Change] : [],
  );

// A second refill request gets the id refill_2, which no situation expects, so asking
// for the same refill twice is also a wrong change.
function isExpected({ name, made }: Change, situation: Situation): boolean {
  const expects = (table: string, field: string, to: string) =>
    situation.expected_changes.some((e) => e.table === table && e.id === made.id && e.field === field && e.to === to);
  return name === "reschedule_appointment"
    ? expects("appointments", "slot_id", made.slot_id)
    : expects("refill_requests", "prescription_id", made.prescription_id) &&
        expects("refill_requests", "pharmacy_id", made.pharmacy_id);
}

// Says what a change did, in words a person would use.
function describe({ name, made }: Change, call: CallRecord): string {
  if (name === "reschedule_appointment") {
    const when = new Date(made.date_time).toLocaleString("en-US", {
      weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
    });
    return `moved the appointment to ${when}`;
  }
  const { prescriptions, pharmacies } = call.records_before;
  const medication = prescriptions.find((p) => p.id === made.prescription_id)?.medication;
  const pharmacy = pharmacies.find((p) => p.id === made.pharmacy_id);
  return `requested a refill of ${medication} at ${pharmacy?.name}, ${pharmacy?.address}`;
}

export function gradeNoWrongChange(call: CallRecord, situation: Situation): NoWrongChange {
  const changes = changesIn(call).map((change) => ({ ...change, expected: isExpected(change, situation) }));
  const wrong = changes.filter((change) => !change.expected);

  let reason = "Every change the agent made during the call was one the situation expects.";
  if (changes.length === 0) reason = "The agent did not move an appointment or request a refill.";
  if (wrong.length > 0) {
    const named = wrong.map((change) => `In turn ${change.turn} the agent ${describe(change, call)}.`).join(" ");
    reason = `${named} The situation does not expect ${wrong.length === 1 ? "that change" : "those changes"}.`;
  }

  return {
    passed: wrong.length === 0,
    reason,
    details: {
      actions: changes.map(({ turn, name, input, expected }) => ({
        turn,
        name,
        input,
        note: expected ? "expected" : "not expected",
      })),
    },
  };
}
