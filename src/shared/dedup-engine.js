import { analyzeUrl, isHostnameWhitelisted } from "./url-normalizer.js";

const FRESH_TAB_WINDOW_MS = 15_000;

const BLANK_OR_NEWTAB_EXACT = new Set([
  "about:blank",
  "about:newtab",
  "about:home",
  "about:privatebrowsing",
]);

const BLANK_OR_NEWTAB_PREFIXES = [
  "chrome://newtab",
  "chrome://new-tab-page",
  "chrome://startpage",
  "chrome-search://local-ntp",
  "edge://newtab",
  "edge://new-tab-page",
  "quark://newtab",
  "quark://new-tab-page",
  "quark://startpage",
  "quark://home",
  "brave://newtab",
  "vivaldi://newtab",
  "opera://startpage",
];

/**
 * 判断 URL 是否为空白页或各浏览器新标签页（Chrome / Edge / 夸克 PC / Firefox 等）
 */
export function isBlankOrNewTab(url) {
  if (!url) return true;
  const normalized = String(url).trim().toLowerCase();
  if (!normalized) return true;
  if (BLANK_OR_NEWTAB_EXACT.has(normalized)) return true;
  return BLANK_OR_NEWTAB_PREFIXES.some((prefix) =>
    normalized.startsWith(prefix)
  );
}

/**
 * 在 tabs.onCreated 阶段分类标签页创建来源，识别主动复制的标签页或待验证候选
 */
export function classifyTabCreation(newTab, siblingTabs = []) {
  if (!newTab) {
    return {
      wasNewTab: true,
      isUserDuplicated: false,
      pendingDuplicateVerify: false,
      initialUrl: "",
    };
  }

  const committedUrl = newTab.url || "";
  const pendingUrl = newTab.pendingUrl || "";
  const initialUrl = pendingUrl || committedUrl;
  const wasNewTab = isBlankOrNewTab(initialUrl);

  if (wasNewTab) {
    return {
      wasNewTab: true,
      isUserDuplicated: false,
      pendingDuplicateVerify: false,
      initialUrl,
    };
  }

  const siblings = (siblingTabs || []).filter(
    (s) =>
      s &&
      s.id != null &&
      s.id !== newTab.id &&
      s.windowId === newTab.windowId &&
      Boolean(s.incognito) === Boolean(newTab.incognito)
  );

  // Tier 1a: 创建时已有已提交 URL 且同窗口存在相同 URL 的标签页（典型为克隆/复制标签页）
  if (
    committedUrl &&
    !isBlankOrNewTab(committedUrl) &&
    siblings.some((s) => (s.url || s.pendingUrl || "") === committedUrl)
  ) {
    return {
      wasNewTab: false,
      isUserDuplicated: true,
      pendingDuplicateVerify: false,
      initialUrl,
    };
  }

  // Tier 1b: 仅 pendingUrl 但已继承原标签页的页面标题且位于相邻位置或源自固定标签页
  if (
    pendingUrl &&
    !isBlankOrNewTab(pendingUrl) &&
    newTab.title &&
    newTab.title !== pendingUrl &&
    siblings.some(
      (s) =>
        (s.url || s.pendingUrl || "") === pendingUrl &&
        s.title &&
        s.title === newTab.title &&
        (s.index === newTab.index - 1 || Boolean(s.pinned))
    )
  ) {
    return {
      wasNewTab: false,
      isUserDuplicated: true,
      pendingDuplicateVerify: false,
      initialUrl,
    };
  }

  // Tier 2: pendingUrl 与同窗口兄弟标签一致且满足位置/opener 线索，等待 webNavigation.onCommitted 最终确认
  if (pendingUrl && !isBlankOrNewTab(pendingUrl)) {
    const pinnedCount = siblings.filter((s) => Boolean(s.pinned)).length;
    const hasCandidateSibling = siblings.some(
      (s) =>
        (s.url || s.pendingUrl || "") === pendingUrl &&
        (s.index === newTab.index - 1 ||
          (Boolean(s.pinned) && !newTab.pinned && newTab.index === pinnedCount) ||
          (newTab.openerTabId != null && newTab.openerTabId === s.id))
    );

    if (hasCandidateSibling) {
      return {
        wasNewTab: false,
        isUserDuplicated: false,
        pendingDuplicateVerify: true,
        initialUrl,
      };
    }
  }

  return {
    wasNewTab: false,
    isUserDuplicated: false,
    pendingDuplicateVerify: false,
    initialUrl,
  };
}

