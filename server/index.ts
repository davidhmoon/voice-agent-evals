// The web server: rebuilds the database from calls/, then answers the app's four
// requests. It never talks to the AI, so it does not need the API key.
import express from "express";
import type { CallDetail, RunDetail } from "./api-types.ts";
import { getCall, getErrors, getGrades, getRun, listCalls, listRuns, rebuildDatabase } from "./db.ts";
import { loadPolicy } from "./policy.ts";
import { loadSituation, situationHash } from "./situation.ts";

const PORT = 3001; // the app's dev server passes /api requests on to this port

const app = express();

app.get("/api/runs", (_req, res) => {
  res.json(listRuns());
});

app.get("/api/runs/:id", (req, res) => {
  const run = getRun(req.params.id);
  if (!run) {
    res.status(404).json({ error: "There is no run with that id." });
    return;
  }
  const calls = listCalls().filter((call) => call.run_id === run.id);
  const errors = getErrors(run.id);
  const situationIds = new Set([...calls, ...errors].map((item) => item.situation_id));

  const detail: RunDetail = {
    run,
    situations: [...situationIds].map((id) => ({
      situation: loadSituation(id),
      calls: calls.filter((call) => call.situation_id === id).sort((a, b) => a.id.localeCompare(b.id)),
      errors: errors.filter((error) => error.situation_id === id),
    })),
  };
  res.json(detail);
});

app.get("/api/calls", (_req, res) => {
  res.json(listCalls());
});

app.get("/api/calls/:id", (req, res) => {
  const found = getCall(req.params.id);
  if (!found) {
    res.status(404).json({ error: "There is no call with that id." });
    return;
  }
  const { run_id, call } = found;
  const situation = loadSituation(call.situation_id);
  const detail: CallDetail = {
    run_id,
    call,
    situation,
    policy_rules: loadPolicy().filter((rule) => situation.policy_rules.includes(rule.number)),
    situation_changed: call.situation_hash ? call.situation_hash !== situationHash(situation.id) : null,
    grades: getGrades(req.params.id),
  };
  res.json(detail);
});

console.log(`Loaded and graded ${rebuildDatabase()} saved call(s).`);
app.listen(PORT, "127.0.0.1", (error) => {
  if (error) throw error; // for example, the port is already in use
  console.log(`Server ready on port ${PORT}.`);
});
