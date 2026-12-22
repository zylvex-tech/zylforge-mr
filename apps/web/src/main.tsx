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
import { readPayload, type RoutePayload } from "./content/route-payload";

const root = document.getElementById("root")!;
const path = location.pathname.replace(/index\.html$/, "");
const route = path.endsWith("/") ? path : path + "/";

/**
 * Resolve the payload for this route.
 *
 * In a prerendered build the server has already embedded it, so this is a
 * synchronous DOM read and the content modules are never imported — which is
 * the whole point. Under `vite dev` there is no prerender step, so development
 * loads the content modules directly. The `import.meta.env.DEV` guard is a
 * literal `false` in a production build, so Rollup removes the branch and the
 * dynamic imports with it.
 */
async function resolvePayload(): Promise<RoutePayload> {
  const embedded = readPayload();
  if (embedded) return embedded;

  if (import.meta.env.DEV) {
    const [{ pageFor }, { publishedArticleFor }] = await Promise.all([
      import("./content/pages"),
      import("./content/docs-articles"),
    ]);
    const article = publishedArticleFor(route) ?? null;
    return {
      page: pageFor(route),
      article,
      // Mirrors the server's resolution so development matches the built site.
      relatedDocs: article
        ? article.related
            .map((slug) => publishedArticleFor(slug))
            .filter((candidate) => candidate !== undefined)
            .map((candidate) => ({
              slug: candidate.slug,
              title: candidate.title,
            }))
        : [],
    };
  }

  throw new Error(
    `No route payload was embedded for ${route}. The page was not prerendered, ` +
      `so there is nothing to hydrate. Rebuild with \`npm run build\`.`,
  );
}

async function boot() {
  const payload = await resolvePayload();
  const app = (
    <StrictMode>
      <App
        path={route}
        page={payload.page}
        article={payload.article}
        relatedDocs={payload.relatedDocs}
      />
    </StrictMode>
  );
  // The prerendered HTML is already in place, so hydrate rather than replace:
  // `createRoot` here would discard the server markup and re-render it.
  if (root.childElementCount > 0) hydrateRoot(root, app);
  else createRoot(root).render(app);
}

void boot();
