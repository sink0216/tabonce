import { analyzeUrl } from "./url-normalizer.js";
import { safeGroupColor, updateNativeGroupMeta } from "./auto-grouper.js";
import {
  CHROME_GROUP_COLORS,
  extractConsensusSiteName,
  extractTopicTags,
} from "./tab-insights.js";

export const ZOMBIE_RECOVERY_RETENTION_MS = 60_000;
export const ZOMBIE_RECOVERY_MAX_ITEMS = 50;
export const POPUP_ZOMBIE_UNDO_WINDOW_MS = 60_000;

const SYNTHETIC_GROUP_TITLES = new Set([
  "未命名分组",
  "Untitled Group",
  "已分组",
  "Grouped",
]);

function createId(prefix, now = Date.now()) {
  return `${prefix}_${now}_${Math.random().toString(36).slice(2, 8)}`;
}

export function isRestorableWebUrl(url) {
  if (typeof url !== "string" || !url) return false;
  return (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("file://")
  );
}

export function isSafeFaviconUrl(url) {
  return (
    typeof url === "string" &&
    (url.startsWith("https://") ||
      url.startsWith("http://") ||
      url.startsWith("data:image/"))
  );
}

/**
 * 构建 100% 本地优先的网站 Favicon 候选加载链（绝不请求第三方代理服务）：
 * 1. 标签页自带的 favIconUrl（如已加载且合法）
 * 2. Chromium MV3 原生本地缓存 /_favicon/?pageUrl=...&size=32（兼容休眠/丢弃/内网/鉴权页）
 * 3. 同源其他存活标签页的 favIconUrl 共享兜底
 * 4. 站点根目录 ${origin}/favicon.ico 兜底
 */
export function buildFaviconCandidates({
  favIconUrl = "",
  pageUrl = "",
  originFaviconUrl = "",
  runtimeGetUrl = null,
  size = 32,
} = {}) {
  const candidates = [];
  const pushUnique = (u) => {
    if (typeof u === "string" && u && !candidates.includes(u)) {
      candidates.push(u);
    }
  };

  if (isSafeFaviconUrl(favIconUrl)) {
    pushUnique(favIconUrl);
  }

  let parsedPage = null;
  if (typeof pageUrl === "string" && /^https?:\/\//i.test(pageUrl)) {
    try {
      parsedPage = new URL(pageUrl);
    } catch {
      parsedPage = null;
    }
  }

  if (parsedPage && typeof runtimeGetUrl === "function") {
    try {
      const base = runtimeGetUrl("/_favicon/");
      if (typeof base === "string" && base) {
        pushUnique(
          `${base}?pageUrl=${encodeURIComponent(parsedPage.href)}&size=${Number(size) || 32}`
        );
      }
    } catch {
      // ignore if runtime.getURL is unavailable
    }
  }

  if (isSafeFaviconUrl(originFaviconUrl)) {
    pushUnique(originFaviconUrl);
  }

  if (parsedPage && parsedPage.origin && parsedPage.origin !== "null") {
    pushUnique(`${parsedPage.origin}/favicon.ico`);
  }

  return candidates;
}

export function sanitizeGroupTitle(title) {
  const trimmed = typeof title === "string" ? title.trim() : "";
  if (!trimmed || SYNTHETIC_GROUP_TITLES.has(trimmed)) return "";
  return trimmed.slice(0, 40);
}

/**
 * 为待关闭的标签页构建完整的可恢复快照（保留窗口与 Chrome 原生分组元数据）
 */
