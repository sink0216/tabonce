import { analyzeUrl, normalizeHostname } from "./url-normalizer.js";

export const ZOMBIE_THRESHOLD_OPTIONS = [
  { hours: 12, label: "12 小时" },
  { hours: 24, label: "24 小时" },
  { hours: 72, label: "3 天" },
  { hours: 168, label: "7 天" },
];

export const CHROME_GROUP_COLORS = [
  "blue",
  "yellow",
  "purple",
  "red",
  "green",
  "cyan",
  "pink",
  "orange",
  "grey",
];

const FRIENDLY_DOMAIN_MAP_EN = {
  "mail.google.com": "Gmail",
  "calendar.google.com": "Google Calendar",
  "meet.google.com": "Google Meet",
  "google.com": "Google",
  "youtube.com": "YouTube",
  "music.youtube.com": "YouTube Music",
  "x.com": "X",
  "twitter.com": "X",
  "linkedin.com": "LinkedIn",
  "reddit.com": "Reddit",
  "old.reddit.com": "Reddit",
  "news.ycombinator.com": "Hacker News",
  "stackoverflow.com": "Stack Overflow",
  "developer.mozilla.org": "MDN",
  "vercel.com": "Vercel",
  "npmjs.com": "npm",
  "huggingface.co": "Hugging Face",
  "arxiv.org": "arXiv",
  "producthunt.com": "Product Hunt",
  "chatgpt.com": "ChatGPT",
  "chat.openai.com": "ChatGPT",
  "claude.ai": "Claude",
  "gemini.google.com": "Gemini",
  "bilibili.com": "Bilibili",
  "xiaohongshu.com": "Xiaohongshu",
  "zhihu.com": "Zhihu",
  "mp.weixin.qq.com": "WeChat Article",
  "juejin.cn": "Juejin",
  "weibo.com": "Weibo",
  "douban.com": "Douban",
  "v2ex.com": "V2EX",
  "baidu.com": "Baidu",
};

const PLATFORM_LABELS = {
  zh: {
    feishu: "飞书 / Lark",
    notion: "Notion",
    gdocs: "Google Docs",
    gdrive: "Google Drive",
    figma: "Figma",
    github: "GitHub",
    yuque: "语雀",
    qqdocs: "腾讯文档",
    kdocs: "金山文档",
    shimo: "石墨文档",
    confluence: "Confluence",
    jira: "Jira",
    linear: "Linear",
    miro: "Miro",
    coda: "Coda",
  },
  en: {
    feishu: "Feishu / Lark",
    notion: "Notion",
    gdocs: "Google Docs",
    gdrive: "Google Drive",
    figma: "Figma",
    github: "GitHub",
    yuque: "Yuque",
    qqdocs: "Tencent Docs",
    kdocs: "KDocs",
    shimo: "Shimo",
    confluence: "Confluence",
    jira: "Jira",
    linear: "Linear",
    miro: "Miro",
    coda: "Coda",
  },
};

const FRIENDLY_DOMAIN_MAP = {
  "mail.google.com": "Gmail",
  "calendar.google.com": "Google Calendar",
  "meet.google.com": "Google Meet",
  "google.com": "Google",
  "youtube.com": "YouTube",
  "music.youtube.com": "YouTube Music",
  "x.com": "X",
  "twitter.com": "X",
  "linkedin.com": "LinkedIn",
  "reddit.com": "Reddit",
  "old.reddit.com": "Reddit",
  "news.ycombinator.com": "Hacker News",
  "stackoverflow.com": "Stack Overflow",
  "developer.mozilla.org": "MDN",
  "vercel.com": "Vercel",
  "npmjs.com": "npm",
  "huggingface.co": "Hugging Face",
  "arxiv.org": "arXiv",
  "producthunt.com": "Product Hunt",
  "chatgpt.com": "ChatGPT",
  "chat.openai.com": "ChatGPT",
  "claude.ai": "Claude",
  "gemini.google.com": "Gemini",
  "bilibili.com": "哔哩哔哩",
  "xiaohongshu.com": "小红书",
  "zhihu.com": "知乎",
  "mp.weixin.qq.com": "微信公众号",
  "juejin.cn": "掘金",
  "weibo.com": "微博",
  "douban.com": "豆瓣",
  "v2ex.com": "V2EX",
  "baidu.com": "百度",
};

const TITLE_NOISE_SUFFIXES = [
  " - Google Docs",
  " - Google Sheets",
  " - Google Slides",
  " - Google Forms",
  " - Google Drive",
  " - 飞书云文档",
  " - 飞书文档",
  " - Lark Docs",
  " - YouTube",
  " - 知乎",
  " - 哔哩哔哩",
  " - bilibili",
  " - 掘金",
  " - 语雀",
  " · GitHub",
  " - GitHub",
  " | Notion",
  " | Figma",
  " — Mozilla",
  " - Stack Overflow",
  " - Google 搜索",
  " - Google Search",
];

