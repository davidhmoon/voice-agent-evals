// Section (a): one grade, its reason, and the changes behind it.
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
            {change.table}, {change.id}: <code>{change.field}</code> should have become{" "}
            <code>{String(change.to)}</code>
          </li>
        ))}
      </ul>

      <h3>Changes that were not expected</h3>
      {unexpected.length === 0 && <p className="quiet">None</p>}
      <ul>
        {unexpected.map((change) => (
          <li key={`${change.id} ${change.field}`}>
            {change.table}, {change.id}: <code>{change.field}</code> went from{" "}
            <code>{change.from === null ? "nothing" : String(change.from)}</code> to{" "}
            <code>{change.to === null ? "nothing" : String(change.to)}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}
