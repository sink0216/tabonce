/**
 * TabOnce Landing Page — Bilingual Runtime, Apple Liquid Glass Nav,
 * Calm Hero Auto-Loop, Scroll Reveals & 3 Live Interactive Product Demos.
 * Flip chromeStatus / edgeStatus to "live" once official store reviews pass.
 */

export const SITE_CONFIG = {
  version: "1.3.0",
  chromeStatus: "live", // "review" | "live"
  chromeStoreUrl:
    "https://chromewebstore.google.com/detail/ccoicbklcblhpfihmaejbgjbddkacehh",
  edgeStatus: "review", // "review" | "live"
  edgeStoreUrl: "https://microsoftedge.microsoft.com/addons/",
  quarkReleaseUrl: "https://github.com/sink0216/tabonce/releases",
  privacyPolicyUrl:
    "https://gist.github.com/sink0216/7f405aae19585eecf9df2614abfb5c1a",
};

const COPY = {
  en: {
    htmlLang: "en",
    pageTitle: "TabOnce · Less clutter, more focus",
    skip: "Skip to content",
    navHow: "How it works",
    navDashboard: "Dashboard",
    navRules: "URL Rules",
    navPrivacy: "Privacy",
    navInstall: "Install",

    heroLine1: "Less clutter",
    heroLine2: "More focus",
    heroLead:
      "Stop opening the same document five times. TabOnce closes duplicate tabs on arrival, jumps back to the original, and sorts the rest into native browser groups.",
    heroCta: "Install Free",
    heroReplayAria: "Replay duplicate switch animation",
    heroMeta: "Chrome, Edge & Quark PC · 100% local · Keeps your New Tab",

    stageTab1: "Q4 Roadmap",
    stageTab2: "Team Wiki",
    stageTab3: "Design Kit",
    stageDupe: "Q4 Roadmap?from=chat",
    stageSplit: "Q4 Roadmap (Split)",
    stageUrlClean: "docs.google.com / document / Q4-Roadmap",
    stageUrlDupe: "docs.google.com / document / Q4-Roadmap?from=chat&usp=sharing",
    docTitle: "Q4 Roadmap",
    docSub: "Product launch / October – December",
    ganttM1: "October",
    ganttM2: "November",
    ganttM3: "December",
    ganttR1: "Research",
    ganttR2: "Design",
    ganttR3: "Build",
    ganttR4: "Launch",
    toastSwitched: "Switched to existing tab",
    toastOpenAnyway: "Open Anyway",
    toastOpened: "Opened",

    m1Title: "Thirty open tabs. Half are duplicates.",
    m1Sub:
      "Links shared in chat carry tracking parameters and anchors. Browsers treat every click as a brand new tab. TabOnce recognizes the underlying document and collapses clutter automatically.",
    m1CountBefore: "tabs open · 5 redundant copies crowding your strip",
    m1CountAfter: "clean tabs left · 5 duplicates prevented",
    m1Before: "Without TabOnce",
    m1After: "With TabOnce",
    m1BadgeBefore: "5 duplicates open",
    m1BadgeAfter: "5 duplicates closed",
    ktab1: "Q4 Roadmap",
    ktab2: "Q4 Roadmap?from=chat",
    ktab3: "Q4 Roadmap#timeline",
    ktab4: "Design Spec · Figma",
    ktab5: "Design Spec (2)",
    ktab6: "PR #284 · GitHub",
    ktab7: "PR #284#discussion",
    ktab8: "Q4 Roadmap?usp=share",
    m1Rule1T: "Never closes intentional copies",
    m1Rule1D:
      "Right-click Duplicate Tab, reloads, and address-bar clones pass straight through.",
    m1Rule2T: "Always one click away from side-by-side",
    m1Rule2D:
      "Hover the 3-second toast to pause, or click Open Anyway to keep both open.",
    m1Rule3T: "Preserves distinct document actions",
    m1Rule3D:
      "Google Docs /copy, Figma /proto, and GitHub PR /files stay independent.",

    // Demo A: Live Dashboard
    dChrome: "TabOnce · Dashboard",
    dStat: (tabs, groups) => `${tabs} tabs · ${groups} groups`,
    dSuggestTitle: (n) => `Smart Grouping · ${n} ungrouped tabs`,
    dSuggestSub: "Match domains and native group names locally",
    dDoneTitle: "All tabs organized into native groups",
    dDoneSub: "Press ⌘Z or click Undo anytime to restore",
    dApplyAll: "Apply All",
    dUndo: "Undo (⌘Z)",
    dSearchPlaceholder: "Filter tabs by title or domain...",
    dGroupBtn: "Group",
    dUngrouped: "Ungrouped",
    dNoMatch: "No matching open tabs.",
    dColorTip: "Click dot to cycle native group color",
    dCollapseAria: "Toggle group",

    s1Title: "Organize open tabs into native browser groups",
    s1Desc:
      "Try clicking Apply All, typing in search, or clicking any colored dot on the left. TabOnce opens on demand via ⌥⇧O and stays synced with native Chrome and Edge tab groups.",
    s1Li1:
      "Optional background Auto Smart Grouping that respects manual ungrouping",
    s1Li2:
      "Click any group color dot to recolor, collapse inline, or apply suggestions in one click",
    s1Li3: "Instant cross-window search and one-key ⌘Z undo",

    // Demo B: Live Inactive Insights
    inChrome: "TabOnce · Smart Insights",
    inThr3d: "3d",
    inThr7d: "7d",
    inHeading: "Inactive Tabs",
    inCloseBtn: "Close Tab",
    inSaveBtn: "Save for Later",
    inProtected: "Protected",
    inActiveNow: "Active",
    inSavedPill: (n) => `Saved for Later (${n})`,
    inUndoMsg: (n) =>
      `Closed ${n} inactive tab${n > 1 ? "s" : ""} · Original groups kept`,
    inUndoBtn: (sec) => `Undo (${sec}s)`,
    inProtectedNote:
      "Visited 18 times this week. Frequently used and pinned tabs are automatically protected.",
    inAllClear: "Workspace clean. Click Reset anytime to replay.",
    inThresholdNote: (thr) =>
      `Showing tabs idle over ${thr}. Try closing a stale tab to test 60s Undo.`,
    demoReset: "Reset",

    s2Title: "Spot forgotten tabs without losing essentials",
    s2Desc:
      "Switch the 24h / 3d / 7d threshold or close a tab on the right to try the 60-second undo. TabOnce combines idle time with visit frequency so daily staples stay safe.",
    s2Li1: "Switch 24h, 3-day, or 7-day thresholds above to preview real-time triage",
    s2Li2: "Active, pinned, and audio-playing tabs stay protected automatically",
    s2Li3:
      "60-second undo restores closed tabs back to their original window and group",

    // Demo C: Live Anchored Popup
    popMiniUrl: "docs.google.com/document/Q4-Roadmap",
    popSiteHost: "docs.google.com",
    popBgTitle: "Q4 Launch Schedule",
    popBg1: "Native Tab Groups Sync",
    popBg2: "17 Platform Normalizers",
    popBg3: "Inactive Cleanup & 60s Undo",
    popBgDone: "Shipped",
    popSubOn: "Auto-switches back to open tabs",
    popSubOff: "Duplicate guard paused",
    popDashTitle: "Tab Dashboard",
    popSavedCount: "Saved 3",
    popOvSub: "14 tabs · 3 inactive to review",
    popOpenDash: "Clean up",
    popSiteActive: "Duplicate guard active",
    popSitePaused: "Whitelisted · Paused on this site",
    popPauseHere: "Pause here",
    popResumeHere: "Resume",
    popAutoTitle: "Auto Smart Grouping",
    popAutoOn: "Organizes new tabs automatically",
    popAutoOff: "Manual grouping only",
    popWlLabel: "Whitelist",
    popWlEmpty: "No paused sites yet. Click Pause here above to add one.",
    popWlRemove: "Remove",
    popFootStat: "Blocked 2 duplicates today",
    popFootGuide: "Guide",

    s3Title: "Quiet when working. Ready in one click.",
    s3Desc:
      "Click the switches, Pause here, or the toolbar icon on the left to try the real popup flow. Zero clutter when you work, full control in one click.",
    s3Li1: "Zero accounts, zero telemetry, zero remote servers",
    s3Li2: "One-click site whitelist for workflows that need side-by-side copies",
    s3Li3: "Built-in Save for Later sidebar with unread counter and archive",

    rTitle: "Built-in intelligence for 14+ work platforms",
    rSub:
      "No regex to write. Select any platform to inspect how TabOnce strips tracking noise while preserving real document identity.",
    rIncoming: "INCOMING DUPLICATE URL",
    rCanonical: "NORMALIZED CANONICAL KEY",

    pTitle: "Your tabs never leave your browser",
    pSub:
      "TabOnce is built in plain, unminified JavaScript under Manifest V3. Every permission is minimal and verifiable.",
    pPolicy: "Read full privacy policy",
    pTabs:
      "Compare open tab URLs locally, respect intentional duplicates, and switch back to the original tab.",
    pGroups:
      "Read and update native Chrome and Edge tab group names, colors, and collapsed states locally.",
    pStorage:
      "Persist preferences, whitelist domains, visit counts, 60-second undo snapshots, and Save for Later on device.",
    pScripting:
      "Scoped strictly to 17 work platforms to display the 3-second Open Anyway toast. Never reads webpage text.",

    iTitle: "Install TabOnce for free",
    iSubReview:
      "Chrome Web Store and Edge Add-ons v1.2.0 are currently under official review. Links go live automatically once approved.",
    iSubChromeLive:
      "Now live on the Chrome Web Store for Chrome, Arc, Brave, and Chromium. Edge Add-ons v1.2.0 is currently under review.",
    iSubEdgeLive:
      "Now live on Microsoft Edge Add-ons. Chrome Web Store is currently under review.",
    iSubLive:
      "Available free on official browser stores, plus verified offline ZIP builds on GitHub Releases.",
    iChromeT: "Chrome Web Store",
    iChromeD:
      "Google Chrome, Arc, Brave, Vivaldi, and Chromium browsers with automatic updates.",
    iChromeBtnLive: "Add to Chrome",
    iChromeBtnReview: "Chrome Store",
    iEdgeT: "Microsoft Edge Add-ons",
    iEdgeD:
      "Official Edge store with direct one-click installation worldwide and automatic updates.",
    iEdgeBtnLive: "Get for Edge",
    iEdgeBtnReview: "Edge Store",
    iQuarkT: "Quark PC & Offline ZIP",
    iQuarkD:
      "Download the verified ZIP from GitHub Releases and load in Developer Mode on quark://extensions/.",
    iQuarkBtn: "GitHub Releases",
    iStatusLive: "Available",
    iStatusReview: "In Review",
    iQuarkStatus: "Available",

    fTitle: "Questions",
    f1Q: "What if I intentionally want two copies of the same document open?",
    f1A:
      "Click Open Anyway in the 3-second toast, use your browser's Duplicate Tab or reload shortcut (always respected), or pause the site in one click from the popup whitelist.",
    f2Q: "Does TabOnce replace my New Tab page?",
    f2A:
      "No. Your default New Tab stays untouched. The TabOnce dashboard opens on demand when you click the icon or press Alt+Shift+O (⌥⇧O on Mac).",
    f3Q: "Does duplicate protection work on regular websites too?",
    f3A:
      "Yes. Duplicate switching works on all normal websites. To keep permissions minimal, the in-page toast injects only on the 17 supported work platforms; on regular sites, the toolbar badge flashes and the popup shows Open Anyway.",
    f4Q: "Is TabOnce free, and does it send data anywhere?",
    f4A:
      "Completely free and 100% local. There are no servers, no accounts, and no analytics.",

    footCredit: "Built by Ashwaka",
    footPrivacy: "Privacy",
    footThanks: "Dashboard inspired by tab-out (MIT)",
  },

  zh: {
    htmlLang: "zh-CN",
    pageTitle: "TabOnce · 少些杂乱，多些专注",
    skip: "跳至正文",
    navHow: "工作原理",
    navDashboard: "总览看板",
    navRules: "平台规则",
    navPrivacy: "隐私说明",
    navInstall: "下载安装",

    heroLine1: "少些杂乱",
    heroLine2: "多些专注",
    heroLead:
      "同一篇文档别再重复开五遍。TabOnce 自动拦截重复标签并丝滑切回原处，再帮你把剩余页面一键归入浏览器原生分组。",
    heroCta: "免费安装",
    heroReplayAria: "重播防重开切回演示",
    heroMeta: "Chrome、Edge、夸克 PC · 100% 纯本地 · 不抢新标签页",

    stageTab1: "Q4 产品规划",
    stageTab2: "团队知识库",
    stageTab3: "设计规范",
    stageDupe: "Q4 产品规划?from=chat",
    stageSplit: "Q4 产品规划（双开）",
    stageUrlClean: "team.feishu.cn / docx / Q4-Roadmap",
    stageUrlDupe: "team.feishu.cn / docx / Q4-Roadmap?from=chat&ccm_open_type=im",
    docTitle: "Q4 产品规划",
    docSub: "产品发布计划 / 10 月至 12 月",
    ganttM1: "10 月",
    ganttM2: "11 月",
    ganttM3: "12 月",
    ganttR1: "调研",
    ganttR2: "设计",
    ganttR3: "研发",
    ganttR4: "上线",
    toastSwitched: "已为你切回已打开的文档",
    toastOpenAnyway: "仍要双开",
    toastOpened: "已打开",

    m1Title: "开了 30 多个标签页，一半都是重复的。",
    m1Sub:
      "聊天窗口点开的链接总带着分享参数和锚点，浏览器每次都会新开一页。TabOnce 识别文档本身，自动把冗余页收合到原标签。",
    m1CountBefore: "个标签页 · 其中 5 个是完全相同的重复页面",
    m1CountAfter: "个清爽标签 · 已自动拦截 5 个重复页面",
    m1Before: "开启前",
    m1After: "开启 TabOnce 后",
    m1BadgeBefore: "5 个重复标签",
    m1BadgeAfter: "已拦截 5 个重复",
    ktab1: "Q4 产品规划",
    ktab2: "Q4 产品规划?from=chat",
    ktab3: "Q4 产品规划#timeline",
    ktab4: "设计规范 · Figma",
    ktab5: "设计规范 (2)",
    ktab6: "PR #284 · GitHub",
    ktab7: "PR #284#discussion",
    ktab8: "Q4 产品规划?usp=share",
    m1Rule1T: "绝不误杀主动双开",
    m1Rule1D: "右键「复制标签页」、刷新克隆与地址栏主动双开全部自动放行。",
    m1Rule2T: "随时一键「仍要双开」",
    m1Rule2D: "悬停 3 秒轻提示可暂停倒计时，点一下立刻保留两份左右对照。",
    m1Rule3T: "保留独立文档操作",
    m1Rule3D: "Google 文档 /copy、Figma /proto 与 GitHub PR /files 绝不误合。",

    // Demo A: Live Dashboard
    dChrome: "TabOnce · 总览看板",
    dStat: (tabs, groups) => `${tabs} 个标签 · ${groups} 个分组`,
    dSuggestTitle: (n) => `智能分组建议 · 可整理 ${n} 个未分组标签`,
    dSuggestSub: "纯本地匹配域名与已有原生分组名称",
    dDoneTitle: "全部标签已归入原生分组",
    dDoneSub: "随时按 ⌘Z 或点击撤销恢复整理前状态",
    dApplyAll: "一键全部应用",
    dUndo: "撤销 (⌘Z)",
    dSearchPlaceholder: "实时搜索标题、域名或分组...",
    dGroupBtn: "归入",
    dUngrouped: "未分组",
    dNoMatch: "没有匹配的标签页。",
    dColorTip: "点击色点切换浏览器原生分组颜色",
    dCollapseAria: "展开或收起分组",

    s1Title: "按需唤出总览看板，一键归入原生分组",
    s1Desc:
      "直接在左侧试着点「一键全部应用」、输入关键词过滤或点击分组圆点换色。按 ⌥⇧O 随时唤出，不抢新标签页，与 Chrome、Edge 原生分组实时同步。",
    s1Li1: "可选开启后台自动智能分组，同时尊重你手动移出分组的选择",
    s1Li2: "点击色点行内换色、折叠分组，或一键应用智能整理建议",
    s1Li3: "跨窗口秒搜标题、域名与端口，支持 ⌘Z 一键撤销分组操作",

    // Demo B: Live Inactive Insights
    inChrome: "TabOnce · 智能洞察",
    inThr3d: "3 天",
    inThr7d: "7 天",
    inHeading: "闲置标签识别",
    inCloseBtn: "关闭标签",
    inSaveBtn: "稍后阅读",
    inProtected: "已保护",
    inActiveNow: "活跃",
    inSavedPill: (n) => `稍后阅读 (${n})`,
    inUndoMsg: (n) => `已清理 ${n} 个闲置标签 · 原分组已保留`,
    inUndoBtn: (sec) => `撤销 (${sec}s)`,
    inProtectedNote:
      "本周访问 18 次。高频常用页、已固定与播放音频的标签会自动受保护。",
    inAllClear: "闲置页已整理完毕，点右上角「重置」可随时重新体验。",
    inThresholdNote: (thr) =>
      `当前筛选闲置超过 ${thr} 的页面，点「关闭标签」可体验 60 秒撤销。`,
    demoReset: "重置",

    s2Title: "清理真正遗忘的闲置页，保护常用文档",
    s2Desc:
      "在右侧切换 24h / 3天 / 7天 阈值，或点一下「关闭标签」实测 60 秒撤销。综合闲置时长与访问频次，日常高频文档绝不误删。",
    s2Li1: "自由配置 24 小时、3 天或 7 天闲置阈值，实时预览待清理列表",
    s2Li2: "当前活跃、已固定和正在播放音频的标签页自动受保护",
    s2Li3: "清理后 60 秒内支持一键撤销，自动还原至原窗口与原分组",

    // Demo C: Live Anchored Popup
    popMiniUrl: "team.feishu.cn/docx/Q4-Roadmap",
    popSiteHost: "team.feishu.cn",
    popBgTitle: "Q4 产品发布节奏",
    popBg1: "浏览器原生分组同步",
    popBg2: "17 个主流文档平台智能识别",
    popBg3: "闲置标签识别与 60 秒撤销",
    popBgDone: "已完成",
    popSubOn: "自动切回已打开的标签页",
    popSubOff: "已暂停防重复拦截",
    popDashTitle: "标签页总览",
    popSavedCount: "待读 3",
    popOvSub: "共 14 个标签 · 3 个闲置页待看",
    popOpenDash: "去清理",
    popSiteActive: "已启用防重复",
    popSitePaused: "已加入白名单 · 本站暂停",
    popPauseHere: "对此网站停用",
    popResumeHere: "恢复启用",
    popAutoTitle: "自动智能分组",
    popAutoOn: "新标签自动归入对应分组",
    popAutoOff: "仅在总览看板手动整理",
    popWlLabel: "白名单",
    popWlEmpty: "暂无停用网站，点上方「对此网站停用」即可加入。",
    popWlRemove: "移除",
    popFootStat: "今日避免了 2 次重复打开",
    popFootGuide: "使用指南",

    s3Title: "平时安静无打扰，需要时一点即用",
    s3Desc:
      "直接点击左侧弹窗开关、「对此网站停用」或浏览器右上角扩展图标，体验真实的弹窗交互。零登录零打扰，控制权完全在你手里。",
    s3Li1: "无需登录、无埋点统计、不连接任何外部服务器",
    s3Li2: "支持单站点白名单，按需保留习惯双开的工作台",
    s3Li3: "内置稍后阅读侧边栏，支持未读角标与已读归档",

    rTitle: "内置 14+ 款主流办公平台规则，免写正则",
    rSub:
      "点选下方任意平台，直接查看 TabOnce 如何去除分享追踪噪音、提取文档唯一标识。",
    rIncoming: "重复点开的原始链接",
    rCanonical: "清洗后的标准去重键",

    pTitle: "你的标签页数据，永远不出浏览器",
    pSub:
      "TabOnce 使用纯原生未混淆的 Manifest V3 JavaScript 编写，每一项权限都克制透明、有据可查。",
    pPolicy: "阅读完整隐私政策",
    pTabs:
      "仅在本地比对已打开标签 URL，区分主动复制与误点重复，并在命中时切回原标签。",
    pGroups:
      "纯本地读写 Chrome 与 Edge 原生标签分组的名称、颜色与折叠状态。",
    pStorage:
      "仅在本地保存偏好设置、白名单、访问频次、60 秒撤销快照与稍后阅读清单。",
    pScripting:
      "严格限定在 17 个办公文档域名，仅用于展示 3 秒「仍要双开」轻提示，绝不读取网页正文。",

    iTitle: "免费安装 TabOnce",
    iSubReview:
      "Chrome 应用商店与 Edge 扩展商店 v1.2.0 正在官方审核中，过审后链接将自动生效。",
    iSubChromeLive:
      "已正式上线 Chrome 应用商店，支持 Chrome、Arc、Brave 等浏览器一键安装；Edge 扩展商店正在审核中。",
    iSubEdgeLive:
      "已正式上线 Microsoft Edge 扩展商店；Chrome 应用商店正在审核中。",
    iSubLive:
      "Chrome 与 Edge 官方商店免费一键安装，夸克 PC 可在 GitHub Releases 获取已校验离线包。",
    iChromeT: "Chrome 应用商店",
    iChromeD: "支持 Chrome、Arc、Brave、Vivaldi 等桌面浏览器，自动更新。",
    iChromeBtnLive: "前往 Chrome 商店",
    iChromeBtnReview: "Chrome 商店",
    iEdgeT: "Microsoft Edge 扩展商店",
    iEdgeD: "微软官方商店，国内免代理直连一键安装，支持自动更新。",
    iEdgeBtnLive: "前往 Edge 商店",
    iEdgeBtnReview: "Edge 商店",
    iQuarkT: "夸克 PC 与通用离线包",
    iQuarkD:
      "前往 GitHub Releases 下载离线 ZIP，在夸克电脑版 quark://extensions/ 开启开发者模式加载。",
    iQuarkBtn: "GitHub Releases",
    iStatusLive: "已上线",
    iStatusReview: "审核中",
    iQuarkStatus: "可下载",

    fTitle: "常见问题",
    f1Q: "我确实想把同一篇文档开两份左右对照怎么办？",
    f1A: "切回后直接点 3 秒轻提示里的「仍要双开」，或使用浏览器右键「复制标签页」/ 刷新克隆（自动放行），也可以在弹窗里一键把该站点加入白名单。",
    f2Q: "安装后会替换掉我原本的新标签页吗？",
    f2A: "不会。你的默认新标签页保持原样，总览看板只在点击图标或按 Alt+Shift+O（Mac 为 ⌥⇧O）时按需打开。",
    f3Q: "普通网站也能防重开吗？为什么普通网站不弹页内小卡片？",
    f3A: "可以，普通网站默认同样会自动防重开切回。为了保持最小权限、不申请全站注入权限，页内「仍要双开」卡片只在 17 个主流文档站弹出；普通网站切回时扩展图标会闪一下蓝色角标，点开弹窗同样可以「仍要双开」。",
    f4Q: "TabOnce 免费吗？会上传我的浏览记录吗？",
    f4A: "完全免费且 100% 纯本地运行，没有任何后端服务器、不需登录、零数据上传。",

    footCredit: "由 Ashwaka 独立打造",
    footPrivacy: "隐私政策",
    footThanks: "看板交互灵感致谢 tab-out (MIT)",
  },
};

