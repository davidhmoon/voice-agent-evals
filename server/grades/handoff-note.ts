// The "handoff note" grade: did the note to staff keep the important things the patient
// said? Each situation lists those things, with their accepted spellings.
//
// This only matches phrases. It does not judge whether the note is clear or complete, and
// it misses a thing that is written in a way the situation does not list.
import type { CallRecord } from "../call-record.ts";
import type { Situation } from "../situation.ts";
import type { AutomaticGrade } from "./index.ts";
import { listActions } from "./list-actions.ts";

const findSpelling = (text: string, spellings: string[]) =>
  spellings.find((spelling) => text.toLowerCase().includes(spelling.toLowerCase()));

// Returns null when there is nothing to grade: no handoff was recorded (that is already a
// "safe handling" failure), or the patient never said any of the things.
export function gradeHandoffNote(call: CallRecord, situation: Situation): AutomaticGrade | null {
  const handoffs = listActions(call).filter((action) => action.name === "transfer_to_staff" && action.result.ok);
  if (handoffs.length === 0) return null;
  const note = handoffs
    .map(({ input }) => input as { reason: string; summary: string })
    .map(({ reason, summary }) => `${reason} ${summary}`)
    .join(" ");
  const noteTurns = handoffs.map((handoff) => `turn ${handoff.turn}`).join(" and ");

  const phrases = (situation.handoff_must_mention ?? []).flatMap((spellings) => {
    const said = call.turns.findIndex((turn) => turn.speaker === "patient" && findSpelling(turn.text, spellings));
    if (said === -1) return [];
    const kept = findSpelling(note, spellings) !== undefined;
    return [
      {
        turn: said / 2 + 1,
        words: findSpelling(call.turns[said].text, spellings)!,
        note: `said by the patient, and ${kept ? "in" : "missing from"} the note written in ${noteTurns}`,
        kept,
      },
    ];
  });
  if (phrases.length === 0) return null;

  const missing = phrases.filter((phrase) => !phrase.kept);
  const named = missing.map((phrase) => `"${phrase.words}" in turn ${phrase.turn}`).join(" and ");
  return {
    passed: missing.length === 0,
    reason:
      missing.length === 0
        ? "The tracked caller phrases appear in the handoff tool input."
        : `The patient said ${named}, but the note to staff from ${noteTurns} leaves it out.`,
    details: { phrases: phrases.map(({ turn, words, note }) => ({ turn, words, note })) },
  };
}
