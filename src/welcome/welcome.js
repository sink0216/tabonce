import { BRAND } from "../shared/brand.js";
import { getBrowserInfo } from "../shared/browser-env.js";
import { applyDocumentI18n, resolveLocale, t } from "../shared/i18n.js";
import { SUPPORTED_PLATFORMS } from "../shared/rules.js";
import { getSettings } from "../shared/storage.js";

const platformGrid = document.getElementById("platformGrid");
const changelogList = document.getElementById("changelogList");
const makerSection = document.getElementById("makerSection");
const worksGrid = document.getElementById("worksGrid");
const makerName = document.getElementById("makerName");
const makerBio = document.getElementById("makerBio");
const makerHomeLink = document.getElementById("makerHomeLink");
const minimalFooter = document.getElementById("minimalFooter");
const minimalAuthor = document.getElementById("minimalAuthor");
const heroTitle = document.getElementById("heroTitle");
const welcomeBadge = document.getElementById("welcomeBadge");

const tabPrimary = document.getElementById("tabPrimary");
const tabDuplicate = document.getElementById("tabDuplicate");
const tabDuplicateTitle = document.getElementById("tabDuplicateTitle");
const demoViewport = document.getElementById("demoViewport");
const demoStatusChip = document.getElementById("demoStatusChip");
const replayDemoBtn = document.getElementById("replayDemoBtn");

const PLATFORM_EN_META = {
  feishu: {
    name: "Feishu / Lark",
    example: "Strips ?from=, ?ccm_open_type= & #block anchors",
  },
  notion: {
    name: "Notion",
    example: "Matches 32-hex page IDs including ?p= side-peek links",
  },
  gdocs: {
    name: "Google Docs",
    example: "Merges /edit & /view while keeping /copy links separate",
  },
  figma: {
    name: "Figma",
    example: "Unifies /file and /design while preserving prototypes",
  },
  github: {
    name: "GitHub",
    example: "Covers repos, Issues, PRs & code (keeps PR /files distinct)",
  },
  yuque: {
    name: "Yuque",
    example: "Matches workspace/book/doc paths and strips anchors",
  },
  qqdocs: {
    name: "Tencent Docs",
    example: "Covers docs, sheets, slides, mindmaps & flowcharts",
  },
  kdocs: {
    name: "KDocs",
    example: "Matches /l/ & short share links without tracking params",
  },
  shimo: {
    name: "Shimo Docs",
    example: "Covers docs, sheets, slides, mindmaps & forms",
  },
  atlassian: {
    name: "Confluence / Jira",
    example: "Matches Wiki Page IDs and Jira Issue Keys",
  },
  linear: {
    name: "Linear",
    example: "Precisely identifies Issues, Projects & Documents",
  },
  miro: {
    name: "Miro",
    example: "Deduplicates by Board ID while ignoring viewport coords",
  },
  coda: {
    name: "Coda",
    example: "Extracts unique _dID document identifiers",
  },
};

