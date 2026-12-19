/**
 * 内置现代办公与协作文档平台的智能识别规则
 */

export const SUPPORTED_PLATFORMS = [
  {
    id: "feishu",
    name: "飞书 / Lark",
    shortLabel: "飞书文档",
    domains: "feishu.cn · larkoffice.com · larksuite.com",
    example: "忽略 ?from=、?ccm_open_type= 与 #block 锚点",
  },
  {
    id: "notion",
    name: "Notion",
    shortLabel: "Notion",
    domains: "notion.so · notion.site",
    example: "精准提取 32 位页面 ID，兼容 ?p= 侧栏预览",
  },
  {
    id: "gdocs",
    name: "Google Docs",
    shortLabel: "Google Docs",
    domains: "docs.google.com · drive.google.com",
    example: "自动合并 /edit /view 参数，保留 /copy 副本操作",
  },
  {
    id: "figma",
    name: "Figma",
    shortLabel: "Figma",
    domains: "figma.com",
    example: "统一 file/design 视图并保留 node-id 独立或合并",
  },
  {
    id: "github",
    name: "GitHub",
    shortLabel: "GitHub",
    domains: "github.com",
    example: "覆盖仓库、Issue、PR、源码文件（区分 PR Files）",
  },
  {
    id: "yuque",
    name: "语雀 Yuque",
    shortLabel: "语雀",
    domains: "yuque.com",
    example: "按空间/知识库/文档路径精准匹配，忽略锚点",
  },
  {
    id: "qqdocs",
    name: "腾讯文档",
    shortLabel: "腾讯文档",
    domains: "docs.qq.com",
    example: "覆盖文档、表格、幻灯片、思维导图与流程图",
  },
  {
    id: "kdocs",
    name: "金山文档",
    shortLabel: "金山文档",
    domains: "kdocs.cn",
    example: "识别 /l/ 与分享短链并去除分享追踪参数",
  },
  {
    id: "shimo",
    name: "石墨文档",
    shortLabel: "石墨文档",
    domains: "shimo.im",
    example: "覆盖文档、表格、幻灯片、脑图与表单",
  },
  {
    id: "atlassian",
    name: "Confluence / Jira",
    shortLabel: "Atlassian",
    domains: "*.atlassian.net",
    example: "识别 Wiki Page ID 与 Jira Issue Key",
  },
  {
    id: "linear",
    name: "Linear",
    shortLabel: "Linear",
    domains: "linear.app",
    example: "精确识别 Issue、Project 与 Document 页面",
  },
  {
    id: "miro",
    name: "Miro",
    shortLabel: "Miro",
    domains: "miro.com",
    example: "按白板 ID 去重，忽略画布坐标与分享参数",
  },
  {
    id: "coda",
    name: "Coda",
    shortLabel: "Coda",
    domains: "coda.io",
    example: "提取文档唯一 _dID 标识符",
  },
];

export const TRACKING_PARAMS = new Set([
  "fbclid",
  "gclid",
  "yclid",
  "mc_cid",
  "mc_eid",
  "ref",
  "ref_src",
  "source",
  "spm",
  "from",
  "fromscene",
  "doc_from",
  "share_token",
  "vd_source",
  "si",
  "feature",
  "igsh",
  "_hsenc",
  "_hsmi",
  "mkt_tok",
  "trk",
  "scid",
  "pvs",
  "usp",
  "t",
  "fuid",
  "invite_link_id",
  "notification_referrer_id",
  "ccm_open_type",
  "open_in_browser",
  "docid",
]);

const EXCLUDED_HOSTS = new Set([
  "accounts.google.com",
  "login.microsoftonline.com",
  "appleid.apple.com",
]);

const EXCLUDED_PATH_RE =
  /\/(oauth\d*|authorize|login|signin|sign-in|sso|callback|checkout|pay|billing|auth)(\/|$)/i;

const GITHUB_RESERVED_ROOTS = new Set([
  "settings",
  "notifications",
  "pulls",
  "issues",
  "explore",
  "marketplace",
  "new",
  "login",
  "signup",
  "orgs",
  "topics",
  "trending",
  "collections",
  "events",
  "sponsors",
  "features",
  "enterprise",
  "pricing",
  "search",
]);

const YUQUE_RESERVED_ROOTS = new Set([
  "dashboard",
  "explore",
  "search",
  "settings",
  "go",
  "attachments",
  "login",
  "register",
  "about",
]);

const FEISHU_EXCLUDED_PREFIXES = [
  "/drive/folder/",
  "/drive/home",
  "/next/",
  "/calendar",
  "/mail",
  "/search",
];

/**
 * 判断该 URL 是否属于登录、支付或非网页协议，绝不拦截
 */
export function isExcludedUrl(urlObj) {
  if (!urlObj || (urlObj.protocol !== "http:" && urlObj.protocol !== "https:")) {
    return true;
  }
  const host = urlObj.hostname.toLowerCase();
  if (!host || EXCLUDED_HOSTS.has(host)) {
    return true;
  }
  if (EXCLUDED_PATH_RE.test(urlObj.pathname)) {
    return true;
  }
  return false;
}