const LOCALHOST_NAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]"]);

/**
 * 判断标签页是否为真实网页（排除浏览器内置页与扩展页面）
 */
export function isRealWebTab(tab) {
  const url = tab?.url || tab?.pendingUrl || "";
  if (!url) return false;
  return (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("file://")
  );
}

/**
 * 识别常见高频站点的主页/信息流入口（绝不误伤具体文档、帖子、Issue 或 PR）
 */
export function isHomepageTab(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return false;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;

  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const path = (u.pathname || "/").replace(/\/+$/, "") || "/";

  // 飞书工作台 / 云盘主页
  if (
    host === "feishu.cn" ||
    host.endsWith(".feishu.cn") ||
    host === "larkoffice.com" ||
    host.endsWith(".larkoffice.com") ||
    host === "larksuite.com" ||
    host.endsWith(".larksuite.com")
  ) {
    return (
      path === "/" ||
      path === "/drive/home" ||
      path === "/next/messenger" ||
      path.startsWith("/drive/folder")
    );
  }

  if (host === "mail.google.com") {
    const hash = u.hash || "";
    return (
      path.startsWith("/mail") &&
      (hash === "" || hash === "#inbox" || hash === "#starred" || hash === "#sent")
    );
  }

  if (host === "github.com") {
    return (
      path === "/" ||
      path === "/dashboard" ||
      path === "/notifications" ||
      path === "/explore" ||
      path === "/pulls" ||
      path === "/issues"
    );
  }

  if (host === "x.com" || host === "twitter.com") {
    return path === "/" || path === "/home" || path === "/notifications";
  }

  if (host === "youtube.com") {
    return path === "/" || path === "/feed/subscriptions" || path === "/feed/explore";
  }

  if (host === "bilibili.com") {
    return path === "/" || path === "/v/popular";
  }

  if (host === "xiaohongshu.com") {
    return path === "/" || path === "/explore";
  }

  if (host === "zhihu.com") {
    return path === "/" || path === "/follow" || path === "/hot";
  }

  if (host === "linkedin.com") {
    return path === "/" || path === "/feed";
  }

  if (host === "chatgpt.com" || host === "chat.openai.com" || host === "claude.ai") {
    return path === "/" || path === "/new";
  }

  if (host === "gemini.google.com") {
    return path === "/" || path === "/app";
  }

  if (host === "google.com" || host === "baidu.com") {
    return path === "/";
  }

  if (host === "v2ex.com" || host === "news.ycombinator.com") {
    return path === "/";
  }

  return false;
}

/**
 * 计算标签页的友好分组键与展示信息
 */
export function getFriendlyGroupInfo(rawUrl, analysis, locale = "zh") {
  const isEn = locale === "en";
  if (!rawUrl) {
    return {
      groupKey: "other",
      groupLabel: isEn ? "Other" : "其他网页",
      displayHost: "",
      port: "",
      isLocalhost: false,
    };
  }

  let urlObj = null;
  try {
    urlObj = new URL(rawUrl);
  } catch {
    return {
      groupKey: "other",
      groupLabel: isEn ? "Other" : "其他网页",
      displayHost: "",
      port: "",
      isLocalhost: false,
    };
  }

  if (urlObj.protocol === "file:") {
    return {
      groupKey: "local-files",
      groupLabel: isEn ? "Local Files" : "本地文件",
      displayHost: "file://",
      port: "",
      isLocalhost: false,
    };
  }

  const rawHost = urlObj.hostname.toLowerCase();
  const displayHost = normalizeHostname(rawHost) || rawHost;
  const port = urlObj.port || "";

  if (LOCALHOST_NAMES.has(rawHost) || LOCALHOST_NAMES.has(displayHost)) {
    return {
      groupKey: "localhost",
      groupLabel: isEn ? "Local Dev (localhost)" : "本地开发 (localhost)",
      displayHost: port ? `${displayHost}:${port}` : displayHost,
      port,
      isLocalhost: true,
    };
  }

  if (analysis?.isDocPlatform && analysis.platform) {
    const labelMap = isEn ? PLATFORM_LABELS.en : PLATFORM_LABELS.zh;
    return {
      groupKey: `platform:${analysis.platform}`,
      groupLabel: labelMap[analysis.platform] || analysis.platformLabel || displayHost,
      displayHost,
      port,
      isLocalhost: false,
    };
  }

  const domainMap = isEn ? FRIENDLY_DOMAIN_MAP_EN : FRIENDLY_DOMAIN_MAP;
  const mapped = domainMap[rawHost] || domainMap[displayHost];
  if (mapped) {
    return {
      groupKey: `host:${displayHost}`,
      groupLabel: mapped,
      displayHost,
      port,
      isLocalhost: false,
    };
  }

  return {
    groupKey: `host:${displayHost}`,
    groupLabel: displayHost,
    displayHost,
    port,
    isLocalhost: false,
  };
}

/**
 * 清洗页面标题噪音并优化退化 URL 标题
 */
