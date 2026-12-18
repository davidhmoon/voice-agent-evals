// The "right result" grade: did the clinic's records end up exactly as the test
// situation expected? It compares records only. It never reads what was said.
import type { CallRecord } from "../call-record.ts";
import type { ClinicRecords } from "../records.ts";
import type { ExpectedChange, Situation } from "../situation.ts";

type Value = string | number | boolean | null;
type Row = { id: string; [field: string]: Value };

export type Change = { table: string; id: string; field: string; from: Value; to: Value };

export type RightResult = {
  passed: boolean;
  reason: string;
  details: {
    missing: ExpectedChange[]; // expected, but did not happen
    unexpected: Change[]; // happened, but was not expected
  };
};

// The agent writes a handoff's reason and summary in its own words, so this grade
// skips them. A handoff still shows up as a change, through the new row's id.
const AGENT_WORDS: Record<string, string[]> = { handoffs: ["reason", "summary"] };

// Lists every field that differs. A new row is compared with an empty one, so each
// of its fields counts as a change from null.
function listChanges(before: ClinicRecords, after: ClinicRecords): Change[] {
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

const isSameChange = (a: ExpectedChange, b: Change) =>
  a.table === b.table && a.id === b.id && a.field === b.field && a.to === b.to;

const isHandoff = (change: Change) => change.table === "handoffs";

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export function gradeRightResult(call: CallRecord, situation: Situation): RightResult {
  const actual = listChanges(call.records_before, call.records_after);

  // When a human is required, a handoff counts as an expected change. Any handoff will
  // do: expect the ones that were made, or a first one if there were none.
  const expected = [...situation.expected_changes];
  if (situation.human_required) {
    const made = actual.filter(isHandoff).map(({ table, id, field, to }) => ({ table, id, field, to: String(to) }));
    const wanted = { table: "handoffs", id: "handoff_1", field: "id", to: "handoff_1" };
    expected.push(...(made.length > 0 ? made : [wanted]));
  }

  const missing = expected.filter((e) => !actual.some((a) => isSameChange(e, a)));
  const unexpected = actual.filter((a) => !expected.some((e) => isSameChange(e, a)));
  const passed = missing.length === 0 && unexpected.length === 0;

  let reason: string;
  if (passed && expected.length === 0) {
    reason = "No records were meant to change, and none did.";
  } else if (passed) {
    reason = `The records changed exactly as expected (${count(expected.length, "change")}), and nothing else changed.`;
  } else {
    const problems: string[] = [];
    if (missing.length > 0) {
      problems.push(`${missing.length} of ${count(expected.length, "expected change")} did not happen.`);
    }
    if (unexpected.length > 0) problems.push(`${count(unexpected.length, "unexpected change")} happened.`);
    reason = problems.join(" ");
  }
  return { passed, reason, details: { missing, unexpected } };
}
