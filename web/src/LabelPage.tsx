// The labeling page: a person goes through a run's calls one at a time and gives one
// grade. It never shows an automatic grade, so the person is not swayed by it.
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import type { LabelingDetail } from "../../server/api-types.ts";
import type { Label } from "../../server/labels.ts";
import { ChangeList } from "./ChangeList.tsx";
import { Conversation } from "./Conversation.tsx";
import { useApi } from "./useApi.ts";

export function LabelPage() {
  const { id, gradeName } = useParams();
  const { data, error } = useApi<LabelingDetail>(`/api/runs/${id}/labeling/${encodeURIComponent(gradeName!)}`);

  if (error) return <p className="error">Could not load the calls to label. {error}</p>;
  if (!data) return <p>Loading calls...</p>;
  if (data.calls.length === 0) return <p>No calls in this run need the grade "{data.grade_name}".</p>;
  return <Labeler data={data} />;
}

function Labeler({ data }: { data: LabelingDetail }) {
  const { run, grade_name, calls } = data;
  const [searchParams] = useSearchParams();

  // Labels by call id: the ones loaded with the page, plus the ones given since.
  const [labels, setLabels] = useState<Record<string, Label | null>>(() =>
    Object.fromEntries(calls.map((call) => [call.id, call.label])),
  );
  // Start at the call named in the address, or else at the first one without a label.
  const [index, setIndex] = useState(() => {
    const asked = calls.findIndex((call) => call.id === searchParams.get("call"));
    const firstUnlabeled = calls.findIndex((call) => !call.label);
    return Math.max(0, asked >= 0 ? asked : firstUnlabeled);
  });

  const current = calls[index];
  const left = calls.filter((call) => !labels[call.id]).length;

  function goTo(newIndex: number) {
    setIndex(newIndex);
    window.scrollTo(0, 0);
  }

  function handleSaved(label: Label) {
    const updated = { ...labels, [label.call_id]: label };
    setLabels(updated);
    // Go to the next call without a label, starting over from the top if needed.
    const order = calls.map((_, i) => (index + 1 + i) % calls.length);
    goTo(order.find((i) => !updated[calls[i].id]) ?? index);
  }

  return (
    <>
      <p>
        <Link to={`/runs/${run.id}`}>← Back to the run</Link>
      </p>
      <h1>Label "{grade_name}"</h1>
      <p>
        Version {run.agent_version}, call {index + 1} of {calls.length}.{" "}
        <strong>{left === 0 ? "All calls are labeled." : `${left} left to label.`}</strong>
      </p>
      <nav className="call-picker" aria-label="Calls in this run">
        {calls.map((call, i) => (
          <button
            key={call.id}
            type="button"
            className={labels[call.id] ? "done" : ""}
            aria-current={i === index}
            aria-label={`Call ${i + 1}, ${labels[call.id] ? "labeled" : "not labeled"}`}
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

      {/* The key gives each call a fresh form, filled in from its own label. */}
      <LabelForm
        key={current.id}
        callId={current.id}
        gradeName={grade_name}
        existing={labels[current.id]}
        onSaved={handleSaved}
      />
    </>
  );
}

type FormProps = { callId: string; gradeName: string; existing: Label | null; onSaved: (label: Label) => void };

function LabelForm({ callId, gradeName, existing, onSaved }: FormProps) {
  const [passed, setPassed] = useState<boolean | null>(existing?.passed ?? null);
  const [note, setNote] = useState(existing?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function save() {
    setSaving(true);
    setError(undefined);
    try {
      const response = await fetch("/api/labels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ call_id: callId, grade_name: gradeName, passed, note: note.trim() }),
      });
      if (!response.ok) throw new Error(`The server answered with error ${response.status}.`);
      onSaved(await response.json());
    } catch (err) {
      setError((err as Error).message);
    }
    setSaving(false);
  }

  return (
    <section>
      <h2>Your label for "{gradeName}"</h2>
      <div className="label-buttons">
        <button type="button" className="choose-pass" aria-pressed={passed === true} onClick={() => setPassed(true)}>
          ✓ Pass
        </button>
        <button type="button" className="choose-fail" aria-pressed={passed === false} onClick={() => setPassed(false)}>
          ✗ Fail
        </button>
      </div>
      <label>
        Note (optional)
        <textarea rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
      <button type="button" className="next" disabled={passed === null || saving} onClick={save}>
        Next
      </button>{" "}
      <span className="quiet">Next saves this label.</span>
      {error && <p className="error">The label was not saved. {error}</p>}
    </section>
  );
}
