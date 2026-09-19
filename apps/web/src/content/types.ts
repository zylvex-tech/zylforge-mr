export interface PageSection {
  heading: string;
  body: string;
  items?: string[];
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
): PageSection => ({ heading, body, items });
