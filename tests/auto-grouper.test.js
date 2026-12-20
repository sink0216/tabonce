import test from "node:test";
import assert from "node:assert/strict";
import {
  applyGroupingSuggestionsWithApi,
  isTransientTabEditError,
  planAutoGrouping,
  resolveTabGroupKey,
} from "../src/shared/auto-grouper.js";

const now = 1_700_000_000_000;

test("planAutoGrouping assigns matching tabs to existing groups and creates groups for >=2 ungrouped tabs", () => {
  const tabGroups = [
    { id: 100, windowId: 1, title: "文档", color: "yellow", collapsed: false },
  ];
  const rawTabs = [
    {
      id: 1,
      windowId: 1,
      groupId: 100,
      status: "complete",
      title: "需求评审 - 飞书云文档",
      url: "https://team.feishu.cn/docx/Doc1",
      lastAccessed: now - 10_000,
    },
    {
      id: 2,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "排期表 - 飞书云文档",
      url: "https://team.feishu.cn/docx/Doc2",
      lastAccessed: now - 5_000,
    },
    {
      id: 3,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "Local Vite",
      url: "http://localhost:5173/",
      lastAccessed: now - 4_000,
    },
    {
      id: 4,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "Local API",
      url: "http://localhost:8080/health",
      lastAccessed: now - 3_000,
    },
  ];

  const plan = planAutoGrouping({
    rawTabs,
    tabGroups,
    locale: "zh",
    targetWindowId: 1,
    now,
  });

  const assign = plan.suggestions.find((s) => s.type === "assign_to_existing");
  const create = plan.suggestions.find((s) => s.type === "create_new_group");

  assert.ok(assign);
  assert.equal(assign.targetGroupId, 100);
  assert.deepEqual(assign.tabIds, [2]);

  assert.ok(create);
  assert.equal(create.suggestedTitle, "本地开发");
  assert.deepEqual(create.tabIds, [3, 4]);
});

test("planAutoGrouping skips pinned, loading, closed, and manually ungrouped tabs", () => {
  const tabGroups = [
    { id: 100, windowId: 1, title: "Docs", color: "yellow", collapsed: false },
  ];
  const rawTabs = [
    {
      id: 1,
      windowId: 1,
      groupId: 100,
      status: "complete",
      title: "Spec - Notion",
      url: "https://www.notion.so/Spec-0123456789abcdef0123456789abcdef",
      lastAccessed: now - 10_000,
    },
    {
      id: 2,
      windowId: 1,
      groupId: -1,
      pinned: true,
      status: "complete",
      title: "Pinned - Notion",
      url: "https://www.notion.so/Pinned-fedcba9876543210fedcba9876543210",
      lastAccessed: now - 9_000,
    },
    {
      id: 3,
      windowId: 1,
      groupId: -1,
      status: "loading",
      title: "Loading - Notion",
      url: "https://www.notion.so/Loading-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      lastAccessed: now - 8_000,
    },
    {
      id: 4,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "Closing - Notion",
      url: "https://www.notion.so/Closing-bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      lastAccessed: now - 7_000,
    },
    {
      id: 5,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "Manually Ungrouped - Notion",
      url: "https://www.notion.so/Manual-cccccccccccccccccccccccccccccccc",
      lastAccessed: now - 6_000,
    },
    // Different window tab must be ignored when targetWindowId = 1
    {
      id: 6,
      windowId: 2,
      groupId: -1,
      status: "complete",
      title: "Win2 - Notion",
      url: "https://www.notion.so/Win2-dddddddddddddddddddddddddddddddd",
      lastAccessed: now - 5_000,
    },
  ];

  const manualUngroupedMap = {
    "5": {
      groupKey: resolveTabGroupKey(
        "https://www.notion.so/Manual-cccccccccccccccccccccccccccccccc",
        "en"
      ),
      at: now - 1000,
    },
  };

  const plan = planAutoGrouping({
    rawTabs,
    tabGroups,
    locale: "en",
    manualUngroupedMap,
    targetWindowId: 1,
    closedTabIds: new Set([4]),
    now,
  });

  assert.equal(plan.suggestions.length, 0);
  assert.deepEqual(plan.staleManualTabIds, []);
});

