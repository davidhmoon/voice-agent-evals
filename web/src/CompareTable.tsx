// Every grade on the "Compare versions" page: the total for each run, then one row per
// situation. Rows where the two runs differ are marked.
import { Fragment } from "react";
import type { CompareDetail } from "../../server/api-types.ts";
import { CountLink } from "./CountLink.tsx";

export function CompareTable({ data }: { data: CompareDetail }) {
  const { first, second, grades } = data;
  return (
    <section>
      <h2>Every grade, by situation</h2>
      <p className="quiet">
        Each link opens the applicable calls. Counts exclude pending grades. We skip rankings for conditional notes,
        pending grades and unequal samples. “Asked first” checks earlier target IDs. “Emergency advice” checks keywords.
      </p>
      <table className="compare">
        <thead>
          <tr>
            <th>Grade and situation</th>
            <th>Version {first.agent_version}</th>
            <th>Version {second.agent_version}</th>
            <th>Difference</th>
          </tr>
        </thead>
        <tbody>
          {grades.map((grade) => (
            <Fragment key={grade.name}>
              <tr className="total" id={grade.name}>
                <th>{grade.name}, total</th>
                <td>
                  <CountLink count={grade.first} runId={first.id} />
                </td>
                <td>
                  <CountLink count={grade.second} runId={second.id} />
                </td>
                <td />
              </tr>
              {grade.rows.map((row) => {
                const differs = row.change === "better" || row.change === "worse";
                return (
                  <tr key={row.situation_id} className={differs ? "differs" : ""}>
                    <td>{row.situation_title}</td>
                    <td>
                      <CountLink count={row.first} runId={first.id} situationId={row.situation_id} />
                    </td>
                    <td>
                      <CountLink count={row.second} runId={second.id} situationId={row.situation_id} />
                    </td>
                    <td>{grade.name === "handoff note" ? "Conditional only" : differs && `Version ${second.agent_version} is ${row.change}`}</td>
                  </tr>
                );
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
    </section>
  );
}
