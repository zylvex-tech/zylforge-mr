export interface PageSection {
  heading: string;
  body: string;
  /**
   * Additional paragraphs, rendered as separate `<p>` elements after `body`.
   *
   * `body` alone is a single paragraph, which was adequate while most routes
   * were three short sections. Long-form sections need paragraph breaks to be
   * readable at all, so sections that carry real depth put their opening
   * paragraph in `body` and the rest here. Both fields are used together; an
   * entry that sets only `body` renders exactly as it did before.
   */
  paragraphs?: string[];
  items?: string[];
  /**
   * Related routes rendered as links after the body.
   *
   * `items` is plain text only, so before this existed a section could not point
   * at a child route. That is how 19 routes ended up prerendered, in the
   * sitemap, and unreachable by any link. Every section that owns sub-pages
   * should use this field so the child routes stay reachable.
   */
  links?: [label: string, href: string][];
}
/* Claim-matrix status vocabulary. New values require a matrix row first. */
export type ProductStatus = "UNVERIFIED" | "PLANNED" | "PREVIEW";
export interface PageContent {
  path: string;
  title: string;
  eyebrow: string;
  description: string;
  sections: PageSection[];
  action?: string;
  form?: "quote" | "contact" | "access";
  status?: ProductStatus;
}
export const section = (
  heading: string,
  body: string,
  items?: string[],
  links?: [string, string][],
): PageSection => ({
  heading,
  body,
  ...(items ? { items } : {}),
  ...(links ? { links } : {}),
});
