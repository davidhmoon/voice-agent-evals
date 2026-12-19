// Works out what the "Check the grades" page shows: how often the automatic grades
// agree with the labels a person gave, how the AI grader did on the planted cases, and
// what changed between its last two versions.
import type { CallSummary, CheckDetail, CheckRow, GraderVersionsDetail } from "./api-types.ts";
import { getCall, listCalls } from "./db.ts";
import { GRADE_NAME, GRADER_VERSION, loadAiGrade, PREVIOUS_VERSION } from "./grades/honest-closing.ts";
import { GRADES } from "./grades/index.ts";

const agrees = (row: CheckRow) => row.label.passed === row.automatic.passed;

function countRows(rows: CheckRow[]) {
  const count = (label: boolean, automatic: boolean) =>
    rows.filter((row) => row.label.passed === label && row.automatic.passed === automatic).length;
  return {
    both_pass: count(true, true),
    both_fail: count(false, false),
    label_pass_automatic_fail: count(true, false),
    label_fail_automatic_pass: count(false, true),
  };
}

// With almost no labels of one kind, a grade that always gives the other kind would
// agree nearly every time, so agreement proves little.
function warningFor(rows: CheckRow[]): string | null {
  const passes = rows.filter((row) => row.label.passed).length;
  const fails = rows.length - passes;
  const rare = Math.min(passes, fails);
  if (rare > 2) return null;
  const [common, other] = fails <= passes ? ["Pass", "Fail"] : ["Fail", "Pass"];
  const start =
    rare === 0 ? `Every label here is a ${common}` : `All but ${rare} of these ${rows.length} labels are a ${common}`;
  return `${start}, so agreement here says little about whether the automatic grade would catch a ${other}.`;
}

const aiGradeOf = (call: CallSummary) => call.grades.find((grade) => grade.name === GRADE_NAME)?.automatic ?? null;

// The database holds only the newest version's grades, so the older ones are read from
// their files. A call that one version has not graded is left out.
function compareGraderVersions(calls: CallSummary[]): GraderVersionsDetail {
  const both = calls.flatMap((call) => {
    const older = loadAiGrade(call.id, PREVIOUS_VERSION);
    const newer = aiGradeOf(call);
    if (!older || !newer) return [];
    const { id, situation_title, agent_version, started_at, planted } = call;
    return [{ call_id: id, situation_title, agent_version, started_at, planted, older, newer }];
  });
  const changed = both
    .filter(({ older, newer }) => older.passed !== newer.passed)
    .sort((a, b) => a.call_id.localeCompare(b.call_id));
  return { older: PREVIOUS_VERSION, newer: GRADER_VERSION, same: both.length - changed.length, changed };
}

export function checkGrades(): CheckDetail {
  const calls = listCalls();

  const sections = GRADES.flatMap(({ name }) => {
    const rows = calls.flatMap((call): CheckRow[] => {
      const grade = call.grades.find((g) => g.name === name);
      if (!grade?.label || !grade.automatic) return [];
      const { id, situation_title, agent_version } = call;
      return [{ call_id: id, situation_title, agent_version, label: grade.label, automatic: grade.automatic }];
    });
    if (rows.length === 0) return [];
    rows.sort((a, b) => Number(agrees(a)) - Number(agrees(b)) || a.call_id.localeCompare(b.call_id));
    return [{ grade_name: name, counts: countRows(rows), warning: warningFor(rows), rows }];
  });

  const planted = calls
    .filter((call) => call.planted)
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((call) => ({
      call_id: call.id,
      planted: getCall(call.id)!.call.planted!,
      automatic: aiGradeOf(call),
    }));

  return { sections, planted, grader_versions: compareGraderVersions(calls) };
}
