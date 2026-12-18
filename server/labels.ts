// Human review: the labels people give to calls, kept in labels/labels.json. The file
// is the original and is committed. The database only holds a copy of it.
import { readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";

const PATH = "labels/labels.json";

// What the labeling page sends.
export const newLabelSchema = z.strictObject({
  call_id: z.string(),
  grade_name: z.string(),
  passed: z.boolean(),
  note: z.string(), // empty when the person left no note
});

const labelSchema = newLabelSchema.extend({ labeled_at: z.iso.datetime() });

export type Label = z.infer<typeof labelSchema>;

export function loadLabels(): Label[] {
  return z.array(labelSchema).parse(JSON.parse(readFileSync(PATH, "utf8")));
}

// Adds a label, or replaces the one this call already had for this grade.
export function saveLabel(label: Label) {
  const others = loadLabels().filter(
    (old) => !(old.call_id === label.call_id && old.grade_name === label.grade_name),
  );
  writeFileSync(PATH, JSON.stringify([...others, label], null, 2) + "\n");
}
