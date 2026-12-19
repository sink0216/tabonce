import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDashboardModel,
  computeGroupingSuggestions,
  enrichTabs,
  formatRelativeTime,
  formatSmartTitle,
  isHomepageTab,
  isRealWebTab,
} from "../src/shared/tab-insights.js";

const HOUR = 3_600_000;
const DAY = 86_400_000;

test("isRealWebTab filters browser internal pages and keeps web/file URLs", () => {
  assert.equal(isRealWebTab({ url: "https://example.com" }), true);
  assert.equal(isRealWebTab({ url: "http://localhost:3000" }), true);
  assert.equal(isRealWebTab({ url: "file:///Users/demo/a.html" }), true);
  assert.equal(isRealWebTab({ url: "chrome://extensions" }), false);
  assert.equal(
    isRealWebTab({ url: "chrome-extension://abc/src/dashboard/dashboard.html" }),
    false
  );
  assert.equal(isRealWebTab({ url: "about:blank" }), false);
});

test("isHomepageTab recognizes homepages without matching specific documents or threads", () => {
  assert.equal(isHomepageTab("https://mail.google.com/mail/u/0/#inbox"), true);
  assert.equal(isHomepageTab("https://github.com/"), true);
  assert.equal(isHomepageTab("https://myteam.feishu.cn/drive/home"), true);
  assert.equal(isHomepageTab("https://www.youtube.com/"), true);

  // Specific docs/issues/videos must not be classified as homepages
  assert.equal(
    isHomepageTab("https://myteam.feishu.cn/docx/Abc12345"),
    false
  );
  assert.equal(
    isHomepageTab("https://github.com/vercel/next.js/issues/42"),
    false
  );
  assert.equal(
    isHomepageTab("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    false
  );
});

test("formatRelativeTime and formatSmartTitle produce clean Chinese labels", () => {
  const now = 1_700_000_000_000;
  assert.equal(formatRelativeTime(now - 20_000, now), "刚刚");
  assert.equal(formatRelativeTime(now - 15 * 60_000, now), "15 分钟前");
  assert.equal(formatRelativeTime(now - 5 * HOUR, now), "5 小时前");
  assert.equal(formatRelativeTime(now - DAY - 3600_000, now), "昨天");
  assert.equal(formatRelativeTime(now - 3 * DAY, now), "3 天前");

  assert.equal(
    formatSmartTitle("Q4 产品方案评审 - 飞书云文档", "https://a.feishu.cn/docx/123"),
    "Q4 产品方案评审"
  );
  assert.equal(
    formatSmartTitle(
      "https://github.com/vercel/next.js/pull/99",
      "https://github.com/vercel/next.js/pull/99"
    ),
    "vercel/next.js · PR #99"
  );
});

test("enrichTabs detects cross-platform duplicates, activity counts, and zombie tabs with protections", () => {
  const now = 1_700_000_000_000;
  const rawTabs = [
    {
      id: 1,
      windowId: 10,
      index: 0,
      title: "产品需求文档 - 飞书云文档",
      url: "https://team.feishu.cn/docx/DocToken1?from=chat",
      active: true,
      pinned: false,
      audible: false,
      lastAccessed: now - 5 * 60_000,
    },
    {
      id: 2,
      windowId: 10,
      index: 1,
      title: "产品需求文档 - 飞书云文档",
      url: "https://team.feishu.cn/docx/DocToken1#block-8",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: now - 30 * HOUR,
    },
    {
      id: 3,
      windowId: 10,
      index: 2,
      title: "Notion Spec",
      url: "https://www.notion.so/Spec-0123456789abcdef0123456789abcdef",
      active: false,
      pinned: true,
      audible: false,
      lastAccessed: now - 5 * DAY,
    },
    {
      id: 4,
      windowId: 10,
      index: 3,
      title: "Notion Spec Side Peek",
      url: "https://team.notion.site/db?p=0123456789abcdef0123456789abcdef",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: now - 2 * HOUR,
    },
    {
      id: 5,
      windowId: 11,
      index: 0,
      title: "Background Music - YouTube",
      url: "https://www.youtube.com/watch?v=abc",
      active: false,
      pinned: false,
      audible: true,
      lastAccessed: now - 48 * HOUR,
    },
    {
      id: 6,
      windowId: 11,
      index: 1,
      title: "Stale High Visits Page",
      url: "https://example.com/guide",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: now - 26 * HOUR,
    },
    {
      id: 7,
      windowId: 11,
      index: 2,
      title: "Dismissed Stale Page",
      url: "https://example.com/dismissed",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: now - 40 * HOUR,
    },
  ];

  const activity = {
    byTabId: {
      "1": { firstSeenAt: now - 2 * DAY, lastAccessedAt: now - 5 * 60_000, visitCount: 8 },
      "2": { firstSeenAt: now - 31 * HOUR, lastAccessedAt: now - 30 * HOUR, visitCount: 1 },
      "6": { firstSeenAt: now - 5 * DAY, lastAccessedAt: now - 26 * HOUR, visitCount: 6 },
    },
    byKey: {
      "feishu:feishu.cn:docx:DocToken1": { totalVisits: 9 },
      "web:https://example.com/guide": { totalVisits: 6 },
    },
  };

  const enriched = enrichTabs(rawTabs, {
    activity,
    dismissedZombies: { "7": now - 1000 },
    zombieThresholdHours: 24,
    now,
  });

  const byId = new Map(enriched.map((t) => [t.id, t]));

  // Feishu duplicate detection across ?from= and #block
  assert.equal(byId.get(1).duplicateCount, 2);
  assert.equal(byId.get(1).isDuplicatePrimary, true);
  assert.equal(byId.get(1).isDuplicateExtra, false);
  assert.equal(byId.get(2).isDuplicateExtra, true);
  assert.equal(byId.get(1).historyVisits, 9);

  // Notion duplicate detection across slug and ?p=
  assert.equal(byId.get(3).duplicateCount, 2);
  assert.equal(byId.get(3).isDuplicatePrimary, true);
  assert.equal(byId.get(4).isDuplicateExtra, true);

  // Zombie protections: pinned (3), audible (5), dismissed (7) must NOT be zombies
  assert.equal(byId.get(3).zombieLevel, null);
  assert.equal(byId.get(5).zombieLevel, null);
  assert.equal(byId.get(7).zombieLevel, null);

  // Tab 2: 30h idle, 1 visit -> high confidence zombie
  assert.equal(byId.get(2).zombieLevel, "high");
  // Tab 6: 26h idle, 6 visits -> medium confidence zombie
  assert.equal(byId.get(6).zombieLevel, "medium");

  // Raising threshold to 72h clears 26h/30h zombies
  const relaxed = enrichTabs(rawTabs, {
    activity,
    dismissedZombies: {},
    zombieThresholdHours: 72,
    now,
  });
  const relaxedById = new Map(relaxed.map((t) => [t.id, t]));
  assert.equal(relaxedById.get(2).zombieLevel, null);
  assert.equal(relaxedById.get(6).zombieLevel, null);
});

test("buildDashboardModel handles filters, homepage grouping, localhost search, and sorting", () => {
  const now = 1_700_000_000_000;
  const enriched = enrichTabs(
    [
      {
        id: 1,
        windowId: 1,
        title: "Inbox - Gmail",
        url: "https://mail.google.com/mail/u/0/#inbox",
        lastAccessed: now - 10 * 60_000,
      },
      {
        id: 2,
        windowId: 1,
        title: "GitHub Home",
        url: "https://github.com/",
        lastAccessed: now - 30 * 60_000,
      },
      {
        id: 3,
        windowId: 1,
        title: "Local Vite App",
        url: "http://localhost:5173/",
        lastAccessed: now - 20 * 60_000,
      },
      {
        id: 4,
        windowId: 1,
        title: "Local API",
        url: "http://localhost:8080/health",
        lastAccessed: now - 30 * HOUR,
      },
    ],
    {
      activity: {
        byTabId: {
          "1": { lastAccessedAt: now - 10 * 60_000, visitCount: 12 },
          "2": { lastAccessedAt: now - 30 * 60_000, visitCount: 3 },
          "3": { lastAccessedAt: now - 20 * 60_000, visitCount: 8 },
          "4": { lastAccessedAt: now - 30 * HOUR, visitCount: 1 },
        },
        byKey: {},
      },
      zombieThresholdHours: 24,
      now,
    }
  );

  const allModel = buildDashboardModel(enriched, { filter: "all", sort: "count" });
  assert.equal(allModel.summary.totalTabs, 4);
  assert.equal(allModel.summary.zombieCount, 1);
  assert.equal(allModel.groups[0].groupKey, "homepages");
  assert.equal(allModel.groups[0].tabs.length, 2);

  const localhostSearch = buildDashboardModel(enriched, {
    filter: "all",
    query: ":5173",
  });
  assert.equal(localhostSearch.filteredCount, 1);
  assert.equal(localhostSearch.groups[0].tabs[0].id, 3);

  const zombieModel = buildDashboardModel(enriched, { filter: "zombie" });
  assert.equal(zombieModel.filteredCount, 1);
  assert.equal(zombieModel.groups[0].tabs[0].id, 4);

  const freqModel = buildDashboardModel(enriched, {
    filter: "all",
    sort: "frequency",
    query: "localhost",
  });
  assert.deepEqual(
    freqModel.groups[0].tabs.map((t) => t.id),
    [3, 4]
  );
});

test("enrichTabs, browser_group mode, and computeGroupingSuggestions handle native groups safely", () => {
  const now = 1_700_000_000_000;
  const tabGroups = [
    { id: 100, windowId: 1, title: "文档", color: "yellow", collapsed: false },
    { id: 200, windowId: 1, title: "Zawa", color: "purple", collapsed: true },
  ];

  const rawTabs = [
    // Already in 文档 (yellow)
    {
      id: 1,
      windowId: 1,
      groupId: 100,
      title: "【商业化】免费权益方案 - 飞书云文档",
      url: "https://team.feishu.cn/docx/Doc1",
      lastAccessed: now - 10 * 60_000,
    },
    {
      id: 2,
      windowId: 1,
      groupId: 100,
      title: "DocuHub PRD",
      url: "https://docuhub.meitu-int.com/p/1",
      lastAccessed: now - 20 * 60_000,
    },
    // Already in Zawa (purple)
    {
      id: 3,
      windowId: 1,
      groupId: 200,
      title: "Instagram API",
      url: "https://tikhub.io/api",
      lastAccessed: now - 30 * 60_000,
    },
    // Ungrouped Feishu doc -> should suggest assigning to 文档
    {
      id: 4,
      windowId: 1,
      groupId: -1,
      title: "新打开的飞书评审 - 飞书云文档",
      url: "https://team.feishu.cn/docx/Doc2",
      lastAccessed: now - 5 * 60_000,
    },
    // Ungrouped tab with title matching group "Zawa" -> should suggest assigning to Zawa
    {
      id: 5,
      windowId: 1,
      groupId: -1,
      title: "ZAWA 竞品分析",
      url: "https://example.org/zawa-report",
      lastAccessed: now - 15 * 60_000,
    },
    // Ungrouped pinned Feishu tab -> MUST be excluded from suggestions
    {
      id: 6,
      windowId: 1,
      groupId: -1,
      pinned: true,
      title: "置顶飞书 - 飞书云文档",
      url: "https://team.feishu.cn/docx/PinnedDoc",
      lastAccessed: now - 10 * 60_000,
    },
    // Two ungrouped localhost tabs in window 1 -> should suggest creating a new group
    {
      id: 7,
      windowId: 1,
      groupId: -1,
      title: "Vite App",
      url: "http://localhost:5173/",
      lastAccessed: now - 10 * 60_000,
    },
    {
      id: 8,
      windowId: 1,
      groupId: -1,
      title: "API Server",
      url: "http://localhost:8080/docs",
      lastAccessed: now - 12 * 60_000,
    },
    // Window 2 ungrouped Feishu tab -> MUST NOT be assigned to Window 1's 文档 group
    {
      id: 9,
      windowId: 2,
      groupId: -1,
      title: "窗口2的飞书文档 - 飞书云文档",
      url: "https://team.feishu.cn/docx/Win2Doc",
      lastAccessed: now - 8 * 60_000,
    },
  ];

  const enriched = enrichTabs(rawTabs, { tabGroups, now });
  const byId = new Map(enriched.map((t) => [t.id, t]));

  assert.equal(byId.get(1).tabGroupId, 100);
  assert.equal(byId.get(1).tabGroupTitle, "文档");
  assert.equal(byId.get(1).tabGroupColor, "yellow");
  assert.equal(byId.get(3).tabGroupCollapsed, true);
  assert.equal(byId.get(4).tabGroupId, -1);

  const browserModel = buildDashboardModel(enriched, {
    groupBy: "browser_group",
    tabGroups,
  });
  assert.equal(browserModel.summary.nativeGroupCount, 2);
  assert.equal(browserModel.summary.ungroupedCount, 6);
  const groupKeys = browserModel.groups.map((g) => g.groupKey);
  assert.ok(groupKeys.includes("native:100"));
  assert.ok(groupKeys.includes("native:200"));
  assert.equal(groupKeys[groupKeys.length - 1], "browser-group:ungrouped");

  const gs = computeGroupingSuggestions(enriched, tabGroups);
  const assignDoc = gs.suggestions.find(
    (s) => s.type === "assign_to_existing" && s.targetGroupId === 100
  );
  const assignZawa = gs.suggestions.find(
    (s) => s.type === "assign_to_existing" && s.targetGroupId === 200
  );
  const createLocal = gs.suggestions.find(
    (s) => s.type === "create_new_group" && s.windowId === 1
  );

  assert.ok(assignDoc);
  assert.deepEqual(assignDoc.tabIds, [4]); // Pinned tab 6 & Window 2 tab 9 excluded
  assert.ok(assignZawa);
  assert.deepEqual(assignZawa.tabIds, [5]);
  assert.ok(createLocal);
  assert.deepEqual(createLocal.tabIds, [7, 8]);
  assert.equal(createLocal.suggestedTitle, "本地开发");
  assert.equal(gs.suggestedGroupByTabId["4"].title, "文档");
  assert.equal(gs.suggestedGroupByTabId["9"], undefined);
});

test("preserves existing tab.groupId >= 0 even when tabGroups metadata is empty", () => {
  const now = 1_700_000_000_000;
  const rawTabs = [
    {
      id: 11,
      windowId: 1,
      groupId: 555,
      title: "【商业化】方案 A - 飞书云文档",
      url: "https://team.feishu.cn/docx/A",
      lastAccessed: now - 10_000,
    },
    {
      id: 12,
      windowId: 1,
      groupId: 555,
      title: "【商业化】方案 B - 飞书云文档",
      url: "https://team.feishu.cn/docx/B",
      lastAccessed: now - 20_000,
    },
  ];

  // Simulate chrome.tabGroups.query unavailable / empty metadata
  const enriched = enrichTabs(rawTabs, { tabGroups: [], now });
  assert.equal(enriched[0].tabGroupId, 555);
  assert.equal(enriched[1].tabGroupId, 555);
  assert.equal(enriched[0].tabGroupTitle, "已分组");

  const gs = computeGroupingSuggestions(enriched, []);
  assert.equal(gs.suggestions.length, 0);
  assert.equal(gs.ungroupedCount, 0);
});
