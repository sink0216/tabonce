import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DEFAULT_FIREFOX_GECKO_ID } from "./build-targets.mjs";
import { validateTagMatchesManifest } from "./publish-cws.mjs";

export const AMO_API_BASE = "https://addons.mozilla.org/api/v5";

const VALID_CHANNELS = new Set(["listed", "unlisted"]);

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function resolveAmoConfig(env = process.env, fallbackAddonId = DEFAULT_FIREFOX_GECKO_ID) {
  const issuer = String(env.AMO_JWT_ISSUER || "").trim();
  const secret = String(env.AMO_JWT_SECRET || "").trim();
  const addonId = String(env.AMO_ADDON_ID || fallbackAddonId || "").trim();
  const channel = String(env.AMO_CHANNEL || "listed").trim().toLowerCase();

  if (!issuer || !secret) {
    throw new Error(
      "Missing Mozilla AMO credentials. Set AMO_JWT_ISSUER and AMO_JWT_SECRET from https://addons.mozilla.org/developers/addon/api/key/."
    );
  }
  if (!addonId) {
    throw new Error("Missing AMO_ADDON_ID (gecko extension ID or AMO slug).");
  }
  if (!VALID_CHANNELS.has(channel)) {
    throw new Error(`Invalid AMO_CHANNEL "${channel}". Expected "listed" or "unlisted".`);
  }

  return { issuer, secret, addonId, channel };
}

