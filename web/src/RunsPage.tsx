// The home page: every run, with its pass counts. Clicking a row opens that run.
import { Link, useNavigate } from "react-router-dom";
import type { RunSummary } from "../../server/api-types.ts";
import { PassCounts } from "./PassCounts.tsx";
import { useApi } from "./useApi.ts";

export function RunsPage() {
  const navigate = useNavigate();
  const { data: runs, error } = useApi<RunSummary[]>("/api/runs");

  if (error) return <p className="error">Could not load the runs. {error}</p>;
  if (!runs) return <p>Loading runs...</p>;

  return (
    <>
      <h1>Runs</h1>
      <p className="quiet">A run plays every test situation against one version of the agent.</p>
      {runs.length === 0 && <p>No runs yet. Start one with: npm run run -- --agent A --repeats 2</p>}
      <table className="clickable">
        <thead>
          <tr>
            <th>Agent version</th>
            <th>Time</th>
            <th>Calls per situation</th>
            <th>Calls that passed</th>
            <th>Calls that broke</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr key={run.id} onClick={() => navigate(`/runs/${run.id}`)}>
              <td>
                <Link to={`/runs/${run.id}`} onClick={(event) => event.stopPropagation()}>
                  Version {run.agent_version}
                </Link>
              </td>
              <td>{new Date(run.started_at).toLocaleString()}</td>
              <td>{run.repeats}</td>
              <td>
                {run.pass_counts.map((count) => (
                  <div key={count.name}>
                    {count.name}: <PassCounts count={count} />
                  </div>
                ))}
              </td>
              <td>{run.errors}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
