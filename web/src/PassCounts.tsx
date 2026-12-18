// Shows passes out of calls for one grade, and how many calls still need a label.
import type { PassCount } from "../../server/api-types.ts";

export function PassCounts({ count }: { count: PassCount }) {
  const { passed, counted, waiting } = count;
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
