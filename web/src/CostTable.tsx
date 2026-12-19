// What each version costs per call, on average, on the "Compare versions" page.
import { Link } from "react-router-dom";
import type { CompareDetail, RunCost } from "../../server/api-types.ts";

const ROWS: { name: string; field: keyof RunCost; digits: number }[] = [
  { name: "Patient turns", field: "patient_turns", digits: 1 },
  { name: "Seconds the agent took", field: "agent_seconds", digits: 1 },
  { name: "Tokens in", field: "tokens_in", digits: 0 },
  { name: "Tokens out", field: "tokens_out", digits: 0 },
];

export function CostTable({ data }: { data: CompareDetail }) {
  const { first, second, costs } = data;

  function cell(runId: string, value: number | null, digits: number) {
    if (value === null) return <span className="quiet">not measured in this run</span>;
    return (
      <Link to={`/calls?run=${runId}`}>{value.toLocaleString(undefined, { maximumFractionDigits: digits })}</Link>
    );
  }

  return (
    <section>
      <h2>Cost: averages per call</h2>
      <table>
        <thead>
          <tr>
            <th>Per call</th>
            <th>Version {first.agent_version}</th>
            <th>Version {second.agent_version}</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ name, field, digits }) => (
            <tr key={field}>
              <td>{name}</td>
              <td>{cell(first.id, costs.first[field], digits)}</td>
              <td>{cell(second.id, costs.second[field], digits)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="quiet">
        Both runs were made four calls at a time. Compare the seconds only with runs made the same way.
      </p>
    </section>
  );
}
