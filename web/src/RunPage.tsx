// The run page: one row per test situation and one column per grade. Situations with a
// failed grade or a broken call come first, the most severe at the top.
import { Link, useParams } from "react-router-dom";
import type { RunDetail } from "../../server/api-types.ts";
import { PassCounts } from "./PassCounts.tsx";
import { useApi } from "./useApi.ts";
import { VersionLine } from "./VersionLine.tsx";

type Row = RunDetail["situations"][number];

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

const hasFailure = (row: Row) =>
  row.errors.length > 0 || row.pass_counts.some((count) => count.passed < count.counted);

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

  const { run, grade_names } = data;
  const rows = [...data.situations].sort(byFailureThenSeverity);

  return (
    <>
      <p>
        <Link to="/">← All runs</Link>
      </p>
      <h1>Run of version {run.agent_version}</h1>
      <VersionLine version={run} />
      <p className="quiet">
        {new Date(run.started_at).toLocaleString()}. Each situation was played {run.repeats} time(s). Each grade shows
        passes out of calls, and a person's label counts over an automatic grade. Failures come first, most severe at
        the top.
      </p>
      <p>
        <Link to={`/runs/${run.id}/label`}>Label this run's calls</Link>
      </p>
      <table className="run">
        <thead>
          <tr>
            <th>Situation</th>
            <th>Difficulty</th>
            <th>Severity</th>
            <th>What it targets</th>
            {grade_names.map((name) => (
              <th key={name}>{name}</th>
            ))}
            <th>Calls</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ situation, calls, errors, pass_counts }) => (
            <tr key={situation.id}>
              <td>{situation.title}</td>
              <td>{situation.difficulty}</td>
              <td>
                <span className={`severity ${situation.severity}`}>{situation.severity}</span>
              </td>
              <td>{situation.targets}</td>
              {grade_names.map((name) => {
                const count = pass_counts.find((c) => c.name === name);
                return (
                  <td key={name}>{count ? <PassCounts count={count} /> : <span className="quiet">n/a</span>}</td>
                );
              })}
              <td className="call-links">
                {calls.map((call, i) => (
                  <div key={call.id}>
                    <Link to={`/calls/${call.id}`}>Call {i + 1}</Link>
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
