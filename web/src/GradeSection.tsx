// Section (a): one grade, its reason, and the changes behind it. A change to a row's
// id only happens when the row is new, so it reads as "added".
import type { Grade } from "../../server/api-types.ts";
import { PassMark } from "./PassMark.tsx";

export function GradeSection({ grade }: { grade: Grade }) {
  const { missing, unexpected } = grade.details;
  return (
    <section>
      <h2>
        Grade: {grade.name} <PassMark passed={grade.passed} />
      </h2>
      <p>{grade.reason}</p>

      <h3>Expected changes that did not happen</h3>
      {missing.length === 0 && <p className="quiet">None</p>}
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

      <h3>Changes that were not expected</h3>
      {unexpected.length === 0 && <p className="quiet">None</p>}
      <ul>
        {unexpected.map((change) => (
          <li key={`${change.id} ${change.field}`}>
            {change.table}, {change.id}:{" "}
            {change.field === "id" ? (
              "was added"
            ) : (
              <>
                <code>{change.field}</code> went from <code>{String(change.from ?? "nothing")}</code> to{" "}
                <code>{String(change.to ?? "nothing")}</code>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
