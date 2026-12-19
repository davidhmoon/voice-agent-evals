// The calls page: a table of every saved call, in any run or in none. Planted cases are
// marked. Clicking a row opens that call. The address can narrow the list to the calls
// behind one number: ?run=<run id>&situation=<situation id>&grade=<grade name>.
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { CallSummary } from "../../server/api-types.ts";
import { NotTold } from "./NotTold.tsx";
import { PassMark } from "./PassMark.tsx";
import { useApi } from "./useApi.ts";

export function CallsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: allCalls, error } = useApi<CallSummary[]>("/api/calls");

  if (error) return <p className="error">Could not load the calls. {error}</p>;
  if (!allCalls) return <p>Loading calls...</p>;

  const run = searchParams.get("run");
  const situation = searchParams.get("situation");
  const gradeName = searchParams.get("grade");
  const calls = allCalls.filter(
    (call) =>
      (!run || call.run_id === run) &&
      (!situation || call.situation_id === situation) &&
      (!gradeName || call.grades.some((grade) => grade.name === gradeName && grade.told)),
  );

  // One column per grade, so a new grade gets its own column without a change here.
  const gradeNames = [...new Set(calls.flatMap((call) => call.grades.map((grade) => grade.name)))];

  return (
    <>
      <h1>{run ? "The calls behind this number" : "All calls"}</h1>
      {run && (
        <p>
          {calls.length} {calls.length === 1 ? "call" : "calls"} from the run of version {calls[0]?.agent_version}
          {situation && `, situation "${calls[0]?.situation_title}"`}
          {gradeName && `, graded on "${gradeName}"`}. <Link to="/calls">Show all calls</Link>
        </p>
      )}
      {allCalls.length === 0 && <p>No saved calls yet. Run one with: npm run call -- reschedule-simple</p>}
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
                {/* In a run, a call's id ends with which try it was. */}
                {call.run_id && <span className="quiet">call {call.id.split("_").at(-1)}</span>}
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
