// Starts the React app and sets up its two pages.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { CallPage } from "./CallPage.tsx";
import { CallsPage } from "./CallsPage.tsx";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <header>
        <Link to="/">Voice agent evals</Link>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<CallsPage />} />
          <Route path="/calls/:id" element={<CallPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  </StrictMode>,
);
