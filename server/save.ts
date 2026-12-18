// Saves an object as a JSON file, and refuses to overwrite one that already exists:
// saved calls are the originals and are never edited.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export function saveOnce(path: string, data: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
}

// A time that is safe to use in a file name.
export const fileTime = (isoTime: string) => isoTime.replace(/[:.]/g, "-");
