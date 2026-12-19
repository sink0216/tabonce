import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { validateTagMatchesManifest } from "./publish-cws.mjs";

export const EDGE_API_BASE = "https://api.addons.microsoftedge.microsoft.com/v1";

const VALID_PUBLISH_MODES = new Set(["PUBLISH", "UPLOAD_ONLY"]);

export function resolveEdgeConfig(env = process.env) {
  const productId = String(env.EDGE_PRODUCT_ID || "").trim();
  const clientId = String(env.EDGE_CLIENT_ID || "").trim();
  const apiKey = String(env.EDGE_API_KEY || "").trim();

  if (!productId) {
    throw new Error(
      "Missing EDGE_PRODUCT_ID. Find your Product ID on the Extension Overview page in Microsoft Partner Center."
    );
  }
  if (!clientId || !apiKey) {
    throw new Error(
      "Missing Edge Add-ons Publish API v1.1 credentials. Set EDGE_CLIENT_ID and EDGE_API_KEY from Microsoft Partner Center."
    );
  }

  return { productId, clientId, apiKey };
}

export function buildEdgeAuthHeaders({ clientId, apiKey }, extra = {}) {
  return {
    Authorization: `ApiKey ${apiKey}`,
    "X-ClientID": clientId,
    ...extra,
  };
}

export function extractOperationId(locationHeader = "") {
  const raw = String(locationHeader || "").trim();
  if (!raw) return "";
  const withoutQuery = raw.split("?")[0].replace(/\/+$/, "");
  const segments = withoutQuery.split("/").filter(Boolean);
  return segments.length > 0 ? segments[segments.length - 1] : "";
}

async function readResponseError(res) {
  const text = await res.text().catch(() => "");
  return `HTTP ${res.status}${text ? `: ${text}` : ""}`;
}

export async function uploadEdgePackage({
  productId,
  clientId,
  apiKey,
  zipBuffer,
  fetchImpl = fetch,
}) {
  const url = `${EDGE_API_BASE}/products/${encodeURIComponent(
    productId
  )}/submissions/draft/package`;

  const res = await fetchImpl(url, {
    method: "POST",
    headers: buildEdgeAuthHeaders(
      { clientId, apiKey },
      { "Content-Type": "application/zip" }
    ),
    body: zipBuffer,
  });

  if (!res.ok) {
    throw new Error(`Failed to upload Edge package (${await readResponseError(res)})`);
  }

  const operationId = extractOperationId(res.headers.get("location") || "");
  if (!operationId) {
    throw new Error("Edge package upload succeeded but Location operationID header was missing");
  }

  return { status: res.status, operationId };
}

export async function waitForEdgeOperation({
  productId,
  clientId,
  apiKey,
  operationId,
  kind = "package",
  fetchImpl = fetch,
  sleepImpl = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  maxAttempts = 40,
  intervalMs = 3000,
}) {
  const opPath =
    kind === "publish"
      ? `submissions/operations/${encodeURIComponent(operationId)}`
      : `submissions/draft/package/operations/${encodeURIComponent(operationId)}`;
  const url = `${EDGE_API_BASE}/products/${encodeURIComponent(productId)}/${opPath}`;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const res = await fetchImpl(url, {
      method: "GET",
      headers: buildEdgeAuthHeaders({ clientId, apiKey }),
    });

    if (!res.ok) {
      throw new Error(
        `Failed to fetch Edge ${kind} operation status (${await readResponseError(res)})`
      );
    }

    const data = await res.json();
    const status = String(data?.status || "");

    if (status === "Succeeded") {
      return data;
    }
    if (status === "Failed") {
      const detail =
        data?.message ||
        (Array.isArray(data?.errors) && data.errors.length > 0
          ? JSON.stringify(data.errors)
          : data?.errorCode || "Unknown error");
      throw new Error(`Edge ${kind} operation failed: ${detail}`);
    }

    if (attempt < maxAttempts) {
      await sleepImpl(intervalMs);
    }
  }

  throw new Error(
    `Timed out waiting for Edge ${kind} operation "${operationId}" after ${maxAttempts} attempts`
  );
}