export function buildTabRestoreSnapshot(tab, { tabGroups = [] } = {}) {
  if (!tab || !isRestorableWebUrl(tab.url)) return null;

  const hasGroup = typeof tab.tabGroupId === "number"
    ? tab.tabGroupId >= 0
    : typeof tab.groupId === "number" && tab.groupId >= 0;
  const tabGroupId = hasGroup
    ? typeof tab.tabGroupId === "number"
      ? tab.tabGroupId
      : tab.groupId
    : -1;

  let rawGroupTitle = "";
  let rawGroupColor = "";
  if (hasGroup) {
    const nativeMeta = (tabGroups || []).find((g) => g && g.id === tabGroupId);
    if (nativeMeta) {
      rawGroupTitle = sanitizeGroupTitle(nativeMeta.title || "");
      rawGroupColor = safeGroupColor(nativeMeta.color || "grey");
    } else {
      rawGroupTitle = sanitizeGroupTitle(tab.tabGroupTitle || "");
      rawGroupColor = tab.tabGroupColor
        ? safeGroupColor(tab.tabGroupColor)
        : "grey";
    }
  }

  return {
    url: tab.url,
    title: tab.cleanTitle || tab.title || tab.rawTitle || tab.url,
    hostname: tab.displayHost || tab.hostname || "",
    platformLabel: tab.isDocPlatform ? tab.platformLabel || "" : tab.platformLabel || "",
    favIconUrl: isSafeFaviconUrl(tab.favIconUrl) ? tab.favIconUrl : "",
    pinned: Boolean(tab.pinned),
    windowId: typeof tab.windowId === "number" ? tab.windowId : null,
    tabGroupId,
    tabGroupTitle: rawGroupTitle,
    tabGroupColor: rawGroupColor,
    zombieLevel: tab.zombieLevel || null,
    zombieReason: tab.zombieReason || "",
  };
}

/**
 * 清理过期（默认超过 60 秒）和超出上限的已清理僵尸页记录
 */
export function pruneCleanedZombies(
  list = [],
  {
    now = Date.now(),
    retentionMs = ZOMBIE_RECOVERY_RETENTION_MS,
    maxItems = ZOMBIE_RECOVERY_MAX_ITEMS,
  } = {}
) {
  if (!Array.isArray(list) || list.length === 0) return [];
  const cutoff = now - Math.max(1_000, Number(retentionMs) || ZOMBIE_RECOVERY_RETENTION_MS);

  const valid = list
    .filter((item) => {
      if (!item || typeof item !== "object") return false;
      if (!isRestorableWebUrl(item.url)) return false;
      const cleanedAt = Number(item.cleanedAt) || 0;
      if (cleanedAt > 0 && cleanedAt < cutoff) return false;
      return true;
    })
    .sort((a, b) => (Number(b.cleanedAt) || 0) - (Number(a.cleanedAt) || 0));

  return valid.slice(0, Math.max(1, Number(maxItems) || ZOMBIE_RECOVERY_MAX_ITEMS));
}

/**
 * 将一批新清理的僵尸页合并入回收记录（按 URL 去重、保留最新批次、自动裁剪）
 */
