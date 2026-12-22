import type { ProductStatus } from "../content/types";
/* Internal status codes remain in the claim controls; visitors get plain language. */
const STATUS_TEXT: Record<ProductStatus, string> = {
  UNVERIFIED: "In development",
  PLANNED: "Coming later",
  PREVIEW: "Educational preview",
};
export function StatusBadge({ status }: { status: ProductStatus }) {
  return (
    <p className={`status-badge status-${status.toLowerCase()}`}>
      <span aria-hidden="true">●</span> {STATUS_TEXT[status]}
    </p>
  );
}
