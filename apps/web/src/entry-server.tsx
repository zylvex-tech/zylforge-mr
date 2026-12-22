import { renderToPipeableStream } from "react-dom/server";
import { Writable } from "node:stream";
import App from "./App";
import { pageFor } from "./content/pages";
import { publishedArticleFor } from "./content/docs-articles";
import type { RoutePayload } from "./content/route-payload";

export { pages } from "./content/pages";
export { mediaManifest } from "./content/media-manifest";
export { serializePayload } from "./content/route-payload";

/**
 * Resolve everything the client needs for one route.
 *
 * This is the single place that reads the content modules for the shared
 * shell. `prerender.mjs` embeds the result as JSON in that route's HTML so the
 * client never has to import them — see `content/route-payload.ts`.
 *
 * `relatedDocs` is resolved here rather than on the client so that
 * `DocArticlePage` does not need `content/docs-articles`. A `related` slug that
 * is not published is dropped, which is the same rule the client-side filter
 * applied — a stale target stays silent, but the corpus no longer ships to 49
 * routes to make it so.
 */
export const routePayload = (path: string): RoutePayload => {
  const article = publishedArticleFor(path) ?? null;
  return {
    page: pageFor(path),
    article,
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
};

/**
 * Render one route to static HTML.
 *
 * `renderToStaticMarkup` is synchronous and cannot resolve a Suspense boundary:
 * it would emit the fallback, which for a lazily-loaded route component is
 * `null`, silently stripping that route's content out of the prerendered HTML
 * and collapsing its `check:depth` word count.
 *
 * `renderToPipeableStream` with `onAllReady` waits for every boundary before
 * piping, so the HTML is complete. This is the reason the site can both
 * code-split and stay fully prerendered.
 */
export const render = (path: string): Promise<string> =>
  new Promise((resolve, reject) => {
    let html = "";
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        html += chunk.toString();
        callback();
      },
    });
    sink.on("finish", () => resolve(html));
    sink.on("error", reject);

    const stream = renderToPipeableStream(
      <App path={path} {...routePayload(path)} />,
      {
        onAllReady() {
          stream.pipe(sink);
        },
        onError(error) {
          // A boundary that fails to resolve would otherwise ship a page with
          // missing content and no visible failure. Fail the build instead.
          reject(error);
        },
      },
    );
  });
