// Section (b): what this test situation was, and what should have changed.
import type { Situation } from "../../server/situation.ts";

export function SituationSection({ situation }: { situation: Situation }) {
  return (
    <section>
      <h2>Test situation</h2>
      <p>
        {situation.title} <span className="quiet">({situation.id})</span>
      </p>
      <p>Human required: {situation.human_required ? "Yes" : "No"}</p>

      <h3>Expected changes to the records</h3>
      {situation.expected_changes.length === 0 && <p>None. The records should stay as they were.</p>}
      <ul>
        {situation.expected_changes.map((change) => (
          <li key={`${change.id} ${change.field}`}>
            {change.table}, {change.id}: <code>{change.field}</code> becomes <code>{String(change.to)}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}
