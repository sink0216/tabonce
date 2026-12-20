import {
  DEFAULT_SETTINGS,
  addBypassKeys,
  clearDoneSavedTabs,
  createDefaultStats,
  dismissZombieTab,
  getCleanedZombies,
  getDismissedZombies,
  getSavedTabs,
  getSettings,
  getStats,
  getTabActivity,
  markTabsManuallyUngrouped,
  recordCleanedZombies,
  removeCleanedZombiesByIds,
  removeDismissedZombie,
  removeManualUngroupedTabs,
  removeSavedTab,
  removeSavedTabsByIds,
  saveSettings,
  saveTabsForLater,
  toggleSavedTabDone,
} from "../shared/storage.js";
import {
  resolveTabGroupKey,
  safeGroupColor,
  updateNativeGroupMeta,
} from "../shared/auto-grouper.js";
import {
  CHROME_GROUP_COLORS,
  buildDashboardModel,
  enrichTabs,
  formatRelativeTime,
} from "../shared/tab-insights.js";
import {
  ZOMBIE_RECOVERY_RETENTION_MS,
  buildFaviconCandidates,
  buildTabRestoreSnapshot,
  getRecentCleanedBatch,
  isSafeFaviconUrl,
  mergeCleanedZombies,
  pruneCleanedZombies,
  restoreTabsWithApi,
  suggestNewGroupMeta,
} from "../shared/zombie-recovery.js";
import { applyDocumentI18n, resolveLocale, t } from "../shared/i18n.js";
import {
  getBrowserInfo,
  hasNativeTabGroupsApi,
  openExtensionsPage,
} from "../shared/browser-env.js";

const browserInfo = getBrowserInfo();

const hasExtensionEnv =
  typeof chrome !== "undefined" &&
  Boolean(chrome.tabs?.query) &&
  Boolean(chrome.storage?.local);

const hasTabGroupsApi = hasExtensionEnv && hasNativeTabGroupsApi(chrome);

const VISIBLE_TABS_LIMIT = 8;
const VALID_FILTERS = new Set(["all", "zombie", "duplicate"]);
const isMacPlatform =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");

const nowBase = Date.now();
const HOUR = 3_600_000;
const DAY = 86_400_000;

const demoStore = {
  settings: { ...DEFAULT_SETTINGS },
  stats: { ...createDefaultStats(), todayBlocked: 3, totalBlocked: 19 },
  dismissedZombies: {},
  cleanedZombies: [],
  savedTabs: [
    {
      id: "demo_saved_1",
      url: "https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Audio_API",
      title: "Web Audio API · MDN 参考手册",
      hostname: "developer.mozilla.org",
      platformLabel: "MDN",
      favIconUrl: "",
      savedAt: nowBase - 5 * HOUR,
      done: false,
      doneAt: null,
    },
  ],
  tabGroups: [
    { id: 1001, windowId: 1, title: "文档", color: "yellow", collapsed: false },
    { id: 1002, windowId: 1, title: "Zawa", color: "purple", collapsed: false },
    { id: 1003, windowId: 2, title: "Ashwaka", color: "red", collapsed: false },
  ],
  tabs: [
    {
      id: 101,
      windowId: 1,
      groupId: 1001,
      index: 0,
      title: "Q4 产品方案评审 - 飞书云文档",
      url: "https://example.feishu.cn/docx/AbcDef123456?from=chat",
      active: true,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 60_000,
    },
    {
      id: 102,
      windowId: 1,
      groupId: -1,
      index: 1,
      title: "【商业化】全端免费权益收紧方案 - 飞书云文档",
      url: "https://example.feishu.cn/docx/NewFeishuDoc999",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 3 * HOUR,
    },
    {
      id: 103,
      windowId: 1,
      groupId: 1001,
      index: 2,
      title: "设计系统规范 2.0 | Notion",
      url: "https://www.notion.so/Design-System-0123456789abcdef0123456789abcdef",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 29 * HOUR,
    },
    {
      id: 104,
      windowId: 1,
      groupId: -1,
      index: 3,
      title: "Design System Preview | Notion",
      url: "https://www.notion.so/workspace?p=0123456789abcdef0123456789abcdef",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 2 * HOUR,
    },
    {
      id: 105,
      windowId: 1,
      groupId: 1002,
      index: 4,
      title: "ZAWA UI Kit | Figma",
      url: "https://www.figma.com/design/Xyz987654/TabOnce-UI",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 40 * 60_000,
    },
    {
      id: 106,
      windowId: 1,
      groupId: -1,
      index: 5,
      title: "Zawa 竞品数据分析",
      url: "https://tikhub.io/docs/zawa-demo",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 4 * DAY,
    },
    {
      id: 107,
      windowId: 1,
      groupId: -1,
      index: 6,
      title: "TabOnce 本地预览台",
      url: "http://localhost:5173/demo/preview.html",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 15 * 60_000,
    },
    {
      id: 108,
      windowId: 1,
      groupId: -1,
      index: 7,
      title: "Next.js Dev Server",
      url: "http://localhost:3000/dashboard",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 38 * HOUR,
    },
    {
      id: 109,
      windowId: 2,
      groupId: 1003,
      index: 0,
      title: "收件箱 - Gmail",
      url: "https://mail.google.com/mail/u/0/#inbox",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 50 * 60_000,
    },
    {
      id: 110,
      windowId: 2,
      groupId: -1,
      index: 1,
      title: "GitHub Dashboard",
      url: "https://github.com/",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 2 * HOUR,
    },
    {
      id: 111,
      windowId: 2,
      groupId: -1,
      index: 2,
      title: "某篇忘了关的长文分析 - 知乎",
      url: "https://www.zhihu.com/question/987654321",
      active: false,
      pinned: false,
      audible: false,
      lastAccessed: nowBase - 52 * HOUR,
    },
  ],
  activity: {
    byTabId: {
      "101": { firstSeenAt: nowBase - 2 * DAY, lastAccessedAt: nowBase - 60_000, visitCount: 14 },
      "102": { firstSeenAt: nowBase - 5 * HOUR, lastAccessedAt: nowBase - 3 * HOUR, visitCount: 1 },
      "103": { firstSeenAt: nowBase - 3 * DAY, lastAccessedAt: nowBase - 29 * HOUR, visitCount: 7 },
      "104": { firstSeenAt: nowBase - 4 * HOUR, lastAccessedAt: nowBase - 2 * HOUR, visitCount: 2 },
      "105": { firstSeenAt: nowBase - DAY, lastAccessedAt: nowBase - 40 * 60_000, visitCount: 9 },
      "106": { firstSeenAt: nowBase - 5 * DAY, lastAccessedAt: nowBase - 4 * DAY, visitCount: 1 },
      "107": { firstSeenAt: nowBase - 2 * HOUR, lastAccessedAt: nowBase - 15 * 60_000, visitCount: 11 },
      "108": { firstSeenAt: nowBase - 2 * DAY, lastAccessedAt: nowBase - 38 * HOUR, visitCount: 1 },
      "109": { firstSeenAt: nowBase - DAY, lastAccessedAt: nowBase - 50 * 60_000, visitCount: 6 },
      "110": { firstSeenAt: nowBase - DAY, lastAccessedAt: nowBase - 2 * HOUR, visitCount: 4 },
      "111": { firstSeenAt: nowBase - 3 * DAY, lastAccessedAt: nowBase - 52 * HOUR, visitCount: 1 },
    },
    byKey: {
      "feishu:feishu.cn:docx:AbcDef123456": { totalVisits: 15 },
      "notion:page:0123456789abcdef0123456789abcdef": { totalVisits: 9 },
    },
  },
};