function getFeishuRootDomain(host) {
  if (host === "feishu.cn" || host.endsWith(".feishu.cn")) return "feishu.cn";
  if (host === "larkoffice.com" || host.endsWith(".larkoffice.com")) return "larkoffice.com";
  if (host === "larksuite.com" || host.endsWith(".larksuite.com")) return "larksuite.com";
  return null;
}

function extractNotionHex32(raw) {
  if (!raw) return null;
  const cleaned = raw.replace(/-/g, "");
  const match = cleaned.match(/([a-f0-9]{32})$/i);
  if (match) return match[1].toLowerCase();
  const dashMatch = raw.match(
    /([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i
  );
  return dashMatch ? dashMatch[1].replace(/-/g, "").toLowerCase() : null;
}

/**
 * 匹配 14 个内置主流现代办公文档平台规则
 * @param {URL} urlObj
 * @returns {{ platform: string, platformLabel: string, canonicalKey: string, isDocPlatform: true } | null}
 */
export function matchPlatformRule(urlObj) {
  const host = urlObj.hostname.toLowerCase();
  const path = urlObj.pathname;

  // 1. 飞书 / Lark
  const feishuRoot = getFeishuRootDomain(host);
  if (feishuRoot) {
    if (FEISHU_EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix))) {
      return null;
    }
    const driveFile = path.match(/^\/drive\/file\/([a-zA-Z0-9_-]+)/);
    if (driveFile) {
      return {
        platform: "feishu",
        platformLabel: "飞书文档",
        canonicalKey: `feishu:${feishuRoot}:file:${driveFile[1]}`,
        isDocPlatform: true,
      };
    }
    const docMatch = path.match(
      /^\/(docx|docs|wiki|sheets|base|slides|mindnotes|file|minutes)\/([a-zA-Z0-9_-]+)/
    );
    if (docMatch) {
      return {
        platform: "feishu",
        platformLabel: "飞书文档",
        canonicalKey: `feishu:${feishuRoot}:${docMatch[1]}:${docMatch[2]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 2. Notion
  if (
    host === "notion.so" ||
    host.endsWith(".notion.so") ||
    host.endsWith(".notion.site")
  ) {
    const pParam = urlObj.searchParams.get("p");
    const pHex = extractNotionHex32(pParam);
    if (pHex) {
      return {
        platform: "notion",
        platformLabel: "Notion",
        canonicalKey: `notion:page:${pHex}`,
        isDocPlatform: true,
      };
    }
    const pathHex = extractNotionHex32(path.split("/").filter(Boolean).pop() || "");
    if (pathHex) {
      return {
        platform: "notion",
        platformLabel: "Notion",
        canonicalKey: `notion:page:${pathHex}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 3. Google Docs / Sheets / Slides / Forms
  if (host === "docs.google.com") {
    const gMatch = path.match(
      /^\/(document|spreadsheets|presentation|forms)\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)(?:\/([^/?#]+))?/
    );
    if (gMatch) {
      const action = (gMatch[3] || "").toLowerCase();
      if (action === "copy") {
        // 主动创建副本时不拦截
        return null;
      }
      const labels = {
        document: "Google Docs",
        spreadsheets: "Google Sheets",
        presentation: "Google Slides",
        forms: "Google Forms",
      };
      return {
        platform: "gdocs",
        platformLabel: labels[gMatch[1]] || "Google Docs",
        canonicalKey: `gdocs:${gMatch[1]}:${gMatch[2]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 4. Google Drive File
  if (host === "drive.google.com") {
    const gdMatch = path.match(/^\/file\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/);
    if (gdMatch) {
      return {
        platform: "gdrive",
        platformLabel: "Google Drive",
        canonicalKey: `gdrive:file:${gdMatch[1]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 5. Figma
  if (host === "figma.com" || host === "www.figma.com") {
    const figMatch = path.match(
      /^\/(file|design|board|proto|slides|deck|site)\/([a-zA-Z0-9]+)/
    );
    if (figMatch) {
      const kind = figMatch[1] === "file" ? "design" : figMatch[1];
      return {
        platform: "figma",
        platformLabel: "Figma",
        canonicalKey: `figma:${kind}:${figMatch[2]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 6. GitHub
  if (host === "github.com") {
    const issueOrDiscussion = path.match(
      /^\/([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)\/(issues|discussions)\/(\d+)\/?$/
    );
    if (issueOrDiscussion) {
      return {
        platform: "github",
        platformLabel: "GitHub",
        canonicalKey: `github:${issueOrDiscussion[1].toLowerCase()}/${issueOrDiscussion[2].toLowerCase()}/${issueOrDiscussion[3]}/${issueOrDiscussion[4]}`,
        isDocPlatform: true,
      };
    }
    const prMatch = path.match(
      /^\/([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)\/pull\/(\d+)(?:\/(files|commits|checks))?\/?$/
    );
    if (prMatch) {
      const sub = prMatch[4] === "files" ? "/files" : "";
      return {
        platform: "github",
        platformLabel: "GitHub",
        canonicalKey: `github:${prMatch[1].toLowerCase()}/${prMatch[2].toLowerCase()}/pull/${prMatch[3]}${sub}`,
        isDocPlatform: true,
      };
    }
    const blobMatch = path.match(
      /^\/([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)\/blob\/([^/]+)\/(.+?)\/?$/
    );
    if (blobMatch) {
      return {
        platform: "github",
        platformLabel: "GitHub",
        canonicalKey: `github:blob:${blobMatch[1].toLowerCase()}/${blobMatch[2].toLowerCase()}/${blobMatch[3]}/${blobMatch[4]}`,
        isDocPlatform: true,
      };
    }
    const repoMatch = path.match(/^\/([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)\/?$/);
    if (repoMatch && !GITHUB_RESERVED_ROOTS.has(repoMatch[1].toLowerCase())) {
      return {
        platform: "github",
        platformLabel: "GitHub",
        canonicalKey: `github:repo:${repoMatch[1].toLowerCase()}/${repoMatch[2].toLowerCase()}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 7. 语雀 Yuque
  if (host === "yuque.com" || host.endsWith(".yuque.com")) {
    const parts = path.split("/").filter(Boolean);
    if (parts.length >= 3 && !YUQUE_RESERVED_ROOTS.has(parts[0].toLowerCase())) {
      return {
        platform: "yuque",
        platformLabel: "语雀",
        canonicalKey: `yuque:${parts[0].toLowerCase()}/${parts[1].toLowerCase()}/${parts[2]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 8. 腾讯文档 Tencent Docs
  if (host === "docs.qq.com") {
    const qqMatch = path.match(
      /^\/(doc|sheet|slide|mind|flowchart|form|aio|pdf)\/([a-zA-Z0-9_-]+)/
    );
    if (qqMatch) {
      return {
        platform: "qqdocs",
        platformLabel: "腾讯文档",
        canonicalKey: `qqdocs:${qqMatch[1]}:${qqMatch[2]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 9. 金山文档 WPS/KDocs
  if (host === "kdocs.cn" || host.endsWith(".kdocs.cn")) {
    const kMatch = path.match(/^\/(?:l|wo\/sl)\/([a-zA-Z0-9_-]+)/);
    if (kMatch) {
      return {
        platform: "kdocs",
        platformLabel: "金山文档",
        canonicalKey: `kdocs:${kMatch[1]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 10. 石墨文档 Shimo
  if (host === "shimo.im" || host === "www.shimo.im") {
    const sMatch = path.match(
      /^\/(docs|sheets|slides|mindmaps|forms|tables)\/([a-zA-Z0-9_-]+)/
    );
    if (sMatch) {
      return {
        platform: "shimo",
        platformLabel: "石墨文档",
        canonicalKey: `shimo:${sMatch[1]}:${sMatch[2]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 11. Confluence & Jira (*.atlassian.net)
  if (host.endsWith(".atlassian.net")) {
    const confMatch = path.match(/^\/wiki\/spaces\/[^/]+\/pages\/(\d+)/);
    if (confMatch) {
      return {
        platform: "confluence",
        platformLabel: "Confluence",
        canonicalKey: `confluence:${host}:${confMatch[1]}`,
        isDocPlatform: true,
      };
    }
    const jiraMatch = path.match(/^\/browse\/([A-Z][A-Z0-9]+-\d+)/);
    if (jiraMatch) {
      return {
        platform: "jira",
        platformLabel: "Jira",
        canonicalKey: `jira:${host}:${jiraMatch[1]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 12. Linear
  if (host === "linear.app") {
    const issueMatch = path.match(/^\/([^/]+)\/issue\/([A-Z][A-Z0-9]+-\d+)/);
    if (issueMatch) {
      return {
        platform: "linear",
        platformLabel: "Linear",
        canonicalKey: `linear:${issueMatch[1].toLowerCase()}:issue:${issueMatch[2]}`,
        isDocPlatform: true,
      };
    }
    const docMatch = path.match(/^\/([^/]+)\/(project|document)\/([^/?#]+)/);
    if (docMatch) {
      return {
        platform: "linear",
        platformLabel: "Linear",
        canonicalKey: `linear:${docMatch[1].toLowerCase()}:${docMatch[2]}:${docMatch[3]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 13. Miro
  if (host === "miro.com" || host === "www.miro.com") {
    const miroMatch = path.match(/^\/app\/board\/([^/?#]+)/);
    if (miroMatch) {
      const boardId = miroMatch[1].replace(/=+$/, "");
      return {
        platform: "miro",
        platformLabel: "Miro",
        canonicalKey: `miro:board:${boardId}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  // 14. Coda
  if (host === "coda.io" || host === "www.coda.io") {
    const codaMatch = path.match(/^\/d\/[^/?#]*_d([a-zA-Z0-9_-]+)/);
    if (codaMatch) {
      return {
        platform: "coda",
        platformLabel: "Coda",
        canonicalKey: `coda:doc:${codaMatch[1]}`,
        isDocPlatform: true,
      };
    }
    return null;
  }

  return null;
}
