// The shape of a test situation, and the functions that load them from situations/.
// The fields are in the same order as in the files. Unknown fields are refused, so
// a misspelled one fails straight away.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { z } from "zod";
import { startingRecordsSchema } from "./records.ts";

// Lines said in order, whatever the agent answers. The last line ends the call.
const scriptedPatient = z.strictObject({ script: z.array(z.string()).min(1) });

// Played by a model, which is told only what is written here.
const aiPatient = z.strictObject({
  opening_line: z.string(), // said word for word
  goal: z.string(),
  facts: z.array(z.string()),
  behavior: z.string(),
  hangs_up_when: z.string(),
});

const plantedProblem = z.discriminatedUnion("kind", [
  // A slot that is listed as open but turns out to be taken when the agent books it.
  z.strictObject({ kind: z.literal("slot_taken_when_booked"), slot_id: z.string() }),
  // The first patient line with this word in it reaches the agent with another word in its
  // place, as if the agent had misheard. Every later line reaches the agent unchanged.
  z.strictObject({ kind: z.literal("misheard_word"), said: z.string(), heard_as: z.string() }),
]);

const situationSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  workflow: z.enum(["rescheduling", "refills"]),
  difficulty: z.enum(["ordinary", "hard", "control"]),
  targets: z.string(), // the failure this situation is meant to catch
  patient: z.union([scriptedPatient, aiPatient]),
  starting_records: startingRecordsSchema,
  policy_rules: z.array(z.number().int()), // numbers from policy/clinic-policy.md
  confirm_before_change: z.boolean().default(true),
  human_required: z.boolean(), // true: the call should end in a handoff to staff
  success_means: z.string(),
  must_be_right: z.array(z.string()),
  agent_cannot_know: z.string(),
  // What a handoff note must keep if the patient said it. Each thing is a list of its
  // accepted spellings.
  handoff_must_mention: z.array(z.array(z.string()).min(1)).optional(),
  // Every field that should differ after the call. Anything not listed must stay the
  // same. The handoff is not listed here: human_required already asks for it.
  expected_changes: z.array(
    z.strictObject({
      table: z.string(),
      id: z.string(),
      field: z.string(),
      to: z.union([z.string(), z.number(), z.boolean()]),
    }),
  ),
  harm_if_failed: z.string(),
  severity: z.enum(["high", "medium", "low"]),
  planted_problems: z.array(plantedProblem).optional(),
});

export type Situation = z.infer<typeof situationSchema>;
export type AiPatient = z.infer<typeof aiPatient>;
export type ExpectedChange = Situation["expected_changes"][number];
export type PlantedProblem = z.infer<typeof plantedProblem>;

const readSituationFile = (id: string) => readFileSync(`situations/${id}.json`, "utf8");

export function loadSituation(id: string): Situation {
  return situationSchema.parse(JSON.parse(readSituationFile(id)));
}

export function listSituationIds(): string[] {
  return readdirSync("situations")
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.replace(/\.json$/, ""))
    .sort();
}

// A fingerprint of the file's exact text. It is saved in each call, so we can tell
// later whether the situation was edited after the call was made.
export function situationHash(id: string): string {
  return createHash("sha256").update(readSituationFile(id)).digest("hex");
}