export function formatSmartTitle(title, url, locale = "zh") {
  const rawTitle = (title || "").trim();
  let cleaned = rawTitle;

  if (cleaned) {
    for (const suffix of TITLE_NOISE_SUFFIXES) {
      if (cleaned.endsWith(suffix)) {
        const candidate = cleaned.slice(0, -suffix.length).trim();
        if (candidate.length >= 4) {
          cleaned = candidate;
          break;
        }
      }
    }
  }

  if (!url) return cleaned || (locale === "en" ? "Untitled Tab" : "未命名标签页");

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return cleaned || url;
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname || "/";
  const looksLikeRawUrl =
    !cleaned ||
    cleaned === url ||
    cleaned.startsWith("http://") ||
    cleaned.startsWith("https://") ||
    cleaned === host;

  if (looksLikeRawUrl && (host === "github.com" || host === "www.github.com")) {
    const parts = path.split("/").filter(Boolean);
    if (parts.length >= 2) {
      const [owner, repo, kind, id, ...rest] = parts;
      if (kind === "issues" && id) return `${owner}/${repo} · Issue #${id}`;
      if (kind === "pull" && id) return `${owner}/${repo} · PR #${id}`;
      if ((kind === "blob" || kind === "tree") && rest.length > 0) {
        return `${owner}/${repo} — ${rest.join("/")}`;
      }
      return `${owner}/${repo}`;
    }
  }

  if (parsed.protocol === "file:" && looksLikeRawUrl) {
    const seg = path.split("/").filter(Boolean).pop();
    return seg ? decodeURIComponent(seg) : url;
  }

  return cleaned || parsed.hostname || url;
}

/**
 * 中文相对时间格式化
 */
export function formatRelativeTime(timestamp, now = Date.now(), locale = "zh") {
  const isEn = locale === "en";
  if (!timestamp || !Number.isFinite(timestamp)) return isEn ? "just now" : "刚刚";
  const diffMs = Math.max(0, now - timestamp);
  const mins = Math.floor(diffMs / 60_000);
  const hours = Math.floor(diffMs / 3_600_000);
  const days = Math.floor(diffMs / 86_400_000);

  if (isEn) {
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return "yesterday";
    return `${days}d ago`;
  }

  if (mins < 1) return "刚刚";
  if (mins < 60) return `${mins} 分钟前`;
  if (hours < 24) return `${hours} 小时前`;
  if (days === 1) return "昨天";
  return `${days} 天前`;
}

function formatIdleDuration(idleMs, locale = "zh") {
  const hours = Math.floor(idleMs / 3_600_000);
  const days = Math.floor(hours / 24);
  if (locale === "en") {
    if (days >= 1) return `${days}d`;
    return `${Math.max(1, hours)}h`;
  }
  if (days >= 1) {
    return `${days} 天`;
  }
  return `${Math.max(1, hours)} 小时`;
}

/**
 * 为存活标签页注入智能分析、访问时间/频次、存量重复标记与僵尸页提醒
 */