const NORMALIZER_SAMPLES = [
  {
    id: "feishu",
    label: { en: "Feishu / Lark", zh: "飞书 / Lark" },
    base: "https://team.feishu.cn/docx/DocQ4Plan",
    noise: "?from=chat&ccm_open_type=im#block-14",
    canonical: "feishu:feishu.cn:docx:DocQ4Plan",
    explain: {
      en: "Strips chat referral params and block anchors across feishu.cn, larkoffice.com & larksuite.com while leaving drive folders untouched.",
      zh: "自动清洗群聊来源参数与段落锚点，覆盖 feishu.cn / larkoffice.com / larksuite.com，同时排除云盘目录页。",
    },
  },
  {
    id: "notion",
    label: { en: "Notion", zh: "Notion" },
    base: "https://notion.so/team/Workspace?p=0123456789abcdef0123456789abcdef",
    noise: "&pm=s&v=42#heading",
    canonical: "notion:page:0123456789abcdef0123456789abcdef",
    explain: {
      en: "Extracts the canonical 32-hex page ID from both full slugs and ?p= side-peek links.",
      zh: "精准提取 32 位页面 ID，即使从数据库侧栏预览（?p=）和完整路径分别打开也能准确合并。",
    },
  },
  {
    id: "gdocs",
    label: { en: "Google Docs", zh: "Google Docs" },
    base: "https://docs.google.com/document/d/1UtvywExgBme4TzYpZ1/edit",
    noise: "?usp=sharing&ouid=10293#heading=h.2",
    canonical: "gdocs:document:1UtvywExgBme4TzYpZ1",
    explain: {
      en: "Unifies /edit and /view links for Docs, Sheets, Slides & Drive files while preserving /copy links.",
      zh: "自动合并 Docs / Sheets / Slides 的 /edit 与 /view 链接，同时保留 /copy 副本创建操作。",
    },
  },
  {
    id: "figma",
    label: { en: "Figma", zh: "Figma" },
    base: "https://figma.com/design/Fig8829aK/Liquid-UI",
    noise: "?t=abc123&node-id=12-34",
    canonical: "figma:design:Fig8829aK",
    explain: {
      en: "Unifies legacy /file and /design links for the same canvas while keeping /proto prototypes separate.",
      zh: "统一旧版 /file 与新版 /design 链接，同时独立保留 /proto 交互原型演示页。",
    },
  },
  {
    id: "github",
    label: { en: "GitHub", zh: "GitHub" },
    base: "https://github.com/sink0216/tabonce/pull/284",
    noise: "#discussion_r192837",
    canonical: "github:sink0216/tabonce/pull/284",
    explain: {
      en: "Matches repositories, issues, PRs, and code files while keeping PR /files diff tabs distinct.",
      zh: "覆盖仓库、Issue、PR 与源码文件（忽略行号锚点），同时保留 PR /files 代码对比视角。",
    },
  },
  {
    id: "yuque",
    label: { en: "Yuque", zh: "语雀" },
    base: "https://www.yuque.com/team/handbook/onboarding",
    noise: "?singleDoc=#section-3",
    canonical: "yuque:team/handbook/onboarding",
    explain: {
      en: "Normalizes workspace/book/doc paths and strips share query noise and heading anchors.",
      zh: "按空间 / 知识库 / 文档路径精准匹配，自动忽略分享参数与标题锚点。",
    },
  },
  {
    id: "qqdocs",
    label: { en: "Tencent / KDocs / Shimo", zh: "腾讯 / 金山 / 石墨" },
    base: "https://docs.qq.com/doc/DQX9kLmP2n",
    noise: "?pub=1&dver=2.1.0",
    canonical: "qqdocs:doc:DQX9kLmP2n",
    explain: {
      en: "Covers Tencent Docs, WPS KDocs (/l/ short links), and Shimo docs, sheets, slides, and mindmaps.",
      zh: "完整覆盖腾讯文档、金山文档（/l/ 分享短链）与石墨文档的文档、表格、幻灯片与脑图。",
    },
  },
  {
    id: "jira",
    label: { en: "Jira / Linear / Miro", zh: "Jira / Linear / Miro" },
    base: "https://acme.atlassian.net/browse/ENG-412",
    noise: "?atlOrigin=eyJpIjoiMTIzIn0",
    canonical: "jira:acme.atlassian.net:ENG-412",
    explain: {
      en: "Matches Jira Issue Keys, Confluence Page IDs, Linear issues/docs, Miro boards, and Coda _dID docs.",
      zh: "精准识别 Jira Issue、Confluence Page ID、Linear、Miro 白板与 Coda 文档唯一标识。",
    },
  },
  {
    id: "web",
    label: { en: "Regular Web", zh: "普通网页" },
    base: "https://developer.mozilla.org/en-US/docs/Web/API",
    noise: "?utm_source=newsletter&ref=hn#top",
    canonical: "web:https://developer.mozilla.org/en-US/docs/Web/API",
    explain: {
      en: "Works on any website: removes utm_* and 25+ tracking parameters, sorts query params, and keeps #/ SPA routes.",
      zh: "任何网页均适用：自动清理 utm_* 等 25+ 种追踪参数、排序查询参数，完整保留 #/ 单页路由。",
    },
  },
];

