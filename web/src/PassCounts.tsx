// Shows passes out of calls for one grade, and how many calls still need a label.
import type { PassCount } from "../../server/api-types.ts";
import { NotTold } from "./NotTold.tsx";

export function PassCounts({ count }: { count: PassCount }) {
  const { told, passed, counted, waiting } = count;
  if (!told) return <NotTold />;
  return (
    <>
      {counted > 0 && (
        <span className={passed < counted ? "some-failed" : ""}>
          {passed} of {counted}
        </span>
      )}
      {waiting > 0 && <span className="quiet"> {waiting} not labeled</span>}
    </>
  );
}
