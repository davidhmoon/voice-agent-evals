// The calls page: a table of every saved call, in any run or in none. Planted cases are
// marked. Clicking a row opens that call.
import { Link, useNavigate } from "react-router-dom";
import type { CallSummary } from "../../server/api-types.ts";
import { NotTold } from "./NotTold.tsx";
import { PassMark } from "./PassMark.tsx";
import { useApi } from "./useApi.ts";

export function CallsPage() {
  const navigate = useNavigate();
  const { data: calls, error } = useApi<CallSummary[]>("/api/calls");

  if (error) return <p className="error">Could not load the calls. {error}</p>;
  if (!calls) return <p>Loading calls...</p>;

  // One column per grade, so a new grade gets its own column without a change here.
  const gradeNames = [...new Set(calls.flatMap((call) => call.grades.map((grade) => grade.name)))];

  return (
    <>
      <h1>All calls</h1>
      {calls.length === 0 && <p>No saved calls yet. Run one with: npm run call -- reschedule-simple</p>}
      <table className="clickable">
        <thead>
          <tr>
            <th>Situation</th>
            <th>Agent version</th>
            <th>Time</th>
            {gradeNames.map((name) => (
              <th key={name}>{name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {calls.map((call) => (
            <tr key={call.id} onClick={() => navigate(`/calls/${call.id}`)}>
              <td>
                {/* A real link too, so the row can be reached with the keyboard. */}
                <Link to={`/calls/${call.id}`} onClick={(event) => event.stopPropagation()}>
                  {call.situation_title}
                </Link>{" "}
                {call.planted && <span className="mark planted">Planted case</span>}
              </td>
              <td>{call.agent_version}</td>
              <td>{new Date(call.started_at).toLocaleString()}</td>
              {gradeNames.map((name) => {
                const grade = call.grades.find((g) => g.name === name);
                if (!grade) return <td key={name} className="quiet">n/a</td>;
                return <td key={name}>{grade.told ? <PassMark passed={grade.passed} /> : <NotTold />}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
