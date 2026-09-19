import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/inter/latin-900.css";
import "@fontsource/jetbrains-mono/latin-600.css";
import "./styles/themes.css";
import "./styles/site.css";
import App from "./App";
const root = document.getElementById("root")!;
const path = location.pathname.replace(/index\.html$/, "");
const app = (
  <StrictMode>
    <App path={path.endsWith("/") ? path : path + "/"} />
  </StrictMode>
);
if (root.childElementCount > 0) hydrateRoot(root, app);
else createRoot(root).render(app);
