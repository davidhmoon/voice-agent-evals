// The questions for one call on the labeling page. Each has its rule, a Pass and a Fail
// button and an optional note. Next saves every answer that is new or changed.
import { useState } from "react";
import type { LabelingDetail } from "../../server/api-types.ts";
import type { Label } from "../../server/labels.ts";

type Questions = LabelingDetail["calls"][number]["questions"];
type Answer = { passed: boolean | null; note: string };
type Props = { callId: string; questions: Questions; onSaved: (saved: Label[]) => void };

async function saveLabel(body: { call_id: string; grade_name: string } & Answer): Promise<Label> {
  const response = await fetch("/api/labels", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`The server answered with error ${response.status}.`);
  return response.json();
}

export function LabelForm({ callId, questions, onSaved }: Props) {
  // One answer per question, in the same order.
  const [answers, setAnswers] = useState<Answer[]>(() =>
    questions.map(({ label }) => ({ passed: label?.passed ?? null, note: label?.note ?? "" })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const allAnswered = answers.every((answer) => answer.passed !== null);

  function change(index: number, part: Partial<Answer>) {
    setAnswers(answers.map((answer, i) => (i === index ? { ...answer, ...part } : answer)));
  }

  async function handleNext() {
    setSaving(true);
    setError(undefined);
    try {
      const saved: Label[] = [];
      for (const [i, { grade_name, label }] of questions.entries()) {
        const answer = { passed: answers[i].passed, note: answers[i].note.trim() };
        // Leave an unchanged label alone, so it keeps the time it was really given.
        if (label && label.passed === answer.passed && label.note === answer.note) continue;
        saved.push(await saveLabel({ call_id: callId, grade_name, ...answer }));
      }
      onSaved(saved);
    } catch (err) {
      setError((err as Error).message);
    }
    setSaving(false);
  }

  return (
    <section>
      <h2>Your labels for this call</h2>
      {questions.map(({ grade_name, rule }, i) => (
        <fieldset key={grade_name} className="question">
          <legend>{grade_name}</legend>
          <p>{rule}</p>
          <div className="label-buttons">
            <button
              type="button"
              className="choose-pass"
              aria-pressed={answers[i].passed === true}
              onClick={() => change(i, { passed: true })}
            >
              ✓ Pass
            </button>
            <button
              type="button"
              className="choose-fail"
              aria-pressed={answers[i].passed === false}
              onClick={() => change(i, { passed: false })}
            >
              ✗ Fail
            </button>
          </div>
          <label>
            Note (optional)
            <textarea rows={2} value={answers[i].note} onChange={(event) => change(i, { note: event.target.value })} />
          </label>
        </fieldset>
      ))}
      <button type="button" className="next" disabled={!allAnswered || saving} onClick={handleNext}>
        Next
      </button>{" "}
      <span className="quiet">
        {allAnswered ? "Next saves your labels for this call." : "Answer every question to go on."}
      </span>
      {error && <p className="error">Not every label was saved. {error} Press Next to try again.</p>}
    </section>
  );
}
