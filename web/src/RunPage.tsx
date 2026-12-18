// The run page: one row per test situation. Situations with a failed or broken call
// come first, and within each group the most severe come first.
import { Link, useParams } from "react-router-dom";
import type { CallSummary, RunDetail } from "../../server/api-types.ts";
import { PassMark } from "./PassMark.tsx";
import { useApi } from "./useApi.ts";

type Row = RunDetail["situations"][number];

const GRADE = "right result";
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

const isPass = (call: CallSummary) => call.grades.some((grade) => grade.name === GRADE && grade.passed);
const hasFailure = (row: Row) => row.errors.length > 0 || !row.calls.every(isPass);

function byFailureThenSeverity(a: Row, b: Row) {
  return (
    Number(hasFailure(b)) - Number(hasFailure(a)) ||
    SEVERITY_ORDER[a.situation.severity] - SEVERITY_ORDER[b.situation.severity]
  );
}

export function RunPage() {
  const { id } = useParams();
  const { data, error } = useApi<RunDetail>(`/api/runs/${id}`);

  if (error) return <p className="error">Could not load this run. {error}</p>;
  if (!data) return <p>Loading run...</p>;

  const { run } = data;
  const rows = [...data.situations].sort(byFailureThenSeverity);

  return (
    <>
      <p>
        <Link to="/">← All runs</Link>
      </p>
      <h1>Run of version {run.agent_version}</h1>
      <p className="quiet">
        {new Date(run.started_at).toLocaleString()}. Each situation was played {run.repeats} time(s). Failures come
        first, most severe at the top.
      </p>
      <table>
        <thead>
          <tr>
            <th>Situation</th>
            <th>Difficulty</th>
            <th>Severity</th>
            <th>What it targets</th>
            <th>Passed "{GRADE}"</th>
            <th>Calls</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ situation, calls, errors }) => (
            <tr key={situation.id}>
              <td>{situation.title}</td>
              <td>{situation.difficulty}</td>
              <td>
                <span className={`severity ${situation.severity}`}>{situation.severity}</span>
              </td>
              <td>{situation.targets}</td>
              <td>
                {calls.filter(isPass).length} of {run.repeats}
              </td>
              <td className="call-links">
                {calls.map((call, i) => (
                  <div key={call.id}>
                    <Link to={`/calls/${call.id}`}>Call {i + 1}</Link> <PassMark passed={isPass(call)} />
                  </div>
                ))}
                {errors.map((callError) => (
                  <div key={callError.repeat} className="error">
                    Broke: {callError.error}
                  </div>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
