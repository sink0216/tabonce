import test from "node:test";
import assert from "node:assert/strict";
import {
  POPUP_ZOMBIE_UNDO_WINDOW_MS,
  ZOMBIE_RECOVERY_RETENTION_MS,
  buildFaviconCandidates,
  buildTabRestoreSnapshot,
  getRecentCleanedBatch,
  groupCleanedZombieBatches,
  mergeCleanedZombies,
  pruneCleanedZombies,
  restoreTabsWithApi,
  suggestNewGroupMeta,
} from "../src/shared/zombie-recovery.js";

test("zombie recovery window defaults to 60 seconds (1 minute)", () => {
  assert.equal(ZOMBIE_RECOVERY_RETENTION_MS, 60_000);
  assert.equal(POPUP_ZOMBIE_UNDO_WINDOW_MS, 60_000);
});

test("buildTabRestoreSnapshot preserves real native group metadata and filters unsafe URLs", () => {
  const tabGroups = [
    { id: 101, windowId: 1, title: "文档", color: "yellow" },
    { id: 102, windowId: 1, title: "", color: "purple" },
  ];

  const docSnap = buildTabRestoreSnapshot(
    {
      id: 1,
      windowId: 1,
      url: "https://team.feishu.cn/docx/Abc123",
      cleanTitle: "Q4 方案",
      displayHost: "team.feishu.cn",
      isDocPlatform: true,
      platformLabel: "飞书 / Lark",
      favIconUrl: "https://team.feishu.cn/favicon.ico",
      pinned: false,
      tabGroupId: 101,
      tabGroupTitle: "文档",
      tabGroupColor: "yellow",
      zombieLevel: "high",
    },
    { tabGroups }
  );

  assert.equal(docSnap.windowId, 1);
  assert.equal(docSnap.tabGroupId, 101);
  assert.equal(docSnap.tabGroupTitle, "文档");
  assert.equal(docSnap.tabGroupColor, "yellow");
  assert.equal(docSnap.favIconUrl, "https://team.feishu.cn/favicon.ico");

  // Untitled group must NOT persist synthetic display label "未命名分组"
  const untitledSnap = buildTabRestoreSnapshot(
    {
      id: 2,
      windowId: 1,
      url: "https://example.com/a",
      cleanTitle: "Example",
      favIconUrl: "javascript:alert(1)",
      tabGroupId: 102,
      tabGroupTitle: "未命名分组",
      tabGroupColor: "purple",
    },
    { tabGroups }
  );

  assert.equal(untitledSnap.tabGroupId, 102);
  assert.equal(untitledSnap.tabGroupTitle, "");
  assert.equal(untitledSnap.tabGroupColor, "purple");
  assert.equal(untitledSnap.favIconUrl, "");

  // Browser internal URLs are rejected
  assert.equal(
    buildTabRestoreSnapshot({ id: 3, url: "chrome://extensions/" }),
    null
  );
});

test("mergeCleanedZombies, pruneCleanedZombies, and getRecentCleanedBatch enforce 1-minute expiry and batching", () => {
  const t0 = 1_700_000_000_000;

  const first = mergeCleanedZombies(
    [],
    [
      {
        url: "https://a.example.com/1",
        title: "Page A",
        tabGroupId: 10,
        tabGroupTitle: "Work",
        tabGroupColor: "blue",
      },
      {
        url: "https://b.example.com/2",
        title: "Page B",
        tabGroupId: -1,
      },
    ],
    { batchId: "batch_1", source: "clean_low", now: t0 }
  );

  assert.equal(first.items.length, 2);
  assert.equal(first.addedEntries.length, 2);

  // 20s later: second cleanup overwrites duplicate URL and creates a newer batch
  const second = mergeCleanedZombies(
    first.items,
    [
      {
        url: "https://b.example.com/2",
        title: "Page B Updated",
        tabGroupId: -1,
      },
    ],
    { batchId: "batch_2", source: "close_single", now: t0 + 20_000 }
  );

  assert.equal(second.items.length, 2);
  const batches = groupCleanedZombieBatches(second.items);
  assert.equal(batches.length, 2);
  assert.equal(batches[0].batchId, "batch_2");
  assert.equal(batches[1].batchId, "batch_1");

  // At t0 + 50s, latest batch (t0 + 20s) is 30s old -> still valid
  const recentWithinWindow = getRecentCleanedBatch(second.items, {
    now: t0 + 50_000,
  });
  assert.ok(recentWithinWindow);
  assert.equal(recentWithinWindow.batchId, "batch_2");

  // At t0 + 70s, batch_1 (t0) expired (>60s) while batch_2 (t0+20s) is 50s old -> kept
  const prunedAt70 = pruneCleanedZombies(second.items, { now: t0 + 70_000 });
  assert.equal(prunedAt70.length, 1);
  assert.equal(prunedAt70[0].batchId, "batch_2");

  // At t0 + 81s, batch_2 is 61s old -> expired
  assert.equal(
    getRecentCleanedBatch(second.items, { now: t0 + 81_000 }),
    null
  );
});

