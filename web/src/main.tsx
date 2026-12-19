// Starts the React app and sets up its pages.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { CallPage } from "./CallPage.tsx";
import { CallsPage } from "./CallsPage.tsx";
import { CheckPage } from "./CheckPage.tsx";
import { LabelPage } from "./LabelPage.tsx";
import { RunPage } from "./RunPage.tsx";
import { RunsPage } from "./RunsPage.tsx";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <header>
        <strong>Voice agent evals</strong> <Link to="/">Runs</Link> <Link to="/calls">All calls</Link>{" "}
        <Link to="/check">Check the grades</Link>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<RunsPage />} />
          <Route path="/runs/:id" element={<RunPage />} />
          <Route path="/runs/:id/label" element={<LabelPage />} />
          <Route path="/calls" element={<CallsPage />} />
          <Route path="/calls/:id" element={<CallPage />} />
          <Route path="/check" element={<CheckPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  </StrictMode>,
);
