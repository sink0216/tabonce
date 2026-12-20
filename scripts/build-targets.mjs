import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const VALID_TARGETS = ["chrome", "edge", "quark", "firefox"];
export const DEFAULT_FIREFOX_GECKO_ID = "tabonce@ashwaka.dev";
export const DEFAULT_FIREFOX_MIN_VERSION = "140.0";

const RUNTIME_ENTRIES = ["_locales", "assets", "src"];
const EXCLUDED_FILES = new Set([".DS_Store", "assets/icon.svg"]);

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * 按目标浏览器生成对应的 manifest.json 对象
 */
export function buildManifestForTarget(
  baseManifest,
  target,
  {
    geckoId = process.env.FIREFOX_GECKO_ID || DEFAULT_FIREFOX_GECKO_ID,
    firefoxMinVersion = DEFAULT_FIREFOX_MIN_VERSION,
    firefoxUpdateUrl = process.env.FIREFOX_UPDATE_URL || "",
  } = {}
) {
  if (!VALID_TARGETS.includes(target)) {
    throw new Error(
      `Unsupported target "${target}". Expected one of: ${VALID_TARGETS.join(", ")}`
    );
  }

  const manifest = deepClone(baseManifest);

  if (target === "firefox") {
    if (Array.isArray(manifest.permissions)) {
      manifest.permissions = manifest.permissions.filter((p) => p !== "favicon");
    }
    const workerEntry =
      manifest.background?.service_worker || "src/background/service-worker.js";
    manifest.background = {
      scripts: [workerEntry],
      type: manifest.background?.type || "module",
    };

    const gecko = {
      id: String(geckoId || DEFAULT_FIREFOX_GECKO_ID).trim(),
      strict_min_version: String(
        firefoxMinVersion || DEFAULT_FIREFOX_MIN_VERSION
      ).trim(),
      data_collection_permissions: {
        required: ["none"],
      },
    };
    const trimmedUpdateUrl = String(firefoxUpdateUrl || "").trim();
    if (trimmedUpdateUrl) {
      gecko.update_url = trimmedUpdateUrl;
    }

    manifest.browser_specific_settings = {
      ...(manifest.browser_specific_settings || {}),
      gecko,
    };
  }

  return manifest;
}

export function parseTargetArgs(argv = []) {
  const targets = [];
  let skipZip = false;
  let syncRootZip = true;

  for (const arg of argv) {
    if (arg === "--no-zip") {
      skipZip = true;
      continue;
    }
    if (arg === "--no-root-zip") {
      syncRootZip = false;
      continue;
    }
    if (arg.startsWith("--target=")) {
      const value = arg.slice("--target=".length).trim().toLowerCase();
      if (value) targets.push(...value.split(",").map((v) => v.trim()).filter(Boolean));
      continue;
    }
    if (!arg.startsWith("-")) {
      targets.push(arg.trim().toLowerCase());
    }
  }

  const resolved = targets.length > 0 ? [...new Set(targets)] : [...VALID_TARGETS];
  for (const target of resolved) {
    if (!VALID_TARGETS.includes(target)) {
      throw new Error(
        `Unsupported target "${target}". Expected one of: ${VALID_TARGETS.join(", ")}`
      );
    }
  }

  return { targets: resolved, skipZip, syncRootZip };
}

function shouldExcludeRelative(relPath) {
  const normalized = relPath.split(path.sep).join("/");
  const baseName = path.basename(normalized);
  if (EXCLUDED_FILES.has(baseName) || EXCLUDED_FILES.has(normalized)) {
    return true;
  }
  return false;
}

function copyRuntimeDir(srcDir, destDir, rootDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const relPath = path.relative(rootDir, srcPath);
    if (shouldExcludeRelative(relPath)) continue;

    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyRuntimeDir(srcPath, destPath, rootDir);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function createZipFromDir(sourceDir, zipFilePath) {
  if (fs.existsSync(zipFilePath)) {
    fs.rmSync(zipFilePath, { force: true });
  }
  execFileSync("zip", ["-rq", zipFilePath, "."], {
    cwd: sourceDir,
    stdio: "inherit",
  });
}

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

export function buildTargets({
  rootDir = path.resolve(import.meta.dirname, ".."),
  outDir = path.join(rootDir, "dist"),
  targets = VALID_TARGETS,
  skipZip = false,
  syncRootZip = true,
  manifestOptions = {},
} = {}) {
  const baseManifestPath = path.join(rootDir, "manifest.json");
  const baseManifest = JSON.parse(fs.readFileSync(baseManifestPath, "utf8"));
  const version = String(baseManifest.version || "").trim();
  if (!version) {
    throw new Error("manifest.json is missing a valid version");
  }

  fs.mkdirSync(outDir, { recursive: true });

  const built = [];
  const checksumLines = [];

  for (const target of targets) {
    const targetDir = path.join(outDir, target);
    fs.rmSync(targetDir, { recursive: true, force: true });
    fs.mkdirSync(targetDir, { recursive: true });

    for (const entry of RUNTIME_ENTRIES) {
      const srcPath = path.join(rootDir, entry);
      if (!fs.existsSync(srcPath)) {
        throw new Error(`Missing required runtime directory: ${entry}`);
      }
      copyRuntimeDir(srcPath, path.join(targetDir, entry), rootDir);
    }

    const targetManifest = buildManifestForTarget(
      baseManifest,
      target,
      manifestOptions
    );
    fs.writeFileSync(
      path.join(targetDir, "manifest.json"),
      `${JSON.stringify(targetManifest, null, 2)}\n`,
      "utf8"
    );

    let zipPath = null;
    let sha256 = null;
    let sizeBytes = 0;

    if (!skipZip) {
      const zipName = `tabonce-${target}-v${version}.zip`;
      zipPath = path.join(outDir, zipName);
      createZipFromDir(targetDir, zipPath);
      sha256 = sha256File(zipPath);
      sizeBytes = fs.statSync(zipPath).size;
      checksumLines.push(`${sha256}  ${zipName}`);

      if (target === "chrome" && syncRootZip) {
        const rootZipPath = path.join(rootDir, "tabonce-extension.zip");
        fs.copyFileSync(zipPath, rootZipPath);
      }
    }

    built.push({
      target,
      version,
      unpackedDir: targetDir,
      zipPath,
      sha256,
      sizeBytes,
      manifest: targetManifest,
    });
  }

  let checksumPath = null;
  if (!skipZip && checksumLines.length > 0) {
    checksumPath = path.join(outDir, "SHA256SUMS.txt");
    fs.writeFileSync(checksumPath, `${checksumLines.join("\n")}\n`, "utf8");
  }

  return { version, outDir, built, checksumPath };
}

export function main(argv = process.argv.slice(2)) {
  const { targets, skipZip, syncRootZip } = parseTargetArgs(argv);
  const result = buildTargets({ targets, skipZip, syncRootZip });

  console.log(`[build-targets] Built TabOnce v${result.version}:`);
  for (const item of result.built) {
    const zipInfo = item.zipPath
      ? ` -> ${path.relative(process.cwd(), item.zipPath)} (${(item.sizeBytes / 1024).toFixed(1)} KB)`
      : " (unpacked only)";
    console.log(
      `  - ${item.target.padEnd(7)} ${path.relative(process.cwd(), item.unpackedDir)}${zipInfo}`
    );
  }
  if (result.checksumPath) {
    console.log(
      `  - sha256  ${path.relative(process.cwd(), result.checksumPath)}`
    );
  }
  return result;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    main();
  } catch (err) {
    console.error(`[build-targets] Error: ${err.message}`);
    process.exit(1);
  }
}
