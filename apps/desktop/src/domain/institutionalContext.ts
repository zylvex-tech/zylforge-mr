export const INSTITUTIONAL_CONTEXTS = [
  "personal",
  "engineering",
  "education",
  "research",
  "enterprise",
  "government",
  "defence_aerospace",
] as const;

export type InstitutionalContext = (typeof INSTITUTIONAL_CONTEXTS)[number];

export const ORGANISATION_TYPES = [
  "personal",
  "company",
  "university",
  "polytechnic",
  "research",
  "government",
  "defence_aerospace",
] as const;

export type OrganisationType = (typeof ORGANISATION_TYPES)[number];
export type DiscoveryOrganisationType = OrganisationType | "explore";
export type DiscoveryRole = "guest" | "student" | "lecturer" | "engineer" | "administrator";
export type WorkspaceRequirement = DiscoveryOrganisationType;

export function contextForOrganisationType(
  organisationType: OrganisationType,
): InstitutionalContext {
  switch (organisationType) {
    case "personal":
      return "personal";
    case "company":
      return "engineering";
    case "university":
    case "polytechnic":
      return "education";
    case "research":
      return "research";
    case "government":
      return "government";
    case "defence_aerospace":
      return "defence_aerospace";
  }
}

export function isInstitutionalContext(value: InstitutionalContext): boolean {
  return value !== "personal";
}

export function roleForDiscoveryRole(role: DiscoveryRole):
  | "student"
  | "instructor"
  | "engineer"
  | "administrator"
  | null {
  switch (role) {
    case "guest":
      return null;
    case "lecturer":
      return "instructor";
    default:
      return role;
  }
}