test("planAutoGrouping clears manual ungroup block when tab navigates to a different groupKey or is re-grouped", () => {
  const tabGroups = [
    { id: 100, windowId: 1, title: "Docs", color: "yellow", collapsed: false },
  ];
  const rawTabs = [
    {
      id: 1,
      windowId: 1,
      groupId: 100,
      status: "complete",
      title: "Existing Notion",
      url: "https://www.notion.so/Existing-0123456789abcdef0123456789abcdef",
      lastAccessed: now - 10_000,
    },
    {
      id: 5,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "Navigated to Notion",
      url: "https://www.notion.so/Nav-cccccccccccccccccccccccccccccccc",
      lastAccessed: now - 5_000,
    },
    {
      id: 7,
      windowId: 1,
      groupId: 100,
      status: "complete",
      title: "Already Regrouped",
      url: "https://github.com/vercel/next.js",
      lastAccessed: now - 4_000,
    },
  ];

  const manualUngroupedMap = {
    // Tab 5 was ungrouped while on github.com, now navigated to notion.so -> should become eligible again
    "5": { groupKey: "host:github.com", at: now - 10_000 },
    // Tab 7 is already inside a group -> should be marked stale
    "7": { groupKey: "host:github.com", at: now - 10_000 },
  };

  const plan = planAutoGrouping({
    rawTabs,
    tabGroups,
    locale: "en",
    manualUngroupedMap,
    targetWindowId: 1,
    now,
  });

  assert.equal(plan.suggestions.length, 1);
  assert.deepEqual(plan.suggestions[0].tabIds, [5]);
  assert.deepEqual(plan.staleManualTabIds.sort(), [5, 7]);
});

test("applyGroupingSuggestionsWithApi handles assign, create, transient drag retries, and per-item resilience", async () => {
  const groupCalls = [];
  const updateCalls = [];
  let assignAttempt = 0;

  const tabsApi = {
    async group(opts) {
      groupCalls.push(opts);
      if (opts.groupId === 100) {
        assignAttempt += 1;
        if (assignAttempt === 1) {
          throw new Error(
            "Tabs cannot be edited right now (user may be dragging a tab)."
          );
        }
        return 100;
      }
      if (opts.tabIds?.includes(99)) {
        throw new Error("Pinned tab cannot be grouped");
      }
      return 300;
    },
  };

  const tabGroupsApi = {
    async update(groupId, props) {
      updateCalls.push({ groupId, ...props });
      return { id: groupId, ...props };
    },
    async get(groupId) {
      const last = [...updateCalls].reverse().find((c) => c.groupId === groupId);
      return last || { id: groupId, title: "" };
    },
  };

  const result = await applyGroupingSuggestionsWithApi(
    [
      {
        type: "assign_to_existing",
        windowId: 1,
        targetGroupId: 100,
        tabIds: [2],
      },
      {
        type: "create_new_group",
        windowId: 1,
        suggestedTitle: "Broken",
        suggestedColor: "red",
        tabIds: [98, 99],
      },
      {
        type: "create_new_group",
        windowId: 1,
        suggestedTitle: "本地开发",
        suggestedColor: "blue",
        tabIds: [3, 4],
      },
    ],
    { tabsApi, tabGroupsApi, retryDelayMs: 5, maxRetries: 2 }
  );

  assert.equal(isTransientTabEditError(new Error("user may be dragging a tab")), true);
  assert.equal(isTransientTabEditError(new Error("Pinned tab error")), false);
  assert.equal(assignAttempt, 2);
  assert.equal(result.groupsAssigned, 1);
  assert.equal(result.groupsCreated, 1);
  assert.deepEqual(result.appliedTabIds, [2, 3, 4]);
  assert.deepEqual(updateCalls, [
    { groupId: 300, title: "本地开发", color: "blue" },
  ]);
});

test("planAutoGrouping creates readable group names from subdomains and tab titles instead of raw domains", () => {
  const rawTabs = [
    {
      id: 11,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "如何写好 PRD - 知乎",
      url: "https://zhuanlan.zhihu.com/p/1001",
      lastAccessed: now - 5_000,
    },
    {
      id: 12,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "有哪些好用的工具？ - 知乎",
      url: "https://www.zhihu.com/question/2002",
      lastAccessed: now - 4_000,
    },
    {
      id: 13,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "核心指标 - 北斗数据",
      url: "https://beidou.meitu-int.com/d/1",
      lastAccessed: now - 3_000,
    },
    {
      id: 14,
      windowId: 1,
      groupId: -1,
      status: "complete",
      title: "看板详情",
      url: "https://beidou.meitu-int.com/d/2",
      lastAccessed: now - 2_000,
    },
  ];

  const plan = planAutoGrouping({
    rawTabs,
    tabGroups: [],
    locale: "zh",
    targetWindowId: 1,
    now,
  });

  const titles = plan.suggestions.map((s) => s.suggestedTitle).sort();
  assert.deepEqual(titles, ["北斗数据", "知乎"]);
});
