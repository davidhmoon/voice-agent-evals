// Section (d): the clinic's records before and after the call, side by side. A value
// that differs is marked on both sides.
import type { ClinicRecords } from "../../server/records.ts";

type Row = { id: string; [field: string]: unknown };

export function RecordsSection({ before, after }: { before: ClinicRecords; after: ClinicRecords }) {
  // Everything in the records is a table of rows except today's date.
  const { today, ...tables } = after;
  return (
    <section>
      <h2>Clinic records</h2>
      <p className="quiet">Today is {today} in this situation. Changed values are highlighted.</p>
      {(Object.keys(tables) as (keyof typeof tables)[]).map((name) => (
        <div key={name}>
          <h3>{name.replace("_", " ")}</h3>
          <div className="before-after">
            <RecordTable label="Before" rows={before[name]} otherRows={after[name]} />
            <RecordTable label="After" rows={after[name]} otherRows={before[name]} />
          </div>
        </div>
      ))}
    </section>
  );
}

function RecordTable({ label, rows, otherRows }: { label: string; rows: Row[]; otherRows: Row[] }) {
  if (rows.length === 0) return <p className="quiet">{label}: none</p>;
  const fields = Object.keys(rows[0]);
  return (
    <table>
      <caption>{label}</caption>
      <thead>
        <tr>
          {fields.map((field) => (
            <th key={field}>{field.replaceAll("_", " ")}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const other = otherRows.find((r) => r.id === row.id);
          return (
            <tr key={row.id}>
              {fields.map((field) => (
                <td key={field} className={row[field] === other?.[field] ? "" : "changed"}>
                  {String(row[field])}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
