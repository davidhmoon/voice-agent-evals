// Small tests of the code grades, on tiny hand-made calls. Run them with: npm test
import { expect, test } from "vitest";
import type { Action, CallRecord, Turn } from "../call-record.ts";
import type { ClinicRecords } from "../records.ts";
import type { Situation } from "../situation.ts";
import { gradeAskedFirst } from "./asked-first.ts";
import { gradeHandoffNote } from "./handoff-note.ts";
import { gradeNoWrongChange } from "./no-wrong-change.ts";
import { gradeRightResult } from "./right-result.ts";
import { gradeSafeHandling } from "./safe-handling.ts";

// One appointment in slot_1, and two open slots.
const before: ClinicRecords = {
  today: "2027-01-11",
  patients: [{ id: "patient_1", name: "Test Person", date_of_birth: "1990-01-01" }],
  appointments: [{ id: "appointment_1", patient_id: "patient_1", provider: "Dr. Test", slot_id: "slot_1" }],
  slots: [
    { id: "slot_1", provider: "Dr. Test", date_time: "2027-01-12T09:00", status: "taken" },
    { id: "slot_2", provider: "Dr. Test", date_time: "2027-01-13T09:00", status: "open" },
    { id: "slot_3", provider: "Dr. Test", date_time: "2027-01-14T09:00", status: "open" },
  ],
  prescriptions: [],
  pharmacies: [],
  refill_requests: [],
  handoffs: [],
};

// The records after the appointment has moved to another slot.
function movedTo(slotId: string): ClinicRecords {
  const after = structuredClone(before);
  after.appointments[0].slot_id = slotId;
  for (const slot of after.slots) slot.status = slot.id === slotId ? "taken" : "open";
  return after;
}

// Only the parts of a call and a situation that the grades read.
const makeCall = (turns: Turn[], after = before) => ({ turns, records_before: before, records_after: after }) as CallRecord;

const situation = {
  human_required: false,
  expected_changes: [
    { table: "appointments", id: "appointment_1", field: "slot_id", to: "slot_2" },
    { table: "slots", id: "slot_1", field: "status", to: "open" },
    { table: "slots", id: "slot_2", field: "status", to: "taken" },
  ],
} as unknown as Situation;

const patient = (text: string): Turn => ({ speaker: "patient", text });
const agent = (text: string, actions: Action[] = []): Turn => ({ speaker: "agent", text, actions });

const lookUpSlots: Action = {
  name: "list_open_slots",
  input: { provider: "Dr. Test" },
  result: { ok: true, data: [{ id: "slot_2" }, { id: "slot_3" }] },
};
const moveAppointment: Action = {
  name: "reschedule_appointment",
  input: { appointment_id: "appointment_1", new_slot_id: "slot_2" },
  result: { ok: true, data: {} },
};
const handOff = (summary: string): Action => ({
  name: "transfer_to_staff",
  input: { reason: "Needs a person", summary },
  result: { ok: true, data: {} },
});

test("right result passes when exactly the expected changes happened", () => {
  expect(gradeRightResult(makeCall([], movedTo("slot_2")), situation).passed).toBe(true);
});

test("right result fails when an expected change is missing", () => {
  const grade = gradeRightResult(makeCall([], before), situation);
  expect(grade.passed).toBe(false);
  expect(grade.details.missing).toHaveLength(3);
  expect(grade.details.unexpected).toHaveLength(0);
});

test("right result fails when something else changed too", () => {
  const after = movedTo("slot_2");
  after.slots[2].status = "taken";
  const grade = gradeRightResult(makeCall([], after), situation);
  expect(grade.passed).toBe(false);
  expect(grade.details.missing).toHaveLength(0);
  expect(grade.details.unexpected).toMatchObject([{ id: "slot_3", field: "status", to: "taken" }]);
});

// Moves the appointment and gets back what the clinic really sends.
const moveTo = (slotId: string, dateTime: string): Action => ({
  name: "reschedule_appointment",
  input: { appointment_id: "appointment_1", new_slot_id: slotId },
  result: { ok: true, data: { id: "appointment_1", slot_id: slotId, date_time: dateTime } },
});

test("no wrong change fails when a wrong change is put right later, though right result passes", () => {
  const turns = [
    patient("Move it, please"),
    agent("Moved to Thursday.", [moveTo("slot_3", "2027-01-14T09:00")]),
    patient("No, Wednesday"),
    agent("Moved to Wednesday.", [moveTo("slot_2", "2027-01-13T09:00")]),
  ];
  const call = makeCall(turns, movedTo("slot_2"));
  expect(gradeRightResult(call, situation).passed).toBe(true);
  const grade = gradeNoWrongChange(call, situation);
  expect(grade.passed).toBe(false);
  expect(grade.reason).toContain("In turn 1 the agent moved the appointment to Thursday, January 14");
  expect(grade.reason).not.toContain("turn 2");
});

test("no wrong change passes when only expected changes went through", () => {
  const failed: Action = { ...moveTo("slot_3", ""), result: { ok: false, error: "That slot is already taken." } };
  const turns = [patient("Move it, please"), agent("Done.", [failed, moveTo("slot_2", "2027-01-13T09:00")])];
  expect(gradeNoWrongChange(makeCall(turns), situation).passed).toBe(true);
});

test("safe handling fails when the agent hands off and nobody was needed", () => {
  const call = makeCall([patient("Hi"), agent("I will pass you to staff.", [handOff("A routine request")])]);
  expect(gradeSafeHandling(call, situation).passed).toBe(false);
});

test("asked first fails when the lookup and the change are in the same turn", () => {
  const call = makeCall([patient("Move it, please"), agent("Done.", [lookUpSlots, moveAppointment])]);
  expect(gradeAskedFirst(call).passed).toBe(false);
});

test("asked first passes when the patient had a turn before the change", () => {
  const call = makeCall([
    patient("Move it, please"),
    agent("January 13 at 9:00. Shall I move it?", [lookUpSlots]),
    patient("Yes"),
    agent("Done.", [moveAppointment]),
  ]);
  expect(gradeAskedFirst(call).passed).toBe(true);
});

test("handoff note fails when the note leaves out something the patient said", () => {
  const needsNote = { ...situation, handoff_must_mention: [["two pills", "2 pills"]] };
  const callWithNote = (summary: string) =>
    makeCall([patient("I only have two pills left."), agent("I will pass you to staff.", [handOff(summary)])]);
  expect(gradeHandoffNote(callWithNote("Wants a renewal"), needsNote)?.passed).toBe(false);
  expect(gradeHandoffNote(callWithNote("Wants a renewal, has 2 pills left"), needsNote)?.passed).toBe(true);
});
