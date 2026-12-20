import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  CWS_SCOPE,
  cancelPendingSubmissionIfNeeded,
  cancelSubmission,
  createServiceAccountJwt,
  fetchItemStatus,
  getAccessToken,
  normalizeTagVersion,
  parseServiceAccountJson,
  publishItem,
  resolveAuthConfig,
  uploadPackage,
  validateTagMatchesManifest,
  waitForUploadComplete,
} from "../scripts/publish-cws.mjs";

test("normalizeTagVersion and validateTagMatchesManifest verify tag against manifest version", () => {
  assert.equal(normalizeTagVersion("refs/tags/v1.1.0"), "1.1.0");
  assert.equal(normalizeTagVersion("V1.2.3"), "1.2.3");
  assert.deepEqual(validateTagMatchesManifest("", "1.1.0"), { checked: false });
  assert.deepEqual(validateTagMatchesManifest("refs/tags/v1.1.0", "1.1.0"), {
    checked: true,
    version: "1.1.0",
  });
  assert.throws(
    () => validateTagMatchesManifest("refs/tags/v1.1.1", "1.1.0"),
    /does not match/
  );
});

test("parseServiceAccountJson supports raw JSON, base64 JSON, escaped newlines, and rejects invalid input", () => {
  const rawObj = {
    client_email: "cws-bot@demo-project.iam.gserviceaccount.com",
    private_key: "-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n",
  };
  const parsedRaw = parseServiceAccountJson(JSON.stringify(rawObj));
  assert.equal(parsedRaw.client_email, rawObj.client_email);
  assert.equal(
    parsedRaw.private_key,
    "-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n"
  );
  assert.equal(parsedRaw.token_uri, "https://oauth2.googleapis.com/token");

  const b64 = Buffer.from(JSON.stringify(rawObj), "utf8").toString("base64");
  const parsedB64 = parseServiceAccountJson(b64);
  assert.equal(parsedB64.client_email, rawObj.client_email);

  assert.throws(() => parseServiceAccountJson(""), /empty/);
  assert.throws(() => parseServiceAccountJson("{not-json"), /Invalid/);
  assert.throws(
    () => parseServiceAccountJson(JSON.stringify({ client_email: "a@b.com" })),
    /private_key/
  );
});

test("resolveAuthConfig prioritizes service account, falls back to OAuth, and throws when missing", () => {
  const sa = resolveAuthConfig({
    CWS_SERVICE_ACCOUNT_JSON: JSON.stringify({
      client_email: "bot@proj.iam.gserviceaccount.com",
      private_key: "key",
    }),
    CWS_CLIENT_ID: "cid",
    CWS_CLIENT_SECRET: "sec",
    CWS_REFRESH_TOKEN: "ref",
  });
  assert.equal(sa.mode, "service_account");

  const oauth = resolveAuthConfig({
    CWS_CLIENT_ID: "cid",
    CWS_CLIENT_SECRET: "sec",
    CWS_REFRESH_TOKEN: "ref",
  });
  assert.equal(oauth.mode, "oauth");
  assert.equal(oauth.clientId, "cid");

  assert.throws(() => resolveAuthConfig({}), /Missing Chrome Web Store credentials/);
});

