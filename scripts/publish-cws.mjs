import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const DEFAULT_EXTENSION_ID = "ccoicbklcblhpfihmaejbgjbddkacehh";
export const CWS_SCOPE = "https://www.googleapis.com/auth/chromewebstore";

const VALID_PUBLISH_TYPES = new Set([
  "DEFAULT_PUBLISH",
  "STAGED_PUBLISH",
  "UPLOAD_ONLY",
  "CANCEL_SUBMISSION",
]);

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function normalizeTagVersion(refName = "") {
  return String(refName)
    .trim()
    .replace(/^refs\/tags\//, "")
    .replace(/^[vV]/, "")
    .trim();
}

export function validateTagMatchesManifest(refName, manifestVersion) {
  if (!refName) {
    return { checked: false };
  }
  const tagVersion = normalizeTagVersion(refName);
  if (tagVersion !== manifestVersion) {
    throw new Error(
      `Tag version "${tagVersion}" does not match manifest.json version "${manifestVersion}"`
    );
  }
  return { checked: true, version: manifestVersion };
}

export function parseServiceAccountJson(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) {
    throw new Error("CWS_SERVICE_ACCOUNT_JSON is empty");
  }

  let jsonText = trimmed;
  if (!trimmed.startsWith("{")) {
    jsonText = Buffer.from(trimmed, "base64").toString("utf8").trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(`Invalid CWS_SERVICE_ACCOUNT_JSON: ${err.message}`);
  }

  if (
    !parsed ||
    typeof parsed.client_email !== "string" ||
    !parsed.client_email.trim() ||
    typeof parsed.private_key !== "string" ||
    !parsed.private_key.trim()
  ) {
    throw new Error(
      "Service account JSON must contain non-empty client_email and private_key"
    );
  }

  return {
    client_email: parsed.client_email.trim(),
    private_key: parsed.private_key.replace(/\\n/g, "\n"),
    token_uri:
      typeof parsed.token_uri === "string" && parsed.token_uri.trim()
        ? parsed.token_uri.trim()
        : "https://oauth2.googleapis.com/token",
  };
}

export function resolveAuthConfig(env = process.env) {
  if (env.CWS_SERVICE_ACCOUNT_JSON?.trim()) {
    return {
      mode: "service_account",
      serviceAccount: parseServiceAccountJson(env.CWS_SERVICE_ACCOUNT_JSON),
    };
  }

  if (
    env.CWS_CLIENT_ID?.trim() &&
    env.CWS_CLIENT_SECRET?.trim() &&
    env.CWS_REFRESH_TOKEN?.trim()
  ) {
    return {
      mode: "oauth",
      clientId: env.CWS_CLIENT_ID.trim(),
      clientSecret: env.CWS_CLIENT_SECRET.trim(),
      refreshToken: env.CWS_REFRESH_TOKEN.trim(),
      tokenUri: "https://oauth2.googleapis.com/token",
    };
  }

  throw new Error(
    "Missing Chrome Web Store credentials. Set CWS_SERVICE_ACCOUNT_JSON (recommended), or set CWS_CLIENT_ID, CWS_CLIENT_SECRET, and CWS_REFRESH_TOKEN."
  );
}

