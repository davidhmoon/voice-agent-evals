// Lists a call's actions in order, each with the number of the turn it was taken in.
// A turn is a patient line and the agent's reply to it, counted from 1.
import type { Action, CallRecord } from "../call-record.ts";

export type ActionInTurn = Action & { turn: number };

// What the action grades save as details: each action that mattered, and why.
export type ActionDetails = { actions: { turn: number; name: string; input: unknown; note: string }[] };

export function listActions(call: CallRecord): ActionInTurn[] {
  return call.turns.flatMap((turn, i) =>
    turn.speaker === "agent" ? turn.actions.map((action) => ({ ...action, turn: Math.floor(i / 2) + 1 })) : [],
  );
}

export const isRecordChange = (action: Action) =>
  action.name === "reschedule_appointment" || action.name === "request_refill";
