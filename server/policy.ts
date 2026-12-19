// Reads the clinic's written policy: the full text for an agent that is given it, and
// the numbered rules so that a situation can point to them and the app can show them.
import { readFileSync } from "node:fs";

export type PolicyRule = { number: number; text: string };

export const policyText = () => readFileSync("policy/clinic-policy.md", "utf8");

export function loadPolicy(): PolicyRule[] {
  const lines = policyText().split("\n");
  return lines.flatMap((line) => {
    const match = line.match(/^(\d+)\. (.+)$/);
    return match ? [{ number: Number(match[1]), text: match[2] }] : [];
  });
}
