// Finds every saved call on disk and gives each one its id. There are three kinds:
// single calls directly in calls/, calls in a run's folder, and planted cases.
import { readdirSync, readFileSync } from "node:fs";
import type { CallRecord } from "./call-record.ts";

export type SavedCall = { id: string; run_id: string | null; call: CallRecord };

export const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

// The names of the .json files in a folder, without the ending.
export function jsonNames(folder: string): string[] {
  return readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.replace(/\.json$/, ""))
    .sort();
}

// Each folder in calls/ is a run, and the folder's name is the run's id.
export function listRunIds(): string[] {
  return readdirSync("calls", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

export function loadSavedCalls(): SavedCall[] {
  const single = jsonNames("calls").map((name) => ({ id: name, run_id: null, call: readJson(`calls/${name}.json`) }));
  const inRuns = listRunIds().flatMap((run_id) =>
    jsonNames(`calls/${run_id}`)
      .filter((name) => name !== "run" && !name.endsWith(".error"))
      .map((name) => ({ id: `${run_id}_${name}`, run_id, call: readJson(`calls/${run_id}/${name}.json`) })),
  );
  const planted = jsonNames("planted").map((name) => ({
    id: `planted_${name}`,
    run_id: null,
    call: readJson(`planted/${name}.json`),
  }));
  return [...single, ...inRuns, ...planted];
}