test("restoreTabsWithApi bypasses dedup, restores live windows/groups, and recreates closed groups", async () => {
  const callOrder = [];
  const createdTabs = [];
  const groupedCalls = [];
  const groupUpdates = [];
  let nextTabId = 500;
  let nextGroupId = 900;

  const mockWindowsApi = {
    async getAll() {
      return [{ id: 1 }, { id: 2 }];
    },
    async update(winId, props) {
      callOrder.push(`focusWindow:${winId}:${props.focused}`);
    },
  };

  const mockTabsApi = {
    async create(props) {
      callOrder.push(`create:${props.url}`);
      const tab = {
        id: nextTabId++,
        windowId: props.windowId ?? 1,
        url: props.url,
        pinned: Boolean(props.pinned),
        active: Boolean(props.active),
      };
      createdTabs.push(tab);
      return tab;
    },
    async group(opts) {
      groupedCalls.push(opts);
      if (opts.groupId != null) return opts.groupId;
      return nextGroupId++;
    },
  };

  const mockTabGroupsApi = {
    async query() {
      // Group 1001 is still alive in window 1; group 2002 was closed
      return [{ id: 1001, windowId: 1, title: "文档", color: "yellow" }];
    },
    async update(groupId, props) {
      groupUpdates.push({ groupId, ...props });
    },
    async get(groupId) {
      return groupUpdates.find((g) => g.groupId === groupId) || null;
    },
  };

  const bypassBatches = [];
  const result = await restoreTabsWithApi(
    [
      // Alive window 1 + alive group 1001
      {
        id: "cz_1",
        url: "https://team.feishu.cn/docx/Doc1?from=chat",
        windowId: 1,
        pinned: false,
        tabGroupId: 1001,
        tabGroupTitle: "文档",
        tabGroupColor: "yellow",
      },
      // Alive window 2 + closed group 2002 (2 tabs should recreate ONE group together)
      {
        id: "cz_2",
        url: "https://github.com/org/repo/issues/1",
        windowId: 2,
        pinned: false,
        tabGroupId: 2002,
        tabGroupTitle: "GitHub",
        tabGroupColor: "purple",
      },
      {
        id: "cz_3",
        url: "https://github.com/org/repo/pull/2",
        windowId: 2,
        pinned: false,
        tabGroupId: 2002,
        tabGroupTitle: "GitHub",
        tabGroupColor: "purple",
      },
      // Closed window 999 -> falls back to default window (no windowId passed)
      {
        id: "cz_4",
        url: "https://example.com/fallback",
        windowId: 999,
        pinned: true,
        tabGroupId: 3003, // Pinned tabs must not be grouped
        tabGroupTitle: "Ignored",
        tabGroupColor: "red",
      },
    ],
    {
      tabsApi: mockTabsApi,
      tabGroupsApi: mockTabGroupsApi,
      windowsApi: mockWindowsApi,
      addBypassKeysFn: async (keys) => {
        callOrder.push("bypass");
        bypassBatches.push(keys);
      },
    }
  );

  assert.equal(result.restoredCount, 4);
  assert.equal(callOrder[0], "bypass");
  assert.equal(bypassBatches[0].length, 4);
  assert.equal(createdTabs[0].windowId, 1);
  assert.equal(createdTabs[1].windowId, 2);
  assert.equal(createdTabs[2].windowId, 2);
  assert.equal(createdTabs[3].pinned, true);

  // Group 1001 reused; group 2002 recreated once for both tabs; pinned tab skipped
  assert.equal(groupedCalls.length, 2);
  assert.equal(groupedCalls[0].groupId, 1001);
  assert.deepEqual(groupedCalls[0].tabIds, [500]);
  assert.equal(groupedCalls[1].groupId, undefined);
  assert.deepEqual(groupedCalls[1].tabIds, [501, 502]);
  assert.equal(groupedCalls[1].createProperties.windowId, 2);

  assert.equal(groupUpdates.length, 1);
  assert.equal(groupUpdates[0].title, "GitHub");
  assert.equal(groupUpdates[0].color, "purple");
});

