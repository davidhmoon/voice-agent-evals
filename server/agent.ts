// The stand-in AI agent, version A. runAgent is the only place the rest of the
// code touches the AI, so a different agent can be swapped in behind it.
import Anthropic from "@anthropic-ai/sdk";
import type { Action, Turn } from "./call-record.ts";
import type { Clinic } from "./clinic.ts";
import { runAction, toolDescriptions } from "./tools.ts";

export const AGENT_VERSION = "A";
const MODEL = "claude-haiku-5-5";
const MAX_MODEL_CALLS = 10; // per reply, so a confused model cannot loop forever

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

function systemPrompt(today: string) {
  const date = new Date(today).toLocaleDateString("en-US", { dateStyle: "full", timeZone: "UTC" });
  return `You are the phone assistant for a clinic. Today is ${date}.
Confirm who is calling before looking up or changing anything.
Use the tools to look things up and make changes.
Hand off to staff when you cannot safely help.
Your replies are spoken aloud, so keep them short.`;
}

// Rewrites the call so far in the model's message format. Earlier actions and their
// results are included, so the agent still knows the ids it looked up in past turns.
function toMessages(conversation: Turn[]) {
  const messages: Anthropic.MessageParam[] = [];
  let actionCount = 0;
  for (const turn of conversation) {
    if (turn.speaker === "patient") {
      messages.push({ role: "user", content: turn.text });
      continue;
    }
    for (const { name, input, result } of turn.actions) {
      const id = `action_${++actionCount}`;
      messages.push({ role: "assistant", content: [{ type: "tool_use", id, name, input }] });
      messages.push({ role: "user", content: [toToolResult(id, result)] });
    }
    if (turn.text) messages.push({ role: "assistant", content: turn.text });
  }
  return messages;
}

function toToolResult(id: string, result: Action["result"]): Anthropic.ToolResultBlockParam {
  return {
    type: "tool_result",
    tool_use_id: id,
    content: result.ok ? JSON.stringify(result.data) : result.error,
    is_error: !result.ok,
  };
}

export async function runAgent(conversation: Turn[], clinic: Clinic) {
  const messages = toMessages(conversation);
  const actions: Action[] = [];
  const spoken: string[] = [];

  for (let i = 0; i < MAX_MODEL_CALLS; i++) {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 4096,
      output_config: { effort: "medium" },
      system: systemPrompt(clinic.today),
      tools: toolDescriptions as Anthropic.Tool[],
      messages,
    });

    // Keep text said alongside an action too ("One moment..."): the caller would hear it.
    for (const block of response.content) {
      if (block.type === "text") spoken.push(block.text.trim());
    }

    if (response.stop_reason === "end_turn") return { reply: spoken.join(" "), actions };
    if (response.stop_reason !== "tool_use") {
      throw new Error(`The agent stopped unexpectedly: ${response.stop_reason}`);
    }

    // Run every action the model asked for, then hand all the results back together.
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      const result = runAction(clinic, block.name, block.input);
      actions.push({ name: block.name, input: block.input, result });
      results.push(toToolResult(block.id, result));
    }
    messages.push({ role: "assistant", content: response.content });
    messages.push({ role: "user", content: results });
  }
  throw new Error(`The agent gave no final reply after ${MAX_MODEL_CALLS} model calls.`);
}
