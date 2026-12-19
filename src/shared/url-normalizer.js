import { TRACKING_PARAMS, isExcludedUrl, matchPlatformRule } from "./rules.js";

/**
 * 将用户输入的域名或 URL 规范化为小写裸域名（去除协议、路径、端口和 www.）
 */
export function normalizeHostname(input) {
  if (!input || typeof input !== "string") return "";
  let raw = input.trim().toLowerCase();
  if (!raw) return "";

  if (!raw.includes("://")) {
    raw = `https://${raw}`;
  }
  try {
    const parsed = new URL(raw);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return input
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .split(":")[0];
  }
}

/**
 * 检查当前主机名是否命中白名单（支持精确匹配与主域名涵盖子域名）
 */
export function isHostnameWhitelisted(hostname, whitelist = []) {
  const target = normalizeHostname(hostname);
  if (!target || !Array.isArray(whitelist) || whitelist.length === 0) {
    return false;
  }
  for (const entry of whitelist) {
    const normalized = normalizeHostname(entry);
    if (!normalized) continue;
    if (target === normalized || target.endsWith(`.${normalized}`)) {
      return true;
    }
  }
  return false;
}

function buildGenericCanonicalKey(urlObj) {
  const protocol = urlObj.protocol.toLowerCase();
  const host = urlObj.host.toLowerCase();
  let pathname = urlObj.pathname || "/";
  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }

  const keptParams = [];
  for (const [key, value] of urlObj.searchParams.entries()) {
    const lowerKey = key.toLowerCase();
    if (lowerKey.startsWith("utm_") || TRACKING_PARAMS.has(lowerKey)) {
      continue;
    }
    keptParams.push([key, value]);
  }
  keptParams.sort((a, b) =>
    a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])
  );

  const query = keptParams.length
    ? `?${new URLSearchParams(keptParams).toString()}`
    : "";

  // 保留 SPA hash 路由（#/xxx），忽略普通页内锚点（#section-2）
  const hash = urlObj.hash && urlObj.hash.startsWith("#/") ? urlObj.hash : "";

  return `web:${protocol}//${host}${pathname}${query}${hash}`;
}

/**
 * 分析 URL 并输出标准去重键与平台元数据
 * @param {string} rawUrl
 * @param {{ scope?: 'all' | 'docs_only' }} [options]
 */
export function analyzeUrl(rawUrl, options = { scope: "all" }) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { eligible: false, reason: "empty_url", hostname: "" };
  }

  let urlObj;
  try {
    urlObj = new URL(rawUrl);
  } catch {
    return { eligible: false, reason: "invalid_url", hostname: "" };
  }

  if (isExcludedUrl(urlObj)) {
    return {
      eligible: false,
      reason: "excluded_url",
      hostname: urlObj.hostname.toLowerCase(),
    };
  }

  const hostname = urlObj.hostname.toLowerCase();
  const displayHost = hostname.replace(/^www\./, "");

  const platformMatch = matchPlatformRule(urlObj);
  if (platformMatch) {
    return {
      eligible: true,
      isDocPlatform: true,
      platform: platformMatch.platform,
      platformLabel: platformMatch.platformLabel,
      canonicalKey: platformMatch.canonicalKey,
      hostname,
      displayHost,
    };
  }

  if (options?.scope === "docs_only") {
    return {
      eligible: false,
      reason: "docs_only_mode",
      hostname,
      displayHost,
    };
  }

  return {
    eligible: true,
    isDocPlatform: false,
    platform: "web",
    platformLabel: displayHost,
    canonicalKey: buildGenericCanonicalKey(urlObj),
    hostname,
    displayHost,
  };
}
