import type { ProductStatus } from "../content/types";
/* Labels restate public claim-matrix vocabulary; they must not soften it. */
const STATUS_TEXT: Record<ProductStatus, string> = {
  UNVERIFIED: "In development · UNVERIFIED",
  PLANNED: "Planned · PLANNED",
  PREVIEW: "Preview · PREVIEW",
};
export function StatusBadge({ status }: { status: ProductStatus }) {
  return (
    <p className={`status-badge status-${status.toLowerCase()}`}>
      <span aria-hidden="true">●</span> {STATUS_TEXT[status]}
    </p>
  );
}
