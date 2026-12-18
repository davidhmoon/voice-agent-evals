// A list of record changes. A change to a row's id only happens when the row is new,
// so it reads as "was added".
import type { Change } from "../../server/grades/list-changes.ts";

export function ChangeList({ changes }: { changes: Change[] }) {
  return (
    <ul>
      {changes.map((change) => (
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
  );
}