export function mergeCleanedZombies(
  existingList = [],
  incomingSnapshots = [],
  {
    batchId = "",
    source = "clean_low",
    now = Date.now(),
    retentionMs = ZOMBIE_RECOVERY_RETENTION_MS,
    maxItems = ZOMBIE_RECOVERY_MAX_ITEMS,
  } = {}
) {
  const effectiveBatchId = batchId || createId("cb", now);
  const seenIncomingUrls = new Set();
  const addedEntries = [];

  for (const raw of incomingSnapshots || []) {
    if (!raw || !isRestorableWebUrl(raw.url)) continue;
    if (seenIncomingUrls.has(raw.url)) continue;
    seenIncomingUrls.add(raw.url);

    addedEntries.push({
      id: raw.id || createId("cz", now),
      batchId: effectiveBatchId,
      url: raw.url,
      title: raw.title || raw.cleanTitle || raw.rawTitle || raw.url,
      hostname: raw.hostname || raw.displayHost || "",
      platformLabel: raw.platformLabel || "",
      favIconUrl: isSafeFaviconUrl(raw.favIconUrl) ? raw.favIconUrl : "",
      pinned: Boolean(raw.pinned),
      windowId: typeof raw.windowId === "number" ? raw.windowId : null,
      tabGroupId: typeof raw.tabGroupId === "number" ? raw.tabGroupId : -1,
      tabGroupTitle: sanitizeGroupTitle(raw.tabGroupTitle || ""),
      tabGroupColor:
        typeof raw.tabGroupId === "number" && raw.tabGroupId >= 0
          ? safeGroupColor(raw.tabGroupColor || "grey")
          : "",
      zombieLevel: raw.zombieLevel || "high",
      zombieReason: raw.zombieReason || "",
      source: raw.source || source,
      cleanedAt: Number(raw.cleanedAt) || now,
    });
  }

  const prunedExisting = pruneCleanedZombies(existingList, {
    now,
    retentionMs,
    maxItems,
  });

  if (addedEntries.length === 0) {
    return {
      items: prunedExisting,
      addedEntries: [],
      batchId: effectiveBatchId,
    };
  }

  const remainingExisting = prunedExisting.filter(
    (item) => !seenIncomingUrls.has(item.url)
  );
  const merged = pruneCleanedZombies([...addedEntries, ...remainingExisting], {
    now,
    retentionMs,
    maxItems,
  });

  return {
    items: merged,
    addedEntries,
    batchId: effectiveBatchId,
  };
}

/**
 * 按清理批次聚合并保持最新优先顺序，便于整批恢复与单条恢复
 */
export function groupCleanedZombieBatches(list = []) {
  const batches = [];
  const byBatchId = new Map();

  for (const item of list || []) {
    if (!item || !isRestorableWebUrl(item.url)) continue;
    const key = item.batchId || `single:${item.id}`;
    if (!byBatchId.has(key)) {
      const batch = {
        batchId: key,
        source: item.source || "clean_low",
        cleanedAt: Number(item.cleanedAt) || 0,
        items: [],
      };
      byBatchId.set(key, batch);
      batches.push(batch);
    }
    const batch = byBatchId.get(key);
    batch.items.push(item);
    if ((Number(item.cleanedAt) || 0) > batch.cleanedAt) {
      batch.cleanedAt = Number(item.cleanedAt) || 0;
    }
  }

  batches.sort((a, b) => b.cleanedAt - a.cleanedAt);
  return batches;
}

/**
 * 获取 Popup 中可展示的最近一次僵尸清理批次（默认 30 分钟内）
 */
export function getRecentCleanedBatch(
  list = [],
  { now = Date.now(), maxAgeMs = POPUP_ZOMBIE_UNDO_WINDOW_MS } = {}
) {
  const batches = groupCleanedZombieBatches(list);
  const latest = batches[0];
  if (!latest || latest.items.length === 0) return null;
  if (now - latest.cleanedAt > maxAgeMs) return null;
  return latest;
}

export function resolveCanonicalKeyForRestore(url) {
  const analysis = analyzeUrl(url, { scope: "all" });
  return analysis.eligible ? analysis.canonicalKey : `raw:${url}`;
}

/**
 * 为拖拽新建的 Chrome 原生分组生成默认标题与未占用色标
 */
