import { analyzeUrl } from "../shared/url-normalizer.js";
import { hasNativeTabGroupsApi } from "../shared/browser-env.js";
import { resolveLocale } from "../shared/i18n.js";
import {
  applyGroupingSuggestionsWithApi,
  planAutoGrouping,
  resolveTabGroupKey,
} from "../shared/auto-grouper.js";
import {
  classifyTabCreation,
  findDuplicateCandidate,
  isBlankOrNewTab,
  isFreshNavigationTab,
  isUserDuplicatedNavigation,
} from "../shared/dedup-engine.js";
import {
  DEFAULT_SETTINGS,
  addBypassKey,
  addBypassKeys,
  clearLastIntercepted,
  createDefaultStats,
  decrementStats,
  getBypassMap,
  getCleanedZombies,
  getLastIntercepted,
  getManualUngroupedTabs,
  getSettings,
  getStats,
  getTabMetaMap,
  incrementStats,
  markTabsManuallyUngrouped,
  pruneManualUngroupedTabs,
  reconcileTabActivity,
  recordTabAccess,
  removeCleanedZombiesByIds,
  removeDismissedZombie,
  removeManualUngroupedTabs,
  removeTabActivity,
  removeTabMeta,
  setLastIntercepted,
  setTabMeta,
} from "../shared/storage.js";
import { isRealWebTab } from "../shared/tab-insights.js";
import {
  getRecentCleanedBatch,
  restoreTabsWithApi,
} from "../shared/zombie-recovery.js";

const tabEventQueues = new Map();
const closedTabs = new Set();
const lastKnownGroupIdByTabId = new Map();
const autoGroupTimers = new Map();
const windowAutoGroupQueues = new Map();

function runForTab(tabId, fn) {
  if (tabId == null) return Promise.resolve();
  const prev = tabEventQueues.get(tabId) || Promise.resolve();
  const next = prev.then(() => fn()).catch(() => {});
  const tracked = next.finally(() => {
    if (tabEventQueues.get(tabId) === tracked) {
      tabEventQueues.delete(tabId);
    }
  });
  tabEventQueues.set(tabId, tracked);
  return tracked;
}