export function enrichTabs(
  rawTabs = [],
  {
    activity = { byTabId: {}, byKey: {} },
    dismissedZombies = {},
    zombieThresholdHours = 24,
    tabGroups = [],
    locale = "zh",
    now = Date.now(),
  } = {}
) {
  const isEn = locale === "en";
  const byTabId = activity?.byTabId || {};
  const byKey = activity?.byKey || {};
  const thresholdMs = Math.max(1, Number(zombieThresholdHours) || 24) * 3_600_000;

  const groupMap = new Map();
  for (const g of tabGroups || []) {
    if (g && g.id != null && g.id !== -1) {
      groupMap.set(g.id, g);
    }
  }

  const realTabs = (rawTabs || []).filter(isRealWebTab);

  // 为多窗口建立从 1 开始的稳定序号
  const windowOrder = [];
  const windowIndexMap = new Map();
  for (const tab of realTabs) {
    if (tab.windowId != null && !windowIndexMap.has(tab.windowId)) {
      windowOrder.push(tab.windowId);
      windowIndexMap.set(tab.windowId, windowOrder.length);
    }
  }

  const prelim = realTabs.map((tab) => {
    const url = tab.url || tab.pendingUrl || "";
    const analysis = analyzeUrl(url, { scope: "all" });
    const dedupKey = analysis.eligible ? analysis.canonicalKey : `raw:${url}`;
    const groupInfo = getFriendlyGroupInfo(url, analysis, locale);
    const tabRec = byTabId[String(tab.id)];
    const keyRec = byKey[dedupKey];

    const nativeLastAccessed =
      typeof tab.lastAccessed === "number" && tab.lastAccessed > 0
        ? tab.lastAccessed
        : 0;
    const trackedLastAccessed =
      typeof tabRec?.lastAccessedAt === "number" && tabRec.lastAccessedAt > 0
        ? tabRec.lastAccessedAt
        : 0;
    const lastAccessedAt =
      Math.max(trackedLastAccessed, nativeLastAccessed) ||
      tabRec?.firstSeenAt ||
      now;

    const tabVisits = Math.max(1, Number(tabRec?.visitCount) || 1);
    const historyVisits = Math.max(tabVisits, Number(keyRec?.totalVisits) || 0);

    const idleMs = Math.max(0, now - lastAccessedAt);
    const isDismissed = Boolean(dismissedZombies?.[String(tab.id)]);
    const isProtected = Boolean(
      tab.active ||
        tab.pinned ||
        tab.audible ||
        tab.status === "loading" ||
        isDismissed
    );

    let zombieLevel = null;
    let zombieReason = "";
    if (!isProtected && idleMs >= thresholdMs) {
      const idleLabel = formatIdleDuration(idleMs, locale);
      if (tabVisits <= 2 || idleMs >= thresholdMs * 3) {
        zombieLevel = "high";
        zombieReason = isEn
          ? `Inactive ${idleLabel} · ${tabVisits} visit(s)`
          : `超过 ${idleLabel}未看 · 当前标签仅访问 ${tabVisits} 次`;
      } else {
        zombieLevel = "medium";
        zombieReason = isEn
          ? `Inactive ${idleLabel} · ${historyVisits} total visits`
          : `超过 ${idleLabel}未看 · 累计访问 ${historyVisits} 次`;
      }
    }

    const hasGroupId = typeof tab.groupId === "number" && tab.groupId >= 0;
    const matchedNativeGroup = hasGroupId ? groupMap.get(tab.groupId) : null;
    const tabGroupId = hasGroupId ? tab.groupId : -1;
    const tabGroupTitle = hasGroupId
      ? matchedNativeGroup
        ? (matchedNativeGroup.title || "").trim() ||
          (isEn ? "Untitled Group" : "未命名分组")
        : isEn
          ? "Grouped"
          : "已分组"
      : "";
    const tabGroupColor = hasGroupId
      ? matchedNativeGroup?.color || "grey"
      : "";
    const tabGroupCollapsed = Boolean(matchedNativeGroup?.collapsed);

    const localizedPlatformLabel = analysis.isDocPlatform
      ? (isEn ? PLATFORM_LABELS.en : PLATFORM_LABELS.zh)[analysis.platform] ||
        analysis.platformLabel
      : groupInfo.displayHost;

    return {
      id: tab.id,
      windowId: tab.windowId,
      windowIndex: windowIndexMap.get(tab.windowId) || 1,
      index: tab.index ?? 0,
      url,
      rawTitle: tab.title || "",
      cleanTitle: formatSmartTitle(tab.title, url, locale),
      favIconUrl: tab.favIconUrl || "",
      active: Boolean(tab.active),
      pinned: Boolean(tab.pinned),
      audible: Boolean(tab.audible),
      incognito: Boolean(tab.incognito),
      tabGroupId,
      tabGroupTitle,
      tabGroupColor,
      tabGroupCollapsed,
      isDocPlatform: Boolean(analysis.isDocPlatform),
      platform: analysis.platform || "web",
      platformLabel: localizedPlatformLabel || groupInfo.displayHost,
      canonicalKey: analysis.canonicalKey || dedupKey,
      dedupKey,
      groupKey: groupInfo.groupKey,
      groupLabel: groupInfo.groupLabel,
      displayHost: groupInfo.displayHost,
      port: groupInfo.port,
      isLocalhost: groupInfo.isLocalhost,
      isHomepage: isHomepageTab(url),
      lastAccessedAt,
      relativeLastAccessed: formatRelativeTime(lastAccessedAt, now, locale),
      tabVisits,
      historyVisits,
      idleMs,
      isProtected,
      isDismissed,
      zombieLevel,
      zombieReason,
      duplicateCount: 1,
      isDuplicatePrimary: false,
      isDuplicateExtra: false,
    };
  });

  // 按智能去重键聚合并标记存量重复页
  const byDedup = new Map();
  for (const item of prelim) {
    if (!byDedup.has(item.dedupKey)) {
      byDedup.set(item.dedupKey, []);
    }
    byDedup.get(item.dedupKey).push(item);
  }

  for (const list of byDedup.values()) {
    if (list.length <= 1) continue;
    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (a.id ?? 0) - (b.id ?? 0);
    });
    list.forEach((item, idx) => {
      item.duplicateCount = list.length;
      item.isDuplicatePrimary = idx === 0;
      item.isDuplicateExtra = idx > 0;
    });
  }

  return prelim;
}

const DOC_GROUP_NAME_RE = /文档|doc|wiki|知识|笔记|spec/i;

/**
 * 提取标题中的【主题】或 [主题] 前缀标签（过滤纯数字/纯日期）
 */
export function extractTopicTags(title = "") {
  if (!title || typeof title !== "string") return [];
  const tags = [];
  const seen = new Set();
  const re = /[【\[]([^【\[\]】]{2,12})[】\]]/g;
  let m;
  while ((m = re.exec(title)) !== null) {
    const raw = m[1].trim();
    if (!raw || /^[\d.\-/:]+$/.test(raw)) continue;
    const lower = raw.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      tags.push(raw);
    }
  }
  return tags;
}

