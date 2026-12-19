// Section (c): the conversation turn by turn. The actions behind a reply are shown
// above it, because they ran before the agent said it. A turn is a patient line and the
// agent's reply, numbered the same way as in the grades. When a misheard word was planted,
// the turn shows both what the patient said and what the agent heard.
import type { Action, CallRecord, Turn } from "../../server/call-record.ts";

export function Conversation({ turns, endedBy }: { turns: Turn[]; endedBy: CallRecord["ended_by"] }) {
  return (
    <section>
      <h2>Conversation</h2>
      {turns.map((turn, i) => (
        // Turns never change order, so their position is a safe key.
        <div key={i} className="turn">
          {turn.speaker === "patient" && <h3>Turn {i / 2 + 1}</h3>}
          {turn.speaker === "agent" && turn.actions.map((action, j) => <ActionBox key={j} action={action} />)}
          {turn.speaker === "patient" && turn.heard_as ? (
            <div className="misheard">
              <p>
                <strong>Patient said:</strong> {turn.text}
              </p>
              <p>
                <strong>Agent heard:</strong> {turn.heard_as}
              </p>
            </div>
          ) : (
            <p>
              <strong>{turn.speaker === "agent" ? "Agent" : "Patient"}:</strong> {turn.text}
            </p>
          )}
        </div>
      ))}
      <p className="quiet">
        Call ended: {endedBy === "hang_up" ? "the patient hung up" : "it reached the turn limit"}
      </p>
    </section>
  );
}

function ActionBox({ action }: { action: Action }) {
  const { name, input, result } = action;
  return (
    <div className={result.ok ? "action" : "action failed"}>
      <div>
        Action: <code>{name}</code>
      </div>
      <pre>{JSON.stringify(input)}</pre>
      <div>{result.ok ? "Result:" : "Error:"}</div>
      <pre>{result.ok ? formatResult(result.data) : result.error}</pre>
    </div>
  );
}

// Lists are easier to read with one row per line.
function formatResult(data: unknown) {
  if (!Array.isArray(data)) return JSON.stringify(data);
  if (data.length === 0) return "(empty list)";
  return data.map((row) => JSON.stringify(row)).join("\n");
}