test("suggestNewGroupMeta picks unused window colors and smart default titles", () => {
  const existingGroups = [
    { id: 1, windowId: 1, title: "Docs", color: "blue" },
    { id: 2, windowId: 1, title: "Work", color: "yellow" },
    { id: 3, windowId: 2, title: "OtherWin", color: "purple" },
  ];

  // Window 1 already uses blue & yellow -> should pick purple (window 2's purple doesn't block window 1)
  const topicMeta = suggestNewGroupMeta(
    [
      {
        windowId: 1,
        cleanTitle: "【HomePreview】访问量分析",
        groupLabel: "analytics.homepreview.app",
      },
      {
        windowId: 1,
        cleanTitle: "【HomePreview】Stripe 支付",
        groupLabel: "dashboard.stripe.com",
      },
    ],
    existingGroups,
    { windowId: 1, locale: "zh" }
  );
  assert.equal(topicMeta.title, "HomePreview");
  assert.equal(topicMeta.color, "purple");

  // Localhost tab gets localized Local Dev label
  const localMetaEn = suggestNewGroupMeta(
    [{ windowId: 1, isLocalhost: true, groupKey: "localhost" }],
    existingGroups,
    { windowId: 1, locale: "en" }
  );
  assert.equal(localMetaEn.title, "Local Dev");

  const localMetaZh = suggestNewGroupMeta(
    [{ windowId: 1, isLocalhost: true, groupKey: "localhost" }],
    existingGroups,
    { windowId: 1, locale: "zh" }
  );
  assert.equal(localMetaZh.title, "本地开发");

  // Domain fallback strips www.
  const domainMeta = suggestNewGroupMeta(
    [{ windowId: 1, groupLabel: "www.stripe.com" }],
    existingGroups,
    { windowId: 1, locale: "en" }
  );
  assert.equal(domainMeta.title, "stripe.com");

  // Multi-tab drag extracts shared readable site name from titles
  const consensusMeta = suggestNewGroupMeta(
    [
      {
        windowId: 1,
        displayHost: "beidou.meitu-int.com",
        rawTitle: "核心看板 - 北斗数据",
        groupLabel: "beidou.meitu-int.com",
      },
      {
        windowId: 1,
        displayHost: "beidou.meitu-int.com",
        rawTitle: "留存分析 - 北斗数据",
        groupLabel: "beidou.meitu-int.com",
      },
    ],
    existingGroups,
    { windowId: 1, locale: "zh" }
  );
  assert.equal(consensusMeta.title, "北斗数据");
});

test("buildFaviconCandidates resolves multi-tier local-first favicon cascade safely", () => {
  const getUrl = (p) => `chrome-extension://abcdef${p}`;

  // 1. Live tab with favIconUrl + Chromium local /_favicon/ + sibling + /favicon.ico
  const full = buildFaviconCandidates({
    favIconUrl: "https://cdn.zawa.com/icon.png",
    pageUrl: "https://beta.zawa.com/workspace?tab=1",
    originFaviconUrl: "https://beta.zawa.com/assets/fav.png",
    runtimeGetUrl: getUrl,
    size: 32,
  });
  assert.deepEqual(full, [
    "https://cdn.zawa.com/icon.png",
    "chrome-extension://abcdef/_favicon/?pageUrl=https%3A%2F%2Fbeta.zawa.com%2Fworkspace%3Ftab%3D1&size=32",
    "https://beta.zawa.com/assets/fav.png",
    "https://beta.zawa.com/favicon.ico",
  ]);

  // 2. Discarded/sleeping tab with empty favIconUrl falls back immediately to local /_favicon/ cache
  const sleeping = buildFaviconCandidates({
    favIconUrl: "",
    pageUrl: "https://admin.zawa.com/dashboard",
    originFaviconUrl: "",
    runtimeGetUrl: getUrl,
  });
  assert.deepEqual(sleeping, [
    "chrome-extension://abcdef/_favicon/?pageUrl=https%3A%2F%2Fadmin.zawa.com%2Fdashboard&size=32",
    "https://admin.zawa.com/favicon.ico",
  ]);

  // 3. Rejects javascript: favicons and skips remote fallback for file:// URLs
  const unsafeAndLocal = buildFaviconCandidates({
    favIconUrl: "javascript:alert(1)",
    pageUrl: "file:///Users/demo/report.html",
    runtimeGetUrl: getUrl,
  });
  assert.deepEqual(unsafeAndLocal, []);
});