/**
 * 纯本地智能分组建议：
 * 1) 归队建议：为同窗口未分组（且非固定）标签匹配最契合的现有原生分组
 * 2) 新建分组建议：为剩余未分组标签按【主题】或平台/域名聚类建议新建分组
 */
export function computeGroupingSuggestions(
  enrichedTabs = [],
  tabGroups = [],
  { locale = "zh", excludeTabIds = null } = {}
) {
  const isEn = locale === "en";
  const untitledGroupLabel = isEn ? "Untitled Group" : "未命名分组";
  const groupMetaMap = new Map();
  for (const g of tabGroups || []) {
    if (g && g.id != null && g.id !== -1) {
      groupMetaMap.set(g.id, g);
    }
  }

  // 按现有原生分组聚合特征
  const groupProfiles = new Map();
  const usedColorsByWindow = new Map();

  for (const tab of enrichedTabs) {
    if (tab.tabGroupId == null || tab.tabGroupId === -1) continue;
    if (!usedColorsByWindow.has(tab.windowId)) {
      usedColorsByWindow.set(tab.windowId, new Set());
    }
    if (tab.tabGroupColor) {
      usedColorsByWindow.get(tab.windowId).add(tab.tabGroupColor);
    }

    const meta = groupMetaMap.get(tab.tabGroupId);
    if (!meta) continue;

    if (!groupProfiles.has(tab.tabGroupId)) {
      groupProfiles.set(tab.tabGroupId, {
        groupId: tab.tabGroupId,
        windowId: meta.windowId ?? tab.windowId,
        title:
          (meta.title || tab.tabGroupTitle || "").trim() || untitledGroupLabel,
        color: meta.color || tab.tabGroupColor || "grey",
        domainCounts: new Map(),
        platformCounts: new Map(),
        topicTagCounts: new Map(),
        docCount: 0,
        tabCount: 0,
      });
    }

    const p = groupProfiles.get(tab.tabGroupId);
    p.tabCount += 1;
    if (tab.isDocPlatform) p.docCount += 1;
    if (tab.displayHost) {
      p.domainCounts.set(
        tab.displayHost,
        (p.domainCounts.get(tab.displayHost) || 0) + 1
      );
    }
    if (tab.isDocPlatform && tab.platform) {
      p.platformCounts.set(
        tab.platform,
        (p.platformCounts.get(tab.platform) || 0) + 1
      );
    }
    for (const tag of extractTopicTags(tab.cleanTitle || tab.rawTitle)) {
      const lower = tag.toLowerCase();
      const prev = p.topicTagCounts.get(lower);
      p.topicTagCounts.set(lower, {
        label: prev?.label || tag,
        count: (prev?.count || 0) + 1,
      });
    }
  }

  // 只处理未分组且非固定的标签页（Chrome 不支持把 pinned 标签加入分组）
  const ungroupedTabs = enrichedTabs.filter(
    (t) =>
      t.tabGroupId === -1 &&
      !t.pinned &&
      !(excludeTabIds && excludeTabIds.has(t.id))
  );

  // 第一阶段：归队建议（同窗口匹配）
  const assignBuckets = new Map();
  const assignedTabIdSet = new Set();
  const suggestedGroupByTabId = {};

  for (const tab of ungroupedTabs) {
    const titleText = `${tab.cleanTitle} ${tab.rawTitle}`.toLowerCase();
    const hostText = (tab.displayHost || "").toLowerCase();
    const tabTopics = extractTopicTags(tab.cleanTitle || tab.rawTitle);

    let best = null;
    for (const p of groupProfiles.values()) {
      if (p.windowId !== tab.windowId || p.tabCount === 0) continue;

      let score = 0;
      const reasons = [];

      const groupTitleLower = p.title.toLowerCase();
      if (
        p.title !== untitledGroupLabel &&
        groupTitleLower.length >= 2 &&
        (titleText.includes(groupTitleLower) ||
          hostText.includes(groupTitleLower))
      ) {
        score += 60;
        reasons.push(
          isEn ? `Matches group "${p.title}"` : `匹配分组名「${p.title}」`
        );
      }

      const domainHits = tab.displayHost
        ? p.domainCounts.get(tab.displayHost) || 0
        : 0;
      if (domainHits > 0) {
        score += domainHits >= 2 ? 55 : 45;
        reasons.push(
          isEn ? `Same domain ${tab.displayHost}` : `同域名 ${tab.displayHost}`
        );
      }

      for (const tag of tabTopics) {
        const hit = p.topicTagCounts.get(tag.toLowerCase());
        if (hit && hit.count > 0) {
          score += 45;
          reasons.push(
            isEn ? `Shared topic "${hit.label}"` : `同主题「${hit.label}」`
          );
          break;
        }
      }

      if (tab.isDocPlatform && p.platformCounts.get(tab.platform) > 0) {
        score += 35;
        reasons.push(
          isEn
            ? `Same platform (${tab.platformLabel})`
            : `同属「${tab.platformLabel}」`
        );
      }

      const docRatio = p.tabCount > 0 ? p.docCount / p.tabCount : 0;
      if (
        tab.isDocPlatform &&
        (docRatio >= 0.6 || DOC_GROUP_NAME_RE.test(p.title))
      ) {
        score += 25;
        if (reasons.length === 0) {
          reasons.push(isEn ? "Work document" : "协作文档归类");
        }
      }

      if (score >= 35 && (!best || score > best.score)) {
        best = {
          profile: p,
          score,
          reason:
            reasons[0] ||
            (isEn ? `Move to "${p.title}"` : `推荐归入「${p.title}」`),
        };
      }
    }

    if (best) {
      assignedTabIdSet.add(tab.id);
      suggestedGroupByTabId[String(tab.id)] = {
        groupId: best.profile.groupId,
        title: best.profile.title,
        color: best.profile.color,
        reason: best.reason,
      };

      const bucketKey = `${tab.windowId}:${best.profile.groupId}`;
      if (!assignBuckets.has(bucketKey)) {
        assignBuckets.set(bucketKey, {
          id: `assign:${bucketKey}`,
          type: "assign_to_existing",
          windowId: tab.windowId,
          targetGroupId: best.profile.groupId,
          targetGroupTitle: best.profile.title,
          targetGroupColor: best.profile.color,
          tabIds: [],
          tabs: [],
          reasonSet: new Set(),
        });
      }
      const bucket = assignBuckets.get(bucketKey);
      bucket.tabIds.push(tab.id);
      bucket.tabs.push(tab);
      bucket.reasonSet.add(best.reason);
    }
  }

  const assignSuggestions = Array.from(assignBuckets.values()).map((b) => ({
    id: b.id,
    type: b.type,
    windowId: b.windowId,
    targetGroupId: b.targetGroupId,
    targetGroupTitle: b.targetGroupTitle,
    targetGroupColor: b.targetGroupColor,
    tabIds: b.tabIds,
    tabs: b.tabs,
    reason: Array.from(b.reasonSet).slice(0, 2).join(isEn ? ", " : "、"),
  }));

  // 第二阶段：对剩余未归队标签按【主题】或同平台/域名聚类建议新建分组
  const remaining = ungroupedTabs.filter((t) => !assignedTabIdSet.has(t.id));
  const createSuggestions = [];
  const usedInCreate = new Set();

  const pickColorForWindow = (windowId) => {
    if (!usedColorsByWindow.has(windowId)) {
      usedColorsByWindow.set(windowId, new Set());
    }
    const used = usedColorsByWindow.get(windowId);
    const available =
      CHROME_GROUP_COLORS.find((c) => !used.has(c)) || "blue";
    used.add(available);
    return available;
  };

  // 2a. 按同窗口 + 相同【主题】标签聚类（>= 2 个）
  const topicClusters = new Map();
  for (const tab of remaining) {
    const tags = extractTopicTags(tab.cleanTitle || tab.rawTitle);
    if (tags.length === 0) continue;
    const primaryTag = tags[0];
    const clusterKey = `${tab.windowId}:topic:${primaryTag.toLowerCase()}`;
    if (!topicClusters.has(clusterKey)) {
      topicClusters.set(clusterKey, {
        windowId: tab.windowId,
        label: primaryTag,
        tabs: [],
      });
    }
    topicClusters.get(clusterKey).tabs.push(tab);
  }

  for (const cluster of topicClusters.values()) {
    if (cluster.tabs.length < 2) continue;
    for (const t of cluster.tabs) usedInCreate.add(t.id);
    const color = pickColorForWindow(cluster.windowId);
    createSuggestions.push({
      id: `create:${cluster.windowId}:topic:${cluster.label}`,
      type: "create_new_group",
      windowId: cluster.windowId,
      suggestedTitle: cluster.label,
      suggestedColor: color,
      tabIds: cluster.tabs.map((t) => t.id),
      tabs: cluster.tabs,
      reason: isEn
        ? `Shared topic "${cluster.label}"`
        : `共享主题「${cluster.label}」`,
    });
  }

  // 2b. 剩余按同窗口 + 同一 groupKey 聚类（>= 2 个）
  const domainClusters = new Map();
  for (const tab of remaining) {
    if (usedInCreate.has(tab.id)) continue;
    const clusterKey = `${tab.windowId}:group:${tab.groupKey}`;
    if (!domainClusters.has(clusterKey)) {
      domainClusters.set(clusterKey, {
        windowId: tab.windowId,
        groupKey: tab.groupKey,
        label: tab.groupLabel,
        tabs: [],
      });
    }
    domainClusters.get(clusterKey).tabs.push(tab);
  }

  for (const cluster of domainClusters.values()) {
    if (cluster.tabs.length < 2) continue;
    const color = pickColorForWindow(cluster.windowId);
    const shortTitle =
      cluster.groupKey === "localhost"
        ? isEn
          ? "Local Dev"
          : "本地开发"
        : cluster.label.replace(/^www\./, "");
    createSuggestions.push({
      id: `create:${cluster.windowId}:group:${cluster.groupKey}`,
      type: "create_new_group",
      windowId: cluster.windowId,
      suggestedTitle: shortTitle,
      suggestedColor: color,
      tabIds: cluster.tabs.map((t) => t.id),
      tabs: cluster.tabs,
      reason: isEn
        ? `Same group "${cluster.label}" (${cluster.tabs.length} tabs)`
        : `同属「${cluster.label}」(${cluster.tabs.length} 个标签)`,
    });
  }

  const suggestions = [...assignSuggestions, ...createSuggestions];
  return {
    suggestions,
    assignCount: assignSuggestions.length,
    createCount: createSuggestions.length,
    ungroupedCount: ungroupedTabs.length,
    suggestedGroupByTabId,
  };
}

