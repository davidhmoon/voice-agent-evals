// The last section of the "Check the grades" page: what changed when the AI grader was
// given a new version of the rule. Both versions graded the same saved calls.
import { Link } from "react-router-dom";
import type { GraderVersionsDetail } from "../../server/api-types.ts";
import { PassMark } from "./PassMark.tsx";

export function GraderVersions({ versions }: { versions: GraderVersionsDetail }) {
  const { older, newer, same, changed } = versions;
  return (
    <section>
      <h2>
        Grader {older} against {newer}
      </h2>
      <p>
        Both versions graded the same {same + changed.length} calls, planted cases included. The verdict stayed the same
        on {same} and changed on {changed.length}. The app uses {newer}.
      </p>
      {changed.length > 0 && (
        <table className="check">
          <thead>
            <tr>
              <th>Call</th>
              <th>{older}</th>
              <th>{newer}</th>
              <th>Reason from {older}</th>
              <th>Reason from {newer}</th>
            </tr>
          </thead>
          <tbody>
            {changed.map((call) => (
              <tr key={call.call_id}>
                <td>
                  <Link to={`/calls/${call.call_id}`}>{call.situation_title}</Link>
                  {/* The time tells apart calls with the same number in different runs. */}
                  <div className="quiet">
                    {call.planted
                      ? "Planted case"
                      : `Version ${call.agent_version}, call ${call.call_id.split("_").at(-1)}, made ${new Date(call.started_at).toLocaleString()}`}
                  </div>
                </td>
                <td>
                  <PassMark passed={call.older.passed} />
                </td>
                <td>
                  <PassMark passed={call.newer.passed} />
                </td>
                <td>{call.older.reason}</td>
                <td>{call.newer.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
