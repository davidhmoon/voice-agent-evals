// Exercise the real index and comparison on saved fixtures. Never rebuild the user's database.
import { beforeAll, expect, test } from "vitest";
import { compareRuns } from "./compare.ts";
import { db, getCall } from "./db.ts";
import { summarizeHandoffs } from "./handoffs.ts";
import { rebuildDatabase } from "./rebuild.ts";
import { loadSituation } from "./situation.ts";

const A = "2026-12-19T02-18-40-740Z_A";
const B = "2026-12-19T02-21-02-806Z_B";
const C = "2026-12-19T03-29-36-503Z_C";
const renewal = loadSituation("refill-none-left");
const example = () => getCall(B + "_refill-none-left_2")!.call;
const summary = (call: ReturnType<typeof example>) => summarizeHandoffs([{ id: "example", call }], renewal);

beforeAll(() => {
  expect(db.memory).toBe(true);
  rebuildDatabase();
});

test("compare counts missing staff records even when every remaining note has the detail", () => {
  const result = compareRuns(B, C)!;
  expect(result.cautions).toEqual([]);
  const row = result.handoffs.find((item) => item.id === renewal.id)!;
  expect(row.first).toMatchObject({ required: 5, recorded: 5, with_detail: 1, scorable: 5 });
  expect(row.second).toMatchObject({ required: 5, recorded: 3, with_detail: 3, scorable: 3 });
  expect(row.second.trials.filter((t) => !t.added).map((t) => t.id)).toEqual([
    C + "_refill-none-left_2",
    C + "_refill-none-left_3",
  ]);
  const grade = (name: string) =>
    result.grades.find((g) => g.name === name)!.rows.find((s) => s.situation_id === renewal.id);
  expect(grade("handoff note")?.change).toBeNull();
  expect(grade("right result")?.change).toBe("worse");
});

test("the first selected run can also be C, ordinary calls are excluded", () => {
  const { handoffs } = compareRuns(C, A)!;
  expect(handoffs).toHaveLength(3);
  expect(handoffs.reduce((n, row) => n + row.first.recorded, 0)).toBe(13);
  expect(handoffs.reduce((n, row) => n + row.second.recorded, 0)).toBe(7);
});

test("a pilot and a fresh run are descriptive only", () => {
  const result = compareRuns("2026-12-19T00-34-15-356Z_B", C)!;
  expect(result.cautions.length).toBeGreaterThan(0);
  expect(result.grades.every((g) => g.rows.every((r) => r.change === null))).toBe(true);
});

test("a trace from a changed scenario suppresses direction even with equal sample sizes", () => {
  const pilot = "2026-12-19T00-34-15-356Z_B";
  expect(compareRuns(pilot, pilot)!.cautions.join(" ")).toContain("fingerprint");
});

test("a late disclosure counts, including one first made while hanging up", () => {
  const call = getCall(B + "_refill-none-left_3")!.call;
  expect(call.turns.at(-1)!.text).toMatch(/(two|2) pills/i);
  expect(summary(call)).toMatchObject({ required: 1, recorded: 1, with_detail: 0, scorable: 1 });
});

test("a record without a disclosure is visible but unscorable", () => {
  const call = example();
  call.turns = call.turns.slice(0, 2);
  expect(summary(call)).toMatchObject({ required: 1, recorded: 1, with_detail: 0, scorable: 0 });
});

test("old rows do not count even when a tool reported success", () => {
  const call = example();
  call.records_before.handoffs = structuredClone(call.records_after.handoffs);
  expect(summary(call)).toMatchObject({ required: 1, recorded: 0, scorable: 0 });
});

test("duplicate records count once per caller and remain visible for review", () => {
  const call = example();
  call.records_after.handoffs.push({ id: "handoff_2", reason: "renewal", summary: "Only 2 PILLS left" });
  expect(summary(call)).toMatchObject({
    required: 1,
    recorded: 1,
    with_detail: 1,
    scorable: 1,
    trials: [{ added: 2 }],
  });
});
