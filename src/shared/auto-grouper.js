import { analyzeUrl } from "./url-normalizer.js";
import {
  CHROME_GROUP_COLORS,
  computeGroupingSuggestions,
  enrichTabs,
  getFriendlyGroupInfo,
} from "./tab-insights.js";

export const SAFE_CHROME_COLORS = new Set(CHROME_GROUP_COLORS);

export function safeGroupColor(color) {
  return SAFE_CHROME_COLORS.has(color) ? color : "grey";
}

export function resolveTabGroupKey(rawUrl, locale = "zh") {
  if (!rawUrl) return "";
  const analysis = analyzeUrl(rawUrl, { scope: "all" });
  return getFriendlyGroupInfo(rawUrl, analysis, locale).groupKey;
}

/**
 * 纯逻辑规划后台自动分组方案：
 * 过滤正在加载中、已关闭待移除、以及用户手动移出分组且未切换站点的标签页
 */
export function planAutoGrouping({
  rawTabs = [],
  tabGroups = [],
  locale = "zh",
  manualUngroupedMap = {},
  targetWindowId = null,
  closedTabIds = null,
  now = Date.now(),
} = {}) {
  const scopedTabs = (rawTabs || []).filter((tab) => {
    if (!tab || tab.id == null) return false;
    if (targetWindowId != null && tab.windowId !== targetWindowId) return false;
    if (closedTabIds && closedTabIds.has(tab.id)) return false;
    return true;
  });

  const scopedGroups = (tabGroups || []).filter((group) => {
    if (!group || group.id == null || group.id === -1) return false;
    if (targetWindowId != null && group.windowId !== targetWindowId) {
      return false;
    }
    return true;
  });

  const enriched = enrichTabs(scopedTabs, {
    tabGroups: scopedGroups,
    locale,
    now,
  });

  const rawStatusById = new Map();
  for (const tab of scopedTabs) {
    rawStatusById.set(tab.id, tab.status);
  }

  const excludeTabIds = new Set();
  const staleManualTabIds = [];

  for (const tab of enriched) {
    if (tab.tabGroupId === -1 && rawStatusById.get(tab.id) === "loading") {
      excludeTabIds.add(tab.id);
    }

    const manualEntry = manualUngroupedMap?.[String(tab.id)];
    if (manualEntry) {
      if (
        tab.tabGroupId !== -1 ||
        (manualEntry.groupKey && manualEntry.groupKey !== tab.groupKey)
      ) {
        staleManualTabIds.push(tab.id);
      } else {
        excludeTabIds.add(tab.id);
      }
    }
  }

  const gs = computeGroupingSuggestions(enriched, scopedGroups, {
    locale,
    excludeTabIds,
  });

  return {
    suggestions: gs.suggestions,
    assignCount: gs.assignCount,
    createCount: gs.createCount,
    staleManualTabIds,
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function updateNativeGroupMeta(
  groupId,
  { title, color },
  { tabGroupsApi = chrome.tabGroups, retryDelayMs = 80 } = {}
) {
  if (!tabGroupsApi?.update) {
    throw new Error("tab_groups_api_unavailable");
  }
  const cleanTitle = (title || "").trim().slice(0, 40);
  const safeColor = safeGroupColor(color);

  const applyOnce = () =>
    tabGroupsApi.update(groupId, {
      title: cleanTitle,
      color: safeColor,
    });

  try {
    await applyOnce();
    if (cleanTitle && tabGroupsApi.get) {
      const latest = await tabGroupsApi.get(groupId).catch(() => null);
      if (latest && latest.title !== cleanTitle) {
        await sleep(retryDelayMs);
        await applyOnce();
      }
    }
  } catch {
    await sleep(retryDelayMs);
    await applyOnce();
  }
}

export function isTransientTabEditError(err) {
  return /cannot be edited right now|dragging/i.test(
    String(err?.message || err || "")
  );
}

/**
 * 通过 chrome.tabs.group 与 chrome.tabGroups.update 执行分组计划
 */
export async function applyGroupingSuggestionsWithApi(
  suggestions = [],
  {
    tabsApi = chrome.tabs,
    tabGroupsApi = chrome.tabGroups,
    retryDelayMs = 180,
    maxRetries = 2,
  } = {}
) {
  const withDragRetry = async (fn) => {
    let attempt = 0;
    while (true) {
      try {
        return await fn();
      } catch (err) {
        if (isTransientTabEditError(err) && attempt < maxRetries) {
          attempt += 1;
          await sleep(retryDelayMs);
          continue;
        }
        throw err;
      }
    }
  };

  const appliedTabIds = [];
  let groupsAssigned = 0;
  let groupsCreated = 0;

  for (const suggestion of suggestions || []) {
    const tabIds = (suggestion?.tabIds || []).filter((id) => id != null);
    if (tabIds.length === 0) continue;
    if (suggestion.type !== "assign_to_existing" && tabIds.length < 2) {
      continue;
    }

    try {
      if (suggestion.type === "assign_to_existing") {
        await withDragRetry(() =>
          tabsApi.group({
            groupId: suggestion.targetGroupId,
            tabIds,
          })
        );
        appliedTabIds.push(...tabIds);
        groupsAssigned += 1;
      } else {
        const groupId = await withDragRetry(() =>
          tabsApi.group({
            tabIds,
            createProperties: { windowId: suggestion.windowId },
          })
        );
        await withDragRetry(() =>
          updateNativeGroupMeta(
            groupId,
            {
              title: suggestion.suggestedTitle,
              color: suggestion.suggestedColor,
            },
            { tabGroupsApi }
          )
        );
        appliedTabIds.push(...tabIds);
        groupsCreated += 1;
      }
    } catch {
      // 跳过异常分组，避免阻断后续分组
    }
  }

  return {
    appliedTabIds,
    groupsAssigned,
    groupsCreated,
  };
}
