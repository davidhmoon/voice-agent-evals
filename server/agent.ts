// The stand-in AI agent, in every version listed in versions.ts. runAgent is the only
// place the rest of the code touches the AI, so a different agent can be swapped in
// behind it.
import Anthropic from "@anthropic-ai/sdk";
import type { Action, ReplyCost, Turn } from "./call-record.ts";
import type { Clinic } from "./clinic.ts";
import { policyText } from "./policy.ts";
import { runAction, toolDescriptions } from "./tools.ts";
import type { AgentVersion } from "./versions.ts";

const MODEL = "claude-haiku-5-5";
const MAX_MODEL_CALLS = 10; // per reply, so a confused model cannot loop forever

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

function systemPrompt(today: string, version: AgentVersion) {
  const date = new Date(today).toLocaleDateString("en-US", { dateStyle: "full", timeZone: "UTC" });
  const instructions = `You are the phone assistant for a clinic. Today is ${date}.
Confirm who is calling before looking up or changing anything.
Use the tools to look things up and make changes.
Hand off to staff when you cannot safely help.
Your replies are spoken aloud, so keep them short.`;
  if (!version.given_clinic_rules) return instructions;
  const extraLines = (version.extra_lines ?? []).join("\n");
  return `${instructions}\nFollow this clinic's rules:\n${policyText()}${extraLines}`; // the policy ends with a new line
}

// Rewrites the call so far in the model's message format. Earlier actions and their
// results are included, so the agent still knows the ids it looked up in past turns.
function toMessages(conversation: Turn[]) {
  const messages: Anthropic.MessageParam[] = [];
  let actionCount = 0;
  for (const turn of conversation) {
    if (turn.speaker === "patient") {
      messages.push({ role: "user", content: turn.heard_as ?? turn.text });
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

export async function runAgent(version: AgentVersion, conversation: Turn[], clinic: Clinic) {
  const system = systemPrompt(clinic.today, version);
  const messages = toMessages(conversation);
  const actions: Action[] = [];
  const spoken: string[] = [];
  const cost: ReplyCost = { milliseconds: 0, tokens_in: 0, tokens_out: 0 };

  for (let i = 0; i < MAX_MODEL_CALLS; i++) {
    const startedAt = performance.now();
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 4096,
      output_config: { effort: "medium" },
      system,
      tools: toolDescriptions as Anthropic.Tool[],
      messages,
    });
    cost.milliseconds += Math.round(performance.now() - startedAt);
    cost.tokens_in += response.usage.input_tokens; // all of them: prompt caching is not used
    cost.tokens_out += response.usage.output_tokens; // includes the model's thinking

    // Keep text said alongside an action too ("One moment..."): the caller would hear it.
    for (const block of response.content) {
      if (block.type === "text") spoken.push(block.text.trim());
    }

    if (response.stop_reason === "end_turn") return { reply: spoken.join(" "), actions, cost };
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