/* --- Interactive Demo Datasets --- */

const GROUP_COLORS = ["blue", "amber", "green", "red"];

function createInitialDashState() {
  return {
    query: "",
    groups: [
      { id: "docs", color: "blue", collapsed: false, title: { en: "Docs", zh: "文档" } },
      { id: "design", color: "amber", collapsed: false, title: { en: "Design", zh: "设计" } },
      { id: "dev", color: "green", collapsed: false, title: { en: "Dev", zh: "研发" } },
    ],
    tabs: [
      { id: "t1", group: "docs", target: "docs", host: "feishu.cn", title: { en: "Q4 Product Roadmap", zh: "Q4 产品规划" } },
      { id: "t2", group: "design", target: "design", host: "figma.com", title: { en: "Liquid UI Kit", zh: "Liquid 视觉组件库" } },
      { id: "t3", group: "dev", target: "dev", host: "github.com", title: { en: "tabonce · main", zh: "tabonce · 主分支" } },
      { id: "t4", group: null, target: "docs", host: "docs.google.com", title: { en: "Q4 Pricing Sheet", zh: "Q4 商业化测算表" } },
      { id: "t5", group: null, target: "design", host: "figma.com", title: { en: "Mobile Prototype", zh: "移动端交互原型" } },
      { id: "t6", group: null, target: "dev", host: "github.com", title: { en: "PR #284 · Edge Sync", zh: "PR #284 · Edge 适配" } },
    ],
    undoSnapshot: null,
  };
}

