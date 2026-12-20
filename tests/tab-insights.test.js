import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDashboardModel,
  computeGroupingSuggestions,
  enrichTabs,
  extractConsensusSiteName,
  extractSiteNameFromTitle,
  formatRelativeTime,
  formatSmartTitle,
  getFriendlyGroupInfo,
  humanizeHostname,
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

test("getFriendlyGroupInfo resolves readable site names, rolls up subdomains, and humanizes unknown hosts", () => {
  // Known sites roll up subdomains to a single canonical groupKey and bilingual label
  const zhihuCol = getFriendlyGroupInfo(
    "https://zhuanlan.zhihu.com/p/12345",
    null,
    "zh",
    "架构设计 - 知乎"
  );
  const zhihuMain = getFriendlyGroupInfo(
    "https://www.zhihu.com/question/67890",
    null,
    "zh",
    "如何学习 - 知乎"
  );
  assert.equal(zhihuCol.groupLabel, "知乎");
  assert.equal(zhihuCol.groupKey, zhihuMain.groupKey);
  assert.equal(
    getFriendlyGroupInfo("https://zhuanlan.zhihu.com/p/12345", null, "en").groupLabel,
    "Zhihu"
  );

  // Distinct services under a shared parent stay distinct while other subdomains roll up
  assert.equal(
    getFriendlyGroupInfo("https://bailian.console.aliyun.com/home", null, "zh").groupLabel,
    "阿里云百炼"
  );
  assert.equal(
    getFriendlyGroupInfo("https://ecs.console.aliyun.com/server/list", null, "zh").groupLabel,
    "阿里云"
  );
  assert.equal(
    getFriendlyGroupInfo("https://ecs.console.aliyun.com/server/list", null, "en").groupLabel,
    "Alibaba Cloud"
  );
  assert.equal(
    getFriendlyGroupInfo("https://chat.deepseek.com/a/chat/1", null, "zh").groupLabel,
    "DeepSeek"
  );
  assert.equal(
    getFriendlyGroupInfo("https://team.feishu.cn/drive/home", null, "zh").groupKey,
    "platform:feishu"
  );

  // Title extraction for unlisted internal & SaaS websites
  assert.equal(
    extractSiteNameFromTitle("核心流量看板 - 北斗数据", "beidou.meitu-int.com"),
    "北斗数据"
  );
  assert.equal(
    extractSiteNameFromTitle("财报解读_东方财富", "stock.eastmoney.com"),
    "东方财富"
  );
  assert.equal(
    extractSiteNameFromTitle("TikHub - Pricing", "tikhub.io"),
    "TikHub"
  );
  // Rejects generic or serial suffixes
  assert.equal(
    extractSiteNameFromTitle("How to Build Agents - Part 2", "blog.example.io"),
    ""
  );
  assert.equal(
    extractSiteNameFromTitle("Cluster List - Dashboard", "console.acme-pay.io"),
    ""
  );
  assert.equal(
    extractSiteNameFromTitle("get_user_info", "code.example.io"),
    ""
  );

  // Humanized hostname fallback preserves brand casing from title and respects hosting suffixes / IPs
  assert.equal(
    humanizeHostname("docuhub.meitu-int.com", "DocuHub PRD"),
    "DocuHub"
  );
  assert.equal(
    humanizeHostname("console.acme-pay.io", "Orders"),
    "Acme Pay"
  );
  assert.equal(
    humanizeHostname("my-blog.vercel.app", "Hello World"),
    "My Blog"
  );
  assert.equal(humanizeHostname("192.168.1.10", "Router Admin"), "192.168.1.10");

  // Consensus extraction across homepage + detail page and common title prefixes
  assert.equal(
    extractConsensusSiteName([
      { displayHost: "beidou.meitu-int.com", rawTitle: "北斗数据 - 一站式数据平台" },
      { displayHost: "beidou.meitu-int.com", rawTitle: "漏斗分析 - 北斗数据" },
    ]),
    "北斗数据"
  );
  assert.equal(
    extractConsensusSiteName([
      { displayHost: "internal.acme.com", rawTitle: "星图平台 流量看板" },
      { displayHost: "internal.acme.com", rawTitle: "星图平台 留存分析" },
    ]),
    "星图平台"
  );
});