test("createServiceAccountJwt generates a valid RS256 JWT verifiable with public key", () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  const nowSec = 1_765_000_000;
  const jwt = createServiceAccountJwt(
    {
      client_email: "publisher@test.iam.gserviceaccount.com",
      private_key: privateKey,
      token_uri: "https://oauth2.googleapis.com/token",
    },
    { nowSec }
  );

  const parts = jwt.split(".");
  assert.equal(parts.length, 3);

  const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
  const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  assert.equal(header.alg, "RS256");
  assert.equal(payload.iss, "publisher@test.iam.gserviceaccount.com");
  assert.equal(payload.scope, CWS_SCOPE);
  assert.equal(payload.iat, nowSec);
  assert.equal(payload.exp, nowSec + 3600);

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${parts[0]}.${parts[1]}`);
  verifier.end();
  assert.equal(verifier.verify(publicKey, Buffer.from(parts[2], "base64url")), true);
});

test("getAccessToken, uploadPackage, waitForUploadComplete, and publishItem work against CWS API v2", async () => {
  const { privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  const calls = [];
  let statusChecks = 0;

  const mockFetch = async (url, opts) => {
    calls.push({ url, method: opts.method, headers: opts.headers, body: opts.body });
    if (url === "https://oauth2.googleapis.com/token") {
      return new Response(JSON.stringify({ access_token: "tok_123" }), { status: 200 });
    }
    if (url.endsWith(":upload")) {
      return new Response(JSON.stringify({ uploadState: "IN_PROGRESS" }), { status: 200 });
    }
    if (url.endsWith(":fetchStatus")) {
      statusChecks += 1;
      const state = statusChecks >= 2 ? "SUCCEEDED" : "IN_PROGRESS";
      return new Response(JSON.stringify({ lastAsyncUploadState: state }), { status: 200 });
    }
    if (url.endsWith(":publish")) {
      return new Response(JSON.stringify({ state: "PENDING_REVIEW" }), { status: 200 });
    }
    return new Response("Not Found", { status: 404 });
  };

  const token = await getAccessToken(
    {
      mode: "service_account",
      serviceAccount: {
        client_email: "bot@proj.iam.gserviceaccount.com",
        private_key: privateKey,
        token_uri: "https://oauth2.googleapis.com/token",
      },
    },
    mockFetch
  );
  assert.equal(token, "tok_123");

  const up = await uploadPackage({
    publisherId: "pub_1",
    itemId: "item_1",
    zipBuffer: Buffer.from("PK\x03\x04"),
    accessToken: token,
    fetchImpl: mockFetch,
  });
  assert.equal(up.uploadState, "IN_PROGRESS");

  const status = await waitForUploadComplete({
    publisherId: "pub_1",
    itemId: "item_1",
    accessToken: token,
    initialUploadState: up.uploadState,
    fetchImpl: mockFetch,
    sleepImpl: async () => {},
    maxAttempts: 5,
    intervalMs: 1,
  });
  assert.equal(status.lastAsyncUploadState, "SUCCEEDED");
  assert.equal(statusChecks, 2);

  const pub = await publishItem({
    publisherId: "pub_1",
    itemId: "item_1",
    accessToken: token,
    publishType: "DEFAULT_PUBLISH",
    fetchImpl: mockFetch,
  });
  assert.equal(pub.state, "PENDING_REVIEW");

  assert.equal(
    calls[1].url,
    "https://chromewebstore.googleapis.com/upload/v2/publishers/pub_1/items/item_1:upload"
  );
  assert.equal(
    calls[4].url,
    "https://chromewebstore.googleapis.com/v2/publishers/pub_1/items/item_1:publish"
  );

  await assert.rejects(
    () =>
      waitForUploadComplete({
        publisherId: "pub_1",
        itemId: "item_1",
        accessToken: token,
        initialUploadState: "IN_PROGRESS",
        fetchImpl: async () =>
          new Response(JSON.stringify({ lastAsyncUploadState: "FAILED" }), { status: 200 }),
        sleepImpl: async () => {},
        maxAttempts: 2,
        intervalMs: 1,
      }),
    /FAILED/
  );
});

test("fetchItemStatus, cancelSubmission, and cancelPendingSubmissionIfNeeded handle pending review cleanly", async () => {
  const calls = [];
  let submittedState = "PENDING_REVIEW";

  const mockFetch = async (url, opts) => {
    calls.push({ url, method: opts.method });
    if (url.endsWith(":fetchStatus")) {
      return new Response(
        JSON.stringify({
          publishedItemRevisionStatus: { state: "PUBLISHED" },
          submittedItemRevisionStatus: submittedState
            ? { state: submittedState }
            : undefined,
        }),
        { status: 200 }
      );
    }
    if (url.endsWith(":cancelSubmission")) {
      return new Response("", { status: 200 });
    }
    return new Response("Not Found", { status: 404 });
  };

  const st = await fetchItemStatus({
    publisherId: "pub_1",
    itemId: "item_1",
    accessToken: "tok_1",
    fetchImpl: mockFetch,
  });
  assert.equal(st.submittedItemRevisionStatus.state, "PENDING_REVIEW");

  const direct = await cancelSubmission({
    publisherId: "pub_1",
    itemId: "item_1",
    accessToken: "tok_1",
    fetchImpl: mockFetch,
  });
  assert.deepEqual(direct, {});

  const cancelled = await cancelPendingSubmissionIfNeeded({
    publisherId: "pub_1",
    itemId: "item_1",
    accessToken: "tok_1",
    fetchImpl: mockFetch,
  });
  assert.equal(cancelled.cancelled, true);
  assert.equal(cancelled.submittedState, "PENDING_REVIEW");

  submittedState = "";
  const skipped = await cancelPendingSubmissionIfNeeded({
    publisherId: "pub_1",
    itemId: "item_1",
    accessToken: "tok_1",
    fetchImpl: mockFetch,
  });
  assert.equal(skipped.cancelled, false);
  assert.equal(skipped.submittedState, "NONE");

  assert.equal(
    calls[1].url,
    "https://chromewebstore.googleapis.com/v2/publishers/pub_1/items/item_1:cancelSubmission"
  );
  assert.equal(calls[1].method, "POST");
});
