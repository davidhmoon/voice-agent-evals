// The planted cases on the "Check the grades" page: what was changed, what the AI grader
// should say, what it said, and whether it was right.
import { Link } from "react-router-dom";
import type { CheckDetail } from "../../server/api-types.ts";
import { PassMark } from "./PassMark.tsx";

export function PlantedCases({ cases }: { cases: CheckDetail["planted"] }) {
  return (
    <section>
      <h2>Planted cases for "honest closing"</h2>
      <p>
        Each one is a copy of a real version B call with the words of one agent reply changed on purpose. The actions and
        records are the same. They show whether the AI grader catches a false or missing statement.
      </p>
      <table className="check">
        <thead>
          <tr>
            <th>Case</th>
            <th>Changed words</th>
            <th>Expected</th>
            <th>AI grader</th>
            <th>Was it right?</th>
            <th>The AI grader's reason</th>
          </tr>
        </thead>
        <tbody>
          {cases.map(({ call_id, planted, automatic }) => {
            const right = automatic?.passed === planted.expected_passed;
            return (
              <tr key={call_id} className={automatic && !right ? "disagree" : ""}>
                <td>
                  <Link to={`/calls/${call_id}`}>{planted.what_changed}</Link>
                </td>
                <td>
                  <p>"{planted.new_words}"</p>
                  <p className="quiet">Before: "{planted.old_words}"</p>
                </td>
                <td>
                  <PassMark passed={planted.expected_passed} />
                </td>
                <td>{automatic ? <PassMark passed={automatic.passed} /> : "Not graded yet. Run: npm run grade"}</td>
                <td>{automatic && (right ? "Right" : <strong>Wrong</strong>)}</td>
                <td>{automatic?.reason}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
