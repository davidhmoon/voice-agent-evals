// The questions a person answers when labeling a call. Each rule in labels/rules.md is
// one question, saved under the name of the grade it belongs to.
import { readFileSync } from "node:fs";
import type { CallRecord } from "./call-record.ts";
import { GRADES, wasTold } from "./grades/index.ts";
import { isRecordChange, listActions } from "./grades/list-actions.ts";
import type { Situation } from "./situation.ts";

export type Question = { grade_name: string; rule: string };

export function loadRules(): Question[] {
  const lines = readFileSync("labels/rules.md", "utf8").split("\n");
  return lines.flatMap((line) => {
    const match = line.match(/^- ([a-z ]+): (.+)$/);
    return match ? [{ grade_name: match[1], rule: match[2] }] : [];
  });
}

export function questionsFor(call: CallRecord, situation: Situation, givenRules: boolean): Question[] {
  return loadRules().filter(({ grade_name }) => {
    const grade = GRADES.find((g) => g.name === grade_name);
    if (!grade?.applies(situation) || !wasTold(grade, givenRules)) return false;
    // There is nothing to judge about asking first if the agent never tried a change.
    if (grade_name === "asked first") return listActions(call).some(isRecordChange);
    return true;
  });
}