export function createAmoJwt(
  { issuer, secret },
  { nowSec = Math.floor(Date.now() / 1000), ttlSec = 120, jti } = {}
) {
  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    iss: issuer,
    jti: jti || crypto.randomBytes(16).toString("hex"),
    iat: nowSec,
    exp: nowSec + Math.min(300, Math.max(30, Number(ttlSec) || 120)),
  };

  const signingInput = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(payload)
  )}`;

  const signature = crypto
    .createHmac("sha256", secret)
    .update(signingInput)
    .digest();

  return `${signingInput}.${base64UrlEncode(signature)}`;
}

async function readResponseError(res) {
  const text = await res.text().catch(() => "");
  return `HTTP ${res.status}${text ? `: ${text}` : ""}`;
}

export async function uploadAmoPackage({
  issuer,
  secret,
  channel = "listed",
  zipBuffer,
  fileName = "tabonce-firefox.zip",
  fetchImpl = fetch,
}) {
  const jwt = createAmoJwt({ issuer, secret });
  const form = new FormData();
  form.append("channel", channel);
  form.append(
    "upload",
    new Blob([zipBuffer], { type: "application/zip" }),
    fileName
  );

  const res = await fetchImpl(`${AMO_API_BASE}/addons/upload/`, {
    method: "POST",
    headers: {
      Authorization: `JWT ${jwt}`,
    },
    body: form,
  });

  if (!res.ok) {
    throw new Error(`Failed to upload AMO package (${await readResponseError(res)})`);
  }

  const data = await res.json();
  if (!data?.uuid) {
    throw new Error("AMO upload succeeded but response uuid was missing");
  }
  return data;
}

export async function waitForAmoValidation({
  issuer,
  secret,
  uuid,
  initialData = null,
  fetchImpl = fetch,
  sleepImpl = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  maxAttempts = 40,
  intervalMs = 3000,
}) {
  const checkData = (data) => {
    if (!data?.processed) return null;
    if (data.valid) return data;
    const messages = Array.isArray(data?.validation?.messages)
      ? data.validation.messages
          .filter((m) => m?.type === "error")
          .map((m) => m.message)
          .slice(0, 5)
      : [];
    const detail =
      messages.length > 0 ? messages.join("; ") : JSON.stringify(data.validation || {});
    throw new Error(`AMO package validation failed: ${detail}`);
  };

  const immediate = checkData(initialData);
  if (immediate) return immediate;

  const url = `${AMO_API_BASE}/addons/upload/${encodeURIComponent(uuid)}/`;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    await sleepImpl(intervalMs);
    const jwt = createAmoJwt({ issuer, secret });
    const res = await fetchImpl(url, {
      method: "GET",
      headers: {
        Authorization: `JWT ${jwt}`,
      },
    });

    if (!res.ok) {
      throw new Error(`Failed to poll AMO upload status (${await readResponseError(res)})`);
    }

    const data = await res.json();
    const resolved = checkData(data);
    if (resolved) return resolved;
  }

  throw new Error(
    `Timed out waiting for AMO validation of upload "${uuid}" after ${maxAttempts} attempts`
  );
}

export async function createAmoVersion({
  issuer,
  secret,
  addonId,
  uploadUuid,
  releaseNotes = null,
  fetchImpl = fetch,
}) {
  const jwt = createAmoJwt({ issuer, secret });
  const url = `${AMO_API_BASE}/addons/addon/${encodeURIComponent(addonId)}/versions/`;

  const body = { upload: uploadUuid };
  if (releaseNotes && typeof releaseNotes === "object") {
    body.release_notes = releaseNotes;
  }

  const res = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `JWT ${jwt}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`Failed to create AMO version (${await readResponseError(res)})`);
  }

  return res.json();
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  const dryRun = argv.includes("--dry-run");
  const uploadOnly = argv.includes("--upload-only") || env.AMO_UPLOAD_ONLY === "true";
  const rootDir = path.resolve(import.meta.dirname, "..");

  const baseManifest = JSON.parse(
    fs.readFileSync(path.join(rootDir, "manifest.json"), "utf8")
  );
  const version = String(baseManifest.version || "").trim();
  if (!version) {
    throw new Error("manifest.json is missing a valid version");
  }

  if (env.GITHUB_REF && env.GITHUB_REF.startsWith("refs/tags/")) {
    validateTagMatchesManifest(env.GITHUB_REF, version);
  }

  const firefoxManifestPath = path.join(rootDir, "dist", "firefox", "manifest.json");
  let fallbackAddonId = env.FIREFOX_GECKO_ID || DEFAULT_FIREFOX_GECKO_ID;
  if (fs.existsSync(firefoxManifestPath)) {
    const ffManifest = JSON.parse(fs.readFileSync(firefoxManifestPath, "utf8"));
    fallbackAddonId =
      ffManifest?.browser_specific_settings?.gecko?.id || fallbackAddonId;
  }

  const defaultZipRel = path.join("dist", `tabonce-firefox-v${version}.zip`);
  const zipPath = path.resolve(rootDir, env.AMO_ZIP_PATH || defaultZipRel);
  if (!fs.existsSync(zipPath)) {
    throw new Error(
      `Firefox ZIP package not found at ${zipPath}. Run "npm run build:firefox" first.`
    );
  }
  const zipStats = fs.statSync(zipPath);
  if (zipStats.size <= 0) {
    throw new Error(`Firefox ZIP package at ${zipPath} is empty`);
  }

  const channel = String(env.AMO_CHANNEL || "listed").trim().toLowerCase();
  const addonId = String(env.AMO_ADDON_ID || fallbackAddonId).trim();

  if (dryRun) {
    console.log(
      [
        "[publish-amo] Dry run summary:",
        `  version: ${version}`,
        `  zipPath: ${zipPath} (${zipStats.size} bytes)`,
        `  addonId: ${addonId}`,
        `  channel: ${channel}`,
        `  uploadOnly: ${uploadOnly}`,
        `  hasIssuer: ${Boolean(env.AMO_JWT_ISSUER?.trim())}`,
        `  hasSecret: ${Boolean(env.AMO_JWT_SECRET?.trim())}`,
      ].join("\n")
    );
    return { dryRun: true, version, zipPath, addonId, channel, uploadOnly };
  }

  const config = resolveAmoConfig(env, fallbackAddonId);
  console.log(
    `[publish-amo] Uploading ${path.basename(zipPath)} (${zipStats.size} bytes) to AMO (${config.channel})...`
  );

  const zipBuffer = fs.readFileSync(zipPath);
  const uploadData = await uploadAmoPackage({
    ...config,
    zipBuffer,
    fileName: path.basename(zipPath),
  });
  console.log(`[publish-amo] Upload queued (uuid=${uploadData.uuid}). Waiting for validation...`);

  await waitForAmoValidation({
    ...config,
    uuid: uploadData.uuid,
    initialData: uploadData,
  });
  console.log("[publish-amo] Validation passed.");

  if (uploadOnly) {
    console.log("[publish-amo] Upload-only mode enabled; skipping version creation.");
    return { uploaded: true, published: false, version, uuid: uploadData.uuid };
  }

  console.log(`[publish-amo] Creating version v${version} on AMO add-on "${config.addonId}"...`);
  const versionData = await createAmoVersion({
    ...config,
    uploadUuid: uploadData.uuid,
  });
  console.log(
    `[publish-amo] Submitted successfully (versionId=${versionData?.id || "ok"}).`
  );
  return {
    uploaded: true,
    published: true,
    version,
    uuid: uploadData.uuid,
    versionData,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((err) => {
    console.error(`[publish-amo] Error: ${err.message}`);
    process.exit(1);
  });
}