export function createServiceAccountJwt(
  serviceAccount,
  { scope = CWS_SCOPE, nowSec = Math.floor(Date.now() / 1000) } = {}
) {
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: serviceAccount.client_email,
    scope,
    aud: serviceAccount.token_uri || "https://oauth2.googleapis.com/token",
    iat: nowSec,
    exp: nowSec + 3600,
  };

  const signingInput = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(payload)
  )}`;

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(serviceAccount.private_key);

  return `${signingInput}.${base64UrlEncode(signature)}`;
}

async function readResponseError(res) {
  const text = await res.text().catch(() => "");
  return `HTTP ${res.status}${text ? `: ${text}` : ""}`;
}

export async function getAccessToken(authConfig, fetchImpl = fetch) {
  let tokenUrl;
  let bodyParams;

  if (authConfig.mode === "service_account") {
    tokenUrl = authConfig.serviceAccount.token_uri;
    const jwt = createServiceAccountJwt(authConfig.serviceAccount);
    bodyParams = new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    });
  } else if (authConfig.mode === "oauth") {
    tokenUrl = authConfig.tokenUri || "https://oauth2.googleapis.com/token";
    bodyParams = new URLSearchParams({
      client_id: authConfig.clientId,
      client_secret: authConfig.clientSecret,
      refresh_token: authConfig.refreshToken,
      grant_type: "refresh_token",
    });
  } else {
    throw new Error(`Unsupported auth mode: ${authConfig?.mode}`);
  }

  const res = await fetchImpl(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: bodyParams.toString(),
  });

  if (!res.ok) {
    throw new Error(`Failed to obtain access token (${await readResponseError(res)})`);
  }

  const data = await res.json();
  if (!data?.access_token) {
    throw new Error("Token endpoint succeeded but access_token was missing");
  }
  return data.access_token;
}

export async function uploadPackage({
  publisherId,
  itemId,
  zipBuffer,
  accessToken,
  fetchImpl = fetch,
}) {
  const url = `https://chromewebstore.googleapis.com/upload/v2/publishers/${encodeURIComponent(
    publisherId
  )}/items/${encodeURIComponent(itemId)}:upload`;

  const res = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/zip",
    },
    body: zipBuffer,
  });

  if (!res.ok) {
    throw new Error(`Failed to upload package (${await readResponseError(res)})`);
  }

  return res.json();
}

export async function waitForUploadComplete({
  publisherId,
  itemId,
  accessToken,
  initialUploadState,
  fetchImpl = fetch,
  sleepImpl = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  maxAttempts = 40,
  intervalMs = 3000,
}) {
  if (initialUploadState === "SUCCEEDED") {
    return { lastAsyncUploadState: "SUCCEEDED" };
  }
  if (initialUploadState === "FAILED") {
    throw new Error("Chrome Web Store package upload failed immediately");
  }

  const statusUrl = `https://chromewebstore.googleapis.com/v2/publishers/${encodeURIComponent(
    publisherId
  )}/items/${encodeURIComponent(itemId)}:fetchStatus`;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    await sleepImpl(intervalMs);

    const res = await fetchImpl(statusUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch upload status (${await readResponseError(res)})`);
    }

    const data = await res.json();
    const state = data?.lastAsyncUploadState;

    if (state === "SUCCEEDED") {
      return data;
    }
    if (state === "FAILED" || state === "NOT_FOUND") {
      throw new Error(`Chrome Web Store async upload ended with state "${state}"`);
    }
    if (state === "IN_PROGRESS" || state === "UPLOAD_IN_PROGRESS" || !state) {
      continue;
    }
  }

  throw new Error(
    `Timed out waiting for Chrome Web Store upload processing after ${maxAttempts} attempts`
  );
}

