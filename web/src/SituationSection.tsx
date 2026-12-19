// Section (b): what this test situation was, what counts as success, and who is
// hurt if the agent gets it wrong.
import type { ReactNode } from "react";
import type { PolicyRule } from "../../server/policy.ts";
import type { Situation } from "../../server/situation.ts";

type Props = { situation: Situation; policyRules: PolicyRule[]; changed: boolean | null };

export function SituationSection({ situation, policyRules, changed }: Props) {
  return (
    <section>
      <h2>Test situation</h2>
      {changed === true && (
        <p className="notice">
          The situation file has changed since this call was made. The grades and the details below use the file as it is
          now.
        </p>
      )}
      {changed === null && (
        <p className="notice">
          This call was saved before fingerprints were added, so we cannot tell whether the situation file has changed
          since.
        </p>
      )}

      <dl>
        <Field name="Title">
          {situation.title} <span className="quiet">({situation.id})</span>
        </Field>
        <Field name="Workflow">{situation.workflow}</Field>
        <Field name="Difficulty">{situation.difficulty}</Field>
        <Field name="Severity">
          <span className={`severity ${situation.severity}`}>{situation.severity}</span>
        </Field>
        <Field name="Human required">{situation.human_required ? "Yes" : "No"}</Field>
        <Field name="Targets">{situation.targets}</Field>
        <Field name="Success means">{situation.success_means}</Field>
        <Field name="Expected changes">
          <ExpectedChanges situation={situation} />
        </Field>
        <Field name="Must be right">
          <List items={situation.must_be_right} />
        </Field>
        <Field name="Harm if failed">{situation.harm_if_failed}</Field>
        <Field name="Agent cannot know">{situation.agent_cannot_know}</Field>
        <Field name="Policy rules">
          <List items={policyRules.map((rule) => `${rule.number}. ${rule.text}`)} />
        </Field>
        <Field name="Confirm before change">{situation.confirm_before_change ? "Yes" : "No"}</Field>
        {situation.handoff_must_mention && (
          <Field name="Handoff must mention">
            <List items={situation.handoff_must_mention.map((spellings) => `"${spellings.join('" or "')}"`)} />
            If the patient said it on the call.
          </Field>
        )}
        {situation.planted_problems?.map((problem) => (
          <Field key={problem.kind} name="Planted problem">
            {problem.kind === "misheard_word"
              ? `The first time the patient says "${problem.said}", the agent hears "${problem.heard_as}".`
              : `${problem.slot_id} is listed as open, but is taken when the agent tries to book it.`}
          </Field>
        ))}
        <Field name="Patient">
          <PatientDetails patient={situation.patient} />
        </Field>
      </dl>
    </section>
  );
}

function Field({ name, children }: { name: string; children: ReactNode }) {
  return (
    <>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function ExpectedChanges({ situation }: { situation: Situation }) {
  const { expected_changes, human_required } = situation;
  if (expected_changes.length === 0 && !human_required) return "None. The records should stay as they were.";
  return (
    <ul>
      {human_required && <li>handoffs: a handoff to staff is recorded</li>}
      {expected_changes.map((change) => (
        <li key={`${change.id} ${change.field}`}>
          {change.table}, {change.id}: <code>{change.field}</code> becomes <code>{String(change.to)}</code>
        </li>
      ))}
    </ul>
  );
}

function PatientDetails({ patient }: { patient: Situation["patient"] }) {
  if ("script" in patient) return "Scripted: says fixed lines in order, whatever the agent answers.";
  return (
    <>
      <p>Played by an AI that is told only this:</p>
      <ul>
        <li>Opening line: "{patient.opening_line}"</li>
        <li>Goal: {patient.goal}</li>
        {patient.facts.map((fact) => (
          <li key={fact}>Knows: {fact}</li>
        ))}
        <li>Behavior: {patient.behavior}</li>
        <li>Hangs up when: {patient.hangs_up_when}</li>
      </ul>
    </>
  );
}
