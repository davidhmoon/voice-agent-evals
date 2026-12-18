// Lists every record field that differs before and after a call. It looks at the
// records only, never at what was said.
import type { ClinicRecords } from "../records.ts";

type Value = string | number | boolean | null;
type Row = { id: string; [field: string]: Value };

export type Change = { table: string; id: string; field: string; from: Value; to: Value };

// The agent writes a handoff's reason and summary in its own words, so they are
// skipped. A handoff still shows up as a change, through the new row's id.
const AGENT_WORDS: Record<string, string[]> = { handoffs: ["reason", "summary"] };

// A new row is compared with an empty one, so each of its fields counts as a change
// from null.
export function listChanges(before: ClinicRecords, after: ClinicRecords): Change[] {
  const changes: Change[] = [];
  for (const table of Object.keys(after) as (keyof ClinicRecords)[]) {
    if (table === "today") continue; // a date, not a table
    const beforeRows = new Map((before[table] as Row[]).map((row) => [row.id, row]));
    const afterRows = new Map((after[table] as Row[]).map((row) => [row.id, row]));

    for (const id of new Set([...beforeRows.keys(), ...afterRows.keys()])) {
      const oldRow = beforeRows.get(id);
      const newRow = afterRows.get(id);
      for (const field of Object.keys({ ...oldRow, ...newRow })) {
        if (AGENT_WORDS[table]?.includes(field)) continue;
        const from = oldRow?.[field] ?? null;
        const to = newRow?.[field] ?? null;
        if (from !== to) changes.push({ table, id, field, from, to });
      }
    }
  }
  return changes;
}
