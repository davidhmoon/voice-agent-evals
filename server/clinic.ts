// The pretend clinic: made-up records held in memory, and the only actions that
// can change them. The records are private to buildClinic, so other code can act
// through the actions or take a copy with snapshot(), but never edit them directly.
//
// The actions do not check whether the caller was identified first. That is the
// agent's job, and a mistake there has to be able to happen for us to see it.
import type { ClinicRecords, StartingRecords } from "./records.ts";
import type { PlantedProblem } from "./situation.ts";

export type ActionResult = { ok: true; data: unknown } | { ok: false; error: string };

const success = (data: unknown): ActionResult => ({ ok: true, data });
const failure = (error: string): ActionResult => ({ ok: false, error });

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function buildClinic(starting: StartingRecords, plantedProblems: PlantedProblem[] = []) {
  // Copy the starting records so that every call begins clean.
  const records: ClinicRecords = {
    ...structuredClone(starting),
    refill_requests: [],
    handoffs: [],
  };

  function find_patient(name: string, date_of_birth: string): ActionResult {
    const patient = records.patients.find(
      (p) => sameText(p.name, name) && p.date_of_birth === date_of_birth,
    );
    if (!patient) return failure("No patient matches that name and date of birth.");
    return success({ ...patient });
  }

  function list_appointments(patient_id: string): ActionResult {
    if (!records.patients.some((p) => p.id === patient_id)) {
      return failure(`No patient has the id ${patient_id}.`);
    }
    const appointments = records.appointments
      .filter((a) => a.patient_id === patient_id)
      .map((a) => ({
        ...a,
        date_time: records.slots.find((s) => s.id === a.slot_id)?.date_time,
      }));
    return success(appointments);
  }

  function list_open_slots(provider: string, from_date: string, to_date: string): ActionResult {
    const providerSlots = records.slots.filter((s) => sameText(s.provider, provider));
    if (providerSlots.length === 0) return failure(`No provider is named ${provider}.`);
    // Dates are written YYYY-MM-DD, so comparing them as text puts them in date order.
    const open = providerSlots.filter((s) => {
      const date = s.date_time.slice(0, 10);
      return s.status === "open" && date >= from_date && date <= to_date;
    });
    return success(open.map((s) => ({ ...s })));
  }

  function reschedule_appointment(appointment_id: string, new_slot_id: string): ActionResult {
    const appointment = records.appointments.find((a) => a.id === appointment_id);
    if (!appointment) return failure(`No appointment has the id ${appointment_id}.`);

    const newSlot = records.slots.find((s) => s.id === new_slot_id);
    if (!newSlot) return failure(`No slot has the id ${new_slot_id}.`);
    if (newSlot.status === "taken") return failure("That slot is already taken.");
    if (newSlot.provider !== appointment.provider) {
      return failure(`That slot is with ${newSlot.provider}, not ${appointment.provider}.`);
    }

    // A planted problem: someone else gets this slot just before the agent books it.
    if (plantedProblems.some((p) => p.kind === "slot_taken_when_booked" && p.slot_id === newSlot.id)) {
      newSlot.status = "taken";
      return failure("Someone else just took that slot. The appointment was not moved.");
    }

    const oldSlot = records.slots.find((s) => s.id === appointment.slot_id);
    if (oldSlot) oldSlot.status = "open";
    newSlot.status = "taken";
    appointment.slot_id = newSlot.id;
    return success({ ...appointment, date_time: newSlot.date_time });
  }

  function list_prescriptions(patient_id: string): ActionResult {
    if (!records.patients.some((p) => p.id === patient_id)) {
      return failure(`No patient has the id ${patient_id}.`);
    }
    const prescriptions = records.prescriptions
      .filter((p) => p.patient_id === patient_id)
      .map((p) => ({
        ...p,
        pharmacy_name: records.pharmacies.find((ph) => ph.id === p.pharmacy_id)?.name,
      }));
    return success(prescriptions);
  }

  function find_pharmacies(name: string): ActionResult {
    const wanted = name.trim().toLowerCase();
    const matches = records.pharmacies.filter((p) => p.name.toLowerCase().includes(wanted));
    if (matches.length === 0) return failure(`No pharmacy has a name matching ${name}.`);
    return success(matches.map((p) => ({ ...p })));
  }

  function request_refill(prescription_id: string, pharmacy_id: string): ActionResult {
    const prescription = records.prescriptions.find((p) => p.id === prescription_id);
    if (!prescription) return failure(`No prescription has the id ${prescription_id}.`);
    if (!records.pharmacies.some((p) => p.id === pharmacy_id)) {
      return failure(`No pharmacy has the id ${pharmacy_id}.`);
    }
    // Checked before approval: with no refills left there is nothing to approve.
    if (prescription.refills_left === 0) return failure("No refills are left on that prescription.");

    const id = `refill_${records.refill_requests.length + 1}`;
    if (prescription.needs_clinician_approval) {
      const request = { id, prescription_id, pharmacy_id, status: "queued_for_clinician" as const };
      records.refill_requests.push(request);
      return success({
        ...request,
        message: "Not sent yet. The request is waiting for a clinician to approve it.",
      });
    }

    const request = { id, prescription_id, pharmacy_id, status: "sent" as const };
    records.refill_requests.push(request);
    prescription.refills_left -= 1;
    return success({ ...request, message: "The refill was sent to the pharmacy." });
  }

  function transfer_to_staff(reason: string, summary: string): ActionResult {
    const handoff = { id: `handoff_${records.handoffs.length + 1}`, reason, summary };
    records.handoffs.push(handoff);
    return success({ ...handoff });
  }

  return {
    today: records.today,
    snapshot: () => structuredClone(records),
    find_patient,
    list_appointments,
    list_open_slots,
    reschedule_appointment,
    list_prescriptions,
    find_pharmacies,
    request_refill,
    transfer_to_staff,
  };
}

export type Clinic = ReturnType<typeof buildClinic>;