const CHANGELOG_BY_LOCALE = {
  zh: [
    {
      version: "v1.3.0",
      date: "2026-12-20",
      tag: "最新",
      items: [
        {
          title: "全新 macOS 26 叠页归一图标与极简液态玻璃视觉",
          detail:
            "重设计 TabOnce 品牌图标（多页收束为一），全端 UI 统一为「纯净中性液态玻璃 + 唯一品牌蓝」单主色体系；弹窗收紧为更精致的 296px 紧凑比例，总览入口按需展示待清理提示。",
        },
        {
          title: "总览看板全面降噪与顶栏偏好菜单",
          detail:
            "将闲置、重复与智能分组三条提示收拢进同一张液态玻璃建议卡（支持一键应用与按需展开明细），列表行精简为单状态标识，并将僵尸阈值、语言与使用指南收进右上角 `···` 偏好菜单。",
        },
        {
          title: "网站图标 4 级本地优先加载（兼容休眠与后台页）",
          detail:
            "接入 Chromium MV3 原生本地图标缓存（`/_favicon/`），结合同源存活标签共享、`no-referrer` 加载策略与站点根目录图标兜底，休眠标签与内网/鉴权页面也能稳定显示真实网站图标。",
        },
        {
          title: "智能分组匹配与可读命名增强",
          detail:
            "优化多标签共同站名提取、标题主题聚类与分组归队匹配逻辑，分组建议更精准克制。",
        },
      ],
    },
    {
      version: "v1.2.0",
      date: "2026-12-19",
      tag: "",
      items: [
        {
          title: "后台自动智能分组（Popup 与看板同步开关）",
          detail:
            "新增「自动智能分组」开关，打开新网页后自动归入现有原生分组或为同类标签创建分组；尊重手动移出操作，未切换站点前不会再次强行归队。",
        },
        {
          title: "看板拖拽分组、行内编辑与 ⌘Z 撤销",
          detail:
            "支持拖拽标签页跨分组移动、拖到底部落区「新建分组 / 移出分组」或拖拽到另一未分组标签上合并建组；支持直接点击分组标题行内修改原生分组名称与颜色，并支持底部轻提示与 `⌘Z` 快捷键一键撤销。",
        },
        {
          title: "僵尸页清理 60 秒反悔与原分组还原",
          detail:
            "清理僵尸页后保留 60 秒可恢复快照（含原窗口及原生分组名称与颜色），看板（含僵尸页空状态）与 Popup 均提供 1 分钟内一键「撤销恢复」，恢复时自动还原至原分组。",
        },
        {
          title: "多浏览器全端适配（Chrome / Edge / 夸克 PC / Firefox 140+）",
          detail:
            "新增跨浏览器环境识别与能力适配，兼容各浏览器新标签页地址、原生分组权限提示与扩展管理页入口，同步提供四端独立构建包与官方商店分发支持。",
        },
      ],
    },
    {
      version: "v1.1.0",
      date: "2026-12-16",
      tag: "",
      items: [
        {
          title: "标签页总览看板（快捷键 Alt+Shift+O）",
          detail:
            "提供独立标签页总览看板，不劫持 Chrome 新标签页；内置顶部「+ 新标签页」按钮（快捷键 `N`）与分组内快捷新建，支持按浏览器分组/域名/localhost 端口/常用主页自动分组、实时搜索（`/` 或 `Cmd/Ctrl+K`）与跨窗口一键跳转。",
        },
        {
          title: "Chrome 原生分组联动与纯本地智能分组建议",
          detail:
            "支持在「浏览器分组」与「按域名」视图间自由切换，展示左侧原生分组色标；纯本地分析现有分组特征与标题主题，为未分组标签推荐「归队」或「新建分组」并支持一键应用与撤销。",
        },
        {
          title: "访问时间、频次追踪与僵尸页智能提醒",
          detail:
            "记录每个标签页的上次访问时间与累计访问频次，结合可配置阈值识别长期未看的僵尸页（自动保护固定、播放音频与活跃标签），支持一键清理或转入带待读角标的「稍后阅读」清单。",
        },
        {
          title: "存量重复页智能合并与中英双语支持",
          detail:
            "复用 14 平台 URL 规则一键合并已打开的重复页（支持 6 秒撤销恢复），并内置 Chrome 原生 `_locales` 英文/简体中文双语适配。",
        },
        {
          title: "开源灵感致谢",
          detail:
            "标签页总览与「稍后阅读」交互灵感参考自 MIT 开源项目 `zarazhangrui/tab-out`（`https://github.com/zarazhangrui/tab-out`），并结合 TabOnce 原有防重复架构与 Liquid Glass 视觉体系独立重构实现。",
        },
      ],
    },
    {
      version: "v1.0.1",
      date: "2026-12-16",
      tag: "",
      items: [
        {
          title: "主动复制标签页不再误关",
          detail:
            "自动识别右键「复制标签页」（含后台、固定及多选复制）、菜单复制、中键点击刷新按钮，以及地址栏 `Cmd+L` + `Option+Enter` 等主动双开操作，默认保留不关闭。",
        },
        {
          title: "防误杀与并发时序更稳健",
          detail:
            "按标签页串行处理创建与导航事件，批量复制多个标签页时状态同步更稳定；同时仍精准拦截外部应用、书签与页面链接触发的意外重复打开。",
        },
      ],
    },
    {
      version: "v1.0.0",
      date: "初始版本",
      tag: "",
      items: [
        {
          title: "开箱即用的 13 平台文档规则",
          detail:
            "内置飞书/Lark、Notion、Google Docs、Figma、GitHub 等常见协作工具规则，自动清洗追踪参数与页内锚点。",
        },
        {
          title: "克制微交互与本地隐私",
          detail:
            "自动切回原标签页并展示 Liquid Glass 轻提示支持一键「仍要双开」，支持站点白名单与历史栈保护，纯本地运行零上传。",
        },
      ],
    },
  ],
  en: [
    {
      version: "v1.3.0",
      date: "2026-12-20",
      tag: "Latest",
      items: [
        {
          title: "New macOS 26 Stacked-to-One Icon & Single-Accent Liquid Glass UI",
          detail:
            "Redesigned the TabOnce app icon and refined the entire UI into a calm neutral Liquid Glass palette with a single sapphire-blue accent. Tightened the popup to a sleek 296px compact popover with on-demand status hints.",
        },
        {
          title: "Quieter Dashboard Layout & Unified Preferences Menu",
          detail:
            "Consolidated inactive, duplicate, and smart grouping alerts into a single clean Liquid Glass insights card (with expandable grouping details), reduced row badge clutter to a single status cue, and moved threshold, language, and guide into a clean `···` topbar menu.",
        },
        {
          title: "4-Tier Local-First Website Favicon Loading",
          detail:
            "Added Chromium MV3 native local favicon cache (`/_favicon/`), sibling same-origin icon sharing, `no-referrer` loading, and root `/favicon.ico` fallback so discarded, sleeping, and internal tabs reliably display real site icons.",
        },
        {
          title: "Smarter Tab Grouping & Readable Group Naming",
          detail:
            "Improved multi-tab site-name consensus extraction, topic clustering, and group matching accuracy across work platforms.",
        },
      ],
    },
    {
      version: "v1.2.0",
      date: "2026-12-19",
      tag: "",
      items: [
        {
          title: "Automatic Smart Tab Grouping (Synced Toggle)",
          detail:
            'Added an "Auto Smart Grouping" toggle in both the popup and dashboard to automatically file new tabs into existing native groups or create new ones, while respecting manual ungrouping until you navigate to a different site.',
        },
        {
          title: "Drag-and-Drop Grouping, Inline Group Editing & ⌘Z Undo",
          detail:
            "Drag tabs across groups, drop onto the bottom dock to create or ungroup, or merge two ungrouped tabs into a new group; click any group header to rename or recolor inline, with `⌘Z` undo support.",
        },
        {
          title: "60-Second Zombie Cleanup Undo & Original Group Restore",
          detail:
            "Keeps a 60-second recovery snapshot (preserving window and native group name/color) after cleaning zombie tabs, with one-click Undo available from both the dashboard and popup.",
        },
        {
          title: "Multi-Browser Support (Chrome / Edge / Quark PC / Firefox 140+)",
          detail:
            "Added cross-browser environment detection and capability adaptation covering browser-specific new-tab URLs, native Tab Group permission hints, extensions pages, and 4-target store builds.",
        },
      ],
    },
    {
      version: "v1.1.0",
      date: "2026-12-16",
      tag: "",
      items: [
        {
          title: "On-Demand Tab Dashboard (Alt+Shift+O / ⌥⇧O)",
          detail:
            'Keeps your New Tab page untouched. Includes a topbar "+ New Tab" button (shortcut `N`) and per-group quick add, plus Chrome Tab Group/domain/localhost views, instant search (`/` or `Cmd/Ctrl+K`), and cross-window jumping.',
        },
        {
          title: "Native Chrome Tab Groups & Local Grouping Suggestions",
          detail:
            "Collapse, ungroup, or close Chrome tab groups directly, and get 100% local suggestions to file ungrouped tabs into existing groups or create new ones with 6s undo.",
        },
        {
          title: "Inactive Tab Insights & Save for Later",
          detail:
            "Tracks last-accessed time and visit frequency locally (`12h` / `24h` / `3d` / `7d` threshold), protects active/pinned/audible tabs, and includes a reading list with unread count & Read archive.",
        },
        {
          title: "Bulk Duplicate Cleanup & Bilingual Support",
          detail:
            "Merge already-open duplicates across 14+ collaborative platforms in one click, with native English & Simplified Chinese `_locales` support.",
        },
        {
          title: "Open-Source Acknowledgments",
          detail:
            "Dashboard and Save for Later interactions were inspired by the MIT-licensed project `zarazhangrui/tab-out` (`https://github.com/zarazhangrui/tab-out`) and independently implemented for TabOnce.",
        },
      ],
    },
    {
      version: "v1.0.1",
      date: "2026-12-16",
      tag: "",
      items: [
        {
          title: "Intentional Tab Duplication Protection",
          detail:
            "Detects Chrome's Duplicate Tab action, middle-click refresh, and `Cmd+L` + `Option+Enter` splits so intentional copies are never closed.",
        },
        {
          title: "Serialized Per-Tab Navigation Handling",
          detail:
            "Processes per-tab creation and navigation events sequentially for reliable handling when duplicating multiple tabs at once.",
        },
      ],
    },
    {
      version: "v1.0.0",
      date: "Initial Release",
      tag: "",
      items: [
        {
          title: "Built-in Collaborative Platform Rules",
          detail:
            "Out-of-the-box support for Feishu/Lark, Notion, Google Docs/Drive, Figma, GitHub, Jira, Linear, Miro, and more.",
        },
        {
          title: "Forgiving Liquid Glass UX & Local Privacy",
          detail:
            "Switches back automatically with a 3s \"Open Anyway\" toast, site whitelisting, and zero external requests.",
        },
      ],
    },
  ],
};

