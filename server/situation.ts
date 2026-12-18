// The shape of a test situation, and the function that loads one from situations/.
import { readFileSync } from "node:fs";
import { z } from "zod";
import { startingRecordsSchema } from "./records.ts";

const situationSchema = z.object({
  id: z.string(),
  title: z.string(),
  workflow: z.enum(["rescheduling"]),
  starting_records: startingRecordsSchema,
  scripted_patient: z.array(z.string()).min(1), // said in order; the last line ends the call
  human_required: z.boolean(),
  // Every field that should differ after the call. Anything not listed must stay the same.
  expected_changes: z.array(
    z.object({
      table: z.string(),
      id: z.string(),
      field: z.string(),
      to: z.union([z.string(), z.number(), z.boolean()]),
    }),
  ),
});

export type Situation = z.infer<typeof situationSchema>;
export type ExpectedChange = Situation["expected_changes"][number];

export function loadSituation(id: string): Situation {
  return situationSchema.parse(JSON.parse(readFileSync(`situations/${id}.json`, "utf8")));
}