test("computeGroupingSuggestions uses readable site names for creating and matching groups without ASCII false positives", () => {
  const now = 1_700_000_000_000;
  const tabGroups = [
    { id: 10, windowId: 1, title: "阿里云", color: "orange", collapsed: false },
    { id: 20, windowId: 1, title: "AI", color: "purple", collapsed: false },
  ];

  const rawTabs = [
    // Existing group 10 ("阿里云")
    {
      id: 1,
      windowId: 1,
      groupId: 10,
      title: "文档中心",
      url: "https://help.aliyun.com/zh/ecs/",
      lastAccessed: now - 10_000,
    },
    // Ungrouped Alibaba Cloud console tab whose title doesn't mention 阿里云 -> should assign to group 10
    {
      id: 2,
      windowId: 1,
      groupId: -1,
      title: "ECS 实例列表",
      url: "https://ecs.console.aliyun.com/server/list",
      lastAccessed: now - 9_000,
    },
    // Existing group 20 ("AI")
    {
      id: 3,
      windowId: 1,
      groupId: 20,
      title: "Claude",
      url: "https://claude.ai/chat/1",
      lastAccessed: now - 8_000,
    },
    // Ungrouped AI Studio tab -> should match group 20 ("AI")
    {
      id: 4,
      windowId: 1,
      groupId: -1,
      title: "Prompt Gallery",
      url: "https://aistudio.google.com/prompts/123",
      lastAccessed: now - 7_000,
    },
    // Ungrouped Gmail tab -> MUST NOT falsely match group "AI" ("gmail" contains "ai")
    {
      id: 5,
      windowId: 1,
      groupId: -1,
      title: "Inbox",
      url: "https://mail.google.com/mail/u/0/#inbox",
      lastAccessed: now - 6_000,
    },
    // Two Bilibili tabs across different subdomains -> single new group named "哔哩哔哩"
    {
      id: 6,
      windowId: 1,
      groupId: -1,
      title: "技术分享视频 - 哔哩哔哩",
      url: "https://www.bilibili.com/video/BV123",
      lastAccessed: now - 5_000,
    },
    {
      id: 7,
      windowId: 1,
      groupId: -1,
      title: "UP 主个人空间 - 哔哩哔哩",
      url: "https://space.bilibili.com/99999",
      lastAccessed: now - 4_000,
    },
    // Two internal tabs across sibling subdomains sharing consensus title brand "北斗数据"
    {
      id: 8,
      windowId: 1,
      groupId: -1,
      title: "核心大盘 - 北斗数据",
      url: "https://beidou.meitu-int.com/dashboard/1",
      lastAccessed: now - 3_000,
    },
    {
      id: 9,
      windowId: 1,
      groupId: -1,
      title: "转化漏斗 - 北斗数据",
      url: "https://beidou-bi.meitu-int.com/chart/2",
      lastAccessed: now - 2_000,
    },
    // Different internal product on same corporate root -> must stay separate from 北斗数据
    {
      id: 10,
      windowId: 1,
      groupId: -1,
      title: "埋点需求 - 大禹平台",
      url: "https://dayu.meitu-int.com/req/1",
      lastAccessed: now - 1_500,
    },
    // Two tabs on unlisted host with conflicting suffixes -> fall back to humanized hostname "Acme Pay"
    {
      id: 11,
      windowId: 1,
      groupId: -1,
      title: "Orders - Q1 Report",
      url: "https://console.acme-pay.io/orders",
      lastAccessed: now - 1_200,
    },
    {
      id: 12,
      windowId: 1,
      groupId: -1,
      title: "Invoices - Billing Export",
      url: "https://console.acme-pay.io/invoices",
      lastAccessed: now - 1_000,
    },
  ];

  const enriched = enrichTabs(rawTabs, { tabGroups, locale: "zh", now });
  const gs = computeGroupingSuggestions(enriched, tabGroups, { locale: "zh" });

  const assignAliyun = gs.suggestions.find(
    (s) => s.type === "assign_to_existing" && s.targetGroupId === 10
  );
  assert.ok(assignAliyun);
  assert.deepEqual(assignAliyun.tabIds, [2]);

  const assignAi = gs.suggestions.find(
    (s) => s.type === "assign_to_existing" && s.targetGroupId === 20
  );
  assert.ok(assignAi);
  assert.deepEqual(assignAi.tabIds, [4]);
  assert.equal(gs.suggestedGroupByTabId["5"], undefined);

  const createBili = gs.suggestions.find(
    (s) => s.type === "create_new_group" && s.suggestedTitle === "哔哩哔哩"
  );
  assert.ok(createBili);
  assert.deepEqual(createBili.tabIds, [6, 7]);

  const createBeidou = gs.suggestions.find(
    (s) => s.type === "create_new_group" && s.suggestedTitle === "北斗数据"
  );
  assert.ok(createBeidou);
  assert.deepEqual(createBeidou.tabIds, [8, 9]);

  const createAcme = gs.suggestions.find(
    (s) => s.type === "create_new_group" && s.suggestedTitle === "Acme Pay"
  );
  assert.ok(createAcme);
  assert.deepEqual(createAcme.tabIds, [11, 12]);
});