function createInitialInsightsState() {
  return {
    thresholdHours: 72,
    closedIds: [],
    savedIds: [],
    undoSeconds: 0,
    undoInterval: null,
    noteText: "",
    items: [
      {
        id: "i1",
        idleHours: 96, // 4 days
        protected: false,
        kind: "stale",
        title: { en: "vercel/next.js · Issue #52410", zh: "vercel/next.js · Issue #52410" },
        meta: {
          en: "Idle 4 days · Opened once · Safe to close",
          zh: "已闲置 4 天 · 仅访问 1 次 · 建议清理",
        },
      },
      {
        id: "i2",
        idleHours: 36,
        protected: true,
        kind: "protected",
        title: { en: "Design System 2.0 · Notion", zh: "Design System 2.0 · 飞书文档" },
        meta: {
          en: "Visited 18 times this week · Auto-protected",
          zh: "本周访问 18 次 · 自动识别为高频常用页",
        },
      },
      {
        id: "i3",
        idleHours: 74, // 3 days
        protected: false,
        kind: "later",
        title: { en: "Web Audio API · Deep Dive Guide", zh: "Web Audio API · 深度指南" },
        meta: {
          en: "Idle 3 days · Long-form reference",
          zh: "已闲置 3 天 · 长文参考资料",
        },
      },
    ],
  };
}

const state = {
  lang: "en",
  normId: "feishu",
  heroRunning: false,
  heroHovered: false,
  heroInView: true,
  heroSplitOpen: false,
  heroLoopTimer: null,
  toastTimer: null,
  toastRemaining: 4200,
  toastStartedAt: 0,
  dash: createInitialDashState(),
  insights: createInitialInsightsState(),
  popup: {
    open: true,
    masterOn: true,
    autoGroupOn: true,
    whitelisted: [],
    wlExpanded: false,
  },
};

