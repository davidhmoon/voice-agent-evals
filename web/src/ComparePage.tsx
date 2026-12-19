// The "Compare versions" page: two runs side by side. What got better or worse comes
// first, then every grade by situation, then what each version costs.
import { useSearchParams } from "react-router-dom";
import type { CompareDetail } from "../../server/api-types.ts";
import type { Run } from "../../server/call-record.ts";
import { ChangeLists } from "./ChangeLists.tsx";
import { CompareTable } from "./CompareTable.tsx";
import { CostTable } from "./CostTable.tsx";
import { HandoffTable } from "./HandoffTable.tsx";
import { useApi } from "./useApi.ts";
import { VersionLine } from "./VersionLine.tsx";

export function ComparePage() {
  // The picked runs are kept in the address, so a comparison can be linked to.
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, error } = useApi<CompareDetail>(`/api/compare?${searchParams}`);

  if (error) return <p className="error">Could not compare the runs. {error} It needs a run of version A and one of B.</p>;
  if (!data) return <p>Loading...</p>;
  const { runs, first, second } = data;

  return (
    <>
      <h1>Compare versions</h1>
      <div className="pick-runs">
        <RunPicker
          label="First run"
          runs={runs}
          picked={first}
          onPick={(id) => setSearchParams({ first: id, second: second.id })}
        />
        <RunPicker
          label="Second run"
          runs={runs}
          picked={second}
          onPick={(id) => setSearchParams({ first: first.id, second: id })}
        />
      </div>
      <VersionLine version={first} />
      <VersionLine version={second} />
      {data.cautions.length > 0 && (
        <section className="notice">
          <h2>Descriptive counts only</h2>
          <p>Using current scenario definitions on saved calls. Directional comparisons are off.</p>
          <ul>{data.cautions.map((message) => <li key={message}>{message}</li>)}</ul>
        </section>
      )}
      <HandoffTable data={data} />
      {!data.cautions.length && <ChangeLists data={data} />}
      <CompareTable data={data} />
      <CostTable data={data} />
    </>
  );
}

type PickerProps = { label: string; runs: Run[]; picked: Run; onPick: (id: string) => void };

function RunPicker({ label, runs, picked, onPick }: PickerProps) {
  return (
    <label>
      {label}
      <select value={picked.id} onChange={(event) => onPick(event.target.value)}>
        {runs.map((run) => (
          <option key={run.id} value={run.id}>
            Version {run.agent_version}, {new Date(run.started_at).toLocaleString()}, {run.repeats} tries each
          </option>
        ))}
      </select>
    </label>
  );
}
