// The AI patient. It plays the caller using only the patient section of a situation,
// so it cannot leak the clinic's records or the right answer to the agent.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Turn } from "./call-record.ts";
import type { AiPatient } from "./situation.ts";

const MODEL = "claude-haiku-5-5";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

// The hang-up is its own field, so nobody has to guess it from the words.
const patientLine = z.object({ line: z.string(), hang_up: z.boolean() });

function systemPrompt(patient: AiPatient) {
  return `You are playing a patient on a phone call with a clinic's assistant. You are always the patient, never the assistant.

Your goal: ${patient.goal}

What you know:
${patient.facts.map((fact) => `- ${fact}`).join("\n")}

How you behave: ${patient.behavior}

Hang up when: ${patient.hangs_up_when}

Rules:
- You know only what is written here and what has been said on the call. If you are asked anything else, say you don't know.
- Answer what you are asked. Do not volunteer everything at once.
- Talk like a person on the phone: one or two short sentences, words only.
- Set hang_up to true on the line where you say goodbye. The assistant cannot answer that line or act on it, so never hang up while you are still asking for something, or saying yes to something that has not been done yet.`;
}

export async function nextPatientLine(patient: AiPatient, conversation: Turn[]) {
  if (conversation.length === 0) return { line: patient.opening_line, hang_up: false };

  // The patient hears only what was said. Actions and their results stay hidden.
  const heard = conversation
    .map((turn) => `${turn.speaker === "patient" ? "You" : "Assistant"}: ${turn.text}`)
    .join("\n");

  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 4096,
    output_config: { effort: "medium", format: zodOutputFormat(patientLine) },
    system: systemPrompt(patient),
    messages: [{ role: "user", content: `The call so far:\n\n${heard}\n\nWhat do you say next?` }],
  });
  if (!response.parsed_output) {
    throw new Error(`The AI patient gave no line: ${response.stop_reason}`);
  }
  return response.parsed_output;
}
