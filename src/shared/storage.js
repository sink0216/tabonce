/**
 * 封装 chrome.storage.local 与 chrome.storage.session 读写，含每日统计滚动重置
 */

import {
  mergeCleanedZombies,
  pruneCleanedZombies,
} from "./zombie-recovery.js";

function getSessionStorage() {
  return chrome.storage?.session || chrome.storage.local;
}

export const VALID_ZOMBIE_THRESHOLDS = new Set([12, 24, 72, 168]);
export const VALID_DASHBOARD_GROUP_BY = new Set([
  "auto",
  "browser_group",
  "domain",
]);
export const VALID_LANGUAGES = new Set(["auto", "zh", "en"]);

export const DEFAULT_SETTINGS = {
  enabled: true,
  autoGroupEnabled: true,
  scope: "all", // 'all' | 'docs_only'
  whitelist: [],
  toastDurationMs: 3200,
  toastPosition: "top-right", // 'top-right' | 'top-center' | 'bottom-right' | 'bottom-left'
  toastOffsetY: 8,
  zombieThresholdHours: 24, // 12 | 24 | 72 | 168
  dashboardGroupBy: "auto", // 'auto' | 'browser_group' | 'domain'
  language: "auto", // 'auto' | 'zh' | 'en'
};

export function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createDefaultStats(date = new Date()) {
  return {
    totalBlocked: 0,
    todayBlocked: 0,
    todayKey: getTodayKey(date),
    byPlatform: {},
  };
}

function normalizeStats(rawStats) {
  const todayKey = getTodayKey();
  const base = createDefaultStats();
  if (!rawStats || typeof rawStats !== "object") {
    return base;
  }
  const sameDay = rawStats.todayKey === todayKey;
  return {
    totalBlocked: Math.max(0, Number(rawStats.totalBlocked) || 0),
    todayBlocked: sameDay ? Math.max(0, Number(rawStats.todayBlocked) || 0) : 0,
    todayKey,
    byPlatform:
      rawStats.byPlatform && typeof rawStats.byPlatform === "object"
        ? { ...rawStats.byPlatform }
        : {},
  };
}

const VALID_TOAST_POSITIONS = new Set([
  "top-right",
  "top-center",
  "bottom-right",
  "bottom-left",
]);

function normalizeToastOffsetY(val, fallback = DEFAULT_SETTINGS.toastOffsetY) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(80, Math.round(num)));
}

function normalizeZombieThresholdHours(
  val,
  fallback = DEFAULT_SETTINGS.zombieThresholdHours
) {
  const num = Number(val);
  return VALID_ZOMBIE_THRESHOLDS.has(num) ? num : fallback;
}

function normalizeDashboardGroupBy(
  val,
  fallback = DEFAULT_SETTINGS.dashboardGroupBy
) {
  return VALID_DASHBOARD_GROUP_BY.has(val) ? val : fallback;
}

function normalizeLanguage(val, fallback = DEFAULT_SETTINGS.language) {
  return VALID_LANGUAGES.has(val) ? val : fallback;
}

export async function getSettings() {
  const data = await chrome.storage.local.get("settings");
  const raw = data.settings || {};
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    autoGroupEnabled:
      raw.autoGroupEnabled !== undefined
        ? Boolean(raw.autoGroupEnabled)
        : DEFAULT_SETTINGS.autoGroupEnabled,
    whitelist: Array.isArray(raw.whitelist) ? raw.whitelist : [],
    toastPosition: VALID_TOAST_POSITIONS.has(raw.toastPosition)
      ? raw.toastPosition
      : DEFAULT_SETTINGS.toastPosition,
    toastOffsetY: normalizeToastOffsetY(raw.toastOffsetY),
    zombieThresholdHours: normalizeZombieThresholdHours(
      raw.zombieThresholdHours
    ),
    dashboardGroupBy: normalizeDashboardGroupBy(raw.dashboardGroupBy),
    language: normalizeLanguage(raw.language),
  };
}