function createUndoToken() {
  return `to_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function resolveCanonicalKeyForActivity(url) {
  const analysis = analyzeUrl(url, { scope: "all" });
  return analysis.eligible ? analysis.canonicalKey : `raw:${url}`;
}

async function trackTabActivityForTab(tab, { countVisit = true } = {}) {
  if (!tab || tab.id == null || !isRealWebTab(tab)) return;
  const url = tab.url || tab.pendingUrl || "";
  if (!url) return;
  const canonicalKey = resolveCanonicalKeyForActivity(url);
  await recordTabAccess({
    tabId: tab.id,
    url,
    canonicalKey,
    now: Date.now(),
    countVisit,
  }).catch(() => {});
}

async function clearGlobalBadge() {
  try {
    await chrome.action.setBadgeText({ text: "" });
  } catch {
    // 忽略启动阶段瞬时状态
  }
}

function hasTabGroupsSupport() {
  return hasNativeTabGroupsApi(chrome);
}

function enqueueAutoGroupForWindow(windowId, task) {
  const prev = windowAutoGroupQueues.get(windowId) || Promise.resolve();
  const next = prev.then(() => task()).catch(() => {});
  const tracked = next.finally(() => {
    if (windowAutoGroupQueues.get(windowId) === tracked) {
      windowAutoGroupQueues.delete(windowId);
    }
  });
  windowAutoGroupQueues.set(windowId, tracked);
  return tracked;
}

async function runAutoGroupForWindow(windowId) {
  if (windowId == null || !hasTabGroupsSupport()) return;
  return enqueueAutoGroupForWindow(windowId, async () => {
    const [settings, rawTabs, tabGroups, manualUngroupedMap] = await Promise.all(
      [
        getSettings(),
        chrome.tabs.query({ windowId }).catch(() => []),
        chrome.tabGroups.query({ windowId }).catch(() => []),
        getManualUngroupedTabs().catch(() => ({})),
      ]
    );

    if (!settings.autoGroupEnabled) return;

    for (const tab of rawTabs) {
      if (tab?.id != null) {
        lastKnownGroupIdByTabId.set(
          tab.id,
          typeof tab.groupId === "number" ? tab.groupId : -1
        );
      }
    }

    const locale = resolveLocale(settings.language || "auto");
    const plan = planAutoGrouping({
      rawTabs,
      tabGroups,
      locale,
      manualUngroupedMap,
      targetWindowId: windowId,
      closedTabIds: closedTabs,
    });

    if (plan.staleManualTabIds.length > 0) {
      await removeManualUngroupedTabs(plan.staleManualTabIds).catch(() => {});
    }

    if (plan.suggestions.length === 0) return;

    await applyGroupingSuggestionsWithApi(plan.suggestions);
  });
}

function scheduleAutoGroupForWindow(windowId, delayMs = 650) {
  if (windowId == null || !hasTabGroupsSupport()) return;
  const prevTimer = autoGroupTimers.get(windowId);
  if (prevTimer) {
    clearTimeout(prevTimer);
  }
  const timer = setTimeout(() => {
    autoGroupTimers.delete(windowId);
    runAutoGroupForWindow(windowId).catch(() => {});
  }, delayMs);
  autoGroupTimers.set(windowId, timer);
}

async function scheduleAutoGroupAllWindows(delayMs = 400) {
  if (!hasTabGroupsSupport()) return;
  const tabs = await chrome.tabs.query({}).catch(() => []);
  const windowIds = new Set();
  for (const tab of tabs) {
    if (tab?.windowId != null) {
      windowIds.add(tab.windowId);
    }
  }
  for (const windowId of windowIds) {
    scheduleAutoGroupForWindow(windowId, delayMs);
  }
}

async function seedKnownTabGroupsAndPrune(liveTabs = []) {
  const liveIds = [];
  for (const tab of liveTabs) {
    if (tab?.id == null) continue;
    liveIds.push(tab.id);
    lastKnownGroupIdByTabId.set(
      tab.id,
      typeof tab.groupId === "number" ? tab.groupId : -1
    );
  }
  await pruneManualUngroupedTabs(liveIds).catch(() => {});
}

async function openOrFocusDashboard(hash = "") {
  const baseUrl = chrome.runtime.getURL("src/dashboard/dashboard.html");
  const normalizedHash = hash
    ? hash.startsWith("#")
      ? hash
      : `#${hash}`
    : "";
  const targetUrl = `${baseUrl}${normalizedHash}`;

  const allTabs = await chrome.tabs.query({});
  const existing = allTabs.find((t) => (t.url || "").startsWith(baseUrl));

  if (existing?.id != null) {
    if (normalizedHash && existing.url !== targetUrl) {
      await chrome.tabs.update(existing.id, { url: targetUrl, active: true });
    } else {
      await chrome.tabs.update(existing.id, { active: true });
    }
    if (existing.windowId != null) {
      await chrome.windows
        .update(existing.windowId, { focused: true })
        .catch(() => {});
    }
    return existing;
  }

  return chrome.tabs.create({ url: targetUrl, active: true });
}

async function flashBadge(tabId, text = "1") {
  try {
    await chrome.action.setBadgeBackgroundColor({ color: "#0071E3" });
    await chrome.action.setBadgeText({ text, tabId });
    setTimeout(() => {
      chrome.action.setBadgeText({ text: "", tabId }).catch(() => {});
    }, 3000);
  } catch {
    // 忽略标签页已关闭的瞬时异常
  }
}

async function showInPageToast(targetTabId, payload) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: targetTabId },
      files: ["src/content/toast.js"],
    });
    await chrome.scripting.executeScript({
      target: { tabId: targetTabId },
      func: (data) => {
        if (typeof globalThis.__TABONCE_SHOW_TOAST__ === "function") {
          globalThis.__TABONCE_SHOW_TOAST__(data);
        }
      },
      args: [payload],
    });
    return true;
  } catch {
    return false;
  }
}

async function handleReopenDuplicate(token) {
  const last = await getLastIntercepted();
  if (!last || (token && last.token !== token)) {
    return { ok: false, reason: "expired_or_missing" };
  }

  await addBypassKey(last.canonicalKey, 15_000);
  await decrementStats(last.platform || "web");
  await clearLastIntercepted();

  try {
    const [activeTab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true,
    });
    await chrome.tabs.create({
      url: last.url,
      windowId: activeTab?.windowId ?? last.windowId,
      index: activeTab ? activeTab.index + 1 : undefined,
      active: true,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err?.message || "create_tab_failed" };
  }
}

