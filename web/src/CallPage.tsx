// The call page: loads one call and shows its four sections in order.
import { Link, useParams } from "react-router-dom";
import type { CallDetail } from "../../server/api-types.ts";
import { Conversation } from "./Conversation.tsx";
import { GradesSection } from "./GradesSection.tsx";
import { PlantedNotice } from "./PlantedNotice.tsx";
import { RecordsSection } from "./RecordsSection.tsx";
import { SituationSection } from "./SituationSection.tsx";
import { useApi } from "./useApi.ts";
import { VersionLine } from "./VersionLine.tsx";

export function CallPage() {
  const { id } = useParams();
  const { data, error } = useApi<CallDetail>(`/api/calls/${id}`);

  if (error) return <p className="error">Could not load this call. {error}</p>;
  if (!data) return <p>Loading call...</p>;

  const { run_id, version, call, situation, policy_rules, situation_changed, grades } = data;
  return (
    <>
      <p>
        {run_id ? <Link to={`/runs/${run_id}`}>← Back to the run</Link> : <Link to="/calls">← All calls</Link>}{" "}
        {call.planted && <Link to="/check">← Check the grades</Link>}
      </p>
      <h1>{situation.title}</h1>
      <p className="quiet">{new Date(call.started_at).toLocaleString()}</p>
      <VersionLine version={version} />
      {call.planted && <PlantedNotice planted={call.planted} />}
      <GradesSection grades={grades} callId={id!} runId={run_id} />
      <SituationSection situation={situation} policyRules={policy_rules} changed={situation_changed} />
      <Conversation turns={call.turns} endedBy={call.ended_by} />
      <RecordsSection before={call.records_before} after={call.records_after} />
    </>
  );
}
