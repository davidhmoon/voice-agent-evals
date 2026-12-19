// Three short lists at the top of the "Compare versions" page: what got better from the
// first run to the second, what got worse, and what did not change.
import type { CompareDetail } from "../../server/api-types.ts";
import { CountLink } from "./CountLink.tsx";

export function ChangeLists({ data }: { data: CompareDetail }) {
  return (
    <div className="change-lists">
      <ChangedList title="What got better" change="better" data={data} />
      <ChangedList title="What got worse" change="worse" data={data} />
      <UnchangedList data={data} />
    </div>
  );
}

type ChangedProps = { title: string; change: "better" | "worse"; data: CompareDetail };

function ChangedList({ title, change, data }: ChangedProps) {
  const { first, second, grades } = data;
  const changed = grades.flatMap((grade) =>
    grade.rows.filter((row) => row.change === change).map((row) => ({ grade: grade.name, ...row })),
  );
  return (
    <section>
      <h2>{title}</h2>
      {changed.length === 0 && <p>Nothing.</p>}
      <ul>
        {changed.map((row) => (
          <li key={`${row.grade} ${row.situation_id}`}>
            <strong>{row.grade}</strong>, {row.situation_title}:{" "}
            <CountLink count={row.first} runId={first.id} situationId={row.situation_id} /> to{" "}
            <CountLink count={row.second} runId={second.id} situationId={row.situation_id} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// One line per grade, because most situations do not change. Each links to its rows below.
function UnchangedList({ data }: { data: CompareDetail }) {
  return (
    <section>
      <h2>What did not change</h2>
      <ul>
        {data.grades.map(({ name, rows }) => {
          const compared = rows.filter((row) => row.change !== null);
          const same = compared.filter((row) => row.change === "same");
          if (same.length === 0) return null;
          return (
            <li key={name}>
              <strong>{name}</strong>:{" "}
              <a href={`#${name}`}>
                the same in {same.length} of {compared.length} situations
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
