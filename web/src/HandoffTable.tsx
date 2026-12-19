// Count all required calls first. Each exception links directly to its trace.
import { Link } from "react-router-dom";
import type { CompareDetail } from "../../server/api-types.ts";
import type { HandoffSummary } from "../../server/handoffs.ts";

function Review({ summary }: { summary: HandoffSummary }) {
  const links = summary.trials
    .map(({ id, added, detail }) => {
      const issue = !added
        ? "No record"
        : added > 1
          ? "Multiple"
          : detail === null
            ? "No phrase"
            : !detail
              ? "Detail absent"
              : "";
      return (
        issue && (
          <Link key={id} className={!added ? "error" : ""} to={`/calls/${id}`}>
            {issue} · {id.split("_").at(-1)}
          </Link>
        )
      );
    })
    .filter(Boolean);
  return <div className="review-links">{links.length ? links : "—"}</div>;
}

const count = (n: number, total: number) => (total ? `${n}/${total}` : "—");

export function HandoffTable({ data }: { data: CompareDetail }) {
  if (!data.handoffs.length) return null;
  return (
    <section className="handoffs">
      <h2>Required handoffs</h2>
      <p>
        Start with every saved call that required staff. A new record shows the simulator stored a note. Staff
        receipt is unknown.
      </p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Situation</th>
              <th>Run</th>
              <th>Record / all</th>
              <th>Detail / all</th>
              <th>Detail / scorable</th>
              <th>Review by try</th>
            </tr>
          </thead>
          {data.handoffs.map(({ id, title, phrases, first, second }) => (
            <tbody key={id}>
              {[first, second].map((s, index) => {
                const run = index ? data.second : data.first;
                return (
                  <tr key={index}>
                    {index === 0 && (
                      <th rowSpan={2} scope="rowgroup">
                        {title}
                        <small className="quiet">Tracked · {phrases.join(", ") || "No phrase specified"}</small>
                      </th>
                    )}
                    <th scope="row">{run.agent_version}</th>
                    <td className={s.recorded < s.required ? "some-failed" : ""}>
                      {s.required ? (
                        <Link to={`/calls?run=${run.id}&situation=${id}`}>{count(s.recorded, s.required)}</Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>{count(s.with_detail, s.required)}</td>
                    <td>{count(s.with_detail, s.scorable)}</td>
                    <td>
                      <Review summary={s} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
      <p className="quiet">
        Detail means a new note contains the tracked phrases the caller said, including on hang-up. Scorable calls
        have both a new note and a tracked disclosure. Each call counts once. Open a record count for every try.
      </p>
    </section>
  );
}