const els = {
  demoModeBadge: document.getElementById("demoModeBadge"),
  brandSubText: document.getElementById("brandSubText"),
  statAttentionBtn: document.getElementById("statAttentionBtn"),
  statAttentionText: document.getElementById("statAttentionText"),
  statBlockedMetric: document.getElementById("statBlockedMetric"),
  statTodayBlocked: document.getElementById("statTodayBlocked"),
  newTabBtn: document.getElementById("newTabBtn"),
  zombieThresholdSelect: document.getElementById("zombieThresholdSelect"),
  languageSelect: document.getElementById("languageSelect"),
  tabGroupsNoticeBanner: document.getElementById("tabGroupsNoticeBanner"),
  tabGroupsNoticeDesc: document.getElementById("tabGroupsNoticeDesc"),
  openExtensionsBtn: document.getElementById("openExtensionsBtn"),
  zombieBanner: document.getElementById("zombieBanner"),
  zombieBannerTitle: document.getElementById("zombieBannerTitle"),
  zombieBannerDesc: document.getElementById("zombieBannerDesc"),
  viewZombiesBtn: document.getElementById("viewZombiesBtn"),
  saveAllZombiesBtn: document.getElementById("saveAllZombiesBtn"),
  cleanLowZombiesBtn: document.getElementById("cleanLowZombiesBtn"),
  duplicateBanner: document.getElementById("duplicateBanner"),
  duplicateBannerTitle: document.getElementById("duplicateBannerTitle"),
  duplicateBannerDesc: document.getElementById("duplicateBannerDesc"),
  viewDuplicatesBtn: document.getElementById("viewDuplicatesBtn"),
  mergeDuplicatesBtn: document.getElementById("mergeDuplicatesBtn"),
  groupSuggestBanner: document.getElementById("groupSuggestBanner"),
  groupSuggestTitle: document.getElementById("groupSuggestTitle"),
  groupSuggestDesc: document.getElementById("groupSuggestDesc"),
  applyAllSuggestBtn: document.getElementById("applyAllSuggestBtn"),
  toggleSuggestDetailsBtn: document.getElementById("toggleSuggestDetailsBtn"),
  groupSuggestList: document.getElementById("groupSuggestList"),
  searchInput: document.getElementById("searchInput"),
  groupBySelect: document.getElementById("groupBySelect"),
  autoGroupToggle: document.getElementById("autoGroupToggle"),
  filterButtons: Array.from(document.querySelectorAll(".seg-btn[data-filter]")),
  filterCountAll: document.getElementById("filterCountAll"),
  filterCountZombie: document.getElementById("filterCountZombie"),
  filterCountDuplicate: document.getElementById("filterCountDuplicate"),
  sortSelect: document.getElementById("sortSelect"),
  groupsGrid: document.getElementById("groupsGrid"),
  groupsEmptyState: document.getElementById("groupsEmptyState"),
  dragDropDock: document.getElementById("dragDropDock"),
  newGroupDropZone: document.getElementById("newGroupDropZone"),
  ungroupDropZone: document.getElementById("ungroupDropZone"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptySub: document.getElementById("emptySub"),
  emptyActions: document.getElementById("emptyActions"),
  emptyRestoreLatestBtn: document.getElementById("emptyRestoreLatestBtn"),
  laterColumn: document.getElementById("laterColumn"),
  savedPendingCount: document.getElementById("savedPendingCount"),
  clearDoneBtn: document.getElementById("clearDoneBtn"),
  savedPendingList: document.getElementById("savedPendingList"),
  savedEmptyState: document.getElementById("savedEmptyState"),
  savedArchiveDetails: document.getElementById("savedArchiveDetails"),
  savedDoneCount: document.getElementById("savedDoneCount"),
  savedDoneList: document.getElementById("savedDoneList"),
  undoToast: document.getElementById("undoToast"),
  undoToastDot: document.getElementById("undoToastDot"),
  undoToastText: document.getElementById("undoToastText"),
  undoToastCountdown: document.getElementById("undoToastCountdown"),
  undoToastBtn: document.getElementById("undoToastBtn"),
  undoToastBtnLabel: document.getElementById("undoToastBtnLabel"),
  undoToastKbd: document.getElementById("undoToastKbd"),
  undoToastCloseBtn: document.getElementById("undoToastCloseBtn"),
  openGuideLink: document.getElementById("openGuideLink"),
  settingsMenuWrap: document.getElementById("settingsMenuWrap"),
  settingsMenuBtn: document.getElementById("settingsMenuBtn"),
  settingsPopover: document.getElementById("settingsPopover"),
  insightsDock: document.getElementById("insightsDock"),
  floatingTooltip: document.getElementById("floatingTooltip"),
};

const state = {
  filter: "all",
  sort: "count",
  query: "",
  groupBy: "browser_group",
  expandedGroups: new Set(),
  settings: { ...DEFAULT_SETTINGS },
  stats: createDefaultStats(),
  tabGroups: [],
  tabGroupsApiAvailable: true,
  locale: resolveLocale("auto"),
  enrichedTabs: [],
  model: null,
  savedTabs: [],
  cleanedZombies: [],
  zombieExpiryTimer: null,
  undoEntry: null,
  undoExpiresAt: 0,
  undoDurationMs: 6000,
  undoTimer: null,
  undoCountdownInterval: null,
  undoHovered: false,
  pendingFocusSaved: false,
  gridColCount: 2,
  draggingTab: null,
  pendingRefreshAfterDrag: false,
  editingGroupId: null,
  pendingRefreshAfterEdit: false,
  lastAppliedLocale: null,
  pendingRefreshAfterSelect: false,
  suggestExpanded: false,
  originFavicons: new Map(),
};

function computeGridColumnCount() {
  const containerWidth =
    els.groupsGrid?.clientWidth ||
    Math.max(320, (window.innerWidth || 1200) - 380);
  if (containerWidth >= 1100) return 3;
  if (containerWidth >= 700) return 2;
  return 1;
}

function parseFilterFromHash() {
  const hash = window.location.hash || "";
  const match = hash.match(/filter=([a-z]+)/i);
  if (match && VALID_FILTERS.has(match[1])) {
    state.filter = match[1];
  }
  if (/focus=saved/i.test(hash)) {
    state.pendingFocusSaved = true;
  }
}

let highlightTimer = null;
function focusSavedColumn() {
  if (!els.laterColumn) return;
  els.laterColumn.scrollIntoView({ behavior: "smooth", block: "nearest" });
  els.laterColumn.classList.add("is-highlighted");
  if (highlightTimer) clearTimeout(highlightTimer);
  highlightTimer = setTimeout(() => {
    els.laterColumn.classList.remove("is-highlighted");
  }, 1200);
}

function syncZombieExpiryTimer() {
  if (state.zombieExpiryTimer) {
    clearTimeout(state.zombieExpiryTimer);
    state.zombieExpiryTimer = null;
  }
  const latest = getRecentCleanedBatch(state.cleanedZombies);
  if (!latest) return;
  const remainingMs = Math.max(
    150,
    latest.cleanedAt + ZOMBIE_RECOVERY_RETENTION_MS - Date.now() + 120
  );
  state.zombieExpiryTimer = setTimeout(() => {
    state.zombieExpiryTimer = null;
    state.cleanedZombies = pruneCleanedZombies(state.cleanedZombies);
    if (!hasExtensionEnv) {
      demoStore.cleanedZombies = state.cleanedZombies;
    }
    if (state.model) {
      renderGroups();
    }
    syncZombieExpiryTimer();
  }, remainingMs);
}

function getGroupInitial(label) {
  const trimmed = (label || "?").trim();
  return trimmed ? trimmed[0].toUpperCase() : "?";
}

async function fetchSnapshot() {
  if (!hasExtensionEnv) {
    els.demoModeBadge.hidden = false;
    return {
      settings: demoStore.settings,
      stats: demoStore.stats,
      rawTabs: demoStore.tabs,
      tabGroups: demoStore.tabGroups,
      tabGroupsApiAvailable: true,
      activity: demoStore.activity,
      dismissedZombies: demoStore.dismissedZombies,
      savedTabs: demoStore.savedTabs,
      cleanedZombies: pruneCleanedZombies(demoStore.cleanedZombies),
    };
  }

  els.demoModeBadge.hidden = true;
  const tabGroupsPromise = hasTabGroupsApi
    ? chrome.tabGroups.query({}).catch(() => [])
    : Promise.resolve([]);

  const [
    settings,
    stats,
    rawTabs,
    tabGroups,
    activity,
    dismissedZombies,
    savedTabs,
    cleanedZombies,
  ] = await Promise.all([
    getSettings(),
    getStats(),
    chrome.tabs.query({}),
    tabGroupsPromise,
    getTabActivity(),
    getDismissedZombies(),
    getSavedTabs(),
    getCleanedZombies(),
  ]);

  return {
    settings,
    stats,
    rawTabs,
    tabGroups,
    tabGroupsApiAvailable: hasTabGroupsApi,
    activity,
    dismissedZombies,
    savedTabs,
    cleanedZombies,
  };
}

async function refreshData() {
  if (state.draggingTab) {
    state.pendingRefreshAfterDrag = true;
    return;
  }
  const snap = await fetchSnapshot();
  state.settings = snap.settings;
  state.locale = resolveLocale(snap.settings.language || "auto");
  state.stats = snap.stats;
  state.tabGroups = snap.tabGroups || [];
  state.tabGroupsApiAvailable = Boolean(snap.tabGroupsApiAvailable);
  state.savedTabs = snap.savedTabs;
  state.cleanedZombies = snap.cleanedZombies || [];
  if (
    state.undoEntry?.isZombieUndo &&
    Array.isArray(state.undoEntry.cleanedIds) &&
    state.undoEntry.cleanedIds.length > 0
  ) {
    const liveCleanedIds = new Set(state.cleanedZombies.map((i) => i.id));
    const stillPresent = state.undoEntry.cleanedIds.some((id) =>
      liveCleanedIds.has(id)
    );
    if (!stillPresent) {
      hideUndoToast();
    }
  }
  state.enrichedTabs = enrichTabs(snap.rawTabs, {
    activity: snap.activity,
    dismissedZombies: snap.dismissedZombies,
    zombieThresholdHours: snap.settings.zombieThresholdHours,
    tabGroups: state.tabGroups,
    locale: state.locale,
    now: Date.now(),
  });

  // 收集当前存活标签页的有效站点图标，供同源休眠/丢弃标签共享兜底
  const nextOriginFavicons = new Map();
  for (const item of [...state.enrichedTabs, ...(state.savedTabs || [])]) {
    if (!item || !isSafeFaviconUrl(item.favIconUrl) || !item.url) continue;
    try {
      const origin = new URL(item.url).origin;
      if (origin && origin !== "null" && !nextOriginFavicons.has(origin)) {
        nextOriginFavicons.set(origin, item.favIconUrl);
      }
    } catch {
      // ignore invalid URL
    }
  }
  state.originFavicons = nextOriginFavicons;

  const savedGroupBy = snap.settings.dashboardGroupBy || "auto";
  if (savedGroupBy === "browser_group" || savedGroupBy === "domain") {
    state.groupBy = savedGroupBy;
  } else {
    const hasNativeGroups =
      state.tabGroups.length > 0 ||
      state.enrichedTabs.some((t) => t.tabGroupId >= 0);
    const canUseBrowserGroups =
      !hasExtensionEnv || state.tabGroupsApiAvailable || hasNativeGroups;
    state.groupBy = canUseBrowserGroups ? "browser_group" : "domain";
  }

  renderAll();
}

function renderAll() {
  if (state.lastAppliedLocale !== state.locale) {
    applyDocumentI18n(state.locale);
    state.lastAppliedLocale = state.locale;
  }
  state.model = buildDashboardModel(state.enrichedTabs, {
    filter: state.filter,
    sort: state.sort,
    query: state.query,
    groupBy: state.groupBy,
    tabGroups: state.tabGroups,
    locale: state.locale,
  });

  renderHeader();
  renderBanners();
  renderToolbar();
  renderGroups();
  renderSavedSidebar();
  syncZombieExpiryTimer();
}

function renderHeader() {
  const locale = state.locale;
  const { summary } = state.model;
  const blockedToday = state.stats.todayBlocked || 0;
  const attentionCount = summary.zombieCount + summary.duplicateExtraCount;

  if (els.statAttentionBtn && els.statAttentionText) {
    els.statAttentionBtn.hidden = attentionCount === 0;
    if (attentionCount > 0) {
      els.statAttentionText.textContent = t(
        "dashStatAttention",
        { count: attentionCount },
        locale
      );
    }
  }

  els.statTodayBlocked.textContent = String(blockedToday);
  els.statBlockedMetric?.classList.toggle("is-zero", blockedToday === 0);
  if (els.settingsMenuBtn) {
    els.settingsMenuBtn.setAttribute("data-tooltip", t("dashMenuTitle", {}, locale));
  }
  if (els.saveAllZombiesBtn) {
    els.saveAllZombiesBtn.setAttribute("data-tooltip", t("dashZombieSaveAllBtn", {}, locale));
  }

  const nextThreshold = String(state.settings.zombieThresholdHours || 24);
  if (els.zombieThresholdSelect.value !== nextThreshold) {
    els.zombieThresholdSelect.value = nextThreshold;
  }
  const nextLanguage = state.settings.language || "auto";
  if (els.languageSelect && els.languageSelect.value !== nextLanguage) {
    els.languageSelect.value = nextLanguage;
  }

  const parts = [t("dashSubSummary", { total: summary.totalTabs }, locale)];
  if (summary.totalWindows > 1) {
    parts.push(t("dashSubWindows", { count: summary.totalWindows }, locale));
  }
  if (summary.nativeGroupCount > 0) {
    parts.push(t("dashSubGroups", { count: summary.nativeGroupCount }, locale));
  }
  els.brandSubText.textContent = parts.join(" · ");
}

function renderBanners() {
  const locale = state.locale;
  const { summary } = state.model;

  if (els.tabGroupsNoticeBanner) {
    const showNotice = hasExtensionEnv && !state.tabGroupsApiAvailable;
    els.tabGroupsNoticeBanner.hidden = !showNotice;
    if (showNotice) {
      if (els.tabGroupsNoticeDesc) {
        els.tabGroupsNoticeDesc.textContent = browserInfo.canOpenExtensionsPage
          ? t(
              "dashPermBannerDesc",
              { extensionsUrl: browserInfo.extensionsUrl },
              locale
            )
          : t("dashPermBannerDescFirefox", {}, locale);
      }
      if (els.openExtensionsBtn) {
        els.openExtensionsBtn.hidden = !browserInfo.canOpenExtensionsPage;
      }
    }
  }

  if (summary.zombieCount > 0) {
    els.zombieBanner.hidden = false;
    els.zombieBannerTitle.textContent = t(
      "dashZombieTitle",
      { count: summary.zombieCount },
      locale
    );
    const zombieTip =
      summary.highConfidenceZombieCount > 0
        ? t("dashZombieDescMixed", { high: summary.highConfidenceZombieCount }, locale)
        : t("dashZombieDescFreq", {}, locale);
    if (els.zombieBannerDesc) {
      els.zombieBannerDesc.textContent = zombieTip;
    }
    if (els.viewZombiesBtn) {
      els.viewZombiesBtn.setAttribute(
        "data-tooltip",
        `${t("dashZombieViewBtn", {}, locale)} · ${zombieTip}`
      );
    }
    if (summary.highConfidenceZombieCount > 0) {
      els.cleanLowZombiesBtn.hidden = false;
      els.cleanLowZombiesBtn.textContent = t(
        "dashZombieCleanLowBtn",
        { count: summary.highConfidenceZombieCount },
        locale
      );
    } else {
      els.cleanLowZombiesBtn.hidden = true;
    }
  } else {
    els.zombieBanner.hidden = true;
  }

  if (summary.duplicateExtraCount > 0) {
    els.duplicateBanner.hidden = false;
    els.duplicateBannerTitle.textContent = t(
      "dashDupeTitle",
      {
        groups: summary.duplicateGroupCount,
        extras: summary.duplicateExtraCount,
      },
      locale
    );
    const dupeTip = t(
      "dashDupeDesc",
      {
        groups: summary.duplicateGroupCount,
        extras: summary.duplicateExtraCount,
      },
      locale
    );
    if (els.duplicateBannerDesc) {
      els.duplicateBannerDesc.textContent = dupeTip;
    }
    if (els.viewDuplicatesBtn) {
      els.viewDuplicatesBtn.setAttribute(
        "data-tooltip",
        `${t("dashDupeViewBtn", {}, locale)} · ${dupeTip}`
      );
    }
  } else {
    els.duplicateBanner.hidden = true;
  }

  const gs = state.model.groupingSuggestions;
  const canSuggestGrouping = !hasExtensionEnv || state.tabGroupsApiAvailable;
  if (canSuggestGrouping && gs && gs.suggestions.length > 0) {
    els.groupSuggestBanner.hidden = false;
    const totalAffected = gs.suggestions.reduce(
      (sum, s) => sum + s.tabIds.length,
      0
    );
    els.groupSuggestTitle.textContent = t(
      "dashSuggestTitle",
      { count: totalAffected },
      locale
    );
    const parts = [];
    if (gs.assignCount > 0) {
      parts.push(
        t("dashSuggestAssignPart", { count: gs.assignCount }, locale)
      );
    }
    if (gs.createCount > 0) {
      parts.push(
        t("dashSuggestCreatePart", { count: gs.createCount }, locale)
      );
    }
    const suggestTip = t("dashSuggestDesc", { parts: parts.join(" · ") }, locale);
    if (els.groupSuggestDesc) {
      els.groupSuggestDesc.textContent = suggestTip;
    }

    els.groupSuggestList.hidden = !state.suggestExpanded;
    if (els.toggleSuggestDetailsBtn) {
      els.toggleSuggestDetailsBtn.setAttribute(
        "aria-expanded",
        String(Boolean(state.suggestExpanded))
      );
      els.toggleSuggestDetailsBtn.setAttribute(
        "data-tooltip",
        `${t(state.suggestExpanded ? "dashSuggestCollapse" : "dashSuggestExpand", {}, locale)} · ${suggestTip}`
      );
    }

    els.groupSuggestList.innerHTML = "";
    for (const s of gs.suggestions) {
      const row = document.createElement("div");
      row.className = "suggest-row";

      const info = document.createElement("div");
      info.className = "suggest-info";

      const titleLine = document.createElement("div");
      titleLine.className = "suggest-title-line";

      const color = safeGroupColor(
        s.type === "assign_to_existing" ? s.targetGroupColor : s.suggestedColor
      );
      const dot = document.createElement("span");
      dot.className = `cg-dot cg-${color}`;

      const targetText = document.createElement("span");
      targetText.className = "suggest-target";
      targetText.textContent =
        s.type === "assign_to_existing"
          ? t("dashSuggestAssignTo", { title: s.targetGroupTitle }, locale)
          : t("dashSuggestCreateNew", { title: s.suggestedTitle }, locale);

      const countBadge = document.createElement("span");
      countBadge.className = "count-badge";
      countBadge.textContent = t(
        "dashSuggestCount",
        { count: s.tabIds.length },
        locale
      );

      titleLine.append(dot, targetText, countBadge);

      const desc = document.createElement("div");
      desc.className = "suggest-desc";
      const sampleTitles = s.tabs
        .slice(0, 2)
        .map((tab) => tab.cleanTitle)
        .join(locale === "en" ? ", " : "、");
      desc.textContent = `${s.reason} · ${sampleTitles}`;

      info.append(titleLine, desc);

      const applyBtn = document.createElement("button");
      applyBtn.type = "button";
      applyBtn.className = "mac-btn";
      applyBtn.textContent = t("dashSuggestApply", {}, locale);
      applyBtn.addEventListener("click", () => applyGroupingSuggestion(s));

      row.append(info, applyBtn);
      els.groupSuggestList.appendChild(row);
    }
  } else {
    els.groupSuggestBanner.hidden = true;
    if (els.groupSuggestList) {
      els.groupSuggestList.hidden = true;
    }
  }

  if (els.insightsDock) {
    const hasAnyInsight =
      !els.zombieBanner.hidden ||
      !els.duplicateBanner.hidden ||
      !els.groupSuggestBanner.hidden;
    els.insightsDock.hidden = !hasAnyInsight;
  }
}

function renderToolbar() {
  const { summary } = state.model;
  els.filterCountAll.textContent = String(summary.totalTabs);
  els.filterCountZombie.textContent = String(summary.zombieCount);
  els.filterCountDuplicate.textContent = String(summary.duplicateExtraCount);

  for (const btn of els.filterButtons) {
    btn.classList.toggle("is-active", btn.dataset.filter === state.filter);
  }
  if (els.groupBySelect && els.groupBySelect.value !== state.groupBy) {
    els.groupBySelect.value = state.groupBy;
  }
  const nextAutoGroup = Boolean(state.settings.autoGroupEnabled);
  if (els.autoGroupToggle && els.autoGroupToggle.checked !== nextAutoGroup) {
    els.autoGroupToggle.checked = nextAutoGroup;
  }
  if (els.sortSelect.value !== state.sort) {
    els.sortSelect.value = state.sort;
  }
}

function getFaviconToneIndex(seed) {
  const str = String(seed || "");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash % 6;
}

function getOriginFaviconFallback(pageUrl) {
  if (!pageUrl || !state.originFavicons?.size) return "";
  try {
    const origin = new URL(pageUrl).origin;
    return state.originFavicons.get(origin) || "";
  } catch {
    return "";
  }
}

function createFaviconElement({ favIconUrl, pageUrl = "", fallbackText }) {
  const wrap = document.createElement("span");
  wrap.className = "tab-favicon-wrap";
  const fallbackChar = getGroupInitial(fallbackText);
  const toneClass = `fav-tone-${getFaviconToneIndex(fallbackText)}`;

  const showMonogram = () => {
    wrap.textContent = fallbackChar;
    wrap.classList.add("is-monogram", toneClass);
  };

  const canUseChromeFaviconApi =
    hasExtensionEnv &&
    browserInfo.id !== "firefox" &&
    typeof chrome?.runtime?.getURL === "function";

  const candidates = hasExtensionEnv
    ? buildFaviconCandidates({
        favIconUrl,
        pageUrl,
        originFaviconUrl: getOriginFaviconFallback(pageUrl),
        runtimeGetUrl: canUseChromeFaviconApi
          ? (p) => chrome.runtime.getURL(p)
          : null,
        size: 32,
      })
    : isSafeFaviconUrl(favIconUrl)
      ? [favIconUrl]
      : [];

  if (candidates.length === 0) {
    showMonogram();
    return wrap;
  }

  let idx = 0;
  const img = document.createElement("img");
  img.className = "tab-favicon";
  img.alt = "";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";

  const tryNext = () => {
    idx += 1;
    if (idx < candidates.length) {
      img.src = candidates[idx];
    } else {
      img.remove();
      showMonogram();
    }
  };

  img.addEventListener("error", tryNext);
  img.addEventListener("load", () => {
    if (img.naturalWidth === 0 || img.naturalHeight === 0) {
      tryNext();
    }
  });

  img.src = candidates[0];
  wrap.appendChild(img);
  return wrap;
}

function createTagPill(text, variant = "") {
  const span = document.createElement("span");
  span.className = variant ? `tab-tag ${variant}` : "tab-tag";
  span.textContent = text;
  return span;
}

const ICONS = {
  plus: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3.25V12.75M3.25 8H12.75" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg>',
  collapseSidebar:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2.2" stroke="currentColor" stroke-width="1.35"/><path d="M6 2.5V13.5" stroke="currentColor" stroke-width="1.35"/><path d="M11.2 6.2L9.2 8L11.2 9.8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  expandSidebar:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2.2" stroke="currentColor" stroke-width="1.35"/><path d="M6 2.5V13.5" stroke="currentColor" stroke-width="1.35"/><path d="M9.4 6.2L11.4 8L9.4 9.8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ungroup:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2.2" y="2.2" width="5.2" height="5.2" rx="1.2" stroke="currentColor" stroke-width="1.35"/><rect x="8.6" y="8.6" width="5.2" height="5.2" rx="1.2" stroke="currentColor" stroke-width="1.35"/><path d="M10.2 3.2H12.8V5.8M5.8 12.8H3.2V10.2" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  makeGroup:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.2 4.6C2.2 3.72 2.92 3 3.8 3H6.4L7.7 4.4H12.2C13.08 4.4 13.8 5.12 13.8 6V11.6C13.8 12.48 13.08 13.2 12.2 13.2H3.8C2.92 13.2 2.2 12.48 2.2 11.6V4.6Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><path d="M8 6.8V10.8M6 8.8H10" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>',
  trash:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 4.5H13M6.2 4.5V3.1C6.2 2.66 6.56 2.3 7 2.3H9C9.44 2.3 9.8 2.66 9.8 3.1V4.5M4.5 4.5L5.1 12.4C5.15 13.08 5.72 13.6 6.4 13.6H9.6C10.28 13.6 10.85 13.08 10.9 12.4L11.5 4.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bookmark:
    '<svg width="13.5" height="13.5" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.2 2.6C4.2 2.27 4.47 2 4.8 2H11.2C11.53 2 11.8 2.27 11.8 2.6V13.7L8 11.15L4.2 13.7V2.6Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>',
  close:
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  keep:
    '<svg width="13.5" height="13.5" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.7" stroke="currentColor" stroke-width="1.35"/><path d="M5.6 8.1L7.25 9.75L10.5 6.3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check:
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.4 8.3L6.6 11.5L12.6 4.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  restore:
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 6.5H10C11.66 6.5 13 7.84 13 9.5C13 11.16 11.66 12.5 10 12.5H6.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M5.7 4.2L3.3 6.5L5.7 8.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  assignArrow:
    '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11.5L11.5 4.5M6.2 4.5H11.5V9.8" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dragGrip:
    '<svg width="10" height="14" viewBox="0 0 10 14" fill="none" aria-hidden="true"><circle cx="3" cy="3" r="1.1" fill="currentColor"/><circle cx="7" cy="3" r="1.1" fill="currentColor"/><circle cx="3" cy="7" r="1.1" fill="currentColor"/><circle cx="7" cy="7" r="1.1" fill="currentColor"/><circle cx="3" cy="11" r="1.1" fill="currentColor"/><circle cx="7" cy="11" r="1.1" fill="currentColor"/></svg>',
};

let activeDropTarget = null;
let activeMergeRow = null;

function setActiveDropTarget(el) {
  if (el && activeMergeRow) {
    activeMergeRow.classList.remove("is-merge-drop-over");
    activeMergeRow = null;
  }
  if (activeDropTarget === el) return;
  if (activeDropTarget) {
    activeDropTarget.classList.remove("is-drop-over");
  }
  activeDropTarget = el;
  if (activeDropTarget) {
    activeDropTarget.classList.add("is-drop-over");
  }
}

function setActiveMergeRow(row) {
  if (row && activeDropTarget) {
    activeDropTarget.classList.remove("is-drop-over");
    activeDropTarget = null;
  }
  if (activeMergeRow === row) return;
  if (activeMergeRow) {
    activeMergeRow.classList.remove("is-merge-drop-over");
  }
  activeMergeRow = row;
  if (activeMergeRow) {
    activeMergeRow.classList.add("is-merge-drop-over");
  }
}

function isElementMostlyInViewport(el) {
  if (!el || !el.isConnected) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  return rect.top >= -12 && rect.bottom <= vh + 12;
}

function clearDragState() {
  setActiveDropTarget(null);
  setActiveMergeRow(null);
  document.body.classList.remove("is-dragging-tab");
  for (const el of document.querySelectorAll(
    ".tab-row.is-dragging, .tab-row.is-merge-drop-over, .group-card.is-drop-ready, .group-card.is-drop-over, .new-group-drop-card.is-drop-ready, .new-group-drop-card.is-drop-over"
  )) {
    el.classList.remove(
      "is-dragging",
      "is-merge-drop-over",
      "is-drop-ready",
      "is-drop-over"
    );
  }
  if (els.newGroupDropZone) {
    els.newGroupDropZone.hidden = true;
    els.newGroupDropZone.classList.remove("is-drop-over");
  }
  if (els.ungroupDropZone) {
    els.ungroupDropZone.hidden = true;
    els.ungroupDropZone.classList.remove("is-drop-over");
  }
  if (els.dragDropDock) {
    els.dragDropDock.hidden = true;
  }
  if (els.laterColumn) {
    els.laterColumn.classList.remove("is-drop-ready", "is-drop-over");
  }
  const shouldRefresh = state.pendingRefreshAfterDrag;
  state.draggingTab = null;
  state.pendingRefreshAfterDrag = false;
  if (shouldRefresh) {
    refreshData().catch(() => {});
  }
}

function beginTabDrag(tab, row, e) {
  hideFloatingTooltip();
  const sourceNativeGroupId =
    typeof tab.tabGroupId === "number" && tab.tabGroupId >= 0
      ? tab.tabGroupId
      : -1;
  const nativeMeta =
    sourceNativeGroupId !== -1
      ? state.tabGroups.find((g) => g.id === sourceNativeGroupId)
      : null;

  state.draggingTab = {
    tab,
    sourceNativeGroupId,
    sourceWindowId: tab.windowId,
    sourceGroupTitle: nativeMeta?.title || "",
    sourceGroupColor: nativeMeta?.color || tab.tabGroupColor || "grey",
  };

  if (e?.dataTransfer) {
    e.dataTransfer.effectAllowed = "move";
    try {
      e.dataTransfer.setData("text/plain", String(tab.id));
    } catch {
      // ignore
    }
  }

  row.classList.add("is-dragging");
  document.body.classList.add("is-dragging-tab");

  let hasUngroupCard = false;
  for (const card of els.groupsGrid.querySelectorAll(".group-card")) {
    const kind = card.dataset.dropKind;
    if (kind === "ungroup") {
      hasUngroupCard = true;
      if (sourceNativeGroupId !== -1) {
        card.classList.add("is-drop-ready");
      }
    } else if (kind === "native_group") {
      const targetId = Number(card.dataset.dropGroupId);
      if (targetId !== sourceNativeGroupId) {
        card.classList.add("is-drop-ready");
      }
    }
  }

  const inlineNewGroupCard = els.groupsGrid.querySelector(
    ".new-group-drop-card"
  );
  if (inlineNewGroupCard) {
    inlineNewGroupCard.classList.add("is-drop-ready");
  }

  const canCreateGroup = !hasExtensionEnv || state.tabGroupsApiAvailable;
  const showFloatingNewGroup =
    canCreateGroup &&
    (!inlineNewGroupCard || !isElementMostlyInViewport(inlineNewGroupCard));
  const showFloatingUngroup = sourceNativeGroupId !== -1 && !hasUngroupCard;

  if (els.newGroupDropZone) {
    els.newGroupDropZone.hidden = !showFloatingNewGroup;
  }
  if (els.ungroupDropZone) {
    els.ungroupDropZone.hidden = !showFloatingUngroup;
  }
  if (els.dragDropDock) {
    els.dragDropDock.hidden = !(showFloatingNewGroup || showFloatingUngroup);
  }
  if (els.laterColumn && tab.url) {
    els.laterColumn.classList.add("is-drop-ready");
  }
}

function setTooltip(el, text, align = "right") {
  if (!text) return;
  el.setAttribute("aria-label", text);
  el.setAttribute("data-tooltip", text);
  if (align === "center") {
    el.setAttribute("data-tooltip-align", "center");
  }
}

function renderTabRow(tab) {
  const locale = state.locale;
  const canDrag = state.groupBy === "browser_group" && !tab.pinned;
  const row = document.createElement("div");
  row.className = "tab-row";
  if (tab.active) row.classList.add("is-active-tab");
  if (tab.zombieLevel) row.classList.add("is-zombie");
  if (canDrag) {
    row.draggable = true;
    row.classList.add("is-draggable");
  }

  const main = document.createElement("div");
  main.className = "tab-main";
  main.title = tab.zombieReason ? `${tab.url}\n${tab.zombieReason}` : tab.url;
  if (canDrag) {
    const grip = document.createElement("span");
    grip.className = "tab-drag-grip";
    grip.setAttribute("aria-hidden", "true");
    grip.innerHTML = ICONS.dragGrip;
    main.appendChild(grip);
  }
  main.appendChild(
    createFaviconElement({
      favIconUrl: tab.favIconUrl,
      pageUrl: tab.url,
      fallbackText: tab.displayHost || tab.cleanTitle,
    })
  );

  const info = document.createElement("div");
  info.className = "tab-info";

  const titleLine = document.createElement("div");
  titleLine.className = "tab-title-line";

  const titleEl = document.createElement("span");
  titleEl.className = "tab-title";
  titleEl.textContent = tab.cleanTitle;
  titleLine.appendChild(titleEl);

  if (
    state.groupBy !== "browser_group" &&
    tab.tabGroupId != null &&
    tab.tabGroupId !== -1
  ) {
    const gPill = document.createElement("span");
    gPill.className = `cg-pill cg-${safeGroupColor(tab.tabGroupColor)}`;
    const gDot = document.createElement("span");
    gDot.className = `cg-dot cg-${safeGroupColor(tab.tabGroupColor)}`;
    gPill.append(gDot, document.createTextNode(tab.tabGroupTitle));
    titleLine.appendChild(gPill);
  }

  // Pick at most ONE clean minimalist semantic status (Shazam/Apple restraint)
  let primaryStatus = null;
  if (tab.duplicateCount > 1) {
    primaryStatus = {
      text: tab.isDuplicatePrimary
        ? t("dashTagPrimaryDupe", { count: tab.duplicateCount }, locale)
        : t("dashTagExtraDupe", {}, locale),
      variant: "is-blue",
    };
  } else if (tab.zombieLevel === "high") {
    primaryStatus = {
      text: t("dashTagZombieHigh", {}, locale),
      variant: "is-amber",
    };
  } else if (tab.zombieLevel === "medium") {
    primaryStatus = {
      text: t("dashTagZombieMed", {}, locale),
      variant: "is-muted",
    };
  } else if (tab.audible) {
    primaryStatus = {
      text: t("dashTagAudible", {}, locale),
      variant: "is-green",
    };
  } else if (tab.pinned) {
    primaryStatus = {
      text: t("dashTagPinned", {}, locale),
      variant: "is-muted",
    };
  } else if (tab.isLocalhost && tab.port) {
    primaryStatus = {
      text: `:${tab.port}`,
      variant: "is-blue",
    };
  }

  const metaLine = document.createElement("div");
  metaLine.className = "tab-meta-line";
  const metaParts = [
    t("dashMetaLastSeen", { time: tab.relativeLastAccessed }, locale),
    t("dashMetaVisits", { count: tab.historyVisits }, locale),
  ];
  if (state.model.summary.totalWindows > 1) {
    metaParts.push(t("dashMetaWindow", { index: tab.windowIndex }, locale));
  }
  metaLine.textContent = metaParts.join(" · ");

  info.append(titleLine, metaLine);
  main.appendChild(info);

  const actions = document.createElement("div");
  actions.className = "tab-actions";

  if (primaryStatus) {
    const statusEl = document.createElement("span");
    statusEl.className = `tab-status ${primaryStatus.variant}`;
    statusEl.textContent = primaryStatus.text;
    actions.appendChild(statusEl);
  }

  const quickSuggest =
    tab.tabGroupId === -1
      ? state.model?.groupingSuggestions?.suggestedGroupByTabId?.[String(tab.id)]
      : null;
  if (quickSuggest) {
    const assignBtn = document.createElement("button");
    assignBtn.type = "button";
    assignBtn.className = "row-assign-btn";
    assignBtn.innerHTML = ICONS.assignArrow;
    const assignLabel = document.createElement("span");
    assignLabel.textContent = quickSuggest.title;
    assignBtn.appendChild(assignLabel);
    setTooltip(
      assignBtn,
      t("dashRowAssignTo", { title: quickSuggest.title }, locale)
    );
    assignBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      applyGroupingSuggestion({
        type: "assign_to_existing",
        windowId: tab.windowId,
        targetGroupId: quickSuggest.groupId,
        targetGroupTitle: quickSuggest.title,
        targetGroupColor: quickSuggest.color,
        tabIds: [tab.id],
      });
    });
    actions.appendChild(assignBtn);
  }

  if (tab.zombieLevel) {
    const keepBtn = document.createElement("button");
    keepBtn.type = "button";
    keepBtn.className = "row-icon-btn is-keep";
    keepBtn.innerHTML = ICONS.keep;
    setTooltip(
      keepBtn,
      `${t("dashRowKeep", {}, locale)} · ${t("dashRowKeepTitle", {}, locale)}`
    );
    keepBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dismissZombie(tab);
    });
    actions.appendChild(keepBtn);
  }

  const laterBtn = document.createElement("button");
  laterBtn.type = "button";
  laterBtn.className = "row-icon-btn is-later";
  laterBtn.innerHTML = ICONS.bookmark;
  setTooltip(laterBtn, t("dashRowLaterTitle", {}, locale));
  laterBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    saveAndCloseTabs([tab], t("dashToastSavedAndClosed", {}, locale));
  });

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "row-icon-btn is-close";
  closeBtn.innerHTML = ICONS.close;
  setTooltip(closeBtn, t("dashRowClose", {}, locale));
  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeTabsWithUndo(
      [tab],
      t("dashToastClosedOne", { title: tab.cleanTitle }, locale),
      { zombieSource: "close_single" }
    );
  });

  actions.append(laterBtn, closeBtn);
  row.append(main, actions);

  row.addEventListener("click", () => focusTab(tab));

  if (canDrag) {
    row.addEventListener("dragstart", (e) => {
      if (e.target?.closest?.("button")) {
        e.preventDefault();
        return;
      }
      beginTabDrag(tab, row, e);
    });
    row.addEventListener("dragend", () => {
      clearDragState();
    });

    // 在「未分组」内拖到另一未分组标签上，可直接合并新建分组
    const canMergeWithUngrouped =
      tab.tabGroupId === -1 &&
      (!hasExtensionEnv || state.tabGroupsApiAvailable);
    if (canMergeWithUngrouped) {
      const mergeHint = document.createElement("span");
      mergeHint.className = "tab-merge-hint";
      mergeHint.setAttribute("aria-hidden", "true");
      mergeHint.textContent = t("dashDragMergeNewGroupHint", {}, locale);
      row.appendChild(mergeHint);

      row.addEventListener("dragover", (e) => {
        const drag = state.draggingTab;
        if (
          !drag ||
          drag.tab.id === tab.id ||
          drag.sourceNativeGroupId !== -1
        ) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        setActiveMergeRow(row);
      });

      row.addEventListener("dragleave", (e) => {
        if (activeMergeRow === row && !row.contains(e.relatedTarget)) {
          setActiveMergeRow(null);
        }
      });

      row.addEventListener("drop", (e) => {
        const drag = state.draggingTab;
        if (
          !drag ||
          drag.tab.id === tab.id ||
          drag.sourceNativeGroupId !== -1
        ) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        const capturedDrag = { ...drag };
        const targetEntry = {
          tab,
          sourceNativeGroupId: -1,
          sourceWindowId: tab.windowId,
          sourceGroupTitle: "",
          sourceGroupColor: "",
        };
        clearDragState();
        createNewGroupFromDrag([targetEntry, capturedDrag], {
          preferredWindowId: tab.windowId,
        });
      });
    }
  }

  return row;
}

