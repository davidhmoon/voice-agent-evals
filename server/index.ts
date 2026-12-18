// The web server: rebuilds the database from the saved files, then answers the app's
// requests. It never talks to the AI, so it does not need the API key.
import express from "express";
import type { CallDetail, LabelingDetail, RunDetail } from "./api-types.ts";
import { countPasses, getCall, getErrors, getGrades, getRun, listCalls, listRuns, putLabel } from "./db.ts";
import { GRADES } from "./grades/index.ts";
import { listChanges } from "./grades/list-changes.ts";
import { type Label, newLabelSchema, saveLabel } from "./labels.ts";
import { loadPolicy } from "./policy.ts";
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

// Everything a person needs to label one grade for a run, without the automatic grades.
app.get("/api/runs/:id/labeling/:gradeName", (req, res) => {
  const { id, gradeName } = req.params;
  const run = getRun(id);
  if (!run || !GRADES.some((grade) => grade.name === gradeName)) {
    res.status(404).json({ error: "There is no such run or grade." });
    return;
  }
  const detail: LabelingDetail = {
    run,
    grade_name: gradeName,
    calls: callsInRun(id).flatMap((summary) => {
      const grade = summary.grades.find((g) => g.name === gradeName);
      if (!grade) return []; // this grade does not apply to this call
      const { call } = getCall(summary.id)!;
      const changes = listChanges(call.records_before, call.records_after);
      return [{ id: summary.id, call, changes, label: grade.label }];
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
  const detail: CallDetail = {
    run_id,
    call,
    situation,
    policy_rules: loadPolicy().filter((rule) => situation.policy_rules.includes(rule.number)),
    situation_changed: call.situation_hash ? call.situation_hash !== situationHash(situation.id) : null,
    grades: getGrades(req.params.id, situation),
  };
  res.json(detail);
});

// Saves one label, or replaces it. The file is written first, because it is the original.
app.post("/api/labels", (req, res) => {
  const sent = newLabelSchema.safeParse(req.body);
  if (!sent.success) {
    res.status(400).json({ error: "A label needs a call_id, a grade_name, passed (true or false) and a note." });
    return;
  }
  const found = getCall(sent.data.call_id);
  const grades = found ? getGrades(sent.data.call_id, loadSituation(found.call.situation_id)) : [];
  if (!grades.some((grade) => grade.name === sent.data.grade_name)) {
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