async function handleRestoreCleanedZombies({
  batchId = "",
  ids = null,
  activeSingle = false,
} = {}) {
  const list = await getCleanedZombies();
  let targets = [];
  if (Array.isArray(ids) && ids.length > 0) {
    const idSet = new Set(ids);
    targets = list.filter((item) => idSet.has(item.id));
  } else if (batchId) {
    targets = list.filter((item) => item.batchId === batchId);
  } else {
    const latest = getRecentCleanedBatch(list, { maxAgeMs: Infinity });
    targets = latest ? latest.items : [];
  }

  if (targets.length === 0) {
    return { ok: false, reason: "nothing_to_restore", restoredCount: 0 };
  }

  const result = await restoreTabsWithApi(targets, {
    addBypassKeysFn: addBypassKeys,
    removeManualUngroupedFn: removeManualUngroupedTabs,
    activeSingle,
  });

  if (result.restoredCount > 0) {
    const restoredIds = result.restoredSnapshots
      .map((s) => s.id)
      .filter(Boolean);
    await removeCleanedZombiesByIds(restoredIds);
  }

  return {
    ok: result.restoredCount > 0,
    restoredCount: result.restoredCount,
  };
}

// --- 同步注册所有 MV3 顶层事件监听器 ---

chrome.runtime.onInstalled.addListener(async (details) => {
  const existing = await chrome.storage.local.get(["settings", "stats"]);
  if (!existing.settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
  if (!existing.stats) {
    await chrome.storage.local.set({ stats: createDefaultStats() });
  }

  if (details.reason === "install") {
    await chrome.tabs.create({
      url: chrome.runtime.getURL("src/welcome/welcome.html"),
      active: true,
    });
  }

  const liveTabs = await chrome.tabs.query({}).catch(() => []);
  await reconcileTabActivity(liveTabs, resolveCanonicalKeyForActivity).catch(
    () => {}
  );
  await seedKnownTabGroupsAndPrune(liveTabs);
  await clearGlobalBadge();
  scheduleAutoGroupAllWindows(800).catch(() => {});
});

if (chrome.runtime?.onStartup) {
  chrome.runtime.onStartup.addListener(async () => {
    const liveTabs = await chrome.tabs.query({}).catch(() => []);
    await reconcileTabActivity(liveTabs, resolveCanonicalKeyForActivity).catch(
      () => {}
    );
    await seedKnownTabGroupsAndPrune(liveTabs);
    await clearGlobalBadge();
    scheduleAutoGroupAllWindows(1200).catch(() => {});
  });
}

if (chrome.commands?.onCommand) {
  chrome.commands.onCommand.addListener((command) => {
    if (command === "open-dashboard") {
      openOrFocusDashboard().catch(() => {});
    }
  });
}

async function evaluateTabForDedup(
  tabId,
  { currentUrl, changeUrl = "", isComplete = false, tab }
) {
  if (closedTabs.has(tabId) || !currentUrl || isBlankOrNewTab(currentUrl)) {
    return;
  }

  const now = Date.now();
  const [settings, tabMetaMap, bypassMap, allTabs] = await Promise.all([
    getSettings(),
    getTabMetaMap(),
    getBypassMap(),
    chrome.tabs.query({}),
  ]);

  const liveTab = allTabs.find((t) => t.id === tabId);
  if (!liveTab) {
    return;
  }

  let meta = tabMetaMap[String(tabId)];
  if (!meta) {
    meta = {
      createdAt: now,
      settledAt: null,
      settledOnDifferentPage: false,
      wasNewTab: false,
      isUserDuplicated: false,
      pendingDuplicateVerify: false,
      lastUrl: "",
    };
  }

  // 若该标签页曾在另一个真实网页停留超过 3 秒，随后发生站内跳转到新 URL，则视为已有历史栈的老标签页
  if (
    changeUrl &&
    meta.settledAt &&
    now - meta.settledAt > 3000 &&
    meta.lastUrl &&
    meta.lastUrl !== changeUrl &&
    !isBlankOrNewTab(meta.lastUrl)
  ) {
    meta = {
      ...meta,
      wasNewTab: false,
      settledOnDifferentPage: true,
    };
    await setTabMeta(tabId, meta);
  }

  if (meta.pendingDuplicateVerify) {
    if (!isComplete) {
      return;
    }
    meta = {
      ...meta,
      pendingDuplicateVerify: false,
    };
    await setTabMeta(tabId, meta);
  }

  const currentAnalysis = analyzeUrl(currentUrl, {
    scope: settings.scope || "all",
  });

  if (!isFreshNavigationTab(meta, now)) {
    if (isComplete) {
      await setTabMeta(tabId, {
        ...meta,
        lastUrl: currentUrl,
        settledAt: meta.settledAt || now,
      });
    }
    return;
  }

  const decision = findDuplicateCandidate({
    currentTab: liveTab || tab,
    currentAnalysis,
    allTabs,
    settings,
    bypassMap,
    now,
  });

  if (decision.action !== "switch_and_close") {
    if (isComplete) {
      await setTabMeta(tabId, {
        ...meta,
        wasNewTab: false,
        lastUrl: currentUrl,
        settledAt: meta.settledAt || now,
      });
    }
    return;
  }

  closedTabs.add(tabId);
  const { targetTab, canonicalKey, platformLabel } = decision;
  const token = createUndoToken();

  await setLastIntercepted({
    token,
    url: currentUrl,
    canonicalKey,
    platform: currentAnalysis.platform,
    platformLabel,
    targetTabId: targetTab.id,
    windowId: targetTab.windowId,
    timestamp: now,
  });

  // 先切回已打开标签页，再关闭重复标签页
  await chrome.tabs.update(targetTab.id, { active: true });
  if (targetTab.windowId !== liveTab.windowId) {
    await chrome.windows
      .update(targetTab.windowId, { focused: true })
      .catch(() => {});
  }

  await chrome.tabs.remove(tabId);
  await incrementStats(currentAnalysis.platform || "web");

  const toastShown = await showInPageToast(targetTab.id, {
    token,
    platformLabel,
    locale: settings.language || "auto",
    durationMs: settings.toastDurationMs || 3200,
    position: settings.toastPosition || "top-right",
    offsetY:
      typeof settings.toastOffsetY === "number" ? settings.toastOffsetY : 8,
  });
  if (!toastShown) {
    await flashBadge(targetTab.id, "1");
  }
}

chrome.tabs.onCreated.addListener((tab) => {
  if (tab.id == null) return;
  lastKnownGroupIdByTabId.set(
    tab.id,
    typeof tab.groupId === "number" ? tab.groupId : -1
  );
  runForTab(tab.id, async () => {
    const windowTabs =
      typeof tab.windowId === "number"
        ? await chrome.tabs.query({ windowId: tab.windowId }).catch(() => [])
        : [];
    const info = classifyTabCreation(tab, windowTabs);
    await setTabMeta(tab.id, {
      createdAt: Date.now(),
      settledAt: null,
      settledOnDifferentPage: false,
      wasNewTab: info.wasNewTab,
      isUserDuplicated: info.isUserDuplicated,
      pendingDuplicateVerify: info.pendingDuplicateVerify,
      lastUrl: info.initialUrl,
    });
    if (isRealWebTab(tab)) {
      await trackTabActivityForTab(tab, { countVisit: true });
    }
  });
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  if (tabId == null) return;
  chrome.tabs
    .get(tabId)
    .then((tab) => trackTabActivityForTab(tab, { countVisit: true }))
    .catch(() => {});
});

if (chrome.windows?.onFocusChanged) {
  chrome.windows.onFocusChanged.addListener((windowId) => {
    if (
      windowId == null ||
      windowId === chrome.windows.WINDOW_ID_NONE
    ) {
      return;
    }
    chrome.tabs
      .query({ active: true, windowId })
      .then((tabs) => {
        if (tabs[0]) {
          return trackTabActivityForTab(tabs[0], { countVisit: true });
        }
        return undefined;
      })
      .catch(() => {});
  });
}

if (chrome.webNavigation?.onCommitted) {
  chrome.webNavigation.onCommitted.addListener((details) => {
    if (details.frameId !== 0 || details.tabId == null || details.tabId < 0) {
      return;
    }

    runForTab(details.tabId, async () => {
      if (closedTabs.has(details.tabId)) return;

      const tabMetaMap = await getTabMetaMap();
      const now = Date.now();
      const meta = tabMetaMap[String(details.tabId)] || {
        createdAt: now,
        settledAt: null,
        settledOnDifferentPage: false,
        wasNewTab: false,
        isUserDuplicated: false,
        pendingDuplicateVerify: false,
        lastUrl: "",
      };

      if (isUserDuplicatedNavigation(details, meta)) {
        await setTabMeta(details.tabId, {
          ...meta,
          isUserDuplicated: true,
          pendingDuplicateVerify: false,
          wasNewTab: false,
        });
        return;
      }

      if (meta.pendingDuplicateVerify) {
        await setTabMeta(details.tabId, {
          ...meta,
          pendingDuplicateVerify: false,
        });
        const tab = await chrome.tabs.get(details.tabId).catch(() => null);
        if (tab) {
          await evaluateTabForDedup(details.tabId, {
            currentUrl: details.url || tab.url || "",
            changeUrl: details.url || "",
            isComplete: false,
            tab,
          });
        }
      }
    });
  });
}

chrome.tabs.onRemoved.addListener((tabId) => {
  tabEventQueues.delete(tabId);
  closedTabs.delete(tabId);
  lastKnownGroupIdByTabId.delete(tabId);
  removeTabMeta(tabId).catch(() => {});
  removeTabActivity(tabId).catch(() => {});
  removeDismissedZombie(tabId).catch(() => {});
  removeManualUngroupedTabs([tabId]).catch(() => {});
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (typeof changeInfo.groupId === "number") {
    const prevGroupId = lastKnownGroupIdByTabId.get(tabId);
    lastKnownGroupIdByTabId.set(tabId, changeInfo.groupId);
    if (changeInfo.groupId === -1 && prevGroupId != null && prevGroupId !== -1) {
      const groupKey = resolveTabGroupKey(tab.url || tab.pendingUrl || "");
      markTabsManuallyUngrouped([{ tabId, groupKey }]).catch(() => {});
    } else if (changeInfo.groupId >= 0) {
      removeManualUngroupedTabs([tabId]).catch(() => {});
    }
  }

  if (changeInfo.url && isRealWebTab(tab)) {
    trackTabActivityForTab(tab, { countVisit: Boolean(tab.active) }).catch(
      () => {}
    );
  }

  const isUngroupedReady =
    (tab.groupId == null || tab.groupId === -1) &&
    !tab.pinned &&
    !closedTabs.has(tabId) &&
    isRealWebTab(tab) &&
    (changeInfo.status === "complete" ||
      ((changeInfo.url || changeInfo.title) && tab.status === "complete"));

  if (isUngroupedReady) {
    scheduleAutoGroupForWindow(tab.windowId, 650);
  }

  if (!changeInfo.url && changeInfo.status !== "complete") {
    return;
  }

  const currentUrl = changeInfo.url || tab.url || "";
  if (!currentUrl || isBlankOrNewTab(currentUrl)) {
    return;
  }

  runForTab(tabId, () =>
    evaluateTabForDedup(tabId, {
      currentUrl,
      changeUrl: changeInfo.url || "",
      isComplete: changeInfo.status === "complete",
      tab,
    })
  );
});

if (chrome.storage?.onChanged) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local" || !changes.settings) return;
    const wasEnabled = Boolean(changes.settings.oldValue?.autoGroupEnabled);
    const isEnabled = Boolean(changes.settings.newValue?.autoGroupEnabled);
    if (!wasEnabled && isEnabled) {
      scheduleAutoGroupAllWindows(150).catch(() => {});
    }
  });
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== "object") return false;

  if (message.type === "TABONCE_REOPEN_DUPLICATE") {
    handleReopenDuplicate(message.token).then(sendResponse);
    return true;
  }

  if (message.type === "TABONCE_GET_STATE") {
    Promise.all([getSettings(), getStats(), getLastIntercepted()]).then(
      ([settings, stats, lastIntercepted]) => {
        sendResponse({ settings, stats, lastIntercepted });
      }
    );
    return true;
  }

  if (message.type === "TABONCE_PREVIEW_TOAST") {
    (async () => {
      const [settings, tabs] = await Promise.all([
        getSettings(),
        chrome.tabs.query({ active: true, lastFocusedWindow: true }),
      ]);
      const activeTab = tabs[0];
      if (!activeTab?.id) {
        return { ok: false, reason: "no_active_tab" };
      }
      const position = message.position || settings.toastPosition || "top-right";
      const offsetY =
        typeof message.offsetY === "number"
          ? message.offsetY
          : settings.toastOffsetY ?? 8;
      const ok = await showInPageToast(activeTab.id, {
        token: "preview",
        isPreview: true,
        locale: settings.language || "auto",
        durationMs: settings.toastDurationMs || 3200,
        position,
        offsetY,
      });
      return { ok: Boolean(ok) };
    })().then(sendResponse);
    return true;
  }

  if (message.type === "TABONCE_OPEN_DASHBOARD") {
    openOrFocusDashboard(message.hash || "")
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, reason: err?.message }));
    return true;
  }

  if (message.type === "TABONCE_RESTORE_CLEANED_ZOMBIES") {
    handleRestoreCleanedZombies({
      batchId: message.batchId || "",
      ids: Array.isArray(message.ids) ? message.ids : null,
      activeSingle: Boolean(message.activeSingle),
    })
      .then(sendResponse)
      .catch((err) =>
        sendResponse({
          ok: false,
          reason: err?.message || "restore_failed",
          restoredCount: 0,
        })
      );
    return true;
  }

  return false;
});

clearGlobalBadge().catch(() => {});
