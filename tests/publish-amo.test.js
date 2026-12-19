import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  AMO_API_BASE,
  createAmoJwt,
  createAmoVersion,
  resolveAmoConfig,
  uploadAmoPackage,
  waitForAmoValidation,
} from "../scripts/publish-amo.mjs";

test("resolveAmoConfig validates AMO credentials, addon ID, and channel", () => {
  assert.throws(() => resolveAmoConfig({}), /AMO_JWT_ISSUER/);
  assert.throws(
    () =>
      resolveAmoConfig({
        AMO_JWT_ISSUER: "user:123:45",
        AMO_JWT_SECRET: "secret",
        AMO_CHANNEL: "beta",
      }),
    /Invalid AMO_CHANNEL/
  );

  assert.deepEqual(
    resolveAmoConfig({
      AMO_JWT_ISSUER: "user:123:45",
      AMO_JWT_SECRET: "secret",
    }),
    {
      issuer: "user:123:45",
      secret: "secret",
      addonId: "tabonce@ashwaka.dev",
      channel: "listed",
    }
  );
});

test("createAmoJwt generates a valid HS256 JWT verifiable with HMAC-SHA256", () => {
  const secret = "super-secret-amo-key";
  const nowSec = 1_765_000_000;
  const token = createAmoJwt(
    { issuer: "user:12345:67", secret },
    { nowSec, ttlSec: 120, jti: "nonce-1" }
  );

  const parts = token.split(".");
  assert.equal(parts.length, 3);

  const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
  const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  assert.deepEqual(header, { alg: "HS256", typ: "JWT" });
  assert.deepEqual(payload, {
    iss: "user:12345:67",
    jti: "nonce-1",
    iat: nowSec,
    exp: nowSec + 120,
  });

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(`${parts[0]}.${parts[1]}`)
    .digest("base64url");
  assert.equal(parts[2], expectedSig);
});

test("uploadAmoPackage, waitForAmoValidation, and createAmoVersion work against AMO API v5", async () => {
  const calls = [];
  let pollCount = 0;

  const mockFetch = async (url, opts) => {
    calls.push({ url, method: opts.method, headers: opts.headers, body: opts.body });
    if (url === `${AMO_API_BASE}/addons/upload/`) {
      return new Response(
        JSON.stringify({
          uuid: "uuid-abc-123",
          processed: false,
          valid: false,
        }),
        { status: 201 }
      );
    }
    if (url === `${AMO_API_BASE}/addons/upload/uuid-abc-123/`) {
      pollCount += 1;
      const done = pollCount >= 2;
      return new Response(
        JSON.stringify({
          uuid: "uuid-abc-123",
          processed: done,
          valid: done,
        }),
        { status: 200 }
      );
    }
    if (
      url ===
      `${AMO_API_BASE}/addons/addon/${encodeURIComponent("tabonce@ashwaka.dev")}/versions/`
    ) {
      return new Response(JSON.stringify({ id: 998877, version: "1.1.0" }), {
        status: 201,
      });
    }
    return new Response("Not Found", { status: 404 });
  };

  const creds = {
    issuer: "user:99:1",
    secret: "amo-secret",
    addonId: "tabonce@ashwaka.dev",
    channel: "listed",
  };

  const uploadData = await uploadAmoPackage({
    ...creds,
    zipBuffer: Buffer.from("PK\x03\x04"),
    fileName: "tabonce-firefox-v1.1.0.zip",
    fetchImpl: mockFetch,
  });
  assert.equal(uploadData.uuid, "uuid-abc-123");
  assert.match(calls[0].headers.Authorization, /^JWT /);
  assert.ok(calls[0].body instanceof FormData);

  const validated = await waitForAmoValidation({
    ...creds,
    uuid: uploadData.uuid,
    initialData: uploadData,
    fetchImpl: mockFetch,
    sleepImpl: async () => {},
    maxAttempts: 5,
    intervalMs: 1,
  });
  assert.equal(validated.valid, true);
  assert.equal(pollCount, 2);

  const created = await createAmoVersion({
    ...creds,
    uploadUuid: uploadData.uuid,
    fetchImpl: mockFetch,
  });
  assert.equal(created.id, 998877);
  assert.equal(calls[3].body, JSON.stringify({ upload: "uuid-abc-123" }));

  await assert.rejects(
    () =>
      waitForAmoValidation({
        ...creds,
        uuid: "uuid-bad",
        initialData: {
          uuid: "uuid-bad",
          processed: true,
          valid: false,
          validation: {
            messages: [{ type: "error", message: "Missing data_collection_permissions" }],
          },
        },
        fetchImpl: mockFetch,
      }),
    /Missing data_collection_permissions/
  );
});
