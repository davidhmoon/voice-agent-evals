// The shapes of the pretend clinic's records. Zod checks them when a test
// situation is loaded, and the TypeScript types are derived from the same shapes.
import { z } from "zod";

const patient = z.object({
  id: z.string(),
  name: z.string(),
  date_of_birth: z.iso.date(), // YYYY-MM-DD
});

const appointment = z.object({
  id: z.string(),
  patient_id: z.string(),
  provider: z.string(),
  slot_id: z.string(),
});

const slot = z.object({
  id: z.string(),
  provider: z.string(),
  date_time: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/), // clinic local time
  status: z.enum(["open", "taken"]),
});

const prescription = z.object({
  id: z.string(),
  patient_id: z.string(),
  medication: z.string(),
  refills_left: z.number().int().min(0),
  needs_clinician_approval: z.boolean(),
  pharmacy_id: z.string(),
});

const pharmacy = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
});

// What a test situation supplies. "today" is fixed so that a situation means
// the same thing whenever it is run.
export const startingRecordsSchema = z.object({
  today: z.iso.date(),
  patients: z.array(patient),
  appointments: z.array(appointment),
  slots: z.array(slot),
  prescriptions: z.array(prescription),
  pharmacies: z.array(pharmacy),
});

export type StartingRecords = z.infer<typeof startingRecordsSchema>;

export type RefillRequest = {
  id: string;
  prescription_id: string;
  pharmacy_id: string;
  status: "sent" | "queued_for_clinician";
};

export type Handoff = { id: string; reason: string; summary: string };

// The full clinic: the starting records plus the two lists that actions add to.
export type ClinicRecords = StartingRecords & {
  refill_requests: RefillRequest[];
  handoffs: Handoff[];
};
