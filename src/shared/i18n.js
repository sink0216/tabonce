/**
 * Lightweight bilingual i18n runtime (English default + Simplified Chinese)
 * Works seamlessly inside Chrome extension pages, static preview (?lang=en|zh), and Node tests.
 */

export const MESSAGES = {
  en: {
    // Common
    langAuto: "Auto",
    langZh: "中文",
    langEn: "English",
    langLabel: "Lang",

    // Popup
    popupPageTitle: "TabOnce · Smart Tab Manager",
    popupToggleTitle: "Pause or resume duplicate prevention",
    popupBrandSubOn: "Switches back to open tabs",
    popupBrandSubOff: "Paused",
    popupOverviewTitle: "Dashboard",
    popupOverviewAria: "Open TabOnce Dashboard",
    popupSavedBadge: "Saved {count}",
    popupSavedBadgeTitle: "Jump to Save for Later list",
    popupOverviewSubZombies: "{total} tabs · {zombies} inactive",
    popupOverviewSubDupes: "{total} tabs · {groups} duplicate groups",
    popupOverviewSubNormalWithSaved: "{total} open tabs · {saved} saved",
    popupOverviewSubNormal: "{total} tabs open",
    popupQuickClean: "Clean",
    popupQuickMerge: "Merge",
    popupOverviewOpen: "Open",
    popupOverviewMetaZombies: "{zombies} inactive to review",
    popupOverviewMetaDupes: "{groups} duplicate group(s)",
    popupOverviewMetaNormal: "All tabs organized",
    popupAutoGroupTitle: "Auto Smart Grouping",
    popupAutoGroupDescOn: "Auto-organizes tabs into groups",
    popupAutoGroupDescOff: "Off · Suggestions only in Dashboard",
    popupAutoGroupDescUnsupported: "Native tab groups unavailable in this browser",
    popupAutoGroupToggleTitle: "Enable or pause automatic smart tab grouping",
    popupSiteEnabled: "Duplicate guard active",
    popupSiteDisabled: "Paused on this site",
    popupSiteBtnDisable: "Pause",
    popupSiteBtnEnable: "Resume",
    popupUndoDefault: "Switched to existing tab",
    popupUndoPlatform: "Switched back to {platform}",
    popupUndoBtn: "Open Anyway",
    popupZombieUndoText: "Cleaned {count} inactive tab(s)",
    popupZombieUndoBtn: "Undo",
    popupZombieUndoLinkTitle: "View inactive tabs in Dashboard",
    popupScopeLabel: "Active Scope",
    popupScopeAll: "All Pages",
    popupScopeDocs: "Work Docs Only",
    popupWhitelistTitle: "Whitelist",
    popupWhitelistPlaceholder: "Add domain, e.g. figma.com",
    popupWhitelistAdd: "Add",
    popupWhitelistEmpty: "No whitelisted domains yet. Add sites where you want multiple copies.",
    popupWhitelistRemoveAria: "Remove {domain}",
    popupFooterToday: "Blocked {count} duplicate(s) today",
    popupFooterTotal: "Blocked {count} duplicate(s) in total",
    popupFooterTotalTitle: "Total duplicates prevented: {count}",
    popupGuideBtn: "Guide",

    // Dashboard header & banners
    dashPageTitle: "TabOnce · Tab Dashboard",
    dashHeading: "TabOnce · Tab Dashboard",
    dashDemoBadge: "Demo Mode",
    dashSubLoading: "Loading open tabs…",
    dashSubSummary: "{total} open tabs",
    dashSubWindows: "{count} windows",
    dashSubGroups: "{count} groups",
    dashStatOpen: "Open",
    dashStatZombies: "Inactive",
    dashStatDupes: "Duplicates",
    dashStatSaved: "Saved",
    dashStatSavedTitle: "Jump to Save for Later",
    dashStatBlockedToday: "Blocked Today",
    dashStatAttention: "{count} to review",
    dashStatAttentionTitle: "Filter inactive or duplicate tabs",
    dashThresholdTitle: "Tabs inactive longer than this threshold will be flagged",
    dashThresholdLabel: "Inactive",
    dashThreshold12h: "12 hours",
    dashThreshold24h: "24 hours",
    dashThreshold3d: "3 days",
    dashThreshold7d: "7 days",
    dashGuideBtn: "Guide",
    dashMenuTitle: "Preferences",
    dashNewTabBtn: "New Tab",
    dashNewTabTitle: "Open a new ungrouped tab in this window (shortcut: N)",
    dashNewTabCardTitle: "New Tab",
    dashNewTabCardSub: "Ungrouped · Opens in current window",
    dashPermBannerTitle: "Browser Tab Groups permission is not active yet",
    dashPermBannerDesc:
      "Open {extensionsUrl} and click Reload on TabOnce to enable reading native group names and auto-naming new groups, then refresh this page.",
    dashPermBannerDescFirefox:
      "Native Tab Groups require Firefox 140+. Check TabOnce permissions in about:addons and refresh this page.",
    dashPermBannerBtn: "Open Extensions",
    dashZombieTitle: "{count} inactive tab(s)",
    dashZombieDescMixed:
      "{high} low-visit safe to close, others can be saved",
    dashZombieDescFreq:
      "Frequently visited overall — consider saving for later",
    dashZombieViewBtn: "View inactive tabs",
    dashZombieSaveAllBtn: "Save all for later",
    dashZombieCleanLowBtn: "Close {count}",
    dashDupeTitle: "{groups} duplicate group(s)",
    dashDupeDesc:
      "{extras} redundant tab(s) · keeps oldest & pinned",
    dashDupeViewBtn: "View duplicates",
    dashDupeMergeBtn: "Merge",
    dashSuggestTitle: "{count} tab(s) ready to group",
    dashSuggestAssignPart: "{count} into existing",
    dashSuggestCreatePart: "{count} new group(s)",
    dashSuggestDesc: "{parts}",
    dashSuggestApplyAll: "Group All",
    dashSuggestExpand: "Details",
    dashSuggestCollapse: "Hide",
    dashSuggestAssignTo: 'Move to "{title}"',
    dashSuggestCreateNew: 'Create "{title}"',
    dashSuggestCount: "{count}",
    dashSuggestApply: "Apply",

    // Dashboard toolbar
    dashSearchPlaceholder: "Search titles, domains, tab groups, or ports…",
    dashFilterAll: "All",
    dashFilterZombie: "Inactive",
    dashFilterDupe: "Duplicates",
    dashViewLabel: "View",
    dashViewBrowserGroup: "Tab Groups",
    dashViewDomain: "By Domain",
    dashAutoGroupLabel: "Auto Group",
    dashAutoGroupTitle:
      "Automatically move matching ungrouped tabs into existing or new browser Tab Groups",
    dashSortLabel: "Sort",
    dashSortCount: "Group Size",
    dashSortStale: "Least Recent",
    dashSortRecent: "Most Recent",
    dashSortFreq: "Most Visited",

    // Dashboard groups & rows
    dashGroupNewTabBtn: "New Tab",
    dashGroupNewTabTitle: 'Open a new tab in "{title}"',
    dashCollapseLeft: "Collapse",
    dashExpandLeft: "Expand",
    dashUngroup: "Ungroup",
    dashUngroupTitle: "Remove from tab group without closing tabs",
    dashSetGroup: "Make Group",
    dashSetGroupTitle: "Turn ungrouped tabs into a browser Tab Group",
    dashCloseGroup: "Close Group",
    dashCloseGroupDisabledTitle: "All tabs in this group are pinned or playing audio",
    dashZombieBadge: "{count} inactive",
    dashExpandMore: "Show {count} more tab(s)",
    dashCollapseMore: "Show fewer",
    dashTagPinned: "Pinned",
    dashTagAudible: "Playing",
    dashTagPrimaryDupe: "Primary ×{count}",
    dashTagExtraDupe: "Duplicate",
    dashTagZombieHigh: "Close?",
    dashTagZombieMed: "Idle",
    dashMetaLastSeen: "{time}",
    dashMetaVisits: "{count} visits",
    dashMetaWindow: "Window {index}",
    dashRowAssignTo: 'Move to "{title}"',
    dashRowKeep: "Keep",
    dashRowKeepTitle: "Dismiss inactive alert for this session",
    dashRowLater: "Save",
    dashRowLaterTitle: "Save to reading list and close tab",
    dashRowClose: "Close",
    dashEmptySearchTitle: "No matching tabs",
    dashEmptySearchSub: "Try another keyword or press Esc to clear search.",
    dashEmptyZombieTitle: "No inactive tabs",
    dashEmptyZombieSub: "All open tabs have been active recently.",
    dashEmptyDupeTitle: "No duplicate tabs",
    dashEmptyDupeSub: "TabOnce has kept every page down to one tab.",
    dashEmptyAllTitle: "No open web tabs",
    dashEmptyAllSub: "Inbox zero for your browser.",

    // Save for Later sidebar
    dashLaterTitle: "Save for Later",
    dashLaterClearDone: "Clear Read",
    dashLaterHint:
      "Park tabs you don't want to lose. Click title to open, or mark Read to archive.",
    dashLaterEmpty:
      'No saved tabs yet. Click "Save" on any tab to park it here.',
    dashLaterArchive: "Read Archive",
    dashLaterBtnRead: "Read",
    dashLaterBtnReadTitle: "Mark as read and archive",
    dashLaterBtnRestore: "Restore",
    dashLaterBtnRestoreTitle: "Move back to unread list",
    dashLaterRemoveAria: "Remove saved item",
    dashLaterMeta: "{host} · {time}",

    // Drag to create new browser Tab Group & inline edit
    dashDragNewGroupCardTitle: "New Group",
    dashDragNewGroupCardSub: "Drop any tab here to create a tab group",
    dashDragNewGroupDropHint: "Drop to create new group",
    dashDragNewGroupFloating: "Drop here to create a new group",
    dashDragMergeNewGroupHint: "Drop to group together",
    dashGroupRenameTitle: "Click to rename or change color",
    dashGroupRenamePlaceholder: "Group name…",
    dashGroupRenameSave: "Done",
    dashToastGroupUpdated: 'Updated group "{title}"',
    dashToastGroupRenamedUntitled: "Updated tab group",

    // Empty state 1-minute zombie undo
    dashEmptyZombieSubWithRecent:
      "All open tabs are active. You can still undo the cleanup within 1 minute.",
    dashEmptyZombieRestoreLatest: "Undo Cleanup ({count})",

    // Dashboard toast & action feedback
    dashUndoRestore: "Undo",
    dashUndoGroup: "Undo Group",
    dashUndoKeep: "Undo",
    dashUndoDismissAria: "Dismiss notification",
    dashUndoCountdown: "{seconds}s left",
    dashToastFocusedDemo: 'Demo mode: focused "{title}"',
    dashToastSavedAndClosed: "Saved to reading list and closed tab",
    dashToastClosedOne: 'Closed "{title}"',
    dashToastClosedGroup: 'Closed {count} tab(s) from "{group}"',
    dashToastCleanLowZombies: "Closed {count} low-visit inactive tab(s)",
    dashToastSavedAllZombies: "Saved {count} inactive tab(s) for later and closed them",
    dashToastMergedDupes: "Merged and closed {count} duplicate tab(s)",
    dashToastKeptZombie: 'Kept "{title}" for this session',
    dashToastUndoKeep: "Restored inactive tab alert",
    dashToastRestoredOne: 'Restored "{title}"',
    dashToastRestoredMany: "Restored {count} tab(s)",
    dashToastAssignedGroup: 'Moved {count} tab(s) to "{title}"',
    dashToastCreatedGroup: 'Created group "{title}" ({count} tab(s))',
    dashToastAppliedAllSuggest: "Organized {count} tab(s) into groups",
    dashToastUngrouped: 'Ungrouped "{title}"',
    dashToastUngroupedUndo: "Undid recent grouping action",
    dashToastAutoGroupOn: "Auto Smart Grouping enabled",
    dashToastAutoGroupOff: "Auto Smart Grouping paused",
    dashToastPermRequired:
      "Please reload TabOnce on {extensionsUrl} first to enable Tab Groups permission",
    dashToastPermRequiredFirefox:
      "Native Tab Groups require Firefox 140+ (check about:addons)",
    dashToastPinnedGroupErr:
      "Pinned tabs cannot be grouped — unpin them first",
    dashFallbackWeb: "Web",
    dashToastNewTabDemo: "Demo mode: opened a new tab",
    dashToastNewTabGroupDemo: 'Demo mode: opened a new tab in "{title}"',
    dashDragUngroupZone: "Drop here to remove from group",
    dashDragDropIntoGroup: 'Drop to move into "{title}"',
    dashDragDropUngroup: "Drop to remove from group",
    dashToastMovedToGroup: 'Moved "{title}" to "{group}"',
    dashToastMovedUngrouped: 'Removed "{title}" from group',
    dashToastUndoMove: "Restored previous tab group",
    dashUndoMove: "Undo",
    dashToastMoveErr: "Unable to move this tab (pinned or closed)",

    // Welcome page
    welcomePageTitle: "Welcome to TabOnce · Smart Tab Manager & Duplicate Blocker",
    welcomeBadge: "Manifest V3 · 100% Local & Private",
    welcomeHeroTitle: "One document, one tab.",
    welcomeHeroSub1:
      "When you re-open an already open doc from chat, bookmarks, or links, TabOnce closes the redundant tab and switches straight back.",
    welcomeHeroSub2:
      "No fear of false positives — undo anytime via the subtle Liquid Glass toast, or press Alt+Shift+O for the tab dashboard.",
    welcomeDemoTabTitle: "Feishu · Q4 Product Spec Review",
    welcomeDemoTabDupeTitle: "Feishu · Q4 Product Spec Review?from=chat",
    welcomeDemoTabSplitTitle: "Feishu · Q4 Product Spec Review (Side-by-Side)",
    welcomeDemoBtn: "Simulate Duplicate Open",
    welcomeDemoBreadcrumb: "Workspace / Product Design / Q4 Product Spec Review",
    welcomeDemoChipInitial: "1 tab open",
    welcomeDemoChipDetecting: "Duplicate tab detected…",
    welcomeDemoChipSwitched: "Switched back to existing tab",
    welcomeDemoChipSplit: "Opened side-by-side (2 tabs)",
    welcomePlatformsHeading: "14 Built-in Work & Doc Platforms",
    welcomePlatformsDesc:
      "Strips tracking params (?from=, utm_*) and page anchors out of the box — zero regex configuration needed.",
    welcomeCard1Title: "Forgiving · Undo Anytime",
    welcomeCard1Desc:
      "Automatically returns to your open tab with a 3-second Liquid Glass toast — click \"Open Anyway\" to compare side by side.",
    welcomeCard2Title: "100% Local · Zero Uploads",
    welcomeCard2Desc:
      "All URL cleaning, activity tracking, and grouping suggestions run strictly in browser memory. Never reads webpage content.",
    welcomeCard3Title: "Calm & Non-Intrusive",
    welcomeCard3Desc:
      "Keeps your New Tab page intact, protects established tabs and intentional duplicates, and supports site whitelisting.",
    welcomeChangelogHeading: "Changelog",
    welcomeChangelogDesc:
      "Continuous refinements for calm, accurate tab management.",
    welcomeMakerEyebrow: "Made with care",
    welcomeMakerHeadingPre: "More lightweight tools by ",
    welcomeMakerHomeBtn: "Homepage ↗",
    welcomeToastText: "Switched back to existing tab",
    welcomeToastBtn: "Open Anyway",
    welcomeToastDone: "Opened",
  },

  zh: {
    // Common
    langAuto: "跟随系统",
    langZh: "中文",
    langEn: "English",
    langLabel: "语言",

    // Popup
    popupPageTitle: "TabOnce · 文档防重复",
    popupToggleTitle: "开启或暂停防重复",
    popupBrandSubOn: "自动切回已打开的标签页",
    popupBrandSubOff: "已暂停",
    popupOverviewTitle: "标签页总览",
    popupOverviewAria: "打开标签页总览看板",
    popupSavedBadge: "待读 {count}",
    popupSavedBadgeTitle: "查看稍后阅读清单",
    popupOverviewSubZombies: "共 {total} 个标签 · {zombies} 个僵尸页可清理",
    popupOverviewSubDupes: "共 {total} 个标签 · {groups} 组重复页可合并",
    popupOverviewSubNormalWithSaved: "当前已打开 {total} 个标签 · {saved} 篇待读",
    popupOverviewSubNormal: "当前已打开 {total} 个标签页",
    popupQuickClean: "去清理",
    popupQuickMerge: "去合并",
    popupOverviewOpen: "打开",
    popupOverviewMetaZombies: "{zombies} 个闲置页可清理",
    popupOverviewMetaDupes: "{groups} 组重复页可合并",
    popupOverviewMetaNormal: "标签页井然有序",
    popupAutoGroupTitle: "自动智能分组",
    popupAutoGroupDescOn: "自动归入现有分组或为同类标签建组",
    popupAutoGroupDescOff: "已关闭 · 仅在总览看板提供建议",
    popupAutoGroupDescUnsupported: "当前浏览器暂未启用原生分组 API",
    popupAutoGroupToggleTitle: "开启或关闭自动智能分组",
    popupSiteEnabled: "已启用防重复",
    popupSiteDisabled: "已对此网站停用",
    popupSiteBtnDisable: "停用",
    popupSiteBtnEnable: "启用",
    popupUndoDefault: "刚刚切回重复标签页",
    popupUndoPlatform: "刚刚切回「{platform}」",
    popupUndoBtn: "仍要双开",
    popupZombieUndoText: "刚刚清理了 {count} 个僵尸页",
    popupZombieUndoBtn: "撤销恢复",
    popupZombieUndoLinkTitle: "在总览看板查看僵尸页",
    popupScopeLabel: "生效范围",
    popupScopeAll: "全部网页",
    popupScopeDocs: "仅办公文档",
    popupWhitelistTitle: "白名单",
    popupWhitelistPlaceholder: "输入域名，例如 figma.com",
    popupWhitelistAdd: "添加",
    popupWhitelistEmpty: "暂无白名单，需要双开对照的站点可在此添加",
    popupWhitelistRemoveAria: "移除 {domain}",
    popupFooterToday: "今日避免了 {count} 次重复打开",
    popupFooterTotal: "已避免 {count} 次重复打开",
    popupFooterTotalTitle: "累计避免 {count} 次重复打开",
    popupGuideBtn: "使用指南",

    // Dashboard header & banners
    dashPageTitle: "TabOnce · 标签页总览",
    dashHeading: "TabOnce · 标签页总览",
    dashDemoBadge: "本地演示数据",
    dashSubLoading: "正在读取浏览器标签页…",
    dashSubSummary: "共 {total} 个网页标签",
    dashSubWindows: "分布于 {count} 个窗口",
    dashSubGroups: "{count} 个分组",
    dashStatOpen: "已打开",
    dashStatZombies: "僵尸页",
    dashStatDupes: "重复页",
    dashStatSaved: "稍后阅读",
    dashStatSavedTitle: "定位到稍后阅读清单",
    dashStatBlockedToday: "今日防重复",
    dashStatAttention: "{count} 个待清理",
    dashStatAttentionTitle: "查看僵尸页或重复页",
    dashThresholdTitle: "超过该时长未访问将标记为僵尸页面",
    dashThresholdLabel: "僵尸阈值",
    dashThreshold12h: "12 小时",
    dashThreshold24h: "24 小时",
    dashThreshold3d: "3 天",
    dashThreshold7d: "7 天",
    dashGuideBtn: "使用指南",
    dashMenuTitle: "偏好设置",
    dashNewTabBtn: "新标签页",
    dashNewTabTitle: "在当前窗口新建未分组标签页（快捷键 N）",
    dashNewTabCardTitle: "新建标签页",
    dashNewTabCardSub: "不归属分组 · 在当前窗口打开",
    dashPermBannerTitle: "浏览器原生分组权限尚未生效",
    dashPermBannerDesc:
      "请在 {extensionsUrl} 点击 TabOnce 的刷新按钮以启用原生分组名称读取与新建分组自动命名，然后刷新本页。",
    dashPermBannerDescFirefox:
      "原生标签分组需要 Firefox 140+，请在地址栏打开 about:addons 确认 TabOnce 权限后刷新本页。",
    dashPermBannerBtn: "打开扩展管理页",
    dashZombieTitle: "{count} 个闲置页",
    dashZombieDescMixed:
      "{high} 个低频可清理，其余可转稍后阅读",
    dashZombieDescFreq:
      "均为常用页面，建议转入稍后阅读",
    dashZombieViewBtn: "查看闲置页",
    dashZombieSaveAllBtn: "全部转稍后阅读",
    dashZombieCleanLowBtn: "清理 {count} 个",
    dashDupeTitle: "{groups} 组重复页",
    dashDupeDesc:
      "共 {extras} 个冗余标签，保留最早/固定页",
    dashDupeViewBtn: "查看重复页",
    dashDupeMergeBtn: "合并重复页",
    dashSuggestTitle: "{count} 个标签可自动分组",
    dashSuggestAssignPart: "{count} 组归入现有",
    dashSuggestCreatePart: "{count} 组新建分组",
    dashSuggestDesc: "{parts}",
    dashSuggestApplyAll: "一键分组",
    dashSuggestExpand: "展开详情",
    dashSuggestCollapse: "收起",
    dashSuggestAssignTo: "归入「{title}」",
    dashSuggestCreateNew: "新建「{title}」分组",
    dashSuggestCount: "{count} 个",
    dashSuggestApply: "应用",

    // Dashboard toolbar
    dashSearchPlaceholder: "搜索标题、域名、浏览器分组或端口…",
    dashFilterAll: "全部",
    dashFilterZombie: "僵尸页",
    dashFilterDupe: "重复页",
    dashViewLabel: "视图",
    dashViewBrowserGroup: "浏览器分组",
    dashViewDomain: "按域名",
    dashAutoGroupLabel: "自动分组",
    dashAutoGroupTitle:
      "自动将未分组标签归入现有分组，或为同类标签新建浏览器分组",
    dashSortLabel: "排序",
    dashSortCount: "按分组数量",
    dashSortStale: "最久未看",
    dashSortRecent: "最近访问",
    dashSortFreq: "访问频次",

    // Dashboard groups & rows
    dashGroupNewTabBtn: "新建标签页",
    dashGroupNewTabTitle: "在「{title}」中新建标签页",
    dashCollapseLeft: "收起左侧",
    dashExpandLeft: "展开左侧",
    dashUngroup: "解散",
    dashUngroupTitle: "仅移出浏览器分组，不关闭标签页",
    dashSetGroup: "设为分组",
    dashSetGroupTitle: "将未分组标签设为浏览器左侧原生分组",
    dashCloseGroup: "关闭整组",
    dashCloseGroupDisabledTitle: "组内标签页已固定或正在播放音频",
    dashZombieBadge: "{count} 僵尸",
    dashExpandMore: "展开其余 {count} 个标签页",
    dashCollapseMore: "收起部分标签",
    dashTagPinned: "固定",
    dashTagAudible: "播放中",
    dashTagPrimaryDupe: "主标签 ×{count}",
    dashTagExtraDupe: "重复冗余",
    dashTagZombieHigh: "建议关闭",
    dashTagZombieMed: "沉睡常用",
    dashMetaLastSeen: "{time}",
    dashMetaVisits: "{count} 次",
    dashMetaWindow: "窗口 {index}",
    dashRowAssignTo: "归入「{title}」",
    dashRowKeep: "保留",
    dashRowKeepTitle: "本会话不再提醒此标签页",
    dashRowLater: "稍后阅读",
    dashRowLaterTitle: "存入右侧稍后阅读清单并关闭该标签",
    dashRowClose: "关闭",
    dashEmptySearchTitle: "没有找到匹配的标签页",
    dashEmptySearchSub: "试试更换关键词，或按 Esc 清空搜索条件。",
    dashEmptyZombieTitle: "当前没有僵尸页面",
    dashEmptyZombieSub: "所有打开的标签页都在活跃状态。",
    dashEmptyDupeTitle: "当前没有重复标签页",
    dashEmptyDupeSub: "TabOnce 已帮你保持每个文档只开一次。",
    dashEmptyAllTitle: "暂无已打开的网页标签",
    dashEmptyAllSub: "保持清爽，专注手头工作。",

    // Save for Later sidebar
    dashLaterTitle: "稍后阅读",
    dashLaterClearDone: "清空已读",
    dashLaterHint: "暂存舍不得关的标签页，点击标题打开，看完点「已读」归档。",
    dashLaterEmpty: "暂无待读页面，点击任意标签页右侧「稍后阅读」即可暂存。",
    dashLaterArchive: "已读归档",
    dashLaterBtnRead: "已读",
    dashLaterBtnReadTitle: "标记为已读并移入归档",
    dashLaterBtnRestore: "还原",
    dashLaterBtnRestoreTitle: "移回待读列表",
    dashLaterRemoveAria: "删除该条稍后阅读",
    dashLaterMeta: "{host} · {time}",

    // Drag to create new Chrome Tab Group & inline edit
    dashDragNewGroupCardTitle: "新建分组",
    dashDragNewGroupCardSub: "拖入任意标签页即可创建浏览器分组",
    dashDragNewGroupDropHint: "松开新建分组",
    dashDragNewGroupFloating: "拖到此处新建分组",
    dashDragMergeNewGroupHint: "松开合并为新分组",
    dashGroupRenameTitle: "点击修改分组名或颜色",
    dashGroupRenamePlaceholder: "输入分组名称…",
    dashGroupRenameSave: "完成",
    dashToastGroupUpdated: "已更新分组「{title}」",
    dashToastGroupRenamedUntitled: "已更新分组设置",

    // Empty state 1-minute zombie undo
    dashEmptyZombieSubWithRecent:
      "所有打开的标签页都在活跃状态。1 分钟内仍可一键撤销刚刚的清理。",
    dashEmptyZombieRestoreLatest: "撤销刚刚的清理 ({count})",

    // Dashboard toast & action feedback
    dashUndoRestore: "撤销恢复",
    dashUndoGroup: "撤销分组",
    dashUndoKeep: "撤销",
    dashUndoDismissAria: "关闭提示",
    dashUndoCountdown: "{seconds}秒内可反悔",
    dashToastFocusedDemo: "演示模式：已聚焦「{title}」",
    dashToastSavedAndClosed: "已移入「稍后阅读」并关闭标签页",
    dashToastClosedOne: "已关闭「{title}」",
    dashToastClosedGroup: "已关闭「{group}」中的 {count} 个标签页",
    dashToastCleanLowZombies: "已清理 {count} 个低频僵尸页",
    dashToastSavedAllZombies: "已将 {count} 个僵尸页转入「稍后阅读」并关闭",
    dashToastMergedDupes: "已一键合并并关闭 {count} 个重复标签页",
    dashToastKeptZombie: "已本会话保留「{title}」",
    dashToastUndoKeep: "已恢复僵尸页提醒",
    dashToastRestoredOne: "已恢复「{title}」",
    dashToastRestoredMany: "已恢复 {count} 个标签页",
    dashToastAssignedGroup: "已将 {count} 个标签归入「{title}」",
    dashToastCreatedGroup: "已新建「{title}」分组（{count} 个标签）",
    dashToastAppliedAllSuggest: "已一键整理 {count} 个标签页到对应分组",
    dashToastUngrouped: "已解散「{title}」分组",
    dashToastUngroupedUndo: "已撤销刚刚的分组操作",
    dashToastAutoGroupOn: "已开启自动智能分组",
    dashToastAutoGroupOff: "已关闭自动智能分组",
    dashToastPermRequired: "请先在 {extensionsUrl} 刷新 TabOnce 扩展以启用分组权限",
    dashToastPermRequiredFirefox: "原生标签分组需要 Firefox 140+，请检查 about:addons 后重试",
    dashToastPinnedGroupErr: "部分固定标签无法加入分组，请先取消固定后再试",
    dashFallbackWeb: "网页",
    dashToastNewTabDemo: "演示模式：已新建标签页",
    dashToastNewTabGroupDemo: "演示模式：已在「{title}」中新建标签页",
    dashDragUngroupZone: "拖到此处移出分组（设为未分组）",
    dashDragDropIntoGroup: "松开移入「{title}」",
    dashDragDropUngroup: "松开移出分组",
    dashToastMovedToGroup: "已将「{title}」移入「{group}」",
    dashToastMovedUngrouped: "已将「{title}」移出分组",
    dashToastUndoMove: "已恢复原分组",
    dashUndoMove: "撤销",
    dashToastMoveErr: "无法移动该标签页（可能已固定或已关闭）",

    // Welcome page
    welcomePageTitle: "欢迎使用 TabOnce · 文档防重复与智能标签页管理",
    welcomeBadge: "Manifest V3 · 纯本地零上传",
    welcomeHeroTitle: "一个文档，只留一个标签页",
    welcomeHeroSub1:
      "从书签、聊天窗口或链接再次点开同一篇文档时，自动关闭冗余标签并丝滑切回原处。",
    welcomeHeroSub2:
      "不焦虑误杀——角落轻提示支持一键「仍要双开」，按 ⌥⇧O 随时打开总览看板。",
    welcomeDemoTabTitle: "飞书 · Q4 产品方案评审",
    welcomeDemoTabDupeTitle: "飞书 · Q4 产品方案评审?from=chat",
    welcomeDemoTabSplitTitle: "飞书 · Q4 产品方案评审（双开对照）",
    welcomeDemoBtn: "模拟重复点开文档",
    welcomeDemoBreadcrumb: "团队空间 / 产品设计 / Q4 产品方案评审",
    welcomeDemoChipInitial: "已打开 1 个标签页",
    welcomeDemoChipDetecting: "检测到重复标签页…",
    welcomeDemoChipSwitched: "已为你切回原标签页",
    welcomeDemoChipSplit: "已为你双开对照（2 个标签页）",
    welcomePlatformsHeading: "开箱即用的常用文档规则",
    welcomePlatformsDesc:
      "内置 13+ 款常用文档与协作工具，自动清洗 ?from= / utm_* 追踪参数与锚点，无需手动配置正则。",
    welcomeCard1Title: "防误杀 · 可反悔",
    welcomeCard1Desc:
      "默认帮你切回原标签，同时弹出 3 秒 Liquid Glass 轻提示，点击「仍要双开」即可立刻对照。",
    welcomeCard2Title: "纯本地 · 零上传",
    welcomeCard2Desc:
      "所有 URL 清洗、访问频次统计与分组建议均在本地浏览器内存中完成，不联网、不埋点、绝不读取网页正文内容。",
    welcomeCard3Title: "高克制 · 无打扰",
    welcomeCard3Desc:
      "不劫持新标签页，仅在重复打开链接的新标签页触发去重，保护老标签页与主动复制标签，支持站点白名单。",
    welcomeChangelogHeading: "更新日志",
    welcomeChangelogDesc: "持续打磨防误杀体验与本地标签管理能力，记录每一次版本改进。",
    welcomeMakerEyebrow: "Made with care",
    welcomeMakerHeadingPre: "更多来自 ",
    welcomeMakerHomeBtn: "访问个人主页 ↗",
    welcomeToastText: "已为你切回已打开的文档",
    welcomeToastBtn: "仍要双开",
    welcomeToastDone: "已为你打开",
  },
};

