// Section (a): every grade for this call, with the automatic result and the person's
// label side by side. When both exist, the person's label is the one that counts.
import { Link } from "react-router-dom";
import type { Grade } from "../../server/api-types.ts";
import type { AutomaticGrade } from "../../server/grades/index.ts";
import { ChangeList } from "./ChangeList.tsx";
import { ClaimList } from "./ClaimList.tsx";
import { NotTold } from "./NotTold.tsx";
import { PassMark } from "./PassMark.tsx";

type Props = { grades: Grade[]; callId: string; runId: string | null };

export function GradesSection({ grades, callId, runId }: Props) {
  return (
    <section>
      <h2>Grades</h2>
      {runId && (
        <p>
          <Link to={`/runs/${runId}/label?call=${callId}`}>Label this call</Link>
        </p>
      )}
      <table className="grades">
        <thead>
          <tr>
            <th>Grade</th>
            <th>Automatic</th>
            <th>Person</th>
          </tr>
        </thead>
        <tbody>
          {grades.map(({ name, told, automatic, label }) => !told ? (
            <tr key={name}>
              <th>{name}</th>
              <td colSpan={2}>
                <NotTold />
              </td>
            </tr>
          ) : (
            <tr key={name}>
              <th>{name}</th>
              <td className={automatic && label ? "overruled" : ""}>
                {automatic ? (
                  <>
                    <PassMark passed={automatic.passed} /> {automatic.reason}
                    <Details details={automatic.details} />
                  </>
                ) : (
                  <span className="quiet">No automatic grade</span>
                )}
              </td>
              <td>
                {label ? (
                  <>
                    <PassMark passed={label.passed} /> {label.note}
                    <p className="quiet">
                      {new Date(label.labeled_at).toLocaleString()}
                      {automatic && ". This label counts, not the automatic grade."}
                    </p>
                  </>
                ) : (
                  <span className="quiet">Not labeled</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

// "Right result" explains itself with record changes, and the other code grades with the
// actions or words they looked at. The AI grader lists the claims it checked.
function Details({ details }: { details: AutomaticGrade["details"] }) {
  if ("claims" in details) return <ClaimList details={details} />;
  if ("actions" in details) {
    return (
      <ul>
        {details.actions.map((action, i) => (
          <li key={i}>
            Turn {action.turn}, <code>{action.name}</code>: {action.note}
          </li>
        ))}
      </ul>
    );
  }
  if ("phrases" in details) {
    return (
      <ul>
        {details.phrases.map((phrase, i) => (
          <li key={i}>
            Turn {phrase.turn}, "{phrase.words}": {phrase.note}
          </li>
        ))}
      </ul>
    );
  }
  const { missing, unexpected } = details;
  return (
    <>
      {missing.length > 0 && (
        <>
          <h3>Expected changes that did not happen</h3>
          <ul>
            {missing.map((change) => (
              <li key={`${change.id} ${change.field}`}>
                {change.table}, {change.id}:{" "}
                {change.field === "id" ? (
                  "should have been added"
                ) : (
                  <>
                    <code>{change.field}</code> should have become <code>{String(change.to)}</code>
                  </>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {unexpected.length > 0 && (
        <>
          <h3>Changes that were not expected</h3>
          <ChangeList changes={unexpected} />
        </>
      )}
    </>
  );
}