export async function publishEdgeDraft({
  productId,
  clientId,
  apiKey,
  notes = "",
  fetchImpl = fetch,
}) {
  const url = `${EDGE_API_BASE}/products/${encodeURIComponent(productId)}/submissions`;

  const res = await fetchImpl(url, {
    method: "POST",
    headers: buildEdgeAuthHeaders(
      { clientId, apiKey },
      { "Content-Type": "application/json" }
    ),
    body: JSON.stringify(notes ? { notes } : {}),
  });

  if (!res.ok) {
    throw new Error(`Failed to publish Edge draft (${await readResponseError(res)})`);
  }

  const operationId = extractOperationId(res.headers.get("location") || "");
  return { status: res.status, operationId };
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  const dryRun = argv.includes("--dry-run");
  const uploadOnlyFlag = argv.includes("--upload-only");
  const rootDir = path.resolve(import.meta.dirname, "..");

  const manifestPath = path.join(rootDir, "manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const version = String(manifest.version || "").trim();
  if (!version) {
    throw new Error("manifest.json is missing a valid version");
  }

  if (env.GITHUB_REF && env.GITHUB_REF.startsWith("refs/tags/")) {
    validateTagMatchesManifest(env.GITHUB_REF, version);
  }

  const defaultZipRel = path.join("dist", `tabonce-edge-v${version}.zip`);
  const zipPath = path.resolve(rootDir, env.EDGE_ZIP_PATH || defaultZipRel);
  if (!fs.existsSync(zipPath)) {
    throw new Error(
      `Edge ZIP package not found at ${zipPath}. Run "npm run build:edge" first.`
    );
  }
  const zipStats = fs.statSync(zipPath);
  if (zipStats.size <= 0) {
    throw new Error(`Edge ZIP package at ${zipPath} is empty`);
  }

  const publishMode = uploadOnlyFlag
    ? "UPLOAD_ONLY"
    : String(env.EDGE_PUBLISH_MODE || "PUBLISH").trim().toUpperCase();
  if (!VALID_PUBLISH_MODES.has(publishMode)) {
    throw new Error(
      `Invalid EDGE_PUBLISH_MODE "${publishMode}". Expected PUBLISH or UPLOAD_ONLY.`
    );
  }

  const notes = String(
    env.EDGE_SUBMISSION_NOTES ||
      `TabOnce v${version}: 100% local tab deduplication & management extension.`
  ).trim();

  if (dryRun) {
    console.log(
      [
        "[publish-edge] Dry run summary:",
        `  version: ${version}`,
        `  zipPath: ${zipPath} (${zipStats.size} bytes)`,
        `  publishMode: ${publishMode}`,
        `  hasProductId: ${Boolean(env.EDGE_PRODUCT_ID?.trim())}`,
        `  hasClientId: ${Boolean(env.EDGE_CLIENT_ID?.trim())}`,
        `  hasApiKey: ${Boolean(env.EDGE_API_KEY?.trim())}`,
      ].join("\n")
    );
    return { dryRun: true, version, zipPath, publishMode };
  }

  const config = resolveEdgeConfig(env);
  console.log(
    `[publish-edge] Uploading ${path.basename(zipPath)} (${zipStats.size} bytes) for product ${config.productId}...`
  );

  const zipBuffer = fs.readFileSync(zipPath);
  const uploadRes = await uploadEdgePackage({
    ...config,
    zipBuffer,
  });
  console.log(`[publish-edge] Upload accepted (operationId=${uploadRes.operationId}). Waiting...`);

  await waitForEdgeOperation({
    ...config,
    operationId: uploadRes.operationId,
    kind: "package",
  });
  console.log("[publish-edge] Package validation succeeded.");

  if (publishMode === "UPLOAD_ONLY") {
    console.log("[publish-edge] EDGE_PUBLISH_MODE=UPLOAD_ONLY; draft updated without submitting.");
    return { uploaded: true, published: false, version };
  }

  console.log("[publish-edge] Submitting draft for certification...");
  const pubRes = await publishEdgeDraft({
    ...config,
    notes,
  });

  if (pubRes.operationId) {
    await waitForEdgeOperation({
      ...config,
      operationId: pubRes.operationId,
      kind: "publish",
    });
  }
  console.log("[publish-edge] Submission complete.");
  return { uploaded: true, published: true, version, operationId: pubRes.operationId };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((err) => {
    console.error(`[publish-edge] Error: ${err.message}`);
    process.exit(1);
  });
}