export async function saveSettings(partial) {
  const current = await getSettings();
  const nextAutoGroupEnabled =
    partial.autoGroupEnabled !== undefined
      ? Boolean(partial.autoGroupEnabled)
      : current.autoGroupEnabled;
  const nextPosition =
    partial.toastPosition && VALID_TOAST_POSITIONS.has(partial.toastPosition)
      ? partial.toastPosition
      : current.toastPosition;
  const nextOffsetY =
    partial.toastOffsetY !== undefined
      ? normalizeToastOffsetY(partial.toastOffsetY, current.toastOffsetY)
      : current.toastOffsetY;
  const nextZombieThresholdHours =
    partial.zombieThresholdHours !== undefined
      ? normalizeZombieThresholdHours(
          partial.zombieThresholdHours,
          current.zombieThresholdHours
        )
      : current.zombieThresholdHours;
  const nextDashboardGroupBy =
    partial.dashboardGroupBy !== undefined
      ? normalizeDashboardGroupBy(
          partial.dashboardGroupBy,
          current.dashboardGroupBy
        )
      : current.dashboardGroupBy;
  const nextLanguage =
    partial.language !== undefined
      ? normalizeLanguage(partial.language, current.language)
      : current.language;
  const next = {
    ...current,
    ...partial,
    autoGroupEnabled: nextAutoGroupEnabled,
    whitelist: Array.isArray(partial.whitelist)
      ? partial.whitelist
      : current.whitelist,
    toastPosition: nextPosition,
    toastOffsetY: nextOffsetY,
    zombieThresholdHours: nextZombieThresholdHours,
    dashboardGroupBy: nextDashboardGroupBy,
    language: nextLanguage,
  };
  await chrome.storage.local.set({ settings: next });
  return next;
}

export async function getStats() {
  const data = await chrome.storage.local.get("stats");
  return normalizeStats(data.stats);
}

export async function incrementStats(platform = "web") {
  const stats = await getStats();
  stats.totalBlocked += 1;
  stats.todayBlocked += 1;
  stats.byPlatform[platform] = (stats.byPlatform[platform] || 0) + 1;
  await chrome.storage.local.set({ stats });
  return stats;
}

export async function decrementStats(platform = "web") {
  const stats = await getStats();
  stats.totalBlocked = Math.max(0, stats.totalBlocked - 1);
  stats.todayBlocked = Math.max(0, stats.todayBlocked - 1);
  if (stats.byPlatform[platform]) {
    stats.byPlatform[platform] = Math.max(0, stats.byPlatform[platform] - 1);
  }
  await chrome.storage.local.set({ stats });
  return stats;
}

export async function getBypassMap() {
  const data = await getSessionStorage().get("bypassMap");
  const raw = data.bypassMap || {};
  const now = Date.now();
  const cleaned = {};
  for (const [key, expiry] of Object.entries(raw)) {
    if (typeof expiry === "number" && expiry > now) {
      cleaned[key] = expiry;
    }
  }
  return cleaned;
}

export async function addBypassKey(canonicalKey, ttlMs = 15_000) {
  return addBypassKeys(canonicalKey ? [canonicalKey] : [], ttlMs);
}

export async function addBypassKeys(canonicalKeys = [], ttlMs = 15_000) {
  const valid = (canonicalKeys || []).filter(Boolean);
  const bypassMap = await getBypassMap();
  if (valid.length === 0) return bypassMap;
  const expiry = Date.now() + ttlMs;
  for (const key of valid) {
    bypassMap[key] = expiry;
  }
  await getSessionStorage().set({ bypassMap });
  return bypassMap;
}

let tabMetaWriteQueue = Promise.resolve();

function enqueueTabMetaWrite(task) {
  const result = tabMetaWriteQueue.then(task, task);
  tabMetaWriteQueue = result.catch(() => {});
  return result;
}

export async function getTabMetaMap() {
  const data = await getSessionStorage().get("tabMeta");
  return data.tabMeta || {};
}

export function setTabMeta(tabId, meta) {
  return enqueueTabMetaWrite(async () => {
    const map = await getTabMetaMap();
    map[String(tabId)] = meta;
    await getSessionStorage().set({ tabMeta: map });
  });
}

export function removeTabMeta(tabId) {
  return enqueueTabMetaWrite(async () => {
    const map = await getTabMetaMap();
    if (String(tabId) in map) {
      delete map[String(tabId)];
      await getSessionStorage().set({ tabMeta: map });
    }
  });
}

export async function getLastIntercepted() {
  const data = await getSessionStorage().get("lastIntercepted");
  return data.lastIntercepted || null;
}