function sortTabList(tabs, sort) {
  return [...tabs].sort((a, b) => {
    if (sort === "stale") {
      return a.lastAccessedAt - b.lastAccessedAt;
    }
    if (sort === "recent") {
      return b.lastAccessedAt - a.lastAccessedAt;
    }
    if (sort === "frequency") {
      if (b.historyVisits !== a.historyVisits) {
        return b.historyVisits - a.historyVisits;
      }
      return b.lastAccessedAt - a.lastAccessedAt;
    }
    // 默认：重复/僵尸优先便于浏览，再按最近访问排序
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.lastAccessedAt - a.lastAccessedAt;
  });
}

function sortGroups(groups, sort) {
  return [...groups].sort((a, b) => {
    if (Boolean(a.isHomepagesGroup) !== Boolean(b.isHomepagesGroup)) {
      return a.isHomepagesGroup ? -1 : 1;
    }
    if (Boolean(a.isUngroupedBucket) !== Boolean(b.isUngroupedBucket)) {
      return a.isUngroupedBucket ? 1 : -1;
    }
    if (sort === "stale") {
      return a.oldestAccessedAt - b.oldestAccessedAt;
    }
    if (sort === "recent") {
      return b.newestAccessedAt - a.newestAccessedAt;
    }
    if (sort === "frequency") {
      return b.maxVisits - a.maxVisits;
    }
    if (b.tabs.length !== a.tabs.length) {
      return b.tabs.length - a.tabs.length;
    }
    return b.newestAccessedAt - a.newestAccessedAt;
  });
}

