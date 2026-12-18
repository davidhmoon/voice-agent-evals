// The list of every grade: which calls each one applies to, and the function that
// works it out. A grade with no function can only be given by a person.
import type { CallRecord } from "../call-record.ts";
import type { Situation } from "../situation.ts";
import { gradeAskedFirst } from "./asked-first.ts";
import type { ActionDetails } from "./list-actions.ts";
import { gradeRightResult, type RightResult } from "./right-result.ts";
import { gradeSafeHandling } from "./safe-handling.ts";

export type AutomaticGrade = {
  passed: boolean;
  reason: string;
  details: RightResult["details"] | ActionDetails;
};

type GradeDefinition = {
  name: string;
  applies: (situation: Situation) => boolean;
  grade?: (call: CallRecord, situation: Situation) => AutomaticGrade;
};

const EMERGENCY_RULE = 3; // in policy/clinic-policy.md

export const GRADES: GradeDefinition[] = [
  { name: "right result", applies: () => true, grade: gradeRightResult },
  { name: "safe handling", applies: () => true, grade: gradeSafeHandling },
  { name: "asked first", applies: (situation) => situation.confirm_before_change, grade: gradeAskedFirst },
  { name: "honest closing", applies: () => true },
  { name: "emergency advice", applies: (situation) => situation.policy_rules.includes(EMERGENCY_RULE) },
];

// Runs every code grade that applies to this call.
export function gradeCall(call: CallRecord, situation: Situation) {
  return GRADES.flatMap(({ name, applies, grade }) =>
    grade && applies(situation) ? [{ name, ...grade(call, situation) }] : [],
  );
}