export async function setLastIntercepted(entry) {
  await getSessionStorage().set({ lastIntercepted: entry });
}

export async function clearLastIntercepted() {
  await getSessionStorage().remove("lastIntercepted");
}

// --- 标签页活跃度与访问频次持久化 ---

let activityWriteQueue = Promise.resolve();

function enqueueActivityWrite(task) {
  const result = activityWriteQueue.then(task, task);
  activityWriteQueue = result.catch(() => {});
  return result;
}

function normalizeTabActivity(raw) {
  const byTabId =
    raw?.byTabId && typeof raw.byTabId === "object" ? { ...raw.byTabId } : {};
  const byKey =
    raw?.byKey && typeof raw.byKey === "object" ? { ...raw.byKey } : {};
  return { byTabId, byKey };
}

function pruneActivityByKey(byKey, maxEntries = 600, keepEntries = 500) {
  const entries = Object.entries(byKey);
  if (entries.length <= maxEntries) return byKey;
  entries.sort(
    (a, b) => (b[1]?.lastVisitedAt || 0) - (a[1]?.lastVisitedAt || 0)
  );
  return Object.fromEntries(entries.slice(0, keepEntries));
}

export async function getTabActivity() {
  const data = await chrome.storage.local.get("tabActivity");
  return normalizeTabActivity(data.tabActivity);
}

export function recordTabAccess({
  tabId,
  url,
  canonicalKey,
  now = Date.now(),
  countVisit = true,
  minIntervalMs = 1500,
}) {
  if (tabId == null || !url) return Promise.resolve(null);
  return enqueueActivityWrite(async () => {
    const activity = await getTabActivity();
    const tabKey = String(tabId);
    const key = canonicalKey || `raw:${url}`;
    const prevTab = activity.byTabId[tabKey];
    const prevKey = activity.byKey[key];

    const sameTabSameKey =
      prevTab &&
      prevTab.lastKey === key &&
      now - (prevTab.lastAccessedAt || 0) < minIntervalMs;

    const shouldIncrement = Boolean(countVisit) && (!prevTab || !sameTabSameKey);

    const nextTabVisitCount = prevTab
      ? (prevTab.visitCount || 1) + (shouldIncrement ? 1 : 0)
      : 1;

    activity.byTabId[tabKey] = {
      firstSeenAt: prevTab?.firstSeenAt || now,
      lastAccessedAt: Math.max(prevTab?.lastAccessedAt || 0, now),
      visitCount: nextTabVisitCount,
      lastUrl: url,
      lastKey: key,
    };

    const nextKeyTotal = prevKey
      ? (prevKey.totalVisits || 1) + (shouldIncrement ? 1 : 0)
      : 1;

    activity.byKey[key] = {
      totalVisits: Math.max(nextKeyTotal, nextTabVisitCount),
      lastVisitedAt: Math.max(prevKey?.lastVisitedAt || 0, now),
    };

    activity.byKey = pruneActivityByKey(activity.byKey);
    await chrome.storage.local.set({ tabActivity: activity });
    return activity;
  });
}

export function removeTabActivity(tabId) {
  if (tabId == null) return Promise.resolve();
  return enqueueActivityWrite(async () => {
    const activity = await getTabActivity();
    const key = String(tabId);
    if (key in activity.byTabId) {
      delete activity.byTabId[key];
      await chrome.storage.local.set({ tabActivity: activity });
    }
  });
}