export async function fetchItemStatus({
  publisherId,
  itemId,
  accessToken,
  fetchImpl = fetch,
}) {
  const url = `https://chromewebstore.googleapis.com/v2/publishers/${encodeURIComponent(
    publisherId
  )}/items/${encodeURIComponent(itemId)}:fetchStatus`;

  const res = await fetchImpl(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch item status (${await readResponseError(res)})`);
  }

  return res.json();
}

export async function cancelSubmission({
  publisherId,
  itemId,
  accessToken,
  fetchImpl = fetch,
}) {
  const url = `https://chromewebstore.googleapis.com/v2/publishers/${encodeURIComponent(
    publisherId
  )}/items/${encodeURIComponent(itemId)}:cancelSubmission`;

  const res = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw new Error(
      `Failed to cancel pending submission (${await readResponseError(res)})`
    );
  }

  const text = await res.text().catch(() => "");
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export async function cancelPendingSubmissionIfNeeded({
  publisherId,
  itemId,
  accessToken,
  fetchImpl = fetch,
}) {
  const status = await fetchItemStatus({
    publisherId,
    itemId,
    accessToken,
    fetchImpl,
  });

  const publishedState = status?.publishedItemRevisionStatus?.state || "NONE";
  const submittedState = status?.submittedItemRevisionStatus?.state || "NONE";

  if (submittedState !== "PENDING_REVIEW") {
    return {
      cancelled: false,
      publishedState,
      submittedState,
      status,
    };
  }

  const cancelResult = await cancelSubmission({
    publisherId,
    itemId,
    accessToken,
    fetchImpl,
  });

  return {
    cancelled: true,
    publishedState,
    submittedState,
    status,
    cancelResult,
  };
}

export async function publishItem({
  publisherId,
  itemId,
  accessToken,
  publishType = "DEFAULT_PUBLISH",
  fetchImpl = fetch,
}) {
  const url = `https://chromewebstore.googleapis.com/v2/publishers/${encodeURIComponent(
    publisherId
  )}/items/${encodeURIComponent(itemId)}:publish`;

  const res = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ publishType }),
  });

  if (!res.ok) {
    throw new Error(`Failed to publish item (${await readResponseError(res)})`);
  }

  return res.json();
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  const dryRun = argv.includes("--dry-run");
  const cancelOnlyFlag = argv.includes("--cancel-only");
  const rootDir = path.resolve(import.meta.dirname, "..");

  const manifestPath = path.join(rootDir, "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const manifestVersion = String(manifest.version || "").trim();
  if (!manifestVersion) {
    throw new Error("manifest.json is missing a valid version");
  }

  if (env.GITHUB_REF && env.GITHUB_REF.startsWith("refs/tags/")) {
    validateTagMatchesManifest(env.GITHUB_REF, manifestVersion);
  }

  const itemId = (env.CWS_EXTENSION_ID || DEFAULT_EXTENSION_ID).trim();
  const publisherId = (env.CWS_PUBLISHER_ID || "").trim();
  const publishType = cancelOnlyFlag
    ? "CANCEL_SUBMISSION"
    : (env.CWS_PUBLISH_TYPE || "DEFAULT_PUBLISH").trim();
  const isCancelOnly = publishType === "CANCEL_SUBMISSION";
  const autoCancelPending = /^(1|true|yes)$/i.test(
    String(env.CWS_CANCEL_PENDING || "").trim()
  );

  if (!VALID_PUBLISH_TYPES.has(publishType)) {
    throw new Error(
      `Invalid CWS_PUBLISH_TYPE "${publishType}". Expected DEFAULT_PUBLISH, STAGED_PUBLISH, UPLOAD_ONLY, or CANCEL_SUBMISSION.`
    );
  }

  const zipPath = path.resolve(rootDir, env.CWS_ZIP_PATH || "tabonce-extension.zip");
  let zipStats = null;
  if (!isCancelOnly) {
    if (!fs.existsSync(zipPath)) {
      throw new Error(`ZIP package not found at ${zipPath}`);
    }
    zipStats = fs.statSync(zipPath);
    if (zipStats.size <= 0) {
      throw new Error(`ZIP package at ${zipPath} is empty`);
    }
  }

  if (dryRun) {
    const hasServiceAccount = Boolean(env.CWS_SERVICE_ACCOUNT_JSON?.trim());
    const hasOAuth = Boolean(
      env.CWS_CLIENT_ID?.trim() &&
        env.CWS_CLIENT_SECRET?.trim() &&
        env.CWS_REFRESH_TOKEN?.trim()
    );
    console.log(
      [
        "[publish-cws] Dry run summary:",
        `  version: ${manifestVersion}`,
        `  zipPath: ${zipPath}${zipStats ? ` (${zipStats.size} bytes)` : " (skipped for cancel)"}`,
        `  itemId: ${itemId}`,
        `  publishType: ${publishType}`,
        `  hasPublisherId: ${Boolean(publisherId)}`,
        `  hasServiceAccountCreds: ${hasServiceAccount}`,
        `  hasOAuthCreds: ${hasOAuth}`,
      ].join("\n")
    );
    return { dryRun: true, version: manifestVersion, itemId, publishType };
  }

  if (!publisherId) {
    throw new Error(
      "Missing CWS_PUBLISHER_ID. Find your Publisher ID on the Account page of the Chrome Web Store Developer Dashboard."
    );
  }

  const authConfig = resolveAuthConfig(env);
  console.log(
    `[publish-cws] Authenticating via ${authConfig.mode} for item ${itemId} (v${manifestVersion})...`
  );
  const accessToken = await getAccessToken(authConfig);

  if (isCancelOnly || autoCancelPending) {
    console.log("[publish-cws] Checking current Chrome Web Store item status...");
    const cancelOutcome = await cancelPendingSubmissionIfNeeded({
      publisherId,
      itemId,
      accessToken,
    });
    console.log(
      `[publish-cws] Status before action: published=${cancelOutcome.publishedState}, submitted=${cancelOutcome.submittedState}`
    );
    if (cancelOutcome.cancelled) {
      console.log("[publish-cws] Pending review submission cancelled and reverted to draft.");
    } else {
      console.log("[publish-cws] No PENDING_REVIEW submission found; nothing to cancel.");
    }
    if (isCancelOnly) {
      return {
        cancelled: cancelOutcome.cancelled,
        publishedState: cancelOutcome.publishedState,
        submittedState: cancelOutcome.submittedState,
      };
    }
  }

  console.log(
    `[publish-cws] Uploading ${path.basename(zipPath)} (${zipStats.size} bytes)...`
  );
  const zipBuffer = fs.readFileSync(zipPath);
  const uploadResult = await uploadPackage({
    publisherId,
    itemId,
    zipBuffer,
    accessToken,
  });

  console.log(
    `[publish-cws] Upload state: ${uploadResult?.uploadState || "UNKNOWN"}`
  );
  await waitForUploadComplete({
    publisherId,
    itemId,
    accessToken,
    initialUploadState: uploadResult?.uploadState,
  });
  console.log("[publish-cws] Package processing succeeded.");

  if (publishType === "UPLOAD_ONLY") {
    console.log(
      "[publish-cws] CWS_PUBLISH_TYPE=UPLOAD_ONLY; skipping submission for review."
    );
    return { uploaded: true, published: false, version: manifestVersion };
  }

  console.log(`[publish-cws] Submitting item with publishType=${publishType}...`);
  const publishResult = await publishItem({
    publisherId,
    itemId,
    accessToken,
    publishType,
  });
  console.log(
    `[publish-cws] Submission complete. State: ${publishResult?.state || "SUBMITTED"}`
  );
  return {
    uploaded: true,
    published: true,
    version: manifestVersion,
    publishResult,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((err) => {
    console.error(`[publish-cws] Error: ${err.message}`);
    process.exit(1);
  });
}
