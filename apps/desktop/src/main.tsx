import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import "./styles.css";
import "./shell.css";
import "./industrial.css";
import "./components/education/lessonStudio.css";

// Root boundary: ApplicationShell's inner boundary only covers routed content,
// so a render error in the shell itself used to unmount the whole WebView
// (blank window, observed 2026-09-18). This catches everything above it.
ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary label="the ZylForge interface">
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);