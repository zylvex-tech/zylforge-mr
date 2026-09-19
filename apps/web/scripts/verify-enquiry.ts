import test from "node:test";
import assert from "node:assert/strict";
import { deliverEnquiry } from "../src/site/enquiry.ts";
const fields = {
  name: "Internal test",
  email: "review@example.invalid",
  company: "",
  inquiry_type: "General enquiry",
  message: "A local test only; no network will be used.",
};
test("acceptance requires successful HTTP and exact PASS contract", async () => {
  for (const [status, body, expected] of [
    [200, { status: "PASS" }, "success"],
    [200, { status: "FAIL" }, "server-failure"],
    [500, { status: "PASS" }, "server-failure"],
    [200, { ok: true }, "server-failure"],
  ] as const) {
    const result = await deliverEnquiry(
      "/review-only",
      fields,
      async () => new Response(JSON.stringify(body), { status }),
    );
    assert.equal(result.state, expected);
  }
});
test("malformed server response is a server failure", async () => {
  assert.equal(
    (
      await deliverEnquiry(
        "/review-only",
        fields,
        async () => new Response("<html>Error</html>"),
      )
    ).state,
    "server-failure",
  );
});
test("network rejection preserves fields and is never acceptance", async () => {
  const before = { ...fields };
  assert.equal(
    (
      await deliverEnquiry("/review-only", fields, async () => {
        throw new TypeError("offline");
      })
    ).state,
    "network-failure",
  );
  assert.deepEqual(fields, before);
});
test("external endpoint is rejected without fetching", async () => {
  let calls = 0;
  await assert.rejects(() =>
    deliverEnquiry("https://example.invalid", fields, async () => {
      calls++;
      return new Response();
    }),
  );
  assert.equal(calls, 0);
});
