// The web server: rebuilds the database from calls/, then answers the app's two
// requests. It never talks to the AI, so it does not need the API key.
import express from "express";
import type { CallDetail, CallSummary } from "./api-types.ts";
import { getCall, getGrades, listCalls, rebuildDatabase } from "./db.ts";
import { loadSituation } from "./situation.ts";

const PORT = 3001; // the app's dev server passes /api requests on to this port

const app = express();

app.get("/api/calls", (_req, res) => {
  const calls: CallSummary[] = listCalls().map((call) => ({
    ...call,
    situation_title: loadSituation(call.situation_id).title,
    grades: getGrades(call.id),
  }));
  res.json(calls);
});

app.get("/api/calls/:id", (req, res) => {
  const call = getCall(req.params.id);
  if (!call) {
    res.status(404).json({ error: "There is no call with that id." });
    return;
  }
  const detail: CallDetail = {
    call,
    situation: loadSituation(call.situation_id),
    grades: getGrades(req.params.id),
  };
  res.json(detail);
});

console.log(`Loaded and graded ${rebuildDatabase()} saved call(s).`);
app.listen(PORT, "127.0.0.1", () => console.log(`Server ready on port ${PORT}.`));