export function suggestNewGroupMeta(
  tabs = [],
  existingGroups = [],
  { windowId = null, locale = "zh" } = {}
) {
  const isEn = locale === "en";
  const validTabs = (tabs || []).filter(Boolean);
  const targetWindowId =
    windowId != null ? windowId : validTabs[0]?.windowId ?? null;

  const usedColors = new Set();
  for (const g of existingGroups || []) {
    if (!g || g.id === -1) continue;
    if (targetWindowId != null && g.windowId !== targetWindowId) continue;
    if (g.color) usedColors.add(g.color);
  }
  const color =
    CHROME_GROUP_COLORS.find((c) => !usedColors.has(c)) || "blue";

  // 1. 优先取共同的【主题】前缀标签
  if (validTabs.length >= 2) {
    const firstTags = extractTopicTags(
      validTabs[0].cleanTitle || validTabs[0].rawTitle || validTabs[0].title || ""
    );
    for (const tag of firstTags) {
      const lower = tag.toLowerCase();
      const matchedOther = validTabs.slice(1).some((tab) =>
        extractTopicTags(tab.cleanTitle || tab.rawTitle || tab.title || "").some(
          (t) => t.toLowerCase() === lower
        )
      );
      if (matchedOther) {
        return { title: tag.slice(0, 40), color };
      }
    }
  } else if (validTabs.length === 1) {
    const singleTags = extractTopicTags(
      validTabs[0].cleanTitle || validTabs[0].rawTitle || validTabs[0].title || ""
    );
    if (singleTags.length > 0) {
      return { title: singleTags[0].slice(0, 40), color };
    }
  }

  // 2. 多标签优先提取页面标题中的共同站名/产品名
  if (validTabs.length >= 2) {
    const consensusTitle = extractConsensusSiteName(validTabs);
    if (consensusTitle) {
      return { title: consensusTitle.slice(0, 40), color };
    }
  }

  // 3. 次优取平台/可读站点名或 localhost
  const primary = validTabs[0];
  if (primary) {
    if (primary.isLocalhost || primary.groupKey === "localhost") {
      return { title: isEn ? "Local Dev" : "本地开发", color };
    }
    const candidate = (
      primary.groupLabel ||
      primary.platformLabel ||
      primary.displayHost ||
      primary.cleanTitle ||
      ""
    )
      .replace(/^www\./i, "")
      .trim();
    if (candidate) {
      return { title: candidate.slice(0, 40), color };
    }
  }

  return { title: isEn ? "New Group" : "新分组", color };
}

/**
 * 通过 Chrome API 忠实恢复被关闭的标签页：
 * 1) 先写入短时防重复放行键，避免 TabOnce 拦截刚恢复的标签
 * 2) 优先恢复到原窗口（若仍存活）与原固定状态
 * 3) 若原标签属于浏览器原生分组，则恢复到原分组或按原名称/色标重建分组
 */
