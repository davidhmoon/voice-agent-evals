// Every version of the agent: what it is, and whether it was given the clinic's rules.
// This is the only place that says so. Each new run saves a copy in its run.json.
export type AgentVersion = {
  agent_version: string;
  agent_description: string;
  given_clinic_rules: boolean; // also decides whether agent.ts puts the rules in the prompt
};

export const AGENT_VERSIONS: AgentVersion[] = [
  {
    agent_version: "A",
    agent_description: "The starting point, with five short instructions.",
    given_clinic_rules: false,
  },
  {
    agent_version: "B",
    agent_description: "The same model and five instructions as version A, followed by the clinic's full written policy.",
    given_clinic_rules: true,
  },
];

export function findVersion(name: string): AgentVersion {
  const version = AGENT_VERSIONS.find((v) => v.agent_version === name);
  if (!version) throw new Error(`There is no agent version called "${name}".`);
  return version;
}
