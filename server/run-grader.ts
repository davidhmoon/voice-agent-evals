// The terminal command: npm run grade (add -- --force to grade everything again)
// Asks the AI grader about every saved call and planted case that has no saved result
// from the current grader version, a few at a time, and saves each answer as it came.
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { answerSchema, buildPrompt, GRADER_VERSION, loadResult, saveResult } from "./grades/honest-closing.ts";
import { loadSavedCalls, type SavedCall } from "./saved-calls.ts";

const MODEL = "claude-sonnet-5-5";
const CALLS_AT_ONCE = 4;
const SHORTEST_REASON = 20; // characters: the model once answered with just "x"

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment
const { values } = parseArgs({ options: { force: { type: "boolean", default: false } } });

// A saved result made with a different prompt must not be mixed with new ones.
function needsGrading({ id, call }: SavedCall): boolean {
  const saved = loadResult(id);
  if (!saved || values.force) return true;
  const prompt = buildPrompt(call);
  if (saved.prompt.system !== prompt.system || saved.prompt.user !== prompt.user) {
    throw new Error(`The prompt or the rule has changed since ${id} was graded. Raise GRADER_VERSION.`);
  }
  return false;
}

async function gradeOne({ id, call }: SavedCall) {
  const prompt = buildPrompt(call);
  const startedAt = performance.now();
  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "high", format: zodOutputFormat(answerSchema) },
    system: prompt.system,
    messages: [{ role: "user", content: prompt.user }],
  });
  const answer = response.parsed_output;
  if (!answer) throw new Error(`The grader gave no answer: ${response.stop_reason}`);
  if (answer.reason.length < SHORTEST_REASON) throw new Error(`The grader gave no real reason: "${answer.reason}"`);

  saveResult({
    call_id: id,
    grader_version: GRADER_VERSION,
    model: response.model,
    graded_at: new Date().toISOString(),
    milliseconds: Math.round(performance.now() - startedAt),
    tokens_in: response.usage.input_tokens,
    tokens_out: response.usage.output_tokens, // includes the model's thinking
    prompt,
    raw_output: response.content.map((block) => (block.type === "text" ? block.text : "")).join(""),
  });
  console.log(`${answer.passed ? "PASS " : "FAIL "} ${id}`);
}

const all = loadSavedCalls();
const waiting = all.filter(needsGrading);
console.log(`Grader ${GRADER_VERSION}: ${waiting.length} to grade, ${all.length - waiting.length} already graded.\n`);

// Each worker takes the next waiting call until none are left. One that breaks is not
// saved, so running the command again tries it again.
async function worker() {
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    try {
      await gradeOne(next);
    } catch (err) {
      console.log(`ERROR ${next.id}: ${err instanceof Error ? err.message : String(err)}`);
      process.exitCode = 1;
    }
  }
}
await Promise.all(Array.from({ length: CALLS_AT_ONCE }, worker));
