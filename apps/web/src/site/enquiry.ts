export interface EnquiryFields {
  name: string;
  email: string;
  company: string;
  inquiry_type: string;
  message: string;
}
export type DeliveryState =
  | "idle"
  | "validation-error"
  | "submitting"
  | "success"
  | "server-failure"
  | "network-failure";
export type DeliveryResult = {
  state: "success" | "server-failure" | "network-failure";
  message: string;
};
// No endpoint is configured in this release candidate. This adapter is prepared
// for a separately reviewed same-origin contract. Tests use fake responses only.
export async function deliverEnquiry(
  endpoint: string,
  fields: EnquiryFields,
  send: typeof fetch = fetch,
): Promise<DeliveryResult> {
  if (!/^\/(?!\/)[a-zA-Z0-9/_-]+(?:\.php)?$/.test(endpoint))
    throw new Error("A reviewed same-origin endpoint is required.");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await send(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
      signal: controller.signal,
      credentials: "same-origin",
    });
    if (!response.ok)
      return {
        state: "server-failure",
        message:
          "The server did not accept the request. Your details are preserved.",
      };
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return {
        state: "server-failure",
        message:
          "The server response could not be verified. Your details are preserved.",
      };
    }
    if (
      typeof body !== "object" ||
      body === null ||
      !("status" in body) ||
      body.status !== "PASS"
    )
      return {
        state: "server-failure",
        message: "Acceptance was not confirmed. Your details are preserved.",
      };
    return {
      state: "success",
      message:
        "The server accepted the request. Delivery and a response time are not yet confirmed.",
    };
  } catch {
    return {
      state: "network-failure",
      message:
        "The connection failed or timed out. Acceptance is unknown; your details are preserved. Check before retrying.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
