import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { MESSAGES, t } from "../src/shared/i18n.js";
import {
  buildDashboardModel,
  computeGroupingSuggestions,
  enrichTabs,
  formatRelativeTime,
  formatSmartTitle,
  getFriendlyGroupInfo,
} from "../src/shared/tab-insights.js";

const ROOT = path.resolve(import.meta.dirname, "..");

test("_locales en and zh_CN messages.json have matching keys and valid Chrome Web Store lengths", () => {
  const en = JSON.parse(
    fs.readFileSync(path.join(ROOT, "_locales/en/messages.json"), "utf8")
  );
  const zh = JSON.parse(
    fs.readFileSync(path.join(ROOT, "_locales/zh_CN/messages.json"), "utf8")
  );

  const enKeys = Object.keys(en).sort();
  const zhKeys = Object.keys(zh).sort();
  assert.deepEqual(enKeys, zhKeys);

  for (const key of enKeys) {
    assert.ok(typeof en[key].message === "string" && en[key].message.length > 0);
    assert.ok(typeof zh[key].message === "string" && zh[key].message.length > 0);
  }

  assert.ok(en.extName.message.length <= 75);
  assert.ok(en.extDesc.message.length <= 132);
  assert.ok(zh.extName.message.length <= 75);
  assert.ok(zh.extDesc.message.length <= 132);
});

test("MESSAGES.en and MESSAGES.zh have identical key sets and interpolate placeholders", () => {
  const enKeys = Object.keys(MESSAGES.en).sort();
  const zhKeys = Object.keys(MESSAGES.zh).sort();
  assert.deepEqual(enKeys, zhKeys);

  assert.equal(t("popupSavedBadge", { count: 4 }, "en"), "Saved 4");
  assert.equal(t("popupSavedBadge", { count: 4 }, "zh"), "待读 4");
  assert.equal(t("dashMetaWindow", { index: 2 }, "en"), "Window 2");
  assert.equal(t("dashMetaWindow", { index: 2 }, "zh"), "窗口 2");
});

test("tab-insights outputs clean English labels without Chinese characters when locale is en", () => {
  const now = 1_700_000_000_000;
  const HOUR = 3_600_000;
  const DAY = 86_400_000;
  const CJK_RE = /[\u4e00-\u9fff]/;

  assert.equal(formatRelativeTime(now - 20_000, now, "en"), "just now");
  assert.equal(formatRelativeTime(now - 15 * 60_000, now, "en"), "15m ago");
  assert.equal(formatRelativeTime(now - 5 * HOUR, now, "en"), "5h ago");
  assert.equal(formatRelativeTime(now - DAY - 1000, now, "en"), "yesterday");
  assert.equal(formatRelativeTime(now - 3 * DAY, now, "en"), "3d ago");
  assert.equal(formatSmartTitle("", "", "en"), "Untitled Tab");
  assert.equal(
    getFriendlyGroupInfo("http://localhost:3000", null, "en").groupLabel,
    "Local Dev (localhost)"
  );

  const tabGroups = [
    { id: 10, windowId: 1, title: "Docs", color: "yellow", collapsed: false },
  ];
  const rawTabs = [
    {
      id: 1,
      windowId: 1,
      groupId: 10,
      title: "PRD - Notion",
      url: "https://www.notion.so/PRD-0123456789abcdef0123456789abcdef",
      lastAccessed: now - 30 * HOUR,
    },
    {
      id: 2,
      windowId: 1,
      groupId: -1,
      title: "Spec 2",
      url: "https://www.notion.so/Spec-fedcba9876543210fedcba9876543210",
      lastAccessed: now - 40 * HOUR,
    },
    {
      id: 3,
      windowId: 1,
      groupId: -1,
      title: "App 1",
      url: "http://localhost:3000/",
      lastAccessed: now - 10 * 60_000,
    },
    {
      id: 4,
      windowId: 1,
      groupId: -1,
      title: "App 2",
      url: "http://localhost:5173/",
      lastAccessed: now - 12 * 60_000,
    },
  ];

  const enriched = enrichTabs(rawTabs, {
    tabGroups,
    zombieThresholdHours: 24,
    locale: "en",
    now,
  });

  for (const tab of enriched) {
    assert.equal(CJK_RE.test(tab.relativeLastAccessed), false);
    assert.equal(CJK_RE.test(tab.zombieReason), false);
    assert.equal(CJK_RE.test(tab.groupLabel), false);
    assert.equal(CJK_RE.test(tab.platformLabel), false);
  }

  const model = buildDashboardModel(enriched, {
    groupBy: "browser_group",
    tabGroups,
    locale: "en",
  });
  for (const group of model.groups) {
    assert.equal(CJK_RE.test(group.groupLabel), false);
    assert.equal(CJK_RE.test(group.subtitle), false);
  }

  const gs = computeGroupingSuggestions(enriched, tabGroups, { locale: "en" });
  assert.ok(gs.suggestions.length >= 2);
  for (const s of gs.suggestions) {
    assert.equal(CJK_RE.test(s.reason), false);
    if (s.suggestedTitle) {
      assert.equal(CJK_RE.test(s.suggestedTitle), false);
    }
  }
});