export function detectBrowserLocale() {
  try {
    if (typeof globalThis.location?.search === "string") {
      const m = globalThis.location.search.match(/[?&]lang=(en|zh)/i);
      if (m) return m[1].toLowerCase();
    }
  } catch {
    // Ignore non-browser environments
  }

  let lang = "";
  try {
    if (typeof chrome !== "undefined" && chrome.i18n?.getUILanguage) {
      lang = chrome.i18n.getUILanguage();
    }
  } catch {
    // Ignore
  }

  if (!lang && typeof navigator !== "undefined") {
    lang = navigator.language || navigator.userLanguage || "";
  }

  return /^zh\b/i.test(lang) ? "zh" : "en";
}

export function resolveLocale(setting = "auto") {
  if (setting === "zh" || setting === "en") return setting;
  return detectBrowserLocale();
}

export function t(key, params = {}, locale = resolveLocale()) {
  const dict = MESSAGES[locale] || MESSAGES.en;
  const raw = dict[key] ?? MESSAGES.en[key] ?? key;
  return String(raw).replace(/\{(\w+)\}/g, (_m, name) =>
    params[name] !== undefined && params[name] !== null ? String(params[name]) : ""
  );
}

export function applyDocumentI18n(locale = resolveLocale(), root = document) {
  if (!root) return;
  if (root === document && document.documentElement) {
    const nextLang = locale === "zh" ? "zh-CN" : "en";
    if (document.documentElement.lang !== nextLang) {
      document.documentElement.lang = nextLang;
    }
  }

  for (const el of root.querySelectorAll("[data-i18n]")) {
    const key = el.getAttribute("data-i18n");
    if (!key) continue;
    const next = t(key, {}, locale);
    if (el.textContent !== next) el.textContent = next;
  }
  for (const el of root.querySelectorAll("[data-i18n-placeholder]")) {
    const key = el.getAttribute("data-i18n-placeholder");
    if (!key) continue;
    const next = t(key, {}, locale);
    if (el.getAttribute("placeholder") !== next) {
      el.setAttribute("placeholder", next);
    }
  }
  for (const el of root.querySelectorAll("[data-i18n-title]")) {
    const key = el.getAttribute("data-i18n-title");
    if (!key) continue;
    const next = t(key, {}, locale);
    if (el.getAttribute("title") !== next) {
      el.setAttribute("title", next);
    }
  }
  for (const el of root.querySelectorAll("[data-i18n-aria-label]")) {
    const key = el.getAttribute("data-i18n-aria-label");
    if (!key) continue;
    const next = t(key, {}, locale);
    if (el.getAttribute("aria-label") !== next) {
      el.setAttribute("aria-label", next);
    }
  }
}
