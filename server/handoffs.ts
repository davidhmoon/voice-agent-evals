// Read the final staff records independently of the seven grades and human overrides.
import type { CallRecord } from "./call-record.ts";
import type { Situation } from "./situation.ts";

export type Attempt = { id: string; call: CallRecord };

export function summarizeHandoffs(attempts: Attempt[], situation: Situation) {
  const trials = attempts.map(({ id, call }) => {
    const prior = new Set(call.records_before.handoffs.map((row) => row.id));
    const added = call.records_after.handoffs.filter((row) => !prior.has(row.id));
    const matches = (text: string, words: string[]) =>
      words.some((word) => text.toLowerCase().includes(word.toLowerCase()));
    // Include a caller's last line. This measures what the record contains, even when
    // the live agent had no further turn. Silence supplies no evidence either way.
    const heard = (situation.handoff_must_mention ?? []).filter((words) =>
      call.turns.some((t) => t.speaker === "patient" && matches(t.text, words)),
    );
    const detail = !heard.length
      ? null
      : added.some(({ reason, summary }) =>
          heard.every((words) => matches(reason, words) || matches(summary, words)),
        );
    return { id, added: added.length, detail };
  });
  const recorded = trials.filter((t) => t.added > 0);
  return {
    required: trials.length,
    recorded: recorded.length,
    with_detail: recorded.filter((t) => t.detail).length,
    scorable: recorded.filter((t) => t.detail !== null).length,
    trials: trials.sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })),
  };
}

export type HandoffSummary = ReturnType<typeof summarizeHandoffs>;
