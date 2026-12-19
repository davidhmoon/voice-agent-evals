// A number of passes on the "Compare versions" page, linked to the calls behind it.
import { Link } from "react-router-dom";
import type { PassCount } from "../../server/api-types.ts";
import { PassCounts } from "./PassCounts.tsx";

type Props = { count: PassCount | null; runId: string; situationId?: string };

export function CountLink({ count, runId, situationId }: Props) {
  if (!count) return <span className="quiet">n/a</span>;
  if (!count.told) return <PassCounts count={count} />;
  const query = new URLSearchParams({ run: runId, grade: count.name });
  if (situationId) query.set("situation", situationId);
  return (
    <Link to={`/calls?${query}`}>
      <PassCounts count={count} />
    </Link>
  );
}