/**
 * 构建总览看板视图模型（汇总统计 + 筛选搜索 + 域名/原生分组 + 排序 + 分组建议）
 */
export function buildDashboardModel(
  enrichedTabs = [],
  {
    filter = "all",
    sort = "count",
    query = "",
    groupBy = "domain",
    tabGroups = [],
    locale = "zh",
  } = {}
) {
  const isEn = locale === "en";
  const windowIds = new Set();
  const duplicateGroupKeys = new Set();
  const nativeGroupIds = new Set();
  const duplicateExtraIds = [];
  const zombieIds = [];
  const highConfidenceZombieIds = [];
  let docTabsCount = 0;
  let ungroupedCount = 0;

  for (const tab of enrichedTabs) {
    if (tab.windowId != null) windowIds.add(tab.windowId);
    if (tab.isDocPlatform) docTabsCount += 1;
    if (tab.duplicateCount > 1) duplicateGroupKeys.add(tab.dedupKey);
    if (tab.isDuplicateExtra) duplicateExtraIds.push(tab.id);
    if (tab.tabGroupId != null && tab.tabGroupId !== -1) {
      nativeGroupIds.add(tab.tabGroupId);
    } else {
      ungroupedCount += 1;
    }
    if (tab.zombieLevel) {
      zombieIds.push(tab.id);
      if (tab.zombieLevel === "high") {
        highConfidenceZombieIds.push(tab.id);
      }
    }
  }

  const summary = {
    totalTabs: enrichedTabs.length,
    totalWindows: windowIds.size,
    docTabsCount,
    nativeGroupCount: nativeGroupIds.size,
    ungroupedCount,
    zombieCount: zombieIds.length,
    highConfidenceZombieCount: highConfidenceZombieIds.length,
    duplicateGroupCount: duplicateGroupKeys.size,
    duplicateExtraCount: duplicateExtraIds.length,
    duplicateExtraIds,
    zombieIds,
    highConfidenceZombieIds,
  };

  const normalizedQuery = (query || "").trim().toLowerCase();

  const filtered = enrichedTabs.filter((tab) => {
    if (filter === "zombie" && !tab.zombieLevel) return false;
    if (filter === "duplicate" && tab.duplicateCount <= 1) return false;
    if (filter === "docs" && !tab.isDocPlatform) return false;

    if (!normalizedQuery) return true;
    const haystack = [
      tab.cleanTitle,
      tab.rawTitle,
      tab.displayHost,
      tab.groupLabel,
      tab.platformLabel,
      tab.tabGroupTitle,
      tab.url,
      tab.port ? `:${tab.port}` : "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const groupMap = new Map();

  if (groupBy === "browser_group") {
    for (const tab of filtered) {
      const hasNativeGroup = tab.tabGroupId != null && tab.tabGroupId !== -1;
      const key = hasNativeGroup
        ? `native:${tab.tabGroupId}`
        : "browser-group:ungrouped";

      if (!groupMap.has(key)) {
        groupMap.set(key, {
          groupKey: key,
          groupLabel: hasNativeGroup
            ? tab.tabGroupTitle
            : isEn
              ? "Ungrouped"
              : "未分组",
          subtitle: hasNativeGroup
            ? summary.totalWindows > 1
              ? isEn
                ? `Chrome Group · Window ${tab.windowIndex}`
                : `Chrome 分组 · 窗口 ${tab.windowIndex}`
              : isEn
                ? "Chrome Tab Group"
                : "Chrome 标签页分组"
            : isEn
              ? "Tabs not yet in a Chrome Tab Group"
              : "尚未归入浏览器左侧分组的标签页",
          isHomepagesGroup: false,
          isDocPlatform: false,
          isNativeGroup: hasNativeGroup,
          isUngroupedBucket: !hasNativeGroup,
          nativeGroupId: hasNativeGroup ? tab.tabGroupId : -1,
          nativeGroupTitle: hasNativeGroup ? tab.tabGroupTitle : "",
          nativeGroupColor: hasNativeGroup ? tab.tabGroupColor : "",
          nativeGroupCollapsed: hasNativeGroup ? tab.tabGroupCollapsed : false,
          windowId: tab.windowId,
          tabs: [],
        });
      }
      groupMap.get(key).tabs.push(tab);
    }
  } else {
    // 仅在全部视图且无搜索词时，将 ≥2 个主页聚合到置顶「常用主页」卡片
    const homepageCandidates =
      filter === "all" && !normalizedQuery
        ? filtered.filter((t) => t.isHomepage)
        : [];
    const useHomepageGroup = homepageCandidates.length >= 2;
    const homepageIdSet = new Set(
      useHomepageGroup ? homepageCandidates.map((t) => t.id) : []
    );

    if (useHomepageGroup) {
      groupMap.set("homepages", {
        groupKey: "homepages",
        groupLabel: isEn ? "Homepages" : "常用主页",
        subtitle: isEn
          ? "Frequent dashboards & feeds"
          : "高频站点与工作台入口",
        isHomepagesGroup: true,
        isDocPlatform: false,
        tabs: homepageCandidates,
      });
    }

    for (const tab of filtered) {
      if (homepageIdSet.has(tab.id)) continue;
      const key =
        filter === "duplicate" ? `dup:${tab.dedupKey}` : tab.groupKey;
      const label =
        filter === "duplicate"
          ? `${tab.groupLabel} · ${tab.cleanTitle}`
          : tab.groupLabel;

      if (!groupMap.has(key)) {
        groupMap.set(key, {
          groupKey: key,
          groupLabel: label,
          subtitle: tab.isDocPlatform
            ? isEn
              ? "Collaborative Platform"
              : "协作文档平台"
            : tab.displayHost,
          isHomepagesGroup: false,
          isDocPlatform: tab.isDocPlatform,
          tabs: [],
        });
      }
      groupMap.get(key).tabs.push(tab);
    }
  }

  const groups = Array.from(groupMap.values()).map((group) => {
    const sortedTabs = sortTabList(group.tabs, sort);
    let oldestAccessedAt = Infinity;
    let newestAccessedAt = 0;
    let maxVisits = 0;
    let groupZombieCount = 0;
    let groupDuplicateCount = 0;

    for (const t of sortedTabs) {
      if (t.lastAccessedAt < oldestAccessedAt) oldestAccessedAt = t.lastAccessedAt;
      if (t.lastAccessedAt > newestAccessedAt) newestAccessedAt = t.lastAccessedAt;
      if (t.historyVisits > maxVisits) maxVisits = t.historyVisits;
      if (t.zombieLevel) groupZombieCount += 1;
      if (t.isDuplicateExtra) groupDuplicateCount += 1;
    }

    return {
      ...group,
      tabs: sortedTabs,
      oldestAccessedAt: Number.isFinite(oldestAccessedAt) ? oldestAccessedAt : 0,
      newestAccessedAt,
      maxVisits,
      zombieCount: groupZombieCount,
      duplicateExtraCount: groupDuplicateCount,
    };
  });

  return {
    summary,
    filteredCount: filtered.length,
    groups: sortGroups(groups, sort),
    groupingSuggestions: computeGroupingSuggestions(enrichedTabs, tabGroups, {
      locale,
    }),
  };
}
