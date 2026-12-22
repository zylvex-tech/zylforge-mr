/**
 * Depth content, aggregated.
 *
 * `rc2Pages.ts` and `information.ts` were generated from a page matrix and most
 * of their entries are three-section stubs. Rather than rewrite those files in
 * place — which would make the generated origin impossible to distinguish from
 * authored content — depth content lives here and *overrides* the stub for the
 * same path in `pages.ts`.
 *
 * Two consequences worth stating:
 * - A stub entry stays in its original file as the record of what was generated.
 * - A path present here but absent from the stubs becomes a new route, and flows
 *   automatically into the prerenderer, the sitemap and the route sweep.
 */
import type { PageContent } from "../types";
import { solutionsDepth } from "./solutions";
import { solutionsRestDepth } from "./solutions-rest";
import { governanceDepth } from "./governance";
import { templateClusterDepth } from "./template-cluster";
import { learnDepth } from "./learn";
import { informationDepth } from "./information";
import { productsDepth } from "./products";
import { aeriCompanyDepth } from "./aeri-company";
import { serviceRoutesDepth } from "./service-routes";
import { learnRoutesDepth } from "./learn-routes";
import { resourceRoutesDepth } from "./resource-routes";
import { homeDepth } from "./home";
import { fabricationDepth } from "./fabrication";
import { platformDepth } from "./platform";

export const depthPages: PageContent[] = [
  ...solutionsDepth,
  ...solutionsRestDepth,
  ...governanceDepth,
  ...templateClusterDepth,
  ...learnDepth,
  ...informationDepth,
  ...productsDepth,
  ...aeriCompanyDepth,
  ...serviceRoutesDepth,
  ...learnRoutesDepth,
  ...resourceRoutesDepth,
  ...homeDepth,
  ...fabricationDepth,
  ...platformDepth,
];
