// Reads the numbered rules out of the clinic's written policy, so that a situation
// can point to them by number and the app can show their text.
import { readFileSync } from "node:fs";

export type PolicyRule = { number: number; text: string };

export function loadPolicy(): PolicyRule[] {
  const lines = readFileSync("policy/clinic-policy.md", "utf8").split("\n");
  return lines.flatMap((line) => {
    const match = line.match(/^(\d+)\. (.+)$/);
    return match ? [{ number: Number(match[1]), text: match[2] }] : [];
  });
}