let activeTooltipTarget = null;

function positionFloatingTooltip(target) {
  const tip = els.floatingTooltip;
  if (!tip || !target || !target.isConnected) return;
  const text = target.getAttribute("data-tooltip");
  if (!text) return;

  tip.textContent = text;
  const rect = target.getBoundingClientRect();
  const tipRect = tip.getBoundingClientRect();
  const margin = 10;

  let left = rect.left + rect.width / 2 - tipRect.width / 2;
  left = Math.max(
    margin,
    Math.min(left, window.innerWidth - tipRect.width - margin)
  );

  let top = rect.top - tipRect.height - 8;
  if (top < margin) {
    top = rect.bottom + 8;
  }

  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

function showFloatingTooltip(target) {
  const tip = els.floatingTooltip;
  if (!tip || !target) return;
  const text = target.getAttribute("data-tooltip");
  if (!text) return;
  if (activeTooltipTarget === target && tip.classList.contains("is-visible")) {
    return;
  }
  activeTooltipTarget = target;
  positionFloatingTooltip(target);
  tip.classList.add("is-visible");
  tip.setAttribute("aria-hidden", "false");
}

function hideFloatingTooltip() {
  const tip = els.floatingTooltip;
  activeTooltipTarget = null;
  if (!tip) return;
  tip.classList.remove("is-visible");
  tip.setAttribute("aria-hidden", "true");
}

function buildGroupsRenderKey(groups, colCount) {
  const suggestMap =
    state.model?.groupingSuggestions?.suggestedGroupByTabId || {};
  const recentZombieBatch =
    groups.length === 0 && state.filter === "zombie"
      ? getRecentCleanedBatch(state.cleanedZombies)
      : null;
  return JSON.stringify({
    locale: state.locale,
    filter: state.filter,
    query: state.query.trim(),
    groupBy: state.groupBy,
    sort: state.sort,
    colCount,
    api: state.tabGroupsApiAvailable,
    editingGroupId: state.editingGroupId,
    recentZombieUndoCount: recentZombieBatch ? recentZombieBatch.items.length : 0,
    wins: state.model?.summary?.totalWindows || 1,
    expanded: Array.from(state.expandedGroups).sort(),
    groups: groups.map((g) => ({
      k: g.groupKey,
      l: g.groupLabel,
      s: g.subtitle || "",
      n: g.isNativeGroup ? g.nativeGroupId : -1,
      c: g.nativeGroupColor || "",
      col: Boolean(g.nativeGroupCollapsed),
      z: g.zombieCount || 0,
      u: Boolean(g.isUngroupedBucket),
      h: Boolean(g.isHomepagesGroup),
      tabs: g.tabs.map((tab) => {
        const sg = tab.tabGroupId === -1 ? suggestMap[String(tab.id)] : null;
        return [
          tab.id,
          tab.cleanTitle,
          tab.active ? 1 : 0,
          tab.pinned ? 1 : 0,
          tab.audible ? 1 : 0,
          tab.zombieLevel || "",
          tab.duplicateCount || 0,
          tab.isDuplicatePrimary ? 1 : 0,
          tab.tabGroupId ?? -1,
          tab.tabGroupTitle || "",
          tab.relativeLastAccessed || "",
          tab.historyVisits || 0,
          tab.windowIndex || 1,
          tab.favIconUrl || "",
          sg ? `${sg.groupId}:${sg.title}` : "",
        ];
      }),
    })),
  });
}

function renderGroups() {
  const locale = state.locale;
  const { groups } = state.model;
  if (els.newTabBtn) {
    els.newTabBtn.hidden = !(state.filter === "all" && !state.query.trim());
  }
  const colCount = computeGridColumnCount();
  const nextRenderKey = buildGroupsRenderKey(groups, colCount);
  if (nextRenderKey === state.lastGroupsRenderKey) {
    return;
  }
  state.lastGroupsRenderKey = nextRenderKey;
  if (activeTooltipTarget && els.groupsGrid.contains(activeTooltipTarget)) {
    hideFloatingTooltip();
  }
  els.groupsGrid.innerHTML = "";

  if (groups.length === 0) {
    els.groupsGrid.hidden = true;
    els.groupsEmptyState.hidden = false;
    if (els.emptyActions) {
      els.emptyActions.hidden = true;
    }
    if (state.query.trim()) {
      els.emptyTitle.textContent = t("dashEmptySearchTitle", {}, locale);
      els.emptySub.textContent = t("dashEmptySearchSub", {}, locale);
    } else if (state.filter === "zombie") {
      els.emptyTitle.textContent = t("dashEmptyZombieTitle", {}, locale);
      const recentBatch = getRecentCleanedBatch(state.cleanedZombies);
      if (recentBatch && recentBatch.items.length > 0) {
        els.emptySub.textContent = t(
          "dashEmptyZombieSubWithRecent",
          {},
          locale
        );
        if (els.emptyActions && els.emptyRestoreLatestBtn) {
          els.emptyActions.hidden = false;
          els.emptyRestoreLatestBtn.textContent = t(
            "dashEmptyZombieRestoreLatest",
            { count: recentBatch.items.length },
            locale
          );
        }
      } else {
        els.emptySub.textContent = t("dashEmptyZombieSub", {}, locale);
      }
    } else if (state.filter === "duplicate") {
      els.emptyTitle.textContent = t("dashEmptyDupeTitle", {}, locale);
      els.emptySub.textContent = t("dashEmptyDupeSub", {}, locale);
    } else {
      els.emptyTitle.textContent = t("dashEmptyAllTitle", {}, locale);
      els.emptySub.textContent = t("dashEmptyAllSub", {}, locale);
    }
    return;
  }

  els.groupsGrid.hidden = false;
  els.groupsEmptyState.hidden = true;

  state.gridColCount = colCount;
  const columns = [];
  const colHeights = new Array(colCount).fill(0);
  for (let i = 0; i < colCount; i += 1) {
    const col = document.createElement("div");
    col.className = "groups-masonry-col";
    columns.push(col);
    els.groupsGrid.appendChild(col);
  }

  for (const group of groups) {
    const card = document.createElement("article");
    card.className = "group-card glass-card";
    if (group.isHomepagesGroup) card.classList.add("is-homepages");
    if (group.isNativeGroup) {
      card.classList.add(`cg-tint-${safeGroupColor(group.nativeGroupColor)}`);
    }

    const canDropNative =
      state.groupBy === "browser_group" &&
      group.isNativeGroup &&
      group.nativeGroupId !== -1;
    const canDropUngroup =
      state.groupBy === "browser_group" && Boolean(group.isUngroupedBucket);

    if (canDropNative || canDropUngroup) {
      card.dataset.dropKind = canDropNative ? "native_group" : "ungroup";
      if (canDropNative) {
        card.dataset.dropGroupId = String(group.nativeGroupId);
      }

      const dropHint = document.createElement("div");
      dropHint.className = "group-drop-hint";
      dropHint.setAttribute("aria-hidden", "true");
      dropHint.textContent = canDropNative
        ? t("dashDragDropIntoGroup", { title: group.groupLabel }, locale)
        : t("dashDragDropUngroup", {}, locale);
      card.appendChild(dropHint);

      card.addEventListener("dragover", (e) => {
        const drag = state.draggingTab;
        if (!drag) return;
        const valid = canDropNative
          ? drag.sourceNativeGroupId !== group.nativeGroupId
          : drag.sourceNativeGroupId !== -1;
        if (!valid) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        setActiveDropTarget(card);
      });

      card.addEventListener("dragleave", (e) => {
        if (activeDropTarget === card && !card.contains(e.relatedTarget)) {
          setActiveDropTarget(null);
        }
      });

      card.addEventListener("drop", (e) => {
        const drag = state.draggingTab;
        if (!drag) return;
        const valid = canDropNative
          ? drag.sourceNativeGroupId !== group.nativeGroupId
          : drag.sourceNativeGroupId !== -1;
        if (!valid) return;
        e.preventDefault();
        const captured = { ...drag };
        clearDragState();
        if (canDropNative) {
          moveTabToNativeGroup(captured, group);
        } else {
          moveTabToUngrouped(captured);
        }
      });
    }

    const head = document.createElement("div");
    head.className = "group-head";

    const isEditingThisGroup =
      group.isNativeGroup &&
      group.nativeGroupId !== -1 &&
      state.editingGroupId === group.nativeGroupId;

    if (isEditingThisGroup) {
      const nativeMeta = state.tabGroups.find(
        (g) => g.id === group.nativeGroupId
      );
      const initialRawTitle = (nativeMeta?.title || "").trim();
      let selectedColor = safeGroupColor(
        nativeMeta?.color || group.nativeGroupColor || "grey"
      );
      let colorChanged = false;

      const editor = document.createElement("div");
      editor.className = "group-head-editor";

      const renameRow = document.createElement("div");
      renameRow.className = "group-rename-row";

      const input = document.createElement("input");
      input.type = "text";
      input.className = "group-rename-input";
      input.maxLength = 40;
      input.value = initialRawTitle;
      input.placeholder = t("dashGroupRenamePlaceholder", {}, locale);
      input.autocomplete = "off";
      input.spellcheck = false;

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "mac-btn mac-btn-blue";
      saveBtn.textContent = t("dashGroupRenameSave", {}, locale);

      renameRow.append(input, saveBtn);

      const colorPicker = document.createElement("div");
      colorPicker.className = "group-color-picker";
      const swatches = [];
      for (const colorName of CHROME_GROUP_COLORS) {
        const swatch = document.createElement("button");
        swatch.type = "button";
        swatch.className = `color-swatch cg-${colorName}${
          colorName === selectedColor ? " is-selected" : ""
        }`;
        swatch.setAttribute("aria-label", colorName);
        swatch.addEventListener("mousedown", (e) => {
          e.preventDefault();
        });
        swatch.addEventListener("click", async () => {
          selectedColor = colorName;
          colorChanged = true;
          for (const s of swatches) {
            s.classList.toggle("is-selected", s === swatch);
          }
          for (const c of CHROME_GROUP_COLORS) {
            card.classList.remove(`cg-tint-${c}`);
          }
          card.classList.add(`cg-tint-${colorName}`);
          await updateGroupTitleAndColor(group.nativeGroupId, {
            title: input.value.trim().slice(0, 40),
            color: colorName,
            silent: true,
          });
        });
        swatches.push(swatch);
        colorPicker.appendChild(swatch);
      }

      editor.append(renameRow, colorPicker);
      head.appendChild(editor);

      let editorClosed = false;
      const finishEdit = async (applyTitle) => {
        if (editorClosed) return;
        editorClosed = true;
        const nextTitle = input.value.trim().slice(0, 40);
        state.editingGroupId = null;
        const titleChanged = applyTitle && nextTitle !== initialRawTitle;
        const isFreshGroupUndo =
          state.undoEntry?.type === "move_group_batch" &&
          state.undoEntry?.createdGroupId === group.nativeGroupId &&
          !els.undoToast.hidden;
        if (titleChanged) {
          await updateGroupTitleAndColor(group.nativeGroupId, {
            title: nextTitle,
            color: selectedColor,
            silent: isFreshGroupUndo || Boolean(state.undoEntry?.isZombieUndo),
          });
          if (isFreshGroupUndo && nextTitle) {
            els.undoToastText.textContent = t(
              "dashToastCreatedGroup",
              { title: nextTitle, count: state.undoEntry.items.length },
              locale
            );
          }
        }
        const needRefresh = state.pendingRefreshAfterEdit;
        state.pendingRefreshAfterEdit = false;
        if (needRefresh || titleChanged || colorChanged) {
          await refreshData();
        } else {
          renderGroups();
        }
      };

      saveBtn.addEventListener("mousedown", (e) => {
        e.preventDefault();
      });
      saveBtn.addEventListener("click", () => {
        finishEdit(true);
      });
      input.addEventListener("keydown", (e) => {
        if (e.isComposing) return;
        if (e.key === "Enter") {
          e.preventDefault();
          finishEdit(true);
        } else if (e.key === "Escape") {
          e.preventDefault();
          finishEdit(false);
        }
      });
      input.addEventListener("blur", () => {
        finishEdit(true);
      });

      requestAnimationFrame(() => {
        if (input.isConnected) {
          input.focus();
          input.select();
        }
      });
    } else {
      const titleWrap = document.createElement("div");
      titleWrap.className = "group-title-wrap";

      if (group.isNativeGroup) {
        const dot = document.createElement("span");
        dot.className = `cg-dot is-head cg-${safeGroupColor(group.nativeGroupColor)}`;
        titleWrap.appendChild(dot);

        if (
          group.nativeGroupId !== -1 &&
          (!hasExtensionEnv || state.tabGroupsApiAvailable)
        ) {
          titleWrap.classList.add("is-editable");
          setTooltip(titleWrap, t("dashGroupRenameTitle", {}, locale));
          titleWrap.addEventListener("click", () => {
            hideFloatingTooltip();
            state.editingGroupId = group.nativeGroupId;
            renderGroups();
          });
        }
      } else {
        const avatar = document.createElement("div");
        avatar.className = "group-avatar";
        avatar.textContent = group.isHomepagesGroup
          ? "★"
          : group.isUngroupedBucket
            ? "·"
            : getGroupInitial(group.groupLabel);
        titleWrap.appendChild(avatar);
      }

      const meta = document.createElement("div");
      meta.className = "group-meta";

      const nameRow = document.createElement("div");
      nameRow.className = "group-name-row";

      const nameEl = document.createElement("h3");
      nameEl.className = "group-name";
      nameEl.textContent = group.groupLabel;

      const countBadge = document.createElement("span");
      countBadge.className = "count-badge";
      countBadge.textContent = String(group.tabs.length);

      nameRow.append(nameEl, countBadge);
      if (group.zombieCount > 0) {
        const zBadge = document.createElement("span");
        zBadge.className = "count-badge is-amber";
        zBadge.textContent = t(
          "dashZombieBadge",
          { count: group.zombieCount },
          locale
        );
        nameRow.appendChild(zBadge);
      }

      meta.appendChild(nameRow);
      const shouldShowSubtitle = group.isNativeGroup
        ? state.model.summary.totalWindows > 1 && group.tabs[0]?.windowIndex
        : Boolean(group.subtitle);
      if (shouldShowSubtitle) {
        const subtitle = document.createElement("div");
        subtitle.className = "group-subtitle";
        subtitle.textContent = group.isNativeGroup
          ? t("dashMetaWindow", { index: group.tabs[0].windowIndex }, locale)
          : group.subtitle || "";
        meta.appendChild(subtitle);
      }
      titleWrap.appendChild(meta);

      const headActions = document.createElement("div");
      headActions.className = "group-head-actions";

      if (group.isNativeGroup && group.nativeGroupId !== -1) {
        const collapseBtn = document.createElement("button");
        collapseBtn.type = "button";
        collapseBtn.className = group.nativeGroupCollapsed
          ? "group-icon-btn is-active-state"
          : "group-icon-btn";
        collapseBtn.innerHTML = group.nativeGroupCollapsed
          ? ICONS.expandSidebar
          : ICONS.collapseSidebar;
        setTooltip(
          collapseBtn,
          group.nativeGroupCollapsed
            ? t("dashExpandLeft", {}, locale)
            : t("dashCollapseLeft", {}, locale)
        );
        collapseBtn.addEventListener("click", () => {
          toggleNativeGroupCollapsed(
            group.nativeGroupId,
            !group.nativeGroupCollapsed
          );
        });

        const ungroupBtn = document.createElement("button");
        ungroupBtn.type = "button";
        ungroupBtn.className = "group-icon-btn";
        ungroupBtn.innerHTML = ICONS.ungroup;
        setTooltip(
          ungroupBtn,
          `${t("dashUngroup", {}, locale)} · ${t("dashUngroupTitle", {}, locale)}`
        );
        ungroupBtn.addEventListener("click", () => {
          ungroupTabs(
            group.tabs.filter((tab) => !tab.pinned).map((tab) => tab.id),
            t("dashToastUngrouped", { title: group.groupLabel }, locale)
          );
        });

        headActions.append(collapseBtn, ungroupBtn);
      } else if (
        state.tabGroupsApiAvailable &&
        state.groupBy !== "browser_group" &&
        !group.isHomepagesGroup &&
        !group.isUngroupedBucket
      ) {
        // 同窗口内真正未分组且未固定的 >=2 个标签，才支持一键设为浏览器原生分组
        const ungroupedUnpinned = group.tabs.filter(
          (tab) => !tab.pinned && tab.tabGroupId === -1
        );
        const byWin = new Map();
        for (const tab of ungroupedUnpinned) {
          if (!byWin.has(tab.windowId)) byWin.set(tab.windowId, []);
          byWin.get(tab.windowId).push(tab);
        }
        const primaryWinTabs = Array.from(byWin.values()).sort(
          (a, b) => b.length - a.length
        )[0];

        if (primaryWinTabs && primaryWinTabs.length >= 2) {
          const makeGroupBtn = document.createElement("button");
          makeGroupBtn.type = "button";
          makeGroupBtn.className = "group-icon-btn";
          makeGroupBtn.innerHTML = ICONS.makeGroup;
          setTooltip(makeGroupBtn, t("dashSetGroupTitle", {}, locale));
          makeGroupBtn.addEventListener("click", () => {
            groupDomainCardTabs(group, primaryWinTabs);
          });
          headActions.appendChild(makeGroupBtn);
        }
      }

      const closableTabs = group.tabs.filter(
        (tab) => !tab.pinned && !tab.audible
      );
      const closeGroupBtn = document.createElement("button");
      closeGroupBtn.type = "button";
      closeGroupBtn.className = "group-icon-btn is-danger";
      closeGroupBtn.innerHTML = ICONS.trash;
      closeGroupBtn.disabled = closableTabs.length === 0;
      setTooltip(
        closeGroupBtn,
        closableTabs.length === 0
          ? t("dashCloseGroupDisabledTitle", {}, locale)
          : t("dashCloseGroup", {}, locale)
      );
      closeGroupBtn.addEventListener("click", () => {
        closeTabsWithUndo(
          closableTabs,
          t(
            "dashToastClosedGroup",
            { group: group.groupLabel, count: closableTabs.length },
            locale
          ),
          { zombieSource: "close_group" }
        );
      });

      headActions.appendChild(closeGroupBtn);
      head.append(titleWrap, headActions);
    }

    const list = document.createElement("div");
    list.className = "tab-list";

    const isExpanded = state.expandedGroups.has(group.groupKey);
    const visibleTabs = isExpanded
      ? group.tabs
      : group.tabs.slice(0, VISIBLE_TABS_LIMIT);

    for (const tab of visibleTabs) {
      list.appendChild(renderTabRow(tab));
    }

    card.append(head, list);

    const hasExpand = group.tabs.length > VISIBLE_TABS_LIMIT;
    const canAddInNativeGroup = group.isNativeGroup && group.nativeGroupId !== -1;
    const canAddInUngrouped = Boolean(group.isUngroupedBucket);
    const hasFooterAdd = canAddInNativeGroup || canAddInUngrouped;

    if (hasExpand || hasFooterAdd) {
      const footer = document.createElement("div");
      footer.className = "group-footer";

      if (hasExpand) {
        const hiddenCount = group.tabs.length - VISIBLE_TABS_LIMIT;
        const expandBtn = document.createElement("button");
        expandBtn.type = "button";
        expandBtn.className = "expand-btn";
        expandBtn.textContent = isExpanded
          ? t("dashCollapseMore", {}, locale)
          : t("dashExpandMore", { count: hiddenCount }, locale);
        expandBtn.addEventListener("click", () => {
          if (isExpanded) {
            state.expandedGroups.delete(group.groupKey);
          } else {
            state.expandedGroups.add(group.groupKey);
          }
          renderGroups();
        });
        footer.appendChild(expandBtn);
      }

      if (hasFooterAdd) {
        const addTabBtn = document.createElement("button");
        addTabBtn.type = "button";
        addTabBtn.className = hasExpand
          ? "group-new-tab-btn is-compact"
          : "group-new-tab-btn";
        const addTabTitle = canAddInNativeGroup
          ? t("dashGroupNewTabTitle", { title: group.groupLabel }, locale)
          : t("dashNewTabTitle", {}, locale);
        setTooltip(addTabBtn, addTabTitle, hasExpand ? "right" : "center");
        addTabBtn.innerHTML = ICONS.plus;
        addTabBtn.addEventListener("click", () => {
          if (canAddInNativeGroup) {
            openNewTabInGroup(group);
          } else {
            openNewTab();
          }
        });
        footer.appendChild(addTabBtn);
      }

      card.appendChild(footer);
    }

    let shortestIdx = 0;
    for (let i = 1; i < colCount; i += 1) {
      if (colHeights[i] < colHeights[shortestIdx]) {
        shortestIdx = i;
      }
    }
    columns[shortestIdx].appendChild(card);

    const measuredHeight = columns[shortestIdx].offsetHeight;
    if (measuredHeight > 0) {
      colHeights[shortestIdx] = measuredHeight;
    } else {
      colHeights[shortestIdx] +=
        64 +
        visibleTabs.length * 52 +
        (hasExpand || hasFooterAdd ? 38 : 0) +
        12;
    }
  }

  // 在浏览器分组视图的最短列末尾放置「新建分组」拖拽落点卡片
  const showInlineNewGroupCard =
    state.groupBy === "browser_group" &&
    state.filter === "all" &&
    !state.query.trim() &&
    (!hasExtensionEnv || state.tabGroupsApiAvailable);

  if (showInlineNewGroupCard && columns.length > 0) {
    const newGroupCard = document.createElement("div");
    newGroupCard.className = "new-group-drop-card";
    newGroupCard.dataset.dropKind = "new_group";

    const dropHint = document.createElement("div");
    dropHint.className = "group-drop-hint";
    dropHint.setAttribute("aria-hidden", "true");
    dropHint.textContent = t("dashDragNewGroupDropHint", {}, locale);

    const icon = document.createElement("span");
    icon.className = "new-group-drop-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = ICONS.makeGroup;

    const copy = document.createElement("div");
    copy.className = "new-group-drop-copy";
    const titleEl = document.createElement("strong");
    titleEl.className = "new-group-drop-title";
    titleEl.textContent = t("dashDragNewGroupCardTitle", {}, locale);
    const subEl = document.createElement("span");
    subEl.className = "new-group-drop-sub";
    subEl.textContent = t("dashDragNewGroupCardSub", {}, locale);
    copy.append(titleEl, subEl);

    newGroupCard.append(dropHint, icon, copy);

    newGroupCard.addEventListener("dragover", (e) => {
      const drag = state.draggingTab;
      if (!drag) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      setActiveDropTarget(newGroupCard);
    });

    newGroupCard.addEventListener("dragleave", (e) => {
      if (
        activeDropTarget === newGroupCard &&
        !newGroupCard.contains(e.relatedTarget)
      ) {
        setActiveDropTarget(null);
      }
    });

    newGroupCard.addEventListener("drop", (e) => {
      const drag = state.draggingTab;
      if (!drag) return;
      e.preventDefault();
      const captured = { ...drag };
      clearDragState();
      createNewGroupFromDrag([captured]);
    });

    let shortestIdx = 0;
    for (let i = 1; i < colCount; i += 1) {
      if (colHeights[i] < colHeights[shortestIdx]) {
        shortestIdx = i;
      }
    }
    columns[shortestIdx].appendChild(newGroupCard);
  }
}

function renderSavedItem(item) {
  const locale = state.locale;
  const li = document.createElement("li");
  li.className = "later-item";

  const favicon = createFaviconElement({
    favIconUrl: item.favIconUrl,
    pageUrl: item.url,
    fallbackText: item.platformLabel || item.hostname || item.title,
  });

  const body = document.createElement("div");
  body.className = "later-item-body";

  const linkBtn = document.createElement("button");
  linkBtn.type = "button";
  linkBtn.className = "later-link";
  linkBtn.textContent = item.title || item.url;
  linkBtn.title = item.url;
  linkBtn.addEventListener("click", () => openSavedUrl(item.url));

  const meta = document.createElement("span");
  meta.className = "later-meta";
  const hostText =
    item.platformLabel || item.hostname || t("dashFallbackWeb", {}, locale);
  meta.textContent = t(
    "dashLaterMeta",
    {
      host: hostText,
      time: formatRelativeTime(item.savedAt, Date.now(), locale),
    },
    locale
  );

  body.append(linkBtn, meta);

  const actions = document.createElement("div");
  actions.className = "later-actions";

  const doneBtn = document.createElement("button");
  doneBtn.type = "button";
  doneBtn.className = item.done
    ? "later-icon-btn is-restore"
    : "later-icon-btn is-done";
  doneBtn.innerHTML = item.done ? ICONS.restore : ICONS.check;
  setTooltip(
    doneBtn,
    item.done
      ? t("dashLaterBtnRestoreTitle", {}, locale)
      : t("dashLaterBtnReadTitle", {}, locale)
  );
  doneBtn.addEventListener("click", () => toggleSavedDone(item.id));

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "later-icon-btn is-close";
  removeBtn.innerHTML = ICONS.close;
  setTooltip(removeBtn, t("dashLaterRemoveAria", {}, locale));
  removeBtn.addEventListener("click", () => deleteSavedItem(item.id));

  actions.append(doneBtn, removeBtn);
  li.append(favicon, body, actions);
  return li;
}

function renderSavedSidebar() {
  const pending = state.savedTabs.filter((i) => !i.done);
  const done = state.savedTabs.filter((i) => i.done);

  els.savedPendingCount.textContent = String(pending.length);
  els.savedDoneCount.textContent = String(done.length);
  els.clearDoneBtn.hidden = done.length === 0;

  const nextSavedKey = JSON.stringify({
    locale: state.locale,
    items: state.savedTabs.map((i) => [
      i.id,
      i.done ? 1 : 0,
      i.title,
      i.url,
      formatRelativeTime(i.savedAt, Date.now(), state.locale),
    ]),
  });
  if (nextSavedKey === state.lastSavedRenderKey) {
    return;
  }
  state.lastSavedRenderKey = nextSavedKey;
  if (activeTooltipTarget && els.laterColumn?.contains(activeTooltipTarget)) {
    hideFloatingTooltip();
  }

  els.savedPendingList.innerHTML = "";
  for (const item of pending) {
    els.savedPendingList.appendChild(renderSavedItem(item));
  }
  els.savedEmptyState.hidden = pending.length > 0;

  els.savedDoneList.innerHTML = "";
  for (const item of done) {
    els.savedDoneList.appendChild(renderSavedItem(item));
  }
  els.savedArchiveDetails.hidden = done.length === 0;
}

// --- 交互操作 ---

async function focusTab(tab) {
  if (!hasExtensionEnv) {
    showUndoToast(
      t("dashToastFocusedDemo", { title: tab.cleanTitle }, state.locale),
      []
    );
    return;
  }
  await chrome.tabs.update(tab.id, { active: true });
  if (tab.windowId != null) {
    await chrome.windows
      .update(tab.windowId, { focused: true })
      .catch(() => {});
  }
}

async function dismissZombie(tab) {
  if (!hasExtensionEnv) {
    demoStore.dismissedZombies[String(tab.id)] = Date.now();
  } else {
    await dismissZombieTab(tab.id);
  }
  showUndoToast(
    t("dashToastKeptZombie", { title: tab.cleanTitle }, state.locale),
    { type: "dismiss_zombie", tabId: tab.id },
    t("dashUndoKeep", {}, state.locale)
  );
  await refreshData();
}

async function restoreSnapshots(snapshots = [], { activeSingle = false } = {}) {
  const valid = (snapshots || []).filter((item) => item && item.url);
  if (valid.length === 0) {
    return { restoredCount: 0, restoredSnapshots: [] };
  }

  if (!hasExtensionEnv) {
    const now = Date.now();
    const baseId = now;
    const createdGroupByOrigKey = new Map();
    valid.forEach((item, idx) => {
      const newId = baseId + idx;
      const winId = item.windowId || 1;
      let resolvedGroupId = -1;
      if (typeof item.tabGroupId === "number" && item.tabGroupId >= 0 && !item.pinned) {
        const origKey = `${winId}:${item.tabGroupId}`;
        const existingGroup =
          demoStore.tabGroups.find(
            (g) => g.id === item.tabGroupId && g.windowId === winId
          ) ||
          (item.tabGroupTitle
            ? demoStore.tabGroups.find(
                (g) => g.windowId === winId && g.title === item.tabGroupTitle
              )
            : null);
        if (existingGroup) {
          resolvedGroupId = existingGroup.id;
        } else if (createdGroupByOrigKey.has(origKey)) {
          resolvedGroupId = createdGroupByOrigKey.get(origKey);
        } else {
          resolvedGroupId = item.tabGroupId;
          demoStore.tabGroups.push({
            id: resolvedGroupId,
            windowId: winId,
            title: item.tabGroupTitle || "",
            color: safeGroupColor(item.tabGroupColor || "grey"),
            collapsed: false,
          });
          createdGroupByOrigKey.set(origKey, resolvedGroupId);
        }
      }
      demoStore.tabs.push({
        id: newId,
        windowId: winId,
        groupId: resolvedGroupId,
        index: demoStore.tabs.length,
        title: item.title || item.url,
        url: item.url,
        active: false,
        pinned: Boolean(item.pinned),
        audible: false,
        lastAccessed: now,
      });
      demoStore.activity.byTabId[String(newId)] = {
        firstSeenAt: now,
        lastAccessedAt: now,
        visitCount: 1,
      };
    });
    return { restoredCount: valid.length, restoredSnapshots: valid };
  }

  return restoreTabsWithApi(valid, {
    addBypassKeysFn: addBypassKeys,
    removeManualUngroupedFn: removeManualUngroupedTabs,
    activeSingle,
  });
}

async function closeTabsWithUndo(
  tabsToClose,
  message,
  { recordZombies = true, zombieSource = "close_single", addedSavedIds = [] } = {}
) {
  const valid = (tabsToClose || []).filter((tab) => tab && tab.id != null);
  if (valid.length === 0) return;

  const now = Date.now();
  const undoSnapshots = valid
    .map((tab) => buildTabRestoreSnapshot(tab, { tabGroups: state.tabGroups }))
    .filter(Boolean);

  const zombieSnapshots = recordZombies
    ? valid
        .filter((tab) => Boolean(tab.zombieLevel))
        .map((tab) =>
          buildTabRestoreSnapshot(tab, { tabGroups: state.tabGroups })
        )
        .filter(Boolean)
    : [];

  let addedCleanedIds = [];
  if (zombieSnapshots.length > 0) {
    if (!hasExtensionEnv) {
      const merged = mergeCleanedZombies(demoStore.cleanedZombies, zombieSnapshots, {
        source: zombieSource,
        now,
      });
      demoStore.cleanedZombies = merged.items;
      addedCleanedIds = merged.addedEntries.map((e) => e.id);
    } else {
      const merged = await recordCleanedZombies(zombieSnapshots, {
        source: zombieSource,
        now,
      });
      addedCleanedIds = merged.addedEntries.map((e) => e.id);
    }
  }

  if (!hasExtensionEnv) {
    const idSet = new Set(valid.map((tab) => tab.id));
    demoStore.tabs = demoStore.tabs.filter((tab) => !idSet.has(tab.id));
    demoStore.tabGroups = demoStore.tabGroups.filter((g) =>
      demoStore.tabs.some((tab) => tab.groupId === g.id)
    );
  } else {
    const ids = valid.map((tab) => tab.id);
    await chrome.tabs.remove(ids).catch(() => {});
  }

  const isZombieUndo = addedCleanedIds.length > 0;
  showUndoToast(
    message,
    {
      type: "close",
      tabs: undoSnapshots,
      cleanedIds: addedCleanedIds,
      savedIds: addedSavedIds,
      isZombieUndo,
    },
    t("dashUndoRestore", {}, state.locale),
    isZombieUndo
      ? {
          isZombieUndo: true,
          expiresAt: now + ZOMBIE_RECOVERY_RETENTION_MS,
          durationMs: ZOMBIE_RECOVERY_RETENTION_MS,
        }
      : { durationMs: 6000 }
  );
  await refreshData();
}

// --- Chrome 原生分组双向联动 ---

async function executeGroupingSuggestion(suggestion) {
  const tabIds = (suggestion.tabIds || []).filter((id) => id != null);
  if (tabIds.length === 0) return [];

  if (!hasExtensionEnv) {
    const idSet = new Set(tabIds);
    let targetGroupId = suggestion.targetGroupId;
    if (suggestion.type === "create_new_group") {
      targetGroupId = Date.now() + Math.floor(Math.random() * 1000);
      demoStore.tabGroups.push({
        id: targetGroupId,
        windowId: suggestion.windowId,
        title: suggestion.suggestedTitle,
        color: safeGroupColor(suggestion.suggestedColor),
        collapsed: false,
      });
    }
    for (const t of demoStore.tabs) {
      if (idSet.has(t.id) && !t.pinned) {
        t.groupId = targetGroupId;
      }
    }
    return tabIds;
  }

  if (!hasTabGroupsApi) {
    throw new Error("tab_groups_api_unavailable");
  }

  await removeManualUngroupedTabs(tabIds).catch(() => {});

  if (suggestion.type === "assign_to_existing") {
    await chrome.tabs.group({
      groupId: suggestion.targetGroupId,
      tabIds,
    });
    return tabIds;
  }

  const groupId = await chrome.tabs.group({
    tabIds,
    createProperties: { windowId: suggestion.windowId },
  });
  await updateNativeGroupMeta(groupId, {
    title: suggestion.suggestedTitle,
    color: suggestion.suggestedColor,
  });
  return tabIds;
}

async function applyGroupingSuggestion(suggestion) {
  const locale = state.locale;
  try {
    const appliedIds = await executeGroupingSuggestion(suggestion);
    if (appliedIds.length === 0) return;
    const msg =
      suggestion.type === "assign_to_existing"
        ? t(
            "dashToastAssignedGroup",
            { count: appliedIds.length, title: suggestion.targetGroupTitle },
            locale
          )
        : t(
            "dashToastCreatedGroup",
            { title: suggestion.suggestedTitle, count: appliedIds.length },
            locale
          );
    showUndoToast(
      msg,
      { type: "group", tabIds: appliedIds },
      t("dashUndoGroup", {}, locale)
    );
    await refreshData();
  } catch (err) {
    if (err?.message === "tab_groups_api_unavailable") {
      showUndoToast(t("dashToastPermRequired", {}, locale), null);
    } else {
      showUndoToast(t("dashToastPinnedGroupErr", {}, locale), null);
    }
  }
}

async function applyAllGroupingSuggestions() {
  const locale = state.locale;
  const suggestions = state.model?.groupingSuggestions?.suggestions || [];
  if (suggestions.length === 0) return;
  const allApplied = [];
  for (const s of suggestions) {
    try {
      const ids = await executeGroupingSuggestion(s);
      allApplied.push(...ids);
    } catch {
      // 跳过异常标签，继续应用其余建议
    }
  }
  if (allApplied.length > 0) {
    showUndoToast(
      t("dashToastAppliedAllSuggest", { count: allApplied.length }, locale),
      { type: "group", tabIds: allApplied },
      t("dashUndoGroup", {}, locale)
    );
  }
  await refreshData();
}

async function groupDomainCardTabs(group, tabs) {
  const unpinned = (tabs || []).filter((tab) => tab && !tab.pinned && tab.id != null);
  if (unpinned.length < 2) return;
  const suggestion = {
    type: "create_new_group",
    windowId: unpinned[0].windowId,
    suggestedTitle:
      group.groupKey === "localhost"
        ? state.locale === "en"
          ? "Local Dev"
          : "本地开发"
        : group.groupLabel,
    suggestedColor: "blue",
    tabIds: unpinned.map((tab) => tab.id),
  };
  await applyGroupingSuggestion(suggestion);
}

async function moveTabToNativeGroup(dragInfo, targetGroup) {
  const locale = state.locale;
  const tab = dragInfo?.tab;
  if (!tab || tab.id == null || !targetGroup || targetGroup.nativeGroupId === -1) {
    return;
  }

  try {
    if (!hasExtensionEnv) {
      const demoTab = demoStore.tabs.find((item) => item.id === tab.id);
      if (!demoTab) return;
      demoTab.groupId = targetGroup.nativeGroupId;
      if (typeof targetGroup.windowId === "number") {
        demoTab.windowId = targetGroup.windowId;
      }
      demoStore.tabGroups = demoStore.tabGroups.filter((g) =>
        demoStore.tabs.some((item) => item.groupId === g.id)
      );
    } else {
      if (!hasTabGroupsApi) {
        showUndoToast(t("dashToastPermRequired", {}, locale), null);
        return;
      }
      await removeManualUngroupedTabs([tab.id]).catch(() => {});
      if (
        typeof targetGroup.windowId === "number" &&
        tab.windowId !== targetGroup.windowId
      ) {
        await chrome.tabs.move(tab.id, {
          windowId: targetGroup.windowId,
          index: -1,
        });
      }
      await chrome.tabs.group({
        groupId: targetGroup.nativeGroupId,
        tabIds: [tab.id],
      });
    }

    showUndoToast(
      t(
        "dashToastMovedToGroup",
        { title: tab.cleanTitle, group: targetGroup.groupLabel },
        locale
      ),
      {
        type: "move_group",
        tabId: tab.id,
        tabUrl: tab.url,
        prevGroupId: dragInfo.sourceNativeGroupId,
        prevWindowId: dragInfo.sourceWindowId,
        prevGroupTitle: dragInfo.sourceGroupTitle,
        prevGroupColor: dragInfo.sourceGroupColor,
      },
      t("dashUndoMove", {}, locale)
    );
    await refreshData();
  } catch {
    showUndoToast(t("dashToastMoveErr", {}, locale), null);
    await refreshData();
  }
}

async function moveTabToUngrouped(dragInfo) {
  const locale = state.locale;
  const tab = dragInfo?.tab;
  if (!tab || tab.id == null || dragInfo.sourceNativeGroupId === -1) return;

  try {
    if (!hasExtensionEnv) {
      const demoTab = demoStore.tabs.find((item) => item.id === tab.id);
      if (!demoTab) return;
      demoTab.groupId = -1;
      demoStore.tabGroups = demoStore.tabGroups.filter((g) =>
        demoStore.tabs.some((item) => item.groupId === g.id)
      );
    } else {
      const groupKey =
        tab.groupKey || resolveTabGroupKey(tab.url || "", locale);
      await markTabsManuallyUngrouped([{ tabId: tab.id, groupKey }]).catch(
        () => {}
      );
      await chrome.tabs.ungroup([tab.id]);
    }

    showUndoToast(
      t("dashToastMovedUngrouped", { title: tab.cleanTitle }, locale),
      {
        type: "move_group",
        tabId: tab.id,
        tabUrl: tab.url,
        prevGroupId: dragInfo.sourceNativeGroupId,
        prevWindowId: dragInfo.sourceWindowId,
        prevGroupTitle: dragInfo.sourceGroupTitle,
        prevGroupColor: dragInfo.sourceGroupColor,
      },
      t("dashUndoMove", {}, locale)
    );
    await refreshData();
  } catch {
    showUndoToast(t("dashToastMoveErr", {}, locale), null);
    await refreshData();
  }
}

async function undoMoveTabGroup(entry) {
  const locale = state.locale;
  const tabId = entry?.tabId;
  if (tabId == null) return;

  try {
    if (!hasExtensionEnv) {
      const demoTab = demoStore.tabs.find((item) => item.id === tabId);
      if (!demoTab) return;
      if (entry.prevGroupId === -1) {
        demoTab.groupId = -1;
      } else {
        let group = demoStore.tabGroups.find((g) => g.id === entry.prevGroupId);
        if (!group) {
          group = {
            id: entry.prevGroupId,
            windowId: entry.prevWindowId || demoTab.windowId || 1,
            title: entry.prevGroupTitle || "",
            color: entry.prevGroupColor || "grey",
            collapsed: false,
          };
          demoStore.tabGroups.push(group);
        }
        demoTab.groupId = group.id;
        demoTab.windowId = group.windowId;
      }
      demoStore.tabGroups = demoStore.tabGroups.filter((g) =>
        demoStore.tabs.some((item) => item.groupId === g.id)
      );
    } else if (entry.prevGroupId === -1) {
      const groupKey = resolveTabGroupKey(entry.tabUrl || "", locale);
      await markTabsManuallyUngrouped([{ tabId, groupKey }]).catch(() => {});
      await chrome.tabs.ungroup([tabId]).catch(() => {});
    } else {
      await removeManualUngroupedTabs([tabId]).catch(() => {});
      const currentTab = await chrome.tabs.get(tabId).catch(() => null);
      if (!currentTab) return;
      if (
        typeof entry.prevWindowId === "number" &&
        currentTab.windowId !== entry.prevWindowId
      ) {
        await chrome.tabs
          .move(tabId, { windowId: entry.prevWindowId, index: -1 })
          .catch(() => {});
      }
      try {
        await chrome.tabs.group({
          groupId: entry.prevGroupId,
          tabIds: [tabId],
        });
      } catch {
        const createdGroupId = await chrome.tabs.group({
          tabIds: [tabId],
          createProperties: {
            windowId: entry.prevWindowId || currentTab.windowId,
          },
        });
        await updateNativeGroupMeta(createdGroupId, {
          title: entry.prevGroupTitle || "",
          color: entry.prevGroupColor || "grey",
        });
      }
    }
    showUndoToast(t("dashToastUndoMove", {}, locale), null);
  } catch {
    showUndoToast(t("dashToastMoveErr", {}, locale), null);
  }
  await refreshData();
}

async function createNewGroupFromDrag(
  dragEntries = [],
  { preferredWindowId = null } = {}
) {
  const locale = state.locale;
  const seenIds = new Set();
  const entries = [];
  for (const entry of dragEntries || []) {
    const tab = entry?.tab;
    if (!tab || tab.id == null || tab.pinned || seenIds.has(tab.id)) continue;
    seenIds.add(tab.id);
    entries.push(entry);
  }
  if (entries.length === 0) return;

  const targetWindowId =
    typeof preferredWindowId === "number"
      ? preferredWindowId
      : entries[0].tab.windowId;
  const { title, color } = suggestNewGroupMeta(
    entries.map((e) => e.tab),
    state.tabGroups,
    { windowId: targetWindowId, locale }
  );
  const tabIds = entries.map((e) => e.tab.id);

  try {
    let createdGroupId = null;
    if (!hasExtensionEnv) {
      createdGroupId = Date.now() + Math.floor(Math.random() * 1000);
      demoStore.tabGroups.push({
        id: createdGroupId,
        windowId: targetWindowId,
        title,
        color: safeGroupColor(color),
        collapsed: false,
      });
      const idSet = new Set(tabIds);
      for (const demoTab of demoStore.tabs) {
        if (idSet.has(demoTab.id) && !demoTab.pinned) {
          demoTab.groupId = createdGroupId;
          demoTab.windowId = targetWindowId;
        }
      }
      demoStore.tabGroups = demoStore.tabGroups.filter((g) =>
        demoStore.tabs.some((item) => item.groupId === g.id)
      );
    } else {
      if (!hasTabGroupsApi) {
        showUndoToast(t("dashToastPermRequired", {}, locale), null);
        return;
      }
      await removeManualUngroupedTabs(tabIds).catch(() => {});
      for (const entry of entries) {
        if (
          typeof targetWindowId === "number" &&
          entry.tab.windowId !== targetWindowId
        ) {
          await chrome.tabs.move(entry.tab.id, {
            windowId: targetWindowId,
            index: -1,
          });
        }
      }
      createdGroupId = await chrome.tabs.group({
        tabIds,
        createProperties: { windowId: targetWindowId },
      });
      await updateNativeGroupMeta(createdGroupId, { title, color });
    }

    state.editingGroupId = createdGroupId;
    showUndoToast(
      t("dashToastCreatedGroup", { title, count: entries.length }, locale),
      {
        type: "move_group_batch",
        createdGroupId,
        items: entries.map((e) => ({
          tabId: e.tab.id,
          tabUrl: e.tab.url,
          prevGroupId: e.sourceNativeGroupId,
          prevWindowId: e.sourceWindowId,
          prevGroupTitle: e.sourceGroupTitle,
          prevGroupColor: e.sourceGroupColor,
        })),
      },
      t("dashUndoGroup", {}, locale)
    );
    await refreshData();
  } catch {
    showUndoToast(t("dashToastMoveErr", {}, locale), null);
    await refreshData();
  }
}

async function undoMoveTabGroupBatch(items = []) {
  const locale = state.locale;
  if (!Array.isArray(items) || items.length === 0) return;

  try {
    for (const entry of items) {
      const tabId = entry?.tabId;
      if (tabId == null) continue;

      if (!hasExtensionEnv) {
        const demoTab = demoStore.tabs.find((item) => item.id === tabId);
        if (!demoTab) continue;
        if (entry.prevGroupId === -1) {
          demoTab.groupId = -1;
          if (typeof entry.prevWindowId === "number") {
            demoTab.windowId = entry.prevWindowId;
          }
        } else {
          let group = demoStore.tabGroups.find((g) => g.id === entry.prevGroupId);
          if (!group) {
            group = {
              id: entry.prevGroupId,
              windowId: entry.prevWindowId || demoTab.windowId || 1,
              title: entry.prevGroupTitle || "",
              color: entry.prevGroupColor || "grey",
              collapsed: false,
            };
            demoStore.tabGroups.push(group);
          }
          demoTab.groupId = group.id;
          demoTab.windowId = group.windowId;
        }
      } else if (entry.prevGroupId === -1) {
        const groupKey = resolveTabGroupKey(entry.tabUrl || "", locale);
        await markTabsManuallyUngrouped([{ tabId, groupKey }]).catch(() => {});
        await chrome.tabs.ungroup([tabId]).catch(() => {});
        const currentTab = await chrome.tabs.get(tabId).catch(() => null);
        if (
          currentTab &&
          typeof entry.prevWindowId === "number" &&
          currentTab.windowId !== entry.prevWindowId
        ) {
          await chrome.tabs
            .move(tabId, { windowId: entry.prevWindowId, index: -1 })
            .catch(() => {});
        }
      } else {
        await removeManualUngroupedTabs([tabId]).catch(() => {});
        const currentTab = await chrome.tabs.get(tabId).catch(() => null);
        if (!currentTab) continue;
        if (
          typeof entry.prevWindowId === "number" &&
          currentTab.windowId !== entry.prevWindowId
        ) {
          await chrome.tabs
            .move(tabId, { windowId: entry.prevWindowId, index: -1 })
            .catch(() => {});
        }
        try {
          await chrome.tabs.group({
            groupId: entry.prevGroupId,
            tabIds: [tabId],
          });
        } catch {
          const createdGroupId = await chrome.tabs.group({
            tabIds: [tabId],
            createProperties: {
              windowId: entry.prevWindowId || currentTab.windowId,
            },
          });
          await updateNativeGroupMeta(createdGroupId, {
            title: entry.prevGroupTitle || "",
            color: entry.prevGroupColor || "grey",
          });
        }
      }
    }

    if (!hasExtensionEnv) {
      demoStore.tabGroups = demoStore.tabGroups.filter((g) =>
        demoStore.tabs.some((item) => item.groupId === g.id)
      );
    }

    state.editingGroupId = null;
    showUndoToast(t("dashToastUngroupedUndo", {}, locale), null);
  } catch {
    showUndoToast(t("dashToastMoveErr", {}, locale), null);
  }
  await refreshData();
}

async function updateGroupTitleAndColor(
  groupId,
  { title = "", color = "grey", silent = false } = {}
) {
  const locale = state.locale;
  const cleanTitle = (title || "").trim().slice(0, 40);
  const safeColor = safeGroupColor(color);
  try {
    if (!hasExtensionEnv) {
      const g = demoStore.tabGroups.find((item) => item.id === groupId);
      if (g) {
        g.title = cleanTitle;
        g.color = safeColor;
      }
    } else if (hasTabGroupsApi) {
      await updateNativeGroupMeta(groupId, {
        title: cleanTitle,
        color: safeColor,
      });
    }
    if (!silent) {
      showUndoToast(
        cleanTitle
          ? t("dashToastGroupUpdated", { title: cleanTitle }, locale)
          : t("dashToastGroupRenamedUntitled", {}, locale),
        null
      );
    }
  } catch {
    if (!silent) {
      showUndoToast(t("dashToastMoveErr", {}, locale), null);
    }
  }
}

async function ungroupTabs(tabIds, message) {
  const validIds = (tabIds || []).filter((id) => id != null);
  if (validIds.length === 0) return;
  if (!hasExtensionEnv) {
    const idSet = new Set(validIds);
    for (const t of demoStore.tabs) {
      if (idSet.has(t.id)) t.groupId = -1;
    }
    demoStore.tabGroups = demoStore.tabGroups.filter((g) =>
      demoStore.tabs.some((t) => t.groupId === g.id)
    );
  } else {
    const entries = validIds.map((id) => {
      const tab = state.enrichedTabs.find((t) => t.id === id);
      const groupKey = tab?.groupKey || resolveTabGroupKey(tab?.url || "", state.locale);
      return { tabId: id, groupKey };
    });
    await markTabsManuallyUngrouped(entries).catch(() => {});
    await chrome.tabs.ungroup(validIds).catch(() => {});
  }
  showUndoToast(message, null);
  await refreshData();
}

async function toggleNativeGroupCollapsed(groupId, collapsed) {
  if (!hasExtensionEnv) {
    const g = demoStore.tabGroups.find((item) => item.id === groupId);
    if (g) g.collapsed = collapsed;
  } else if (chrome.tabGroups?.update) {
    await chrome.tabGroups.update(groupId, { collapsed }).catch(() => {});
  }
  await refreshData();
}

async function saveAndCloseTabs(tabsToSave, message) {
  const valid = (tabsToSave || []).filter((tab) => tab && tab.url);
  if (valid.length === 0) return;

  const items = valid.map((tab) => ({
    url: tab.url,
    title: tab.cleanTitle || tab.rawTitle || tab.url,
    hostname: tab.displayHost,
    platformLabel: tab.isDocPlatform ? tab.platformLabel : "",
    favIconUrl: isSafeFaviconUrl(tab.favIconUrl) ? tab.favIconUrl : "",
  }));

  let addedSavedIds = [];
  if (!hasExtensionEnv) {
    const activeUrls = new Set(
      demoStore.savedTabs.filter((i) => !i.done).map((i) => i.url)
    );
    const added = items
      .filter((i) => !activeUrls.has(i.url))
      .map((i, idx) => ({
        ...i,
        id: `demo_${Date.now()}_${idx}`,
        savedAt: Date.now(),
        done: false,
        doneAt: null,
      }));
    addedSavedIds = added.map((i) => i.id);
    demoStore.savedTabs = [...added, ...demoStore.savedTabs];
  } else {
    const beforeList = await getSavedTabs();
    const beforeIds = new Set(beforeList.map((i) => i.id));
    const afterList = await saveTabsForLater(items);
    addedSavedIds = afterList
      .filter((i) => !beforeIds.has(i.id))
      .map((i) => i.id);
  }

  await closeTabsWithUndo(valid, message, {
    recordZombies: false,
    addedSavedIds,
  });
}

async function openSavedUrl(url) {
  if (!url) return;
  if (!hasExtensionEnv) {
    window.open(url, "_blank", "noopener");
    return;
  }
  await chrome.tabs.create({ url, active: true });
}

async function openNewTab() {
  if (!hasExtensionEnv) {
    showUndoToast(t("dashToastNewTabDemo", {}, state.locale), null);
    return;
  }
  await chrome.tabs.create({ active: true }).catch(() => {});
}

async function openNewTabInGroup(group) {
  if (!group || !group.isNativeGroup || group.nativeGroupId === -1) {
    await openNewTab();
    return;
  }
  if (!hasExtensionEnv) {
    showUndoToast(
      t("dashToastNewTabGroupDemo", { title: group.groupLabel }, state.locale),
      null
    );
    return;
  }
  try {
    const createOpts = { active: true };
    if (typeof group.windowId === "number") {
      createOpts.windowId = group.windowId;
    }
    const created = await chrome.tabs.create(createOpts);
    if (created?.id != null && typeof chrome.tabs.group === "function") {
      await chrome.tabs
        .group({ groupId: group.nativeGroupId, tabIds: [created.id] })
        .catch(() => {});
    }
    if (typeof group.windowId === "number" && chrome.windows?.update) {
      await chrome.windows
        .update(group.windowId, { focused: true })
        .catch(() => {});
    }
  } catch {
    await chrome.tabs.create({ active: true }).catch(() => {});
  }
}

async function toggleSavedDone(id) {
  if (!hasExtensionEnv) {
    demoStore.savedTabs = demoStore.savedTabs.map((item) =>
      item.id === id
        ? { ...item, done: !item.done, doneAt: !item.done ? Date.now() : null }
        : item
    );
  } else {
    await toggleSavedTabDone(id);
  }
  await refreshData();
}

async function deleteSavedItem(id) {
  if (!hasExtensionEnv) {
    demoStore.savedTabs = demoStore.savedTabs.filter((item) => item.id !== id);
  } else {
    await removeSavedTab(id);
  }
  await refreshData();
}

async function clearDoneItems() {
  if (!hasExtensionEnv) {
    demoStore.savedTabs = demoStore.savedTabs.filter((item) => !item.done);
  } else {
    await clearDoneSavedTabs();
  }
  await refreshData();
}

function clearUndoTimers() {
  if (state.undoTimer) {
    clearTimeout(state.undoTimer);
    state.undoTimer = null;
  }
  if (state.undoCountdownInterval) {
    clearInterval(state.undoCountdownInterval);
    state.undoCountdownInterval = null;
  }
}

function hideUndoToast() {
  clearUndoTimers();
  els.undoToast.hidden = true;
  els.undoToast.classList.remove("is-zombie-undo");
  if (els.undoToastCountdown) els.undoToastCountdown.hidden = true;
  if (els.undoToastCloseBtn) els.undoToastCloseBtn.hidden = true;
  state.undoEntry = null;
  state.undoExpiresAt = 0;
}

function updateUndoCountdownDisplay() {
  if (!state.undoExpiresAt || !els.undoToastCountdown) return false;
  const remainingMs = state.undoExpiresAt - Date.now();
  if (remainingMs <= 0) {
    hideUndoToast();
    state.cleanedZombies = pruneCleanedZombies(state.cleanedZombies);
    if (!hasExtensionEnv) {
      demoStore.cleanedZombies = state.cleanedZombies;
    }
    if (state.model) {
      renderGroups();
    }
    return false;
  }
  const seconds = Math.max(1, Math.ceil(remainingMs / 1000));
  els.undoToastCountdown.hidden = false;
  els.undoToastCountdown.textContent = t(
    "dashUndoCountdown",
    { seconds },
    state.locale
  );
  return true;
}

function scheduleUndoHide() {
  clearUndoTimers();
  if (state.undoExpiresAt > 0) {
    if (!updateUndoCountdownDisplay()) return;
    state.undoCountdownInterval = setInterval(() => {
      updateUndoCountdownDisplay();
    }, 500);
    return;
  }
  state.undoTimer = setTimeout(() => {
    if (!state.undoHovered) {
      hideUndoToast();
    }
  }, state.undoDurationMs || 6000);
}

function showUndoToast(
  text,
  undoEntry,
  buttonLabel = t("dashUndoRestore", {}, state.locale),
  { isZombieUndo = false, expiresAt = 0, durationMs = 6000 } = {}
) {
  // 纯提示文案不覆盖仍在倒计时中的 1 分钟僵尸页反悔条
  if (
    !undoEntry &&
    state.undoEntry?.isZombieUndo &&
    state.undoExpiresAt > Date.now() &&
    !els.undoToast.hidden
  ) {
    return;
  }
  clearUndoTimers();
  state.undoEntry = undoEntry;
  state.undoExpiresAt = isZombieUndo && expiresAt > Date.now() ? expiresAt : 0;
  state.undoDurationMs = Math.max(2000, Number(durationMs) || 6000);

  els.undoToastText.textContent = text;
  const hasAction =
    undoEntry &&
    ((undoEntry.type === "close" && undoEntry.tabs?.length > 0) ||
      (undoEntry.type === "group" && undoEntry.tabIds?.length > 0) ||
      (undoEntry.type === "move_group" && undoEntry.tabId != null) ||
      (undoEntry.type === "move_group_batch" && undoEntry.items?.length > 0) ||
      (undoEntry.type === "dismiss_zombie" && undoEntry.tabId != null));

  els.undoToast.classList.toggle("is-zombie-undo", Boolean(isZombieUndo && hasAction));
  els.undoToastBtn.hidden = !hasAction;
  els.undoToastBtn.classList.toggle("mac-btn-amber", Boolean(isZombieUndo && hasAction));
  els.undoToastBtn.classList.toggle("mac-btn-blue", !Boolean(isZombieUndo && hasAction));

  if (els.undoToastBtnLabel) {
    els.undoToastBtnLabel.textContent = buttonLabel;
  } else {
    els.undoToastBtn.textContent = buttonLabel;
  }
  if (els.undoToastKbd) {
    els.undoToastKbd.hidden = !hasAction;
    els.undoToastKbd.textContent = isMacPlatform ? "⌘Z" : "Ctrl+Z";
  }
  if (els.undoToastCloseBtn) {
    els.undoToastCloseBtn.hidden = !Boolean(isZombieUndo && hasAction);
  }
  if (els.undoToastCountdown) {
    els.undoToastCountdown.hidden = !Boolean(state.undoExpiresAt > 0 && hasAction);
  }

  els.undoToast.hidden = false;
  scheduleUndoHide();
}

function hydrateRecentZombieUndo() {
  const recentBatch = getRecentCleanedBatch(state.cleanedZombies);
  if (!recentBatch || recentBatch.items.length === 0) return;
  const expiresAt = recentBatch.cleanedAt + ZOMBIE_RECOVERY_RETENTION_MS;
  if (expiresAt <= Date.now()) return;

  const locale = state.locale;
  const count = recentBatch.items.length;
  const message =
    count === 1
      ? t(
          "dashToastClosedOne",
          { title: recentBatch.items[0].title || recentBatch.items[0].url },
          locale
        )
      : t("dashToastCleanLowZombies", { count }, locale);

  showUndoToast(
    message,
    {
      type: "close",
      tabs: recentBatch.items,
      cleanedIds: recentBatch.items.map((i) => i.id).filter(Boolean),
      savedIds: [],
      isZombieUndo: true,
    },
    t("dashUndoRestore", {}, locale),
    {
      isZombieUndo: true,
      expiresAt,
      durationMs: Math.max(1000, expiresAt - Date.now()),
    }
  );
}

async function restoreLatestZombieBatch() {
  const recentBatch = getRecentCleanedBatch(state.cleanedZombies);
  if (!recentBatch || recentBatch.items.length === 0) return;

  const result = await restoreSnapshots(recentBatch.items);
  if (result.restoredCount > 0) {
    const restoredIds = result.restoredSnapshots
      .map((s) => s.id)
      .filter(Boolean);
    if (!hasExtensionEnv) {
      const idSet = new Set(restoredIds);
      demoStore.cleanedZombies = demoStore.cleanedZombies.filter(
        (item) => !idSet.has(item.id)
      );
    } else {
      await removeCleanedZombiesByIds(restoredIds);
    }
    const locale = state.locale;
    showUndoToast(
      result.restoredCount === 1
        ? t(
            "dashToastRestoredOne",
            {
              title:
                result.restoredSnapshots[0]?.title ||
                result.restoredSnapshots[0]?.url ||
                "",
            },
            locale
          )
        : t("dashToastRestoredMany", { count: result.restoredCount }, locale),
      null,
      undefined,
      { durationMs: 3600 }
    );
  }
  await refreshData();
}

async function undoLastAction() {
  const entry = state.undoEntry;
  hideUndoToast();
  if (!entry) return;

  if (entry.type === "move_group" && entry.tabId != null) {
    await undoMoveTabGroup(entry);
    return;
  }

  if (entry.type === "move_group_batch" && entry.items?.length > 0) {
    await undoMoveTabGroupBatch(entry.items);
    return;
  }

  if (entry.type === "group" && entry.tabIds?.length > 0) {
    await ungroupTabs(entry.tabIds, t("dashToastUngroupedUndo", {}, state.locale));
    return;
  }

  if (entry.type === "dismiss_zombie" && entry.tabId != null) {
    if (!hasExtensionEnv) {
      delete demoStore.dismissedZombies[String(entry.tabId)];
    } else {
      await removeDismissedZombie(entry.tabId);
    }
    showUndoToast(t("dashToastUndoKeep", {}, state.locale), null, undefined, {
      durationMs: 3200,
    });
    await refreshData();
    return;
  }

  const snapshot = entry.tabs || [];
  if (snapshot.length === 0) return;

  const result = await restoreSnapshots(snapshot);

  if (entry.cleanedIds?.length > 0) {
    if (!hasExtensionEnv) {
      const idSet = new Set(entry.cleanedIds);
      demoStore.cleanedZombies = demoStore.cleanedZombies.filter(
        (item) => !idSet.has(item.id)
      );
    } else {
      await removeCleanedZombiesByIds(entry.cleanedIds);
    }
  }

  if (entry.savedIds?.length > 0) {
    if (!hasExtensionEnv) {
      const idSet = new Set(entry.savedIds);
      demoStore.savedTabs = demoStore.savedTabs.filter(
        (item) => !idSet.has(item.id)
      );
    } else {
      await removeSavedTabsByIds(entry.savedIds);
    }
  }

  if (result.restoredCount > 0) {
    const locale = state.locale;
    showUndoToast(
      result.restoredCount === 1
        ? t(
            "dashToastRestoredOne",
            {
              title:
                result.restoredSnapshots[0]?.title ||
                result.restoredSnapshots[0]?.url ||
                "",
            },
            locale
          )
        : t("dashToastRestoredMany", { count: result.restoredCount }, locale),
      null,
      undefined,
      { durationMs: 3600 }
    );
  }
  await refreshData();
}

function bindEvents() {
  els.newTabBtn?.addEventListener("click", () => {
    openNewTab();
  });

  els.zombieThresholdSelect.addEventListener("change", async (e) => {
    const hours = Number(e.target.value);
    if (!hasExtensionEnv) {
      demoStore.settings.zombieThresholdHours = hours;
    } else {
      await saveSettings({ zombieThresholdHours: hours });
    }
    await refreshData();
  });

  els.languageSelect?.addEventListener("change", async (e) => {
    const language = e.target.value || "auto";
    if (!hasExtensionEnv) {
      demoStore.settings.language = language;
    } else {
      await saveSettings({ language });
    }
    await refreshData();
  });

  els.viewZombiesBtn.addEventListener("click", () => {
    state.filter = "zombie";
    renderAll();
  });

  els.cleanLowZombiesBtn.addEventListener("click", () => {
    const ids = new Set(state.model.summary.highConfidenceZombieIds);
    const targets = state.enrichedTabs.filter((tab) => ids.has(tab.id));
    closeTabsWithUndo(
      targets,
      t("dashToastCleanLowZombies", { count: targets.length }, state.locale),
      { zombieSource: "clean_low" }
    );
  });

  els.emptyRestoreLatestBtn?.addEventListener("click", () => {
    restoreLatestZombieBatch();
  });

  els.saveAllZombiesBtn.addEventListener("click", () => {
    const ids = new Set(state.model.summary.zombieIds);
    const targets = state.enrichedTabs.filter((tab) => ids.has(tab.id));
    saveAndCloseTabs(
      targets,
      t("dashToastSavedAllZombies", { count: targets.length }, state.locale)
    );
  });

  els.viewDuplicatesBtn.addEventListener("click", () => {
    state.filter = "duplicate";
    renderAll();
  });

  els.mergeDuplicatesBtn.addEventListener("click", () => {
    const ids = new Set(state.model.summary.duplicateExtraIds);
    const targets = state.enrichedTabs.filter((tab) => ids.has(tab.id));
    closeTabsWithUndo(
      targets,
      t("dashToastMergedDupes", { count: targets.length }, state.locale)
    );
  });

  els.applyAllSuggestBtn.addEventListener("click", applyAllGroupingSuggestions);
  els.toggleSuggestDetailsBtn?.addEventListener("click", () => {
    state.suggestExpanded = !state.suggestExpanded;
    renderBanners();
  });

  // Topbar preferences popover menu
  function setSettingsMenuOpen(open) {
    if (!els.settingsPopover || !els.settingsMenuBtn) return;
    els.settingsPopover.hidden = !open;
    els.settingsMenuBtn.setAttribute("aria-expanded", String(Boolean(open)));
    els.settingsMenuBtn.classList.toggle("is-open", Boolean(open));
  }

  els.settingsMenuBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = els.settingsMenuBtn.getAttribute("aria-expanded") === "true";
    setSettingsMenuOpen(!isOpen);
  });

  document.addEventListener("click", (e) => {
    if (
      els.settingsPopover &&
      !els.settingsPopover.hidden &&
      !els.settingsMenuWrap?.contains(e.target)
    ) {
      setSettingsMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && els.settingsPopover && !els.settingsPopover.hidden) {
      setSettingsMenuOpen(false);
      els.settingsMenuBtn?.focus();
    }
  });
  els.openExtensionsBtn?.addEventListener("click", () => {
    if (hasExtensionEnv) {
      openExtensionsPage(chrome, browserInfo);
    }
  });

  els.groupBySelect?.addEventListener("change", async (e) => {
    const nextGroupBy = e.target.value || "browser_group";
    state.groupBy = nextGroupBy;
    if (!hasExtensionEnv) {
      demoStore.settings.dashboardGroupBy = nextGroupBy;
    } else {
      await saveSettings({ dashboardGroupBy: nextGroupBy });
    }
    renderAll();
  });

  els.autoGroupToggle?.addEventListener("change", async (e) => {
    const checked = Boolean(e.target.checked);
    const locale = state.locale;
    if (hasExtensionEnv && !state.tabGroupsApiAvailable && checked) {
      els.autoGroupToggle.checked = false;
      const permMsg = browserInfo.canOpenExtensionsPage
        ? t(
            "dashToastPermRequired",
            { extensionsUrl: browserInfo.extensionsUrl },
            locale
          )
        : t("dashToastPermRequiredFirefox", {}, locale);
      showUndoToast(permMsg, null);
      return;
    }

    if (!hasExtensionEnv) {
      demoStore.settings.autoGroupEnabled = checked;
      state.settings = { ...demoStore.settings };
      showUndoToast(
        t(checked ? "dashToastAutoGroupOn" : "dashToastAutoGroupOff", {}, locale),
        null
      );
      if (checked && state.model?.groupingSuggestions?.suggestions?.length > 0) {
        await applyAllGroupingSuggestions();
      } else {
        renderToolbar();
      }
      return;
    }

    state.settings = await saveSettings({ autoGroupEnabled: checked });
    showUndoToast(
      t(checked ? "dashToastAutoGroupOn" : "dashToastAutoGroupOff", {}, locale),
      null
    );
  });

  els.searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    renderAll();
  });

  for (const btn of els.filterButtons) {
    btn.addEventListener("click", () => {
      state.filter = btn.dataset.filter || "all";
      renderAll();
    });
  }

  els.sortSelect.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderAll();
  });

  els.clearDoneBtn.addEventListener("click", clearDoneItems);
  els.statAttentionBtn?.addEventListener("click", () => {
    const summary = state.model?.summary;
    if (!summary) return;
    if (summary.zombieCount > 0) {
      state.filter = "zombie";
    } else if (summary.duplicateExtraCount > 0) {
      state.filter = "duplicate";
    }
    renderAll();
    els.groupsGrid?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  els.undoToastBtn.addEventListener("click", undoLastAction);
  els.undoToastCloseBtn?.addEventListener("click", () => {
    hideUndoToast();
  });

  els.undoToast.addEventListener("mouseenter", () => {
    state.undoHovered = true;
    if (state.undoTimer) clearTimeout(state.undoTimer);
  });

  els.undoToast.addEventListener("mouseleave", () => {
    state.undoHovered = false;
    if (!els.undoToast.hidden && !state.undoExpiresAt) {
      scheduleUndoHide();
    }
  });

  window.addEventListener("hashchange", () => {
    parseFilterFromHash();
    renderAll();
    if (state.pendingFocusSaved) {
      state.pendingFocusSaved = false;
      focusSavedColumn();
    }
  });

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping =
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      document.activeElement?.isContentEditable;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      els.searchInput.focus();
      els.searchInput.select();
      return;
    }

    if (
      !isTyping &&
      !e.isComposing &&
      (e.metaKey || e.ctrlKey) &&
      !e.altKey &&
      !e.shiftKey &&
      e.key.toLowerCase() === "z" &&
      state.undoEntry &&
      !els.undoToast.hidden
    ) {
      e.preventDefault();
      undoLastAction();
      return;
    }

    if (
      !isTyping &&
      !e.isComposing &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      e.key.toLowerCase() === "n"
    ) {
      e.preventDefault();
      openNewTab();
      return;
    }

    if (e.key === "/" && !isTyping) {
      e.preventDefault();
      els.searchInput.focus();
      return;
    }

    if (e.key === "Escape" && document.activeElement === els.searchInput) {
      state.query = "";
      els.searchInput.value = "";
      els.searchInput.blur();
      renderAll();
    }
  });

  els.newGroupDropZone?.addEventListener("dragover", (e) => {
    const drag = state.draggingTab;
    if (!drag) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    setActiveDropTarget(els.newGroupDropZone);
  });

  els.newGroupDropZone?.addEventListener("dragleave", (e) => {
    if (
      activeDropTarget === els.newGroupDropZone &&
      !els.newGroupDropZone.contains(e.relatedTarget)
    ) {
      setActiveDropTarget(null);
    }
  });

  els.newGroupDropZone?.addEventListener("drop", (e) => {
    const drag = state.draggingTab;
    if (!drag) return;
    e.preventDefault();
    const captured = { ...drag };
    clearDragState();
    createNewGroupFromDrag([captured]);
  });

  els.ungroupDropZone?.addEventListener("dragover", (e) => {
    const drag = state.draggingTab;
    if (!drag || drag.sourceNativeGroupId === -1) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    setActiveDropTarget(els.ungroupDropZone);
  });

  els.ungroupDropZone?.addEventListener("dragleave", (e) => {
    if (
      activeDropTarget === els.ungroupDropZone &&
      !els.ungroupDropZone.contains(e.relatedTarget)
    ) {
      setActiveDropTarget(null);
    }
  });

  els.ungroupDropZone?.addEventListener("drop", (e) => {
    const drag = state.draggingTab;
    if (!drag || drag.sourceNativeGroupId === -1) return;
    e.preventDefault();
    const captured = { ...drag };
    clearDragState();
    moveTabToUngrouped(captured);
  });

  els.laterColumn?.addEventListener("dragover", (e) => {
    const drag = state.draggingTab;
    if (!drag || !drag.tab?.url) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    setActiveDropTarget(els.laterColumn);
  });

  els.laterColumn?.addEventListener("dragleave", (e) => {
    if (
      activeDropTarget === els.laterColumn &&
      !els.laterColumn.contains(e.relatedTarget)
    ) {
      setActiveDropTarget(null);
    }
  });

  els.laterColumn?.addEventListener("drop", (e) => {
    const drag = state.draggingTab;
    if (!drag || !drag.tab?.url) return;
    e.preventDefault();
    const tab = drag.tab;
    clearDragState();
    saveAndCloseTabs([tab], t("dashToastSavedAndClosed", {}, state.locale));
  });

  document.addEventListener("pointerover", (e) => {
    const target = e.target?.closest?.("[data-tooltip]");
    if (!target) return;
    if (target === activeTooltipTarget) return;
    showFloatingTooltip(target);
  });

  document.addEventListener("pointerout", (e) => {
    if (!activeTooltipTarget) return;
    const next = e.relatedTarget;
    if (next && activeTooltipTarget.contains(next)) return;
    const nextTarget = next?.closest?.("[data-tooltip]");
    if (nextTarget && nextTarget !== activeTooltipTarget) {
      showFloatingTooltip(nextTarget);
      return;
    }
    hideFloatingTooltip();
  });

  document.addEventListener("focusin", (e) => {
    const target = e.target?.closest?.("[data-tooltip]");
    if (target && target.matches(":focus-visible")) {
      showFloatingTooltip(target);
    }
  });

  document.addEventListener("focusout", (e) => {
    hideFloatingTooltip();
    if (
      e.target?.tagName === "SELECT" &&
      state.pendingRefreshAfterSelect
    ) {
      state.pendingRefreshAfterSelect = false;
      refreshData().catch(() => {});
    }
  });

  document.addEventListener("pointerdown", () => {
    hideFloatingTooltip();
  });

  window.addEventListener("scroll", hideFloatingTooltip, { passive: true });
  window.addEventListener("blur", hideFloatingTooltip);

  let resizeRafId = 0;
  const handleResizeRelayout = () => {
    hideFloatingTooltip();
    const nextCols = computeGridColumnCount();
    if (nextCols !== state.gridColCount && state.model) {
      renderGroups();
    }
  };

  if (typeof ResizeObserver === "function" && els.groupsGrid) {
    const ro = new ResizeObserver(() => {
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        handleResizeRelayout();
      });
    });
    ro.observe(els.groupsGrid);
  }
  window.addEventListener("resize", handleResizeRelayout);

  if (hasExtensionEnv) {
    let debounceTimer = null;
    const scheduleRefresh = () => {
      if (state.editingGroupId != null) {
        state.pendingRefreshAfterEdit = true;
        return;
      }
      if (document.activeElement?.tagName === "SELECT") {
        state.pendingRefreshAfterSelect = true;
        return;
      }
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (state.editingGroupId != null) {
          state.pendingRefreshAfterEdit = true;
          return;
        }
        if (document.activeElement?.tagName === "SELECT") {
          state.pendingRefreshAfterSelect = true;
          return;
        }
        refreshData().catch(() => {});
      }, 180);
    };

    chrome.tabs.onCreated.addListener(scheduleRefresh);
    chrome.tabs.onRemoved.addListener(scheduleRefresh);
    chrome.tabs.onUpdated.addListener((_tabId, changeInfo) => {
      if (
        "title" in changeInfo ||
        "url" in changeInfo ||
        "pinned" in changeInfo ||
        "audible" in changeInfo ||
        "groupId" in changeInfo ||
        changeInfo.status === "complete"
      ) {
        scheduleRefresh();
      }
    });
    chrome.tabs.onActivated.addListener(scheduleRefresh);
    if (chrome.tabGroups) {
      chrome.tabGroups.onCreated?.addListener(scheduleRefresh);
      chrome.tabGroups.onUpdated?.addListener(scheduleRefresh);
      chrome.tabGroups.onRemoved?.addListener(scheduleRefresh);
      chrome.tabGroups.onMoved?.addListener(scheduleRefresh);
    }
    chrome.storage.onChanged.addListener(scheduleRefresh);
  }
}

(async function init() {
  parseFilterFromHash();
  bindEvents();
  await refreshData();
  hydrateRecentZombieUndo();
  if (state.pendingFocusSaved) {
    state.pendingFocusSaved = false;
    focusSavedColumn();
  }
})();
