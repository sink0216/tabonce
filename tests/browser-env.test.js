import test from "node:test";
import assert from "node:assert/strict";
import {
  detectBrowser,
  getBrowserInfo,
  hasNativeTabGroupsApi,
  openExtensionsPage,
} from "../src/shared/browser-env.js";

test("detectBrowser accurately identifies Chrome, Edge, Quark PC, and Firefox", () => {
  assert.equal(
    detectBrowser({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
    }),
    "chrome"
  );

  assert.equal(
    detectBrowser({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36 Edg/136.0.0.0",
    }),
    "edge"
  );

  assert.equal(
    detectBrowser({
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36 QuarkPC/2.5.0.100",
    }),
    "quark"
  );

  assert.equal(
    detectBrowser({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0",
    }),
    "firefox"
  );

  // moz-extension runtime URL takes precedence over UA spoofing
  assert.equal(
    detectBrowser({
      runtimeUrl: "moz-extension://12345678-1234-1234-1234-1234567890ab/",
      userAgent: "Chrome/136.0.0.0",
    }),
    "firefox"
  );
});

test("getBrowserInfo exposes per-browser extensions URLs and capabilities", () => {
  assert.equal(getBrowserInfo("chrome").extensionsUrl, "chrome://extensions/");
  assert.equal(getBrowserInfo("edge").extensionsUrl, "edge://extensions/");
  assert.equal(getBrowserInfo("quark").extensionsUrl, "quark://extensions/");

  const ff = getBrowserInfo("firefox");
  assert.equal(ff.extensionsUrl, "about:addons");
  assert.equal(ff.canOpenExtensionsPage, false);
});

test("hasNativeTabGroupsApi checks tabGroups query/update and tabs.group", () => {
  assert.equal(hasNativeTabGroupsApi(null), false);
  assert.equal(
    hasNativeTabGroupsApi({
      tabGroups: { query() {}, update() {} },
      tabs: {},
    }),
    false
  );
  assert.equal(
    hasNativeTabGroupsApi({
      tabGroups: { query() {}, update() {} },
      tabs: { group() {} },
    }),
    true
  );
});

test("openExtensionsPage falls back cleanly for Quark/Edge and skips privileged Firefox URLs", async () => {
  const attemptedUrls = [];
  const quarkMockApi = {
    tabs: {
      async create({ url }) {
        attemptedUrls.push(url);
        if (url === "quark://extensions/") {
          throw new Error("Unsupported scheme");
        }
        return { id: 1 };
      },
    },
  };

  const ok = await openExtensionsPage(quarkMockApi, getBrowserInfo("quark"));
  assert.equal(ok, true);
  assert.deepEqual(attemptedUrls, [
    "quark://extensions/",
    "chrome://extensions/",
  ]);

  let ffCalled = false;
  const ffMockApi = {
    tabs: {
      async create() {
        ffCalled = true;
      },
    },
  };
  const ffOk = await openExtensionsPage(ffMockApi, getBrowserInfo("firefox"));
  assert.equal(ffOk, false);
  assert.equal(ffCalled, false);
});
