// One line near the top of the run page and the call page: what this version of the
// agent is, and whether it was given the clinic's rules.
import type { AgentVersion } from "../../server/versions.ts";

export function VersionLine({ version }: { version: AgentVersion }) {
  return (
    <p>
      Version {version.agent_version}: {version.agent_description} Given the clinic's rules:{" "}
      <strong>{version.given_clinic_rules ? "yes" : "no"}</strong>.
    </p>
  );
}