export async function restoreTabsWithApi(
  snapshots = [],
  {
    tabsApi = globalThis.chrome?.tabs,
    tabGroupsApi = globalThis.chrome?.tabGroups,
    windowsApi = globalThis.chrome?.windows,
    addBypassKeysFn = null,
    removeManualUngroupedFn = null,
    activeSingle = false,
    bypassTtlMs = 15_000,
  } = {}
) {
  const valid = (snapshots || []).filter((item) => item && isRestorableWebUrl(item.url));
  if (valid.length === 0 || !tabsApi?.create) {
    return { restoredCount: 0, restoredTabs: [], restoredSnapshots: [] };
  }

  // 1. 批量放行防重复，防止恢复的标签立即被去重关闭
  if (typeof addBypassKeysFn === "function") {
    const keys = valid.map((item) => resolveCanonicalKeyForRestore(item.url));
    await addBypassKeysFn(keys, bypassTtlMs).catch(() => {});
  }

  // 2. 查询当前存活的普通窗口与原生分组
  const liveWindowIds = new Set();
  if (typeof windowsApi?.getAll === "function") {
    const windows = await windowsApi.getAll({ windowTypes: ["normal"] }).catch(() => []);
    for (const w of windows || []) {
      if (w?.id != null) liveWindowIds.add(w.id);
    }
  }

  const liveGroups =
    typeof tabGroupsApi?.query === "function"
      ? await tabGroupsApi.query({}).catch(() => [])
      : [];
  const liveGroupsById = new Map();
  for (const g of liveGroups || []) {
    if (g && g.id != null && g.id !== -1) {
      liveGroupsById.set(g.id, g);
    }
  }

  // 3. 逐个重建标签页
  const shouldActivate = Boolean(activeSingle && valid.length === 1);
  const createdEntries = [];

  for (const snapshot of valid) {
    const baseProps = {
      url: snapshot.url,
      pinned: Boolean(snapshot.pinned),
      active: shouldActivate,
    };
    const withWindow =
      typeof snapshot.windowId === "number" && liveWindowIds.has(snapshot.windowId)
        ? { ...baseProps, windowId: snapshot.windowId }
        : baseProps;

    let created = null;
    try {
      created = await tabsApi.create(withWindow);
    } catch {
      if ("windowId" in withWindow) {
        created = await tabsApi.create(baseProps).catch(() => null);
      }
    }

    if (created && created.id != null) {
      createdEntries.push({ snapshot, createdTab: created });
    }
  }

  // 4. 恢复原 Chrome 原生分组（仅非固定标签页）
  const canGroup =
    typeof tabsApi.group === "function" &&
    typeof tabGroupsApi?.update === "function";

  if (canGroup && createdEntries.length > 0) {
    const groupBuckets = new Map();
    for (const entry of createdEntries) {
      const { snapshot, createdTab } = entry;
      if (snapshot.pinned) continue;
      if (typeof snapshot.tabGroupId !== "number" || snapshot.tabGroupId < 0) {
        continue;
      }
      const winId = createdTab.windowId;
      const bucketKey = `${winId}:${snapshot.tabGroupId}`;
      if (!groupBuckets.has(bucketKey)) {
        groupBuckets.set(bucketKey, {
          windowId: winId,
          origGroupId: snapshot.tabGroupId,
          title: sanitizeGroupTitle(snapshot.tabGroupTitle || ""),
          color: safeGroupColor(snapshot.tabGroupColor || "grey"),
          tabIds: [],
        });
      }
      groupBuckets.get(bucketKey).tabIds.push(createdTab.id);
    }

    for (const bucket of groupBuckets.values()) {
      if (bucket.tabIds.length === 0) continue;

      if (typeof removeManualUngroupedFn === "function") {
        await removeManualUngroupedFn(bucket.tabIds).catch(() => {});
      }

      const existingById = liveGroupsById.get(bucket.origGroupId);
      const matchingByTitle =
        !existingById && bucket.title
          ? Array.from(liveGroupsById.values()).find(
              (g) =>
                g.windowId === bucket.windowId &&
                sanitizeGroupTitle(g.title || "") === bucket.title
            )
          : null;

      const targetExistingGroup =
        existingById && existingById.windowId === bucket.windowId
          ? existingById
          : matchingByTitle;

      if (targetExistingGroup) {
        try {
          await tabsApi.group({
            groupId: targetExistingGroup.id,
            tabIds: bucket.tabIds,
          });
          continue;
        } catch {
          // 原分组可能刚刚被销毁，降级为重建分组
        }
      }

      try {
        const newGroupId = await tabsApi.group({
          tabIds: bucket.tabIds,
          createProperties: { windowId: bucket.windowId },
        });
        await updateNativeGroupMeta(
          newGroupId,
          {
            title: bucket.title,
            color: bucket.color,
          },
          { tabGroupsApi }
        );
        liveGroupsById.set(newGroupId, {
          id: newGroupId,
          windowId: bucket.windowId,
          title: bucket.title,
          color: bucket.color,
        });
      } catch {
        // 忽略分组失败，标签页本身已恢复成功
      }
    }
  }

  // 5. 单条点击标题跳转时聚焦目标窗口
  if (
    shouldActivate &&
    createdEntries.length === 1 &&
    createdEntries[0].createdTab.windowId != null &&
    typeof windowsApi?.update === "function"
  ) {
    await windowsApi
      .update(createdEntries[0].createdTab.windowId, { focused: true })
      .catch(() => {});
  }

  return {
    restoredCount: createdEntries.length,
    restoredTabs: createdEntries.map((e) => e.createdTab),
    restoredSnapshots: createdEntries.map((e) => e.snapshot),
  };
}