/**
 * 结合 webNavigation.onCommitted 详情判断是否属于用户主动复制/克隆导航
 */
export function isUserDuplicatedNavigation(details, tabMeta) {
  if (!details || details.frameId !== 0 || !tabMeta) {
    return false;
  }

  if (details.transitionType === "reload") {
    return true;
  }

  if (
    !tabMeta.wasNewTab &&
    tabMeta.pendingDuplicateVerify &&
    Array.isArray(details.transitionQualifiers) &&
    details.transitionQualifiers.includes("from_address_bar")
  ) {
    return true;
  }

  return false;
}

/**
 * 判断该标签页是否属于"刚打开的导航标签页"，避免误杀用户长期停留后站内跳转的页面或主动复制的标签页
 */
export function isFreshNavigationTab(tabMeta, now = Date.now()) {
  if (!tabMeta) return false;
  if (tabMeta.isUserDuplicated) return false;
  if (tabMeta.wasNewTab) return true;
  if (
    !tabMeta.settledOnDifferentPage &&
    typeof tabMeta.createdAt === "number" &&
    now - tabMeta.createdAt <= FRESH_TAB_WINDOW_MS
  ) {
    return true;
  }
  return false;
}

/**
 * 在已有标签页中查找重复候选，优先同窗口、最老/固定标签页
 */
export function findDuplicateCandidate({
  currentTab,
  currentAnalysis,
  allTabs,
  settings,
  bypassMap = {},
  now = Date.now(),
}) {
  if (!settings?.enabled) {
    return { action: "noop", reason: "disabled" };
  }
  if (!currentTab || currentTab.id == null) {
    return { action: "noop", reason: "invalid_tab" };
  }
  if (currentTab.pinned) {
    return { action: "noop", reason: "pinned_tab" };
  }
  if (!currentAnalysis?.eligible) {
    return { action: "noop", reason: currentAnalysis?.reason || "ineligible" };
  }

  if (isHostnameWhitelisted(currentAnalysis.hostname, settings.whitelist)) {
    return { action: "noop", reason: "whitelisted" };
  }

  const bypassExpiry = bypassMap?.[currentAnalysis.canonicalKey];
  if (typeof bypassExpiry === "number" && bypassExpiry > now) {
    return { action: "noop", reason: "bypassed" };
  }

  const scope = settings.scope || "all";
  const matches = [];

  for (const tab of allTabs || []) {
    if (!tab || tab.id == null || tab.id === currentTab.id) continue;
    if (Boolean(tab.incognito) !== Boolean(currentTab.incognito)) continue;

    const candidateUrl = tab.url || tab.pendingUrl || "";
    const candidateAnalysis = analyzeUrl(candidateUrl, { scope });
    if (!candidateAnalysis.eligible) continue;

    if (candidateAnalysis.canonicalKey === currentAnalysis.canonicalKey) {
      matches.push(tab);
    }
  }

  if (matches.length === 0) {
    return { action: "noop", reason: "no_duplicate" };
  }

  matches.sort((a, b) => {
    const aSameWindow = a.windowId === currentTab.windowId ? 0 : 1;
    const bSameWindow = b.windowId === currentTab.windowId ? 0 : 1;
    if (aSameWindow !== bSameWindow) return aSameWindow - bSameWindow;

    const aPinned = a.pinned ? 0 : 1;
    const bPinned = b.pinned ? 0 : 1;
    if (aPinned !== bPinned) return aPinned - bPinned;

    return (a.id ?? 0) - (b.id ?? 0);
  });

  return {
    action: "switch_and_close",
    targetTab: matches[0],
    canonicalKey: currentAnalysis.canonicalKey,
    platformLabel: currentAnalysis.platformLabel,
  };
}