const prefersReducedMotion = () =>
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function detectLang() {
  const params = new URLSearchParams(window.location.search);
  const q = (params.get("lang") || "").toLowerCase();
  if (q === "zh" || q === "en") return q;
  try {
    const saved = localStorage.getItem("tabonce_lp_lang");
    if (saved === "zh" || saved === "en") return saved;
  } catch {
    // Ignore storage errors
  }
  return (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
}

function t(key) {
  return COPY[state.lang]?.[key] ?? COPY.en[key] ?? key;
}

/* ==========================================================================
   Hero Calm Auto-Loop Choreography (Hover-to-Pause, Interactive Open Anyway)
   ========================================================================== */

function clearHeroTimers() {
  clearTimeout(state.heroLoopTimer);
  clearTimeout(state.toastTimer);
}

function scheduleNextHeroLoop(delay = 3600) {
  clearTimeout(state.heroLoopTimer);
  if (prefersReducedMotion()) return;
  state.heroLoopTimer = setTimeout(() => {
    if (state.heroInView && !state.heroHovered && !state.heroSplitOpen && !state.heroRunning) {
      playHeroDuplicateSequence(true);
    } else {
      scheduleNextHeroLoop(2200);
    }
  }, delay);
}

function startToastBar(loopAfter = false) {
  const fill = document.getElementById("heroToastFill");
  clearTimeout(state.toastTimer);
  state.toastStartedAt = performance.now();
  if (fill) {
    const ratio = Math.max(0, Math.min(1, state.toastRemaining / 4200));
    fill.style.transition = "none";
    fill.style.transform = `scaleX(${ratio})`;
    void fill.offsetWidth;
    fill.style.transition = `transform ${state.toastRemaining}ms linear`;
    fill.style.transform = "scaleX(0)";
  }
  state.toastTimer = setTimeout(() => {
    const toast = document.getElementById("heroToast");
    toast?.classList.remove("is-visible");
    if (loopAfter) scheduleNextHeroLoop(1900);
  }, state.toastRemaining);
}

function pauseToastBar() {
  clearTimeout(state.toastTimer);
  clearTimeout(state.heroLoopTimer);
  if (!state.toastStartedAt) return;
  const elapsed = performance.now() - state.toastStartedAt;
  state.toastRemaining = Math.max(400, state.toastRemaining - elapsed);
  const fill = document.getElementById("heroToastFill");
  if (fill) {
    const ratio = Math.max(0, Math.min(1, state.toastRemaining / 4200));
    fill.style.transition = "none";
    fill.style.transform = `scaleX(${ratio})`;
  }
}

function showHeroToast(autoDecay = true, loopAfter = false) {
  const toast = document.getElementById("heroToast");
  const msg = document.getElementById("heroToastMsg");
  const btn = document.getElementById("heroToastBtn");
  const fill = document.getElementById("heroToastFill");
  if (!toast || !msg || !btn) return;

  msg.textContent = t("toastSwitched");
  btn.textContent = t("toastOpenAnyway");
  btn.disabled = false;
  state.toastRemaining = 4200;
  toast.classList.add("is-visible");

  if (autoDecay && !prefersReducedMotion()) {
    startToastBar(loopAfter);
  } else if (fill) {
    clearTimeout(state.toastTimer);
    state.toastStartedAt = 0;
    fill.style.transition = "none";
    fill.style.transform = "scaleX(0.68)";
  }
}

function resetHeroSplitToClean() {
  const mainTab = document.getElementById("heroTabMain");
  const dupeTab = document.getElementById("heroTabDupe");
  const omniUrl = document.getElementById("heroOmniUrl");
  state.heroSplitOpen = false;
  if (dupeTab) {
    dupeTab.hidden = true;
    dupeTab.classList.remove("is-active", "is-entering", "is-zipping");
  }
  if (mainTab) mainTab.classList.add("is-active");
  if (omniUrl) omniUrl.textContent = t("stageUrlClean");
}

function playHeroDuplicateSequence(loopAfter = true) {
  if (state.heroRunning) return;
  state.heroRunning = true;
  state.heroSplitOpen = false;

  const mainTab = document.getElementById("heroTabMain");
  const dupeTab = document.getElementById("heroTabDupe");
  const dupeText = document.getElementById("heroTabDupeText");
  const omniUrl = document.getElementById("heroOmniUrl");
  const toast = document.getElementById("heroToast");
  if (!mainTab || !dupeTab || !dupeText || !omniUrl) {
    state.heroRunning = false;
    return;
  }

  clearHeroTimers();
  toast?.classList.remove("is-visible");

  // Phase 1: Duplicate tab enters & steals focus (Anticipation)
  mainTab.classList.remove("is-active", "is-pulse");
  dupeText.textContent = t("stageDupe");
  dupeTab.hidden = false;
  dupeTab.classList.remove("is-zipping");
  dupeTab.classList.add("is-active", "is-entering");
  omniUrl.textContent = t("stageUrlDupe");

  // Phase 2: TabOnce intercepts — zip close & snap back (Contact + Recoil)
  setTimeout(() => {
    dupeTab.classList.remove("is-entering", "is-active");
    dupeTab.classList.add("is-zipping");
    mainTab.classList.add("is-active", "is-pulse");
    omniUrl.textContent = t("stageUrlClean");

    // Phase 3: Settle & reveal Liquid Glass Toast (Follow-through)
    setTimeout(() => {
      dupeTab.hidden = true;
      dupeTab.classList.remove("is-zipping");
      state.heroRunning = false;
      showHeroToast(!state.heroHovered, loopAfter);
    }, 240);
  }, 700);
}

/* ==========================================================================
   Chapter 1: Kinetic Tab Collapse
   ========================================================================== */

function setCollapseMode(mode) {
  const stage = document.getElementById("collapseStage");
  const count = document.getElementById("collapseCount");
  const label = document.getElementById("collapseCountLabel");
  const badge = document.getElementById("kineticBadge");
  if (!stage) return;

  const isAfter = mode !== "before";
  stage.setAttribute("data-state", isAfter ? "after" : "before");
  if (count) count.textContent = isAfter ? "3" : "8";
  if (label) label.textContent = isAfter ? t("m1CountAfter") : t("m1CountBefore");
  if (badge) badge.textContent = isAfter ? t("m1BadgeAfter") : t("m1BadgeBefore");

  for (const btn of document.querySelectorAll("[data-collapse-mode]")) {
    const active =
      btn.getAttribute("data-collapse-mode") === (isAfter ? "after" : "before");
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  }
}

/* ==========================================================================
   Chapter 2 — Live Demo A: Interactive Native Tab Groups Dashboard
   ========================================================================== */

function renderDashDemo() {
  const grid = document.getElementById("dashGroupsGrid");
  const banner = document.getElementById("dashBanner");
  const bannerTitle = document.getElementById("dashBannerTitle");
  const bannerSub = document.getElementById("dashBannerSub");
  const applyBtn = document.getElementById("dashApplyBtn");
  const statText = document.getElementById("dashStatText");
  const searchInput = document.getElementById("dashSearchInput");
  if (!grid) return;

  const d = state.dash;
  const q = d.query.trim().toLowerCase();
  if (searchInput) searchInput.placeholder = t("dSearchPlaceholder");

  const ungroupedTabs = d.tabs.filter((tab) => !tab.group);
  const activeGroupCount = d.groups.filter((g) =>
    d.tabs.some((tab) => tab.group === g.id)
  ).length;
  if (statText) {
    statText.textContent = t("dStat")(d.tabs.length, activeGroupCount);
  }

  // Banner state
  if (banner && bannerTitle && bannerSub && applyBtn) {
    if (ungroupedTabs.length > 0) {
      banner.classList.remove("is-done");
      bannerTitle.textContent = t("dSuggestTitle")(ungroupedTabs.length);
      bannerSub.textContent = t("dSuggestSub");
      applyBtn.textContent = t("dApplyAll");
      applyBtn.classList.remove("is-undo");
    } else {
      banner.classList.add("is-done");
      bannerTitle.textContent = t("dDoneTitle");
      bannerSub.textContent = t("dDoneSub");
      applyBtn.textContent = t("dUndo");
      applyBtn.classList.add("is-undo");
    }
  }

  const matchesQuery = (tab, groupName) => {
    if (!q) return true;
    const titleStr = `${tab.title.en} ${tab.title.zh} ${tab.host} ${groupName}`.toLowerCase();
    return titleStr.includes(q);
  };

  grid.innerHTML = "";
  let totalVisibleCards = 0;

  for (const grp of d.groups) {
    const grpTitle = grp.title[state.lang];
    const grpTabs = d.tabs.filter(
      (tab) => tab.group === grp.id && matchesQuery(tab, grpTitle)
    );
    if (q && grpTabs.length === 0) continue;

    totalVisibleCards += 1;
    const card = document.createElement("div");
    card.className = `dg-card${grp.collapsed && !q ? " is-collapsed" : ""}`;

    const head = document.createElement("div");
    head.className = "dg-head";

    const headLeft = document.createElement("div");
    headLeft.className = "dg-head-left";

    const dotBtn = document.createElement("button");
    dotBtn.type = "button";
    dotBtn.className = "dg-dot-btn";
    dotBtn.dataset.color = grp.color;
    dotBtn.title = t("dColorTip");
    dotBtn.setAttribute("aria-label", t("dColorTip"));
    dotBtn.addEventListener("click", () => {
      const idx = GROUP_COLORS.indexOf(grp.color);
      grp.color = GROUP_COLORS[(idx + 1) % GROUP_COLORS.length];
      renderDashDemo();
    });

    const nameSpan = document.createElement("span");
    nameSpan.className = "dg-name";
    nameSpan.textContent = grpTitle;

    const countSpan = document.createElement("span");
    countSpan.className = "dg-count";
    countSpan.textContent = String(grpTabs.length);

    headLeft.append(dotBtn, nameSpan, countSpan);

    const colBtn = document.createElement("button");
    colBtn.type = "button";
    colBtn.className = "dg-collapse-btn";
    colBtn.setAttribute("aria-label", t("dCollapseAria"));
    colBtn.setAttribute("aria-expanded", String(!grp.collapsed));
    colBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    colBtn.addEventListener("click", () => {
      grp.collapsed = !grp.collapsed;
      renderDashDemo();
    });

    head.append(headLeft, colBtn);
    card.appendChild(head);

    const tabsWrap = document.createElement("div");
    tabsWrap.className = "dg-tabs";
    for (const tab of grpTabs) {
      const row = document.createElement("div");
      row.className = "dg-tab";
      const info = document.createElement("div");
      info.className = "dg-tab-info";
      const tt = document.createElement("span");
      tt.className = "dg-tab-title";
      tt.textContent = tab.title[state.lang];
      const host = document.createElement("span");
      host.className = "dg-tab-host";
      host.textContent = tab.host;
      info.append(tt, host);
      row.appendChild(info);
      tabsWrap.appendChild(row);
    }
    card.appendChild(tabsWrap);
    grid.appendChild(card);
  }

  // Ungrouped card (shown whenever ungrouped tabs exist)
  const visibleUngrouped = ungroupedTabs.filter((tab) =>
    matchesQuery(tab, t("dUngrouped"))
  );
  if (visibleUngrouped.length > 0) {
    totalVisibleCards += 1;
    const card = document.createElement("div");
    card.className = "dg-card is-ungrouped";

    const head = document.createElement("div");
    head.className = "dg-head";
    const headLeft = document.createElement("div");
    headLeft.className = "dg-head-left";
    const dot = document.createElement("span");
    dot.className = "dg-dot-btn";
    dot.dataset.color = "muted";
    const nameSpan = document.createElement("span");
    nameSpan.className = "dg-name";
    nameSpan.textContent = t("dUngrouped");
    const countSpan = document.createElement("span");
    countSpan.className = "dg-count";
    countSpan.textContent = String(visibleUngrouped.length);
    headLeft.append(dot, nameSpan, countSpan);
    head.appendChild(headLeft);
    card.appendChild(head);

    const tabsWrap = document.createElement("div");
    tabsWrap.className = "dg-tabs";
    for (const tab of visibleUngrouped) {
      const row = document.createElement("div");
      row.className = "dg-tab";
      const info = document.createElement("div");
      info.className = "dg-tab-info";
      const tt = document.createElement("span");
      tt.className = "dg-tab-title";
      tt.textContent = tab.title[state.lang];
      const host = document.createElement("span");
      host.className = "dg-tab-host";
      host.textContent = tab.host;
      info.append(tt, host);

      const targetGrp = d.groups.find((g) => g.id === tab.target);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dg-mini-btn";
      btn.textContent = targetGrp
        ? `${t("dGroupBtn")} ${targetGrp.title[state.lang]}`
        : t("dGroupBtn");
      btn.addEventListener("click", () => {
        d.undoSnapshot = d.tabs.map((x) => ({ id: x.id, group: x.group }));
        tab.group = tab.target;
        renderDashDemo();
      });

      row.append(info, btn);
      tabsWrap.appendChild(row);
    }
    card.appendChild(tabsWrap);
    grid.appendChild(card);
  }

  if (totalVisibleCards === 0) {
    const empty = document.createElement("div");
    empty.className = "dg-empty";
    empty.textContent = t("dNoMatch");
    grid.appendChild(empty);
  }
}

function applyAllDashSuggestions() {
  const d = state.dash;
  const hasUngrouped = d.tabs.some((tab) => !tab.group);
  if (hasUngrouped) {
    d.undoSnapshot = d.tabs.map((x) => ({ id: x.id, group: x.group }));
    for (const tab of d.tabs) {
      if (!tab.group) tab.group = tab.target;
    }
  } else if (d.undoSnapshot) {
    for (const snap of d.undoSnapshot) {
      const tab = d.tabs.find((x) => x.id === snap.id);
      if (tab) tab.group = snap.group;
    }
    d.undoSnapshot = null;
  } else {
    state.dash = createInitialDashState();
  }
  renderDashDemo();
}

/* ==========================================================================
   Chapter 2 — Live Demo B: Inactive Tabs Triage & 60s Undo
   ========================================================================== */

function stopInsightsCountdown() {
  clearInterval(state.insights.undoInterval);
  state.insights.undoInterval = null;
}

function startInsightsCountdown() {
  stopInsightsCountdown();
  state.insights.undoSeconds = 60;
  updateInsightsUndoBar();
  state.insights.undoInterval = setInterval(() => {
    state.insights.undoSeconds -= 1;
    if (state.insights.undoSeconds <= 0) {
      stopInsightsCountdown();
      state.insights.closedIds = [];
      renderInsightsDemo();
    } else {
      updateInsightsUndoBar();
    }
  }, 1000);
}

function updateInsightsUndoBar() {
  const bar = document.getElementById("insightsUndoBar");
  const msg = document.getElementById("insightsUndoMsg");
  const btn = document.getElementById("insightsUndoBtn");
  if (!bar || !msg || !btn) return;
  const count = state.insights.closedIds.length;
  if (count > 0 && state.insights.undoSeconds > 0) {
    bar.hidden = false;
    msg.textContent = t("inUndoMsg")(count);
    btn.textContent = t("inUndoBtn")(state.insights.undoSeconds);
  } else {
    bar.hidden = true;
  }
}

function renderInsightsDemo() {
  const list = document.getElementById("insightsList");
  const savedPill = document.getElementById("insightsSavedPill");
  const resetBtn = document.getElementById("insightsResetBtn");
  const note = document.getElementById("insightsNote");
  if (!list) return;

  const ins = state.insights;
  const visibleItems = ins.items.filter(
    (item) => !ins.closedIds.includes(item.id) && !ins.savedIds.includes(item.id)
  );

  for (const btn of document.querySelectorAll("#thresholdSwitch .thr-btn")) {
    const active = Number(btn.dataset.thr) === ins.thresholdHours;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  }

  if (savedPill) {
    if (ins.savedIds.length > 0) {
      savedPill.hidden = false;
      savedPill.textContent = t("inSavedPill")(ins.savedIds.length);
    } else {
      savedPill.hidden = true;
    }
  }
  if (resetBtn) {
    resetBtn.hidden = ins.closedIds.length === 0 && ins.savedIds.length === 0;
  }

  list.innerHTML = "";
  for (const item of visibleItems) {
    const isStale = !item.protected && item.idleHours >= ins.thresholdHours;
    const row = document.createElement("div");
    let cls = "in-row";
    if (item.protected) cls += " is-protected";
    else if (item.kind === "later" && isStale) cls += " is-later";
    else if (isStale) cls += " is-stale";
    row.className = cls;

    const info = document.createElement("div");
    info.className = "in-info";
    const tt = document.createElement("div");
    tt.className = "in-title";
    tt.textContent = item.title[state.lang];
    const meta = document.createElement("div");
    meta.className = "in-meta";
    meta.textContent = item.meta[state.lang];
    info.append(tt, meta);
    row.appendChild(info);

    if (item.protected) {
      const safeBtn = document.createElement("button");
      safeBtn.type = "button";
      safeBtn.className = "in-safe-btn";
      safeBtn.innerHTML = `<span class="in-safe-dot" aria-hidden="true"></span><span>${t("inProtected")}</span>`;
      safeBtn.addEventListener("click", () => {
        ins.noteText = t("inProtectedNote");
        if (note) note.textContent = ins.noteText;
      });
      row.appendChild(safeBtn);
    } else if (!isStale) {
      const activeTag = document.createElement("span");
      activeTag.className = "in-safe-btn";
      activeTag.textContent = t("inActiveNow");
      row.appendChild(activeTag);
    } else if (item.kind === "later") {
      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "in-act-btn in-act-save";
      saveBtn.textContent = t("inSaveBtn");
      saveBtn.addEventListener("click", () => {
        row.classList.add("is-removing");
        setTimeout(() => {
          if (!ins.savedIds.includes(item.id)) ins.savedIds.push(item.id);
          renderInsightsDemo();
        }, 190);
      });
      row.appendChild(saveBtn);
    } else {
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "in-act-btn in-act-close";
      closeBtn.textContent = t("inCloseBtn");
      closeBtn.addEventListener("click", () => {
        row.classList.add("is-removing");
        setTimeout(() => {
          if (!ins.closedIds.includes(item.id)) ins.closedIds.push(item.id);
          startInsightsCountdown();
          renderInsightsDemo();
        }, 190);
      });
      row.appendChild(closeBtn);
    }

    list.appendChild(row);
  }

  if (note) {
    if (ins.noteText) {
      note.textContent = ins.noteText;
    } else if (visibleItems.every((i) => i.protected)) {
      note.textContent = t("inAllClear");
    } else {
      const thrLabel =
        ins.thresholdHours === 24
          ? "24h"
          : ins.thresholdHours === 72
          ? t("inThr3d")
          : t("inThr7d");
      note.textContent = t("inThresholdNote")(thrLabel);
    }
  }

  updateInsightsUndoBar();
}

/* ==========================================================================
   Chapter 2 — Live Demo C: Interactive Anchored Minimal Popup
   ========================================================================== */

function renderPopupDemo() {
  const p = state.popup;
  const popupEl = document.getElementById("livePopup");
  const toolbarBtn = document.getElementById("popToolbarBtn");
  const miniUrl = document.getElementById("popMiniUrl");
  const masterSw = document.getElementById("popMasterSwitch");
  const masterSub = document.getElementById("popMasterSub");
  const siteHost = document.getElementById("popSiteHost");
  const siteState = document.getElementById("popSiteState");
  const siteBtn = document.getElementById("popSiteBtn");
  const autoSw = document.getElementById("popAutoSwitch");
  const autoSub = document.getElementById("popAutoSub");
  const wlToggle = document.getElementById("popWlToggle");
  const wlCount = document.getElementById("popWlCount");
  const wlDrawer = document.getElementById("popWlDrawer");
  if (!popupEl) return;

  const currentDomain = t("popSiteHost");
  const isSitePaused = p.whitelisted.includes(currentDomain);

  if (miniUrl) miniUrl.textContent = t("popMiniUrl");
  if (siteHost) siteHost.textContent = currentDomain;

  popupEl.classList.toggle("is-open", p.open);
  if (toolbarBtn) {
    toolbarBtn.classList.toggle("is-open", p.open);
    toolbarBtn.classList.toggle("is-paused", !p.masterOn);
    toolbarBtn.setAttribute("aria-expanded", String(p.open));
  }

  if (masterSw) {
    masterSw.classList.toggle("is-on", p.masterOn);
    masterSw.setAttribute("aria-checked", String(p.masterOn));
  }
  if (masterSub) {
    masterSub.textContent = p.masterOn ? t("popSubOn") : t("popSubOff");
  }

  if (siteState) {
    siteState.textContent = isSitePaused ? t("popSitePaused") : t("popSiteActive");
  }
  if (siteBtn) {
    siteBtn.textContent = isSitePaused ? t("popResumeHere") : t("popPauseHere");
    siteBtn.classList.toggle("is-paused", isSitePaused);
  }

  if (autoSw) {
    autoSw.classList.toggle("is-on", p.autoGroupOn);
    autoSw.setAttribute("aria-checked", String(p.autoGroupOn));
  }
  if (autoSub) {
    autoSub.textContent = p.autoGroupOn ? t("popAutoOn") : t("popAutoOff");
  }

  if (wlCount) wlCount.textContent = String(p.whitelisted.length);
  if (wlToggle) wlToggle.setAttribute("aria-expanded", String(p.wlExpanded));
  if (wlDrawer) {
    wlDrawer.hidden = !p.wlExpanded;
    wlDrawer.innerHTML = "";
    if (p.whitelisted.length === 0) {
      const emp = document.createElement("span");
      emp.className = "lp-wl-empty";
      emp.textContent = t("popWlEmpty");
      wlDrawer.appendChild(emp);
    } else {
      for (const dom of p.whitelisted) {
        const item = document.createElement("div");
        item.className = "lp-wl-item";
        const span = document.createElement("span");
        span.textContent = dom;
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "lp-wl-remove";
        rm.textContent = t("popWlRemove");
        rm.addEventListener("click", () => {
          p.whitelisted = p.whitelisted.filter((x) => x !== dom);
          renderPopupDemo();
        });
        item.append(span, rm);
        wlDrawer.appendChild(item);
      }
    }
  }
}

/* ==========================================================================
   Chapter 3: Interactive URL Normalizer
   ========================================================================== */

function renderNormalizer() {
  const bar = document.getElementById("platformBar");
  const rawEl = document.getElementById("normRawUrl");
  const canonEl = document.getElementById("normCanonKey");
  const explainEl = document.getElementById("normExplain");
  if (!bar || !rawEl || !canonEl || !explainEl) return;

  bar.innerHTML = "";
  for (const item of NORMALIZER_SAMPLES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "tab";
    const active = item.id === state.normId;
    btn.className = `plat-tab${active ? " is-active" : ""}`;
    btn.setAttribute("aria-selected", String(active));
    btn.textContent = item.label[state.lang];
    btn.addEventListener("click", () => {
      state.normId = item.id;
      renderNormalizer();
    });
    bar.appendChild(btn);
  }

  const current =
    NORMALIZER_SAMPLES.find((i) => i.id === state.normId) ||
    NORMALIZER_SAMPLES[0];
  rawEl.textContent = "";
  rawEl.append(document.createTextNode(current.base));
  const noiseSpan = document.createElement("span");
  noiseSpan.className = "noise";
  noiseSpan.textContent = current.noise;
  rawEl.append(noiseSpan);

  canonEl.textContent = current.canonical;
  explainEl.textContent = current.explain[state.lang];
}

/* ==========================================================================
   Store Status & Bilingual Sync
   ========================================================================== */

function syncInstallBand() {
  const chromeLive = SITE_CONFIG.chromeStatus === "live";
  const edgeLive = SITE_CONFIG.edgeStatus === "live";

  const chromeStatus = document.getElementById("chromeStatus");
  const edgeStatus = document.getElementById("edgeStatus");
  const chromeBtn = document.getElementById("chromeBtn");
  const edgeBtn = document.getElementById("edgeBtn");
  const quarkBtn = document.getElementById("quarkBtn");
  const sub = document.getElementById("installSub");

  if (chromeStatus) {
    chromeStatus.textContent = chromeLive ? t("iStatusLive") : t("iStatusReview");
    chromeStatus.classList.toggle("is-live", chromeLive);
  }
  if (edgeStatus) {
    edgeStatus.textContent = edgeLive ? t("iStatusLive") : t("iStatusReview");
    edgeStatus.classList.toggle("is-live", edgeLive);
  }
  if (chromeBtn) {
    chromeBtn.href = SITE_CONFIG.chromeStoreUrl;
    chromeBtn.textContent = chromeLive ? t("iChromeBtnLive") : t("iChromeBtnReview");
  }
  if (edgeBtn) {
    edgeBtn.href = SITE_CONFIG.edgeStoreUrl;
    edgeBtn.textContent = edgeLive ? t("iEdgeBtnLive") : t("iEdgeBtnReview");
  }
  if (quarkBtn) {
    quarkBtn.href = SITE_CONFIG.quarkReleaseUrl;
  }
  if (sub) {
    if (chromeLive && edgeLive) sub.textContent = t("iSubLive");
    else if (chromeLive) sub.textContent = t("iSubChromeLive");
    else if (edgeLive) sub.textContent = t("iSubEdgeLive");
    else sub.textContent = t("iSubReview");
  }
}

function applyLang(nextLang, persist = false) {
  const prevSiteHost = COPY[state.lang]?.popSiteHost;
  state.lang = nextLang === "zh" ? "zh" : "en";
  const dict = COPY[state.lang];
  document.documentElement.lang = dict.htmlLang;
  document.title = dict.pageTitle;

  // Migrate current whitelisted demo host across languages if user paused it
  if (prevSiteHost && state.popup.whitelisted.includes(prevSiteHost)) {
    state.popup.whitelisted = state.popup.whitelisted.map((d) =>
      d === prevSiteHost ? dict.popSiteHost : d
    );
  }

  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = el.getAttribute("data-i18n");
    if (key && typeof dict[key] === "string") {
      el.textContent = dict[key];
    }
  }

  const replayBtn = document.getElementById("heroReplayBtn");
  if (replayBtn) replayBtn.setAttribute("aria-label", dict.heroReplayAria);

  for (const btn of document.querySelectorAll("[data-lang]")) {
    btn.setAttribute(
      "aria-pressed",
      String(btn.getAttribute("data-lang") === state.lang)
    );
  }

  resetHeroSplitToClean();
  const dupeText = document.getElementById("heroTabDupeText");
  if (dupeText) dupeText.textContent = t("stageDupe");

  syncInstallBand();
  renderNormalizer();
  renderDashDemo();
  state.insights.noteText = "";
  renderInsightsDemo();
  renderPopupDemo();

  const collapseState =
    document.getElementById("collapseStage")?.getAttribute("data-state") ||
    "after";
  setCollapseMode(collapseState);

  // Crisp initial pose with breaking-edge toast visible, then start calm auto-loop
  showHeroToast(false, false);
  scheduleNextHeroLoop(3600);

  if (persist) {
    try {
      localStorage.setItem("tabonce_lp_lang", state.lang);
    } catch {
      // Ignore
    }
    const u = new URL(window.location.href);
    u.searchParams.set("lang", state.lang);
    window.history.replaceState({}, "", u.toString());
  }
}

