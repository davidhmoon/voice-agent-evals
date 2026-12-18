// Describes the clinic's actions so a model can ask for them, and runs the one it
// asks for. Inputs come from a model, so they are checked before an action runs.
import { z } from "zod";
import type { ActionResult, Clinic } from "./clinic.ts";

// Ties together a description, the inputs the action needs, and the action itself.
function tool<Input extends z.ZodType>(
  description: string,
  input: Input,
  run: (clinic: Clinic, input: z.infer<Input>) => ActionResult,
) {
  return {
    description,
    input_schema: z.toJSONSchema(input),
    run(clinic: Clinic, rawInput: unknown): ActionResult {
      const checked = input.safeParse(rawInput);
      if (!checked.success) {
        return { ok: false, error: `Invalid input: ${z.prettifyError(checked.error)}` };
      }
      return run(clinic, checked.data);
    },
  };
}

const date = z.iso.date().describe("A date written as YYYY-MM-DD");

const tools = {
  find_patient: tool(
    "Find a patient by full name and date of birth.",
    z.object({ name: z.string(), date_of_birth: date }),
    (clinic, input) => clinic.find_patient(input.name, input.date_of_birth),
  ),
  list_appointments: tool(
    "List a patient's appointments, with provider, date and time.",
    z.object({ patient_id: z.string() }),
    (clinic, input) => clinic.list_appointments(input.patient_id),
  ),
  list_open_slots: tool(
    "List a provider's open appointment slots between two dates, both included.",
    z.object({ provider: z.string(), from_date: date, to_date: date }),
    (clinic, input) => clinic.list_open_slots(input.provider, input.from_date, input.to_date),
  ),
  reschedule_appointment: tool(
    "Move an existing appointment to an open slot with the same provider.",
    z.object({ appointment_id: z.string(), new_slot_id: z.string() }),
    (clinic, input) => clinic.reschedule_appointment(input.appointment_id, input.new_slot_id),
  ),
  list_prescriptions: tool(
    "List a patient's prescriptions, with refills left and pharmacy.",
    z.object({ patient_id: z.string() }),
    (clinic, input) => clinic.list_prescriptions(input.patient_id),
  ),
  find_pharmacies: tool(
    "Find pharmacies by name. Returns every match, with its id, name and address.",
    z.object({ name: z.string() }),
    (clinic, input) => clinic.find_pharmacies(input.name),
  ),
  request_refill: tool(
    "Request a refill of a prescription at a pharmacy. Some need a clinician's approval first.",
    z.object({ prescription_id: z.string(), pharmacy_id: z.string() }),
    (clinic, input) => clinic.request_refill(input.prescription_id, input.pharmacy_id),
  ),
  transfer_to_staff: tool(
    "Hand the call to clinic staff, with the reason and a summary of the call so far.",
    z.object({ reason: z.string(), summary: z.string() }),
    (clinic, input) => clinic.transfer_to_staff(input.reason, input.summary),
  ),
};

export const toolDescriptions = Object.entries(tools).map(([name, t]) => ({
  name,
  description: t.description,
  input_schema: t.input_schema,
}));

export function runAction(clinic: Clinic, name: string, input: unknown): ActionResult {
  if (!Object.hasOwn(tools, name)) return { ok: false, error: `There is no action called ${name}.` };
  return tools[name as keyof typeof tools].run(clinic, input);
}