export function reconcileTabActivity(
  liveTabs = [],
  resolveKey = (url) => `raw:${url}`,
  now = Date.now()
) {
  return enqueueActivityWrite(async () => {
    const activity = await getTabActivity();
    const liveIdSet = new Set();
    let changed = false;

    for (const tab of liveTabs) {
      if (!tab || tab.id == null) continue;
      const url = tab.url || tab.pendingUrl || "";
      if (
        !url ||
        (!url.startsWith("http://") &&
          !url.startsWith("https://") &&
          !url.startsWith("file://"))
      ) {
        continue;
      }
      const tabKey = String(tab.id);
      liveIdSet.add(tabKey);
      if (!activity.byTabId[tabKey]) {
        const canonicalKey = resolveKey(url);
        const accessedAt =
          typeof tab.lastAccessed === "number" && tab.lastAccessed > 0
            ? tab.lastAccessed
            : now;
        activity.byTabId[tabKey] = {
          firstSeenAt: accessedAt,
          lastAccessedAt: accessedAt,
          visitCount: 1,
          lastUrl: url,
          lastKey: canonicalKey,
        };
        if (!activity.byKey[canonicalKey]) {
          activity.byKey[canonicalKey] = {
            totalVisits: 1,
            lastVisitedAt: accessedAt,
          };
        }
        changed = true;
      }
    }

    for (const existingId of Object.keys(activity.byTabId)) {
      if (!liveIdSet.has(existingId)) {
        delete activity.byTabId[existingId];
        changed = true;
      }
    }

    if (changed) {
      activity.byKey = pruneActivityByKey(activity.byKey);
      await chrome.storage.local.set({ tabActivity: activity });
    }
    return activity;
  });
}

// --- 本会话已忽略的僵尸页提醒 ---

export async function getDismissedZombies() {
  const data = await getSessionStorage().get("dismissedZombies");
  return data.dismissedZombies && typeof data.dismissedZombies === "object"
    ? data.dismissedZombies
    : {};
}

export async function dismissZombieTab(tabId, now = Date.now()) {
  if (tabId == null) return {};
  const current = await getDismissedZombies();
  current[String(tabId)] = now;
  await getSessionStorage().set({ dismissedZombies: current });
  return current;
}

export async function removeDismissedZombie(tabId) {
  if (tabId == null) return;
  const current = await getDismissedZombies();
  const key = String(tabId);
  if (key in current) {
    delete current[key];
    await getSessionStorage().set({ dismissedZombies: current });
  }
}

// --- 稍后阅读清单 ---

let savedTabsWriteQueue = Promise.resolve();

function enqueueSavedTabsWrite(task) {
  const result = savedTabsWriteQueue.then(task, task);
  savedTabsWriteQueue = result.catch(() => {});
  return result;
}