/* ==========================================================================
   Scroll-Reveal & Apple Liquid Glass Navbar Scroll-Spy
   ========================================================================== */

function setupScrollEffects() {
  const onScroll = () => {
    document.body.classList.toggle("is-scrolled", window.scrollY > 18);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Scroll-spy for topnav glass pills
  const sections = ["motion", "dashboard", "rules", "privacy", "install"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const navLinks = [...document.querySelectorAll(".topnav a[data-nav]")];

  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            for (const a of navLinks) {
              a.classList.toggle("is-current", a.dataset.nav === id);
            }
          }
        }
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 }
    );
    for (const sec of sections) spy.observe(sec);
  }

  // Progressive scroll-reveal across all chapters below hero
  if (!prefersReducedMotion() && "IntersectionObserver" in window) {
    document.documentElement.classList.add("has-reveal");
    const revealEls = [...document.querySelectorAll("[data-reveal]")];
    const revealIo = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealIo.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -48px 0px" }
    );
    for (const el of revealEls) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add("is-in");
      } else {
        revealIo.observe(el);
      }
    }
  }
}

/* ==========================================================================
   Event Wiring
   ========================================================================== */

function bindEvents() {
  for (const btn of document.querySelectorAll("[data-lang]")) {
    btn.addEventListener("click", () => {
      applyLang(btn.getAttribute("data-lang"), true);
    });
  }

  // Hero stage hover-to-pause & quiet manual replay
  const heroStage = document.getElementById("heroStage");
  const heroSection = document.getElementById("top");
  heroStage?.addEventListener("mouseenter", () => {
    state.heroHovered = true;
    pauseToastBar();
  });
  heroStage?.addEventListener("mouseleave", () => {
    state.heroHovered = false;
    const toast = document.getElementById("heroToast");
    if (toast?.classList.contains("is-visible") && state.toastStartedAt > 0) {
      startToastBar(true);
    } else if (!state.heroSplitOpen) {
      scheduleNextHeroLoop(2600);
    }
  });

  if (heroSection && "IntersectionObserver" in window) {
    const heroIo = new IntersectionObserver(
      (entries) => {
        state.heroInView = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.25 }
    );
    heroIo.observe(heroSection);
  }

  document.getElementById("heroReplayBtn")?.addEventListener("click", () => {
    playHeroDuplicateSequence(true);
  });

  document.getElementById("heroTabMain")?.addEventListener("click", () => {
    if (state.heroSplitOpen) {
      resetHeroSplitToClean();
      showHeroToast(true, true);
    }
  });

  document.getElementById("heroToastBtn")?.addEventListener("click", () => {
    const btn = document.getElementById("heroToastBtn");
    const mainTab = document.getElementById("heroTabMain");
    const dupeTab = document.getElementById("heroTabDupe");
    const dupeText = document.getElementById("heroTabDupeText");
    const heroToast = document.getElementById("heroToast");

    clearHeroTimers();
    state.heroSplitOpen = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = t("toastOpened");
    }
    if (mainTab) mainTab.classList.remove("is-active");
    if (dupeText) dupeText.textContent = t("stageSplit");
    if (dupeTab) {
      dupeTab.hidden = false;
      dupeTab.classList.remove("is-zipping");
      dupeTab.classList.add("is-active", "is-entering");
    }
    setTimeout(() => {
      heroToast?.classList.remove("is-visible");
    }, 300);
    // Gently resume calm loop after user inspects split view
    state.heroLoopTimer = setTimeout(() => {
      if (!state.heroHovered) {
        resetHeroSplitToClean();
        playHeroDuplicateSequence(true);
      }
    }, 5200);
  });

  // Chapter 1: Kinetic Tab Collapse
  for (const btn of document.querySelectorAll("[data-collapse-mode]")) {
    btn.addEventListener("click", () => {
      setCollapseMode(btn.getAttribute("data-collapse-mode"));
    });
  }

  const stage = document.getElementById("collapseStage");
  if (stage && "IntersectionObserver" in window && !prefersReducedMotion()) {
    let triggered = false;
    setCollapseMode("before");
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !triggered) {
            triggered = true;
            setTimeout(() => setCollapseMode("after"), 680);
            io.disconnect();
          }
        }
      },
      { threshold: 0.42 }
    );
    io.observe(stage);
  }

  // Demo A: Live Dashboard
  document
    .getElementById("dashApplyBtn")
    ?.addEventListener("click", applyAllDashSuggestions);

  document
    .getElementById("dashSearchInput")
    ?.addEventListener("input", (e) => {
      state.dash.query = e.target.value || "";
      renderDashDemo();
    });

  document
    .getElementById("demoDashboard")
    ?.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (state.dash.undoSnapshot) {
          e.preventDefault();
          applyAllDashSuggestions();
        }
      }
    });

  // Demo B: Live Inactive Insights
  for (const btn of document.querySelectorAll("#thresholdSwitch .thr-btn")) {
    btn.addEventListener("click", () => {
      state.insights.thresholdHours = Number(btn.dataset.thr) || 72;
      state.insights.noteText = "";
      renderInsightsDemo();
    });
  }

  document.getElementById("insightsUndoBtn")?.addEventListener("click", () => {
    stopInsightsCountdown();
    state.insights.closedIds = [];
    state.insights.undoSeconds = 0;
    renderInsightsDemo();
  });

  document.getElementById("insightsResetBtn")?.addEventListener("click", () => {
    stopInsightsCountdown();
    state.insights = createInitialInsightsState();
    renderInsightsDemo();
  });

  // Demo C: Live Anchored Popup
  document.getElementById("popToolbarBtn")?.addEventListener("click", () => {
    state.popup.open = !state.popup.open;
    renderPopupDemo();
  });

  document.getElementById("popMasterSwitch")?.addEventListener("click", () => {
    state.popup.masterOn = !state.popup.masterOn;
    renderPopupDemo();
  });

  document.getElementById("popAutoSwitch")?.addEventListener("click", () => {
    state.popup.autoGroupOn = !state.popup.autoGroupOn;
    renderPopupDemo();
  });

  document.getElementById("popSiteBtn")?.addEventListener("click", () => {
    const dom = t("popSiteHost");
    if (state.popup.whitelisted.includes(dom)) {
      state.popup.whitelisted = state.popup.whitelisted.filter((x) => x !== dom);
    } else {
      state.popup.whitelisted = [...state.popup.whitelisted, dom];
      state.popup.wlExpanded = true;
    }
    renderPopupDemo();
  });

  document.getElementById("popWlToggle")?.addEventListener("click", () => {
    state.popup.wlExpanded = !state.popup.wlExpanded;
    renderPopupDemo();
  });
}

function init() {
  applyLang(detectLang(), false);
  bindEvents();
  setupScrollEffects();
}

init();
