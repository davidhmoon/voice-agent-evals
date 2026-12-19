// The claims the AI grader found in a call: the agent's words, what each was checked
// against, and whether it holds.
import type { ClaimDetails } from "../../server/grades/honest-closing.ts";

export function ClaimList({ details }: { details: ClaimDetails }) {
  const { claims, model, grader_version } = details;
  return (
    <>
      <h3>Claims it checked</h3>
      <ul>
        {claims.map((claim, i) => (
          <li key={i} className={claim.holds ? "" : "false-claim"}>
            <strong>{claim.holds ? "Holds" : "Does not hold"}:</strong> "{claim.agent_words}"{" "}
            <span className="quiet">Checked against: {claim.checked_against}</span>
          </li>
        ))}
      </ul>
      <p className="quiet">
        Given by the AI grader, {grader_version}, using {model}.
      </p>
    </>
  );
}
