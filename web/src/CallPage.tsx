// The call page: loads one call and shows its four sections in order.
import { Link, useParams } from "react-router-dom";
import type { CallDetail } from "../../server/api-types.ts";
import { Conversation } from "./Conversation.tsx";
import { GradeSection } from "./GradeSection.tsx";
import { RecordsSection } from "./RecordsSection.tsx";
import { SituationSection } from "./SituationSection.tsx";
import { useApi } from "./useApi.ts";

export function CallPage() {
  const { id } = useParams();
  const { data, error } = useApi<CallDetail>(`/api/calls/${id}`);

  if (error) return <p className="error">Could not load this call. {error}</p>;
  if (!data) return <p>Loading call...</p>;

  const { run_id, call, situation, policy_rules, situation_changed, grades } = data;
  return (
    <>
      <p>
        {run_id ? <Link to={`/runs/${run_id}`}>← Back to the run</Link> : <Link to="/calls">← All calls</Link>}
      </p>
      <h1>{situation.title}</h1>
      <p className="quiet">
        Agent version {call.agent_version}, {new Date(call.started_at).toLocaleString()}
      </p>
      {grades.map((grade) => (
        <GradeSection key={grade.name} grade={grade} />
      ))}
      <SituationSection situation={situation} policyRules={policy_rules} changed={situation_changed} />
      <Conversation turns={call.turns} endedBy={call.ended_by} />
      <RecordsSection before={call.records_before} after={call.records_after} />
    </>
  );
}
