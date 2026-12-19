import test from "node:test";
import assert from "node:assert/strict";
import {
  EDGE_API_BASE,
  buildEdgeAuthHeaders,
  extractOperationId,
  publishEdgeDraft,
  resolveEdgeConfig,
  uploadEdgePackage,
  waitForEdgeOperation,
} from "../scripts/publish-edge.mjs";

test("resolveEdgeConfig validates required Edge Add-ons v1.1 credentials", () => {
  assert.throws(() => resolveEdgeConfig({}), /EDGE_PRODUCT_ID/);
  assert.throws(
    () => resolveEdgeConfig({ EDGE_PRODUCT_ID: "prod-1" }),
    /EDGE_CLIENT_ID/
  );
  assert.deepEqual(
    resolveEdgeConfig({
      EDGE_PRODUCT_ID: "prod-1",
      EDGE_CLIENT_ID: "client-1",
      EDGE_API_KEY: "secret-key",
    }),
    {
      productId: "prod-1",
      clientId: "client-1",
      apiKey: "secret-key",
    }
  );
});

test("buildEdgeAuthHeaders and extractOperationId handle Edge API v1.1 conventions", () => {
  assert.deepEqual(
    buildEdgeAuthHeaders(
      { clientId: "cid-1", apiKey: "key-9" },
      { "Content-Type": "application/zip" }
    ),
    {
      Authorization: "ApiKey key-9",
      "X-ClientID": "cid-1",
      "Content-Type": "application/zip",
    }
  );

  assert.equal(extractOperationId("op-12345"), "op-12345");
  assert.equal(
    extractOperationId(
      `${EDGE_API_BASE}/products/prod-1/submissions/draft/package/operations/op-67890?api-version=1`
    ),
    "op-67890"
  );
  assert.equal(extractOperationId(""), "");
});

test("uploadEdgePackage, waitForEdgeOperation, and publishEdgeDraft work against Edge API v1.1", async () => {
  const calls = [];
  let pollCount = 0;

  const mockFetch = async (url, opts) => {
    calls.push({ url, method: opts.method, headers: opts.headers, body: opts.body });
    if (url.endsWith("/submissions/draft/package")) {
      return new Response(null, {
        status: 202,
        headers: { Location: "op-upload-1" },
      });
    }
    if (url.includes("/submissions/draft/package/operations/op-upload-1")) {
      pollCount += 1;
      const status = pollCount >= 2 ? "Succeeded" : "InProgress";
      return new Response(JSON.stringify({ status }), { status: 200 });
    }
    if (url.endsWith("/submissions")) {
      return new Response(null, {
        status: 202,
        headers: {
          Location: `${EDGE_API_BASE}/products/prod-1/submissions/operations/op-pub-2`,
        },
      });
    }
    if (url.includes("/submissions/operations/op-pub-2")) {
      return new Response(JSON.stringify({ status: "Succeeded" }), { status: 200 });
    }
    return new Response("Not Found", { status: 404 });
  };

  const creds = { productId: "prod-1", clientId: "cid-1", apiKey: "key-1" };

  const up = await uploadEdgePackage({
    ...creds,
    zipBuffer: Buffer.from("PK\x03\x04"),
    fetchImpl: mockFetch,
  });
  assert.equal(up.operationId, "op-upload-1");

  const pkgStatus = await waitForEdgeOperation({
    ...creds,
    operationId: up.operationId,
    kind: "package",
    fetchImpl: mockFetch,
    sleepImpl: async () => {},
    maxAttempts: 5,
    intervalMs: 1,
  });
  assert.equal(pkgStatus.status, "Succeeded");
  assert.equal(pollCount, 2);

  const pub = await publishEdgeDraft({
    ...creds,
    notes: "Release v1.1.0",
    fetchImpl: mockFetch,
  });
  assert.equal(pub.operationId, "op-pub-2");
  assert.equal(calls[3].body, JSON.stringify({ notes: "Release v1.1.0" }));

  const pubStatus = await waitForEdgeOperation({
    ...creds,
    operationId: pub.operationId,
    kind: "publish",
    fetchImpl: mockFetch,
    sleepImpl: async () => {},
    maxAttempts: 3,
    intervalMs: 1,
  });
  assert.equal(pubStatus.status, "Succeeded");

  await assert.rejects(
    () =>
      waitForEdgeOperation({
        ...creds,
        operationId: "op-bad",
        kind: "package",
        fetchImpl: async () =>
          new Response(
            JSON.stringify({ status: "Failed", message: "Invalid manifest" }),
            { status: 200 }
          ),
        sleepImpl: async () => {},
      }),
    /Invalid manifest/
  );
});
