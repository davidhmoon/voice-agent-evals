// The labeling page: a person goes through a run's calls one at a time and answers every
// question that applies to the call. It never shows an automatic grade, so the person is
// not swayed by it.
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import type { LabelingDetail } from "../../server/api-types.ts";
import type { Label } from "../../server/labels.ts";
import { ChangeList } from "./ChangeList.tsx";
import { Conversation } from "./Conversation.tsx";
import { LabelForm } from "./LabelForm.tsx";
import { useApi } from "./useApi.ts";

type CallToLabel = LabelingDetail["calls"][number];

export function LabelPage() {
  const { id } = useParams();
  const { data, error } = useApi<LabelingDetail>(`/api/runs/${id}/labeling`);

  if (error) return <p className="error">Could not load the calls to label. {error}</p>;
  if (!data) return <p>Loading calls...</p>;
  if (data.calls.length === 0) return <p>This run has no calls to label.</p>;
  return <Labeler data={data} />;
}

const isDone = (call: CallToLabel) => call.questions.every((question) => question.label);

function Labeler({ data }: { data: LabelingDetail }) {
  const { run } = data;
  const [searchParams] = useSearchParams();
  const [calls, setCalls] = useState(data.calls); // a copy, updated as labels are saved

  // Start at the call named in the address, or else at the first unfinished one.
  const [index, setIndex] = useState(() => {
    const asked = calls.findIndex((call) => call.id === searchParams.get("call"));
    const firstUnfinished = calls.findIndex((call) => !isDone(call));
    return Math.max(0, asked >= 0 ? asked : firstUnfinished);
  });

  const current = calls[index];
  const left = calls.filter((call) => !isDone(call)).length;

  function goTo(newIndex: number) {
    setIndex(newIndex);
    window.scrollTo(0, 0);
  }

  function handleSaved(saved: Label[]) {
    const questions = current.questions.map((question) => ({
      ...question,
      label: saved.find((label) => label.grade_name === question.grade_name) ?? question.label,
    }));
    const updated = calls.map((call) => (call.id === current.id ? { ...call, questions } : call));
    setCalls(updated);
    // Go to the next unfinished call, starting over from the top if needed.
    const order = updated.map((_, i) => (index + 1 + i) % updated.length);
    goTo(order.find((i) => !isDone(updated[i])) ?? index);
  }

  return (
    <>
      <p>
        <Link to={`/runs/${run.id}`}>← Back to the run</Link>
      </p>
      <h1>Label calls</h1>
      <p>
        Version {run.agent_version}, call {index + 1} of {calls.length}.{" "}
        <strong>{left === 0 ? "All calls are labeled." : `${left} ${left === 1 ? "call" : "calls"} left to label.`}</strong>
      </p>
      <nav className="call-picker" aria-label="Calls in this run">
        {calls.map((call, i) => (
          <button
            key={call.id}
            type="button"
            className={isDone(call) ? "done" : ""}
            aria-current={i === index}
            aria-label={`Call ${i + 1}, ${isDone(call) ? "labeled" : "not labeled"}`}
            onClick={() => goTo(i)}
          >
            {i + 1}
          </button>
        ))}
      </nav>

      <Conversation turns={current.call.turns} endedBy={current.call.ended_by} />
      <section>
        <h2>Record changes</h2>
        {current.changes.length === 0 ? <p>No records changed.</p> : <ChangeList changes={current.changes} />}
      </section>

      {/* The key gives each call a fresh form, filled in from its own labels. */}
      <LabelForm key={current.id} callId={current.id} questions={current.questions} onSaved={handleSaved} />
    </>
  );
}
