// The "Check the grades" page: compares the automatic grades with the labels a person
// gave, then shows how the AI grader did on the planted cases and what changed between its
// last two versions.
import { Link } from "react-router-dom";
import type { CheckDetail, CheckRow } from "../../server/api-types.ts";
import { GraderVersions } from "./GraderVersions.tsx";
import { PassMark } from "./PassMark.tsx";
import { PlantedCases } from "./PlantedCases.tsx";
import { useApi } from "./useApi.ts";

export function CheckPage() {
  const { data, error } = useApi<CheckDetail>("/api/check");

  if (error) return <p className="error">Could not load this page. {error}</p>;
  if (!data) return <p>Loading...</p>;

  return (
    <>
      <h1>Check the grades</h1>
      <p className="quiet">
        Can the automatic grades be trusted? Each section compares one of them with the labels a person gave to the same
        calls. Planted cases have their own section and are not in these counts.
      </p>
      {data.sections.map((section) => (
        <Section key={section.grade_name} section={section} />
      ))}
      <PlantedCases cases={data.planted} />
      <GraderVersions versions={data.grader_versions} />
    </>
  );
}

function Section({ section }: { section: CheckDetail["sections"][number] }) {
  const { grade_name, counts, warning, rows } = section;
  const givenBy = "claims" in rows[0].automatic.details ? "the AI grader" : "a code check";
  return (
    <section>
      <h2>
        "{grade_name}", given by {givenBy}
      </h2>
      <table className="counts">
        <thead>
          <tr>
            <th>Both pass</th>
            <th>Both fail</th>
            <th>Label pass, automatic fail</th>
            <th>Label fail, automatic pass</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{counts.both_pass}</td>
            <td>{counts.both_fail}</td>
            <td>{counts.label_pass_automatic_fail}</td>
            <td>{counts.label_fail_automatic_pass}</td>
          </tr>
        </tbody>
      </table>
      {warning && <p className="notice">{warning}</p>}
      <table className="check">
        <thead>
          <tr>
            <th>Call</th>
            <th>Label</th>
            <th>Automatic</th>
            <th>Reason given with the label</th>
            <th>Reason for the automatic grade</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Row key={row.call_id} row={row} />
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Row({ row }: { row: CheckRow }) {
  const { call_id, situation_title, agent_version, label, automatic } = row;
  return (
    <tr className={label.passed === automatic.passed ? "" : "disagree"}>
      <td>
        <Link to={`/calls/${call_id}`}>{situation_title}</Link>
        {/* A call's id ends with which try it was. */}
        <div className="quiet">
          Version {agent_version}, call {call_id.split("_").at(-1)}
        </div>
      </td>
      <td>
        <PassMark passed={label.passed} />
      </td>
      <td>
        <PassMark passed={automatic.passed} />
      </td>
      <td>{label.note || <span className="quiet">No note</span>}</td>
      <td>{automatic.reason}</td>
    </tr>
  );
}
