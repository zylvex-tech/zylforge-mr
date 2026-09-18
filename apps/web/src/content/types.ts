export interface PageSection {
  heading: string;
  body: string;
  items?: string[];
}
export interface PageContent {
  path: string;
  title: string;
  eyebrow: string;
  description: string;
  sections: PageSection[];
  action?: string;
  form?: "quote" | "contact" | "access";
}
export const section = (
  heading: string,
  body: string,
  items?: string[],
): PageSection => ({ heading, body, items });
