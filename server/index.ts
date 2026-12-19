// The web server: rebuilds the database from the saved files, then answers the app's
// requests. It never talks to the AI, so it does not need the API key. The AI grades it
// shows were saved earlier by npm run grade.
import express from "express";
import type { CallDetail, LabelingDetail, RunDetail } from "./api-types.ts";
import { checkGrades } from "./check.ts";
import { compareRuns } from "./compare.ts";
import { countPasses, getCall, getErrors, getGrades, getRun, listCalls, listRuns, putLabel, versionOf } from "./db.ts";
import { GRADES } from "./grades/index.ts";
import { listChanges } from "./grades/list-changes.ts";
import { type Label, newLabelSchema, saveLabel } from "./labels.ts";
import { loadPolicy } from "./policy.ts";
import { questionsFor } from "./questions.ts";
import { rebuildDatabase } from "./rebuild.ts";
import { loadSituation, situationHash } from "./situation.ts";

const PORT = 3001; // the app's dev server passes /api requests on to this port

const app = express();
app.use(express.json());

const callsInRun = (runId: string) =>
  listCalls()
    .filter((call) => call.run_id === runId)
    .sort((a, b) => a.id.localeCompare(b.id));

app.get("/api/runs", (_req, res) => {
  res.json(listRuns());
});

app.get("/api/runs/:id", (req, res) => {
  const run = getRun(req.params.id);
  if (!run) {
    res.status(404).json({ error: "There is no run with that id." });
    return;
  }
  const calls = callsInRun(run.id);
  const errors = getErrors(run.id);
  const situationIds = new Set([...calls, ...errors].map((item) => item.situation_id));

  const detail: RunDetail = {
    run,
    grade_names: GRADES.map((grade) => grade.name),
    situations: [...situationIds].map((id) => {
      const situationCalls = calls.filter((call) => call.situation_id === id);
      return {
        situation: loadSituation(id),
        calls: situationCalls,
        errors: errors.filter((error) => error.situation_id === id),
        pass_counts: countPasses(situationCalls),
      };
    }),
  };
  res.json(detail);
});

// Everything a person needs to label a run's calls, without the automatic grades.
app.get("/api/runs/:id/labeling", (req, res) => {
  const run = getRun(req.params.id);
  if (!run) {
    res.status(404).json({ error: "There is no run with that id." });
    return;
  }
  const detail: LabelingDetail = {
    run,
    calls: callsInRun(run.id).map(({ id, grades }) => {
      const { call } = getCall(id)!;
      const situation = loadSituation(call.situation_id);
      const questions = questionsFor(call, situation, run.given_clinic_rules).map((question) => ({
        ...question,
        label: grades.find((grade) => grade.name === question.grade_name)?.label ?? null,
      }));
      return { id, call, changes: listChanges(call.records_before, call.records_after), questions };
    }),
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
  const version = versionOf(run_id, call.agent_version);
  const detail: CallDetail = {
    run_id,
    version,
    call,
    situation,
    policy_rules: loadPolicy().filter((rule) => situation.policy_rules.includes(rule.number)),
    situation_changed: call.situation_hash ? call.situation_hash !== situationHash(situation.id) : null,
    grades: getGrades(req.params.id, situation, version.given_clinic_rules),
  };
  res.json(detail);
});

app.get("/api/compare", (req, res) => {
  const { first, second } = req.query as { first?: string; second?: string };
  const detail = compareRuns(first, second);
  if (!detail) {
    res.status(404).json({ error: "There are not two runs to compare." });
    return;
  }
  res.json(detail);
});

app.get("/api/check", (_req, res) => {
  res.json(checkGrades());
});

// Saves one label, or replaces it. The file is written first, because it is the original.
app.post("/api/labels", (req, res) => {
  const sent = newLabelSchema.safeParse(req.body);
  if (!sent.success) {
    res.status(400).json({ error: "A label needs a call_id, a grade_name, passed (true or false) and a note." });
    return;
  }
  const call = listCalls().find((c) => c.id === sent.data.call_id);
  if (!call?.grades.some((grade) => grade.told && grade.name === sent.data.grade_name)) {
    res.status(404).json({ error: "There is no such call, or that grade does not apply to it." });
    return;
  }
  const label: Label = { ...sent.data, labeled_at: new Date().toISOString() };
  saveLabel(label);
  putLabel(label);
  res.json(label);
});

console.log(`Loaded and graded ${rebuildDatabase()} saved call(s).`);
app.listen(PORT, "127.0.0.1", (error) => {
  if (error) throw error; // for example, the port is already in use
  console.log(`Server ready on port ${PORT}.`);
});