function createSavedTabId() {
  return `st_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function getSavedTabs() {
  const data = await chrome.storage.local.get("savedTabs");
  return Array.isArray(data.savedTabs) ? data.savedTabs : [];
}

export function saveTabsForLater(items = []) {
  return enqueueSavedTabsWrite(async () => {
    const list = await getSavedTabs();
    const activeUrls = new Set(
      list.filter((item) => !item.done).map((item) => item.url)
    );
    const now = Date.now();
    const added = [];

    for (const raw of items) {
      if (!raw?.url || activeUrls.has(raw.url)) continue;
      activeUrls.add(raw.url);
      added.push({
        id: createSavedTabId(),
        url: raw.url,
        title: raw.title || raw.url,
        hostname: raw.hostname || "",
        platformLabel: raw.platformLabel || "",
        favIconUrl: raw.favIconUrl || "",
        savedAt: now,
        done: false,
        doneAt: null,
      });
    }

    if (added.length > 0) {
      const next = [...added, ...list];
      await chrome.storage.local.set({ savedTabs: next });
      return next;
    }
    return list;
  });
}

export function toggleSavedTabDone(id) {
  return enqueueSavedTabsWrite(async () => {
    const list = await getSavedTabs();
    const now = Date.now();
    const next = list.map((item) => {
      if (item.id !== id) return item;
      const done = !item.done;
      return { ...item, done, doneAt: done ? now : null };
    });
    await chrome.storage.local.set({ savedTabs: next });
    return next;
  });
}

export function removeSavedTab(id) {
  return removeSavedTabsByIds(id != null ? [id] : []);
}

export function removeSavedTabsByIds(ids = []) {
  const idSet = new Set((ids || []).filter(Boolean));
  if (idSet.size === 0) return getSavedTabs();
  return enqueueSavedTabsWrite(async () => {
    const list = await getSavedTabs();
    const next = list.filter((item) => !idSet.has(item.id));
    if (next.length !== list.length) {
      await chrome.storage.local.set({ savedTabs: next });
    }
    return next;
  });
}

export function clearDoneSavedTabs() {
  return enqueueSavedTabsWrite(async () => {
    const list = await getSavedTabs();
    const next = list.filter((item) => !item.done);
    await chrome.storage.local.set({ savedTabs: next });
    return next;
  });
}

// --- 本会话已手动移出分组的标签页 ---

let manualUngroupWriteQueue = Promise.resolve();

function enqueueManualUngroupWrite(task) {
  const result = manualUngroupWriteQueue.then(task, task);
  manualUngroupWriteQueue = result.catch(() => {});
  return result;
}

export async function getManualUngroupedTabs() {
  const data = await getSessionStorage().get("manualUngroupedTabs");
  return data.manualUngroupedTabs &&
    typeof data.manualUngroupedTabs === "object"
    ? data.manualUngroupedTabs
    : {};
}

export function markTabsManuallyUngrouped(entries = [], now = Date.now()) {
  const valid = (entries || []).filter((e) => e && e.tabId != null);
  if (valid.length === 0) return Promise.resolve({});
  return enqueueManualUngroupWrite(async () => {
    const map = { ...(await getManualUngroupedTabs()) };
    for (const entry of valid) {
      map[String(entry.tabId)] = {
        groupKey: typeof entry.groupKey === "string" ? entry.groupKey : "",
        at: now,
      };
    }
    await getSessionStorage().set({ manualUngroupedTabs: map });
    return map;
  });
}

export function removeManualUngroupedTabs(tabIds = []) {
  const keys = (tabIds || [])
    .filter((id) => id != null)
    .map((id) => String(id));
  if (keys.length === 0) return Promise.resolve({});
  return enqueueManualUngroupWrite(async () => {
    const map = { ...(await getManualUngroupedTabs()) };
    let changed = false;
    for (const key of keys) {
      if (key in map) {
        delete map[key];
        changed = true;
      }
    }
    if (changed) {
      await getSessionStorage().set({ manualUngroupedTabs: map });
    }
    return map;
  });
}

export function pruneManualUngroupedTabs(liveTabIds = []) {
  const liveSet = new Set(
    (liveTabIds || []).filter((id) => id != null).map((id) => String(id))
  );
  return enqueueManualUngroupWrite(async () => {
    const map = { ...(await getManualUngroupedTabs()) };
    let changed = false;
    for (const key of Object.keys(map)) {
      if (!liveSet.has(key)) {
        delete map[key];
        changed = true;
      }
    }
    if (changed) {
      await getSessionStorage().set({ manualUngroupedTabs: map });
    }
    return map;
  });
}

// --- 已清理僵尸页临时恢复记录（仅当下 1 分钟可反悔，存放在 session） ---

let cleanedZombiesWriteQueue = Promise.resolve();

function enqueueCleanedZombiesWrite(task) {
  const result = cleanedZombiesWriteQueue.then(task, task);
  cleanedZombiesWriteQueue = result.catch(() => {});
  return result;
}

export async function getCleanedZombies(now = Date.now()) {
  const data = await getSessionStorage().get("cleanedZombies");
  const raw = Array.isArray(data.cleanedZombies) ? data.cleanedZombies : [];
  const pruned = pruneCleanedZombies(raw, { now });
  if (pruned.length !== raw.length) {
    await getSessionStorage().set({ cleanedZombies: pruned }).catch(() => {});
  }
  return pruned;
}

export function recordCleanedZombies(
  snapshots = [],
  { batchId = "", source = "clean_low", now = Date.now() } = {}
) {
  return enqueueCleanedZombiesWrite(async () => {
    const existing = await getCleanedZombies(now);
    const result = mergeCleanedZombies(existing, snapshots, {
      batchId,
      source,
      now,
    });
    if (result.addedEntries.length > 0 || result.items.length !== existing.length) {
      await getSessionStorage().set({ cleanedZombies: result.items });
    }
    return result;
  });
}

export function removeCleanedZombiesByIds(ids = []) {
  const idSet = new Set((ids || []).filter(Boolean));
  if (idSet.size === 0) return getCleanedZombies();
  return enqueueCleanedZombiesWrite(async () => {
    const list = await getCleanedZombies();
    const next = list.filter((item) => !idSet.has(item.id));
    if (next.length !== list.length) {
      await getSessionStorage().set({ cleanedZombies: next });
    }
    return next;
  });
}

export function clearCleanedZombies() {
  return enqueueCleanedZombiesWrite(async () => {
    await getSessionStorage().set({ cleanedZombies: [] });
    return [];
  });
}