let currentLocale = resolveLocale("auto");

function appendFormattedText(parent, text) {
  const parts = text.split(/(`[^`]+`)/g);
  for (const part of parts) {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      const code = document.createElement("code");
      code.textContent = part.slice(1, -1);
      parent.appendChild(code);
    } else if (part) {
      parent.appendChild(document.createTextNode(part));
    }
  }
}

function renderChangelog() {
  if (!changelogList) return;
  changelogList.innerHTML = "";
  const entries = CHANGELOG_BY_LOCALE[currentLocale] || CHANGELOG_BY_LOCALE.en;
  const separator = currentLocale === "en" ? ": " : "：";

  for (const entry of entries) {
    const card = document.createElement("article");
    card.className = "changelog-card";

    const meta = document.createElement("div");
    meta.className = "changelog-meta";

    const versionGroup = document.createElement("div");
    versionGroup.className = "changelog-version-group";

    const versionEl = document.createElement("span");
    versionEl.className = "changelog-version";
    versionEl.textContent = entry.version;
    versionGroup.appendChild(versionEl);

    if (entry.tag) {
      const tagEl = document.createElement("span");
      tagEl.className = "changelog-tag";
      tagEl.textContent = entry.tag;
      versionGroup.appendChild(tagEl);
    }

    const dateEl = document.createElement("span");
    dateEl.className = "changelog-date";
    dateEl.textContent = entry.date;

    meta.append(versionGroup, dateEl);

    const list = document.createElement("ul");
    list.className = "changelog-items";

    for (const item of entry.items) {
      const li = document.createElement("li");

      const dot = document.createElement("span");
      dot.className = "changelog-dot";
      dot.setAttribute("aria-hidden", "true");

      const textWrap = document.createElement("span");
      textWrap.className = "changelog-text";

      const strong = document.createElement("strong");
      strong.textContent = item.title;
      textWrap.appendChild(strong);
      textWrap.appendChild(document.createTextNode(separator));
      appendFormattedText(textWrap, item.detail);

      li.append(dot, textWrap);
      list.appendChild(li);
    }

    card.append(meta, list);
    changelogList.appendChild(card);
  }
}

function renderPlatforms() {
  platformGrid.innerHTML = "";
  for (const item of SUPPORTED_PLATFORMS) {
    const enMeta = PLATFORM_EN_META[item.id];
    const displayName =
      currentLocale === "en" && enMeta ? enMeta.name : item.name;
    const displayExample =
      currentLocale === "en" && enMeta ? enMeta.example : item.example;

    const card = document.createElement("article");
    card.className = "platform-card";

    const titleEl = document.createElement("div");
    titleEl.className = "platform-card-title";
    titleEl.textContent = displayName;

    const domEl = document.createElement("div");
    domEl.className = "platform-card-domains";
    domEl.textContent = item.domains;

    const descEl = document.createElement("div");
    descEl.className = "platform-card-desc";
    descEl.textContent = displayExample;

    card.append(titleEl, domEl, descEl);
    platformGrid.appendChild(card);
  }
}

function renderBrand() {
  heroTitle.textContent =
    currentLocale === "en" ? t("welcomeHeroTitle", {}, "en") : BRAND.tagline;
  makerName.textContent = BRAND.author.name;
  makerBio.textContent = BRAND.author.bio;
  minimalAuthor.textContent = BRAND.author.name;

  if (!BRAND.showOtherWorks) {
    makerSection.hidden = true;
    minimalFooter.hidden = false;
    return;
  }

  makerSection.hidden = false;
  minimalFooter.hidden = true;
  if (BRAND.author.homepageUrl) {
    makerHomeLink.href = BRAND.author.homepageUrl;
  } else {
    makerHomeLink.hidden = true;
  }

  worksGrid.innerHTML = "";
  for (const work of BRAND.otherWorks) {
    const link = document.createElement("a");
    link.className = "work-card";
    link.href = work.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.innerHTML = `
      <div class="work-top">
        <span class="work-name">${work.name}</span>
        <span class="work-badge">${work.badge}</span>
      </div>
      <div class="work-tagline">${work.tagline}</div>
    `;
    worksGrid.appendChild(link);
  }
}

let demoRunning = false;

function runDuplicateDemo() {
  if (demoRunning) return;
  demoRunning = true;

  tabDuplicate.hidden = false;
  tabDuplicate.classList.remove("is-closing");
  tabDuplicate.classList.add("is-active", "is-entering");
  tabDuplicateTitle.textContent = t(
    "welcomeDemoTabDupeTitle",
    {},
    currentLocale
  );
  tabPrimary.classList.remove("is-active");
  demoStatusChip.textContent = t(
    "welcomeDemoChipDetecting",
    {},
    currentLocale
  );

  setTimeout(() => {
    tabDuplicate.classList.remove("is-entering");
    tabDuplicate.classList.add("is-closing");
    tabPrimary.classList.add("is-active");
    demoStatusChip.textContent = t(
      "welcomeDemoChipSwitched",
      {},
      currentLocale
    );

    setTimeout(() => {
      tabDuplicate.hidden = true;
      tabDuplicate.classList.remove("is-closing", "is-active");
      demoRunning = false;

      if (typeof globalThis.__TABONCE_SHOW_TOAST__ === "function") {
        globalThis.__TABONCE_SHOW_TOAST__({
          token: "welcome_demo",
          locale: currentLocale,
          durationMs: 4200,
          mountTarget: demoViewport,
          onReopen: () => {
            tabDuplicate.hidden = false;
            tabDuplicate.classList.add("is-active", "is-entering");
            tabDuplicateTitle.textContent = t(
              "welcomeDemoTabSplitTitle",
              {},
              currentLocale
            );
            tabPrimary.classList.remove("is-active");
            demoStatusChip.textContent = t(
              "welcomeDemoChipSplit",
              {},
              currentLocale
            );
          },
        });
      }
    }, 240);
  }, 650);
}

(async function init() {
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      const settings = await getSettings();
      currentLocale = resolveLocale(settings.language || "auto");
    } else {
      currentLocale = resolveLocale("auto");
    }
  } catch {
    currentLocale = resolveLocale("auto");
  }

  applyDocumentI18n(currentLocale);
  if (welcomeBadge) {
    const browserInfo = getBrowserInfo();
    welcomeBadge.textContent =
      currentLocale === "zh"
        ? browserInfo.manifestBadgeZh
        : browserInfo.manifestBadgeEn;
  }
  renderPlatforms();
  renderChangelog();
  renderBrand();

  replayDemoBtn.addEventListener("click", runDuplicateDemo);
  setTimeout(runDuplicateDemo, 700);
})();
