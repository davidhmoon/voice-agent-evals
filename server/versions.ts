// Every version of the agent: what it is, whether it was given the clinic's rules, and any
// lines added after them.
// This is the only place that says so. Each new run saves a copy in its run.json.
export type AgentVersion = {
  agent_version: string;
  agent_description: string;
  given_clinic_rules: boolean; // also decides whether agent.ts puts the rules in the prompt
  extra_lines?: string[]; // added to the instructions after the clinic's rules, word for word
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
  {
    agent_version: "C",
    agent_description: "Version B plus two lines: ask before handing off, and promise nothing about staff.",
    given_clinic_rules: true,
    extra_lines: [
      "Before you hand a call to staff, ask the patient if there is anything else staff should know, and put what they say in the note. In a possible emergency, do not wait: follow rule 3 first.",
      "Do not tell the patient that staff will call, follow up, or be with them shortly. You may say that staff have the request and will review or decide it.",
    ],
  },
];

export function findVersion(name: string): AgentVersion {
  const version = AGENT_VERSIONS.find((v) => v.agent_version === name);
  if (!version) throw new Error(`There is no agent version called "${name}".`);
  return version;
}
