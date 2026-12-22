/**
 * Route payload — the bridge between the prerendered HTML and the client.
 *
 * # Why this exists
 *
 * `App.tsx` used to call `pageFor(path)` and `publishedArticleFor(path)`
 * directly. That is correct on the server, but it means the client bundle
 * statically imports `content/pages`, which imports every content module:
 * `products`, `information`, `rc2Pages`, `docs-articles`, `learningPages` and
 * the whole `depth/` tree. Measured at build time, that single import was
 * **1,260 kB of the 1,552 kB client bundle — 81%** — shipped to every visitor
 * so that each could read one route.
 *
 * `prerender.mjs` already renders every route on the server. So the server
 * resolves the payload once per route and embeds it as JSON in that route's
 * HTML. The client reads it back from the DOM instead of importing it. The
 * data is then present with zero additional requests, and hydration is exact
 * because both sides read the same serialised object.
 *
 * # Scope
 *
 * Only the two values the generic renderer needs. Route-specific components
 * (Discovery, DocsExperience, VideosIndex, ResourceLibrary, CourseCatalogue,
 * AssistantShell) still import their own content modules; that is deliberate,
 * because each of those is needed by only one route.
 */
import type { PageContent } from "./types";
import type { DocArticle } from "./docs-taxonomy";

/** The per-route data the client needs to hydrate the shared shell. */
export interface RoutePayload {
  page: PageContent;
  article: DocArticle | null;
  /**
   * `article.related`, resolved to titles by the server.
   *
   * The client used to resolve these itself by filtering
   * `content/docs-articles`, which put the whole 752.88 kB corpus into every
   * documentation route's chunk. Resolving here costs a few hundred bytes of
   * JSON per doc route and removes that dependency entirely.
   */
  relatedDocs: { slug: string; title: string }[];
}

/** `id` of the JSON script element that carries the payload. */
export const PAYLOAD_ELEMENT_ID = "zf-route-payload";

/**
 * Read the payload the server embedded for this route.
 *
 * Returns `null` when the element is absent — which is the case under
 * `vite dev`, where no prerender step has run. `main.tsx` handles that case by
 * loading the content modules directly in development only.
 */
export function readPayload(): RoutePayload | null {
  if (typeof document === "undefined") return null;
  const el = document.getElementById(PAYLOAD_ELEMENT_ID);
  if (!el) return null;
  const text = el.textContent;
  if (!text) return null;
  try {
    return JSON.parse(text) as RoutePayload;
  } catch {
    // A malformed payload must not take the whole page down. Returning null
    // sends the caller down the development fallback path, which is a real
    // render rather than a blank screen.
    return null;
  }
}

/**
 * Serialise a payload for embedding in HTML.
 *
 * `<` is escaped so the JSON can never close the surrounding `<script>` tag or
 * open an HTML comment. This is the same defence `prerender.mjs` already uses
 * for the JSON-LD block.
 */
export function serializePayload(payload: RoutePayload): string {
  return JSON.stringify(payload).replace(/</g, "\\u003c");
}
