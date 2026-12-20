import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  DEFAULT_FIREFOX_GECKO_ID,
  DEFAULT_FIREFOX_MIN_VERSION,
  VALID_TARGETS,
  buildManifestForTarget,
  buildTargets,
  parseTargetArgs,
} from "../scripts/build-targets.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");

test("parseTargetArgs resolves default, filtered, and flag arguments", () => {
  assert.deepEqual(parseTargetArgs([]), {
    targets: VALID_TARGETS,
    skipZip: false,
    syncRootZip: true,
  });
  assert.deepEqual(parseTargetArgs(["edge", "firefox", "--no-zip"]), {
    targets: ["edge", "firefox"],
    skipZip: true,
    syncRootZip: true,
  });
  assert.deepEqual(parseTargetArgs(["--target=quark,edge", "--no-root-zip"]), {
    targets: ["quark", "edge"],
    skipZip: false,
    syncRootZip: false,
  });
  assert.throws(() => parseTargetArgs(["opera"]), /Unsupported target/);
});

test("buildManifestForTarget transforms Firefox MV3 manifest cleanly without mutating Chromium targets", () => {
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));

  const chromeManifest = buildManifestForTarget(base, "chrome");
  assert.equal(
    chromeManifest.background.service_worker,
    "src/background/service-worker.js"
  );
  assert.equal(chromeManifest.permissions.includes("favicon"), true);
  assert.equal(chromeManifest.browser_specific_settings, undefined);

  const edgeManifest = buildManifestForTarget(base, "edge");
  assert.deepEqual(edgeManifest, chromeManifest);

  const quarkManifest = buildManifestForTarget(base, "quark");
  assert.deepEqual(quarkManifest, chromeManifest);

  const ffManifest = buildManifestForTarget(base, "firefox", {
    geckoId: "tabonce-custom@example.org",
    firefoxUpdateUrl: "https://example.org/updates.json",
  });
  assert.equal(ffManifest.background.service_worker, undefined);
  assert.equal(ffManifest.permissions.includes("favicon"), false);
  assert.deepEqual(ffManifest.background, {
    scripts: ["src/background/service-worker.js"],
    type: "module",
  });
  assert.deepEqual(ffManifest.browser_specific_settings, {
    gecko: {
      id: "tabonce-custom@example.org",
      strict_min_version: DEFAULT_FIREFOX_MIN_VERSION,
      data_collection_permissions: {
        required: ["none"],
      },
      update_url: "https://example.org/updates.json",
    },
  });

  // Default Firefox build omits update_url so AMO listed uploads pass validation
  const defaultFfManifest = buildManifestForTarget(base, "firefox", {
    firefoxUpdateUrl: "",
  });
  assert.equal(
    defaultFfManifest.browser_specific_settings.gecko.id,
    DEFAULT_FIREFOX_GECKO_ID
  );
  assert.equal(
    defaultFfManifest.browser_specific_settings.gecko.update_url,
    undefined
  );
  assert.deepEqual(
    defaultFfManifest.browser_specific_settings.gecko.data_collection_permissions,
    { required: ["none"] }
  );
});

test("buildTargets creates valid unpacked directories, zip archives, and SHA256SUMS for all 4 browsers", () => {
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), "tabonce-build-test-"));
  try {
    const result = buildTargets({
      rootDir: ROOT,
      outDir: tmpOut,
      targets: VALID_TARGETS,
      syncRootZip: false,
    });

    assert.equal(result.built.length, 4);
    assert.ok(result.checksumPath && fs.existsSync(result.checksumPath));

    const checksumContent = fs.readFileSync(result.checksumPath, "utf8").trim();
    assert.equal(checksumContent.split("\n").length, 4);

    for (const item of result.built) {
      assert.ok(fs.existsSync(path.join(item.unpackedDir, "manifest.json")));
      assert.ok(
        fs.existsSync(
          path.join(item.unpackedDir, "src/shared/browser-env.js")
        )
      );
      assert.equal(
        fs.existsSync(path.join(item.unpackedDir, "assets/icon.svg")),
        false
      );
      assert.ok(item.zipPath && fs.existsSync(item.zipPath));
      assert.ok(item.sizeBytes > 1000);
      assert.match(item.sha256, /^[a-f0-9]{64}$/);

      // Ensure ZIP root contains manifest.json directly (no extra parent folder)
      const zipList = execFileSync("unzip", ["-Z1", item.zipPath], {
        encoding: "utf8",
      });
      const entries = zipList.trim().split("\n");
      assert.ok(entries.includes("manifest.json"));
      assert.ok(entries.includes("src/background/service-worker.js"));
      assert.equal(
        entries.some((e) => e.endsWith(".DS_Store") || e.endsWith("icon.svg")),
        false
      );
    }

    const ffManifestOnDisk = JSON.parse(
      fs.readFileSync(path.join(tmpOut, "firefox/manifest.json"), "utf8")
    );
    assert.deepEqual(ffManifestOnDisk.background.scripts, [
      "src/background/service-worker.js",
    ]);
    assert.equal(
      ffManifestOnDisk.browser_specific_settings.gecko.strict_min_version,
      DEFAULT_FIREFOX_MIN_VERSION
    );
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
});
