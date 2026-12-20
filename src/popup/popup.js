import { BRAND } from "../shared/brand.js";
import { hasNativeTabGroupsApi } from "../shared/browser-env.js";
import { applyDocumentI18n, resolveLocale, t } from "../shared/i18n.js";
import {
  analyzeUrl,
  isHostnameWhitelisted,
  normalizeHostname,
} from "../shared/url-normalizer.js";
import {
  DEFAULT_SETTINGS,
  createDefaultStats,
  getCleanedZombies,
  getDismissedZombies,
  getLastIntercepted,
  getSavedTabs,
  getSettings,
  getStats,
  getTabActivity,
  saveSettings,
} from "../shared/storage.js";
import { buildDashboardModel, enrichTabs } from "../shared/tab-insights.js";
import { getRecentCleanedBatch } from "../shared/zombie-recovery.js";

const hasExtensionEnv =
  typeof chrome !== "undefined" &&
  Boolean(chrome.storage?.local) &&
  Boolean(chrome.tabs?.query);

const hasTabGroupsApi = !hasExtensionEnv || hasNativeTabGroupsApi(chrome);

// 本地预览（非插件环境）下的演示状态
const demoState = {
  settings: {
    ...DEFAULT_SETTINGS,
    whitelist: [],
  },
  stats: {
    ...createDefaultStats(),
    totalBlocked: 12,
    todayBlocked: 2,
  },
  lastIntercepted: null,
  recentCleanedBatch: null,
  currentTabUrl:
    "https://docs.google.com/document/d/1UtvywExgBme4TzYpZ1Db1_DQwS0oukO-lq4jM6rZUY0/edit",
  overviewSummary: {
    totalTabs: 14,
    zombieCount: 3,
    duplicateExtraCount: 2,
    duplicateGroupCount: 2,
    savedPendingCount: 3,
  },
};

const els = {
  shell: document.getElementById("popupShell"),
  brandName: document.getElementById("brandName"),
  brandSub: document.getElementById("brandSub"),
  enabledToggle: document.getElementById("enabledToggle"),
  siteDivider: document.getElementById("siteDivider"),
  siteSection: document.getElementById("siteSection"),
  siteRow: document.getElementById("siteRow"),
  currentHost: document.getElementById("currentHost"),
  siteDesc: document.getElementById("siteDesc"),
  whitelistToggleBtn: document.getElementById("whitelistToggleBtn"),
  undoBar: document.getElementById("undoBar"),
  undoText: document.getElementById("undoText"),
  undoBtn: document.getElementById("undoBtn"),
  zombieUndoBar: document.getElementById("zombieUndoBar"),
  zombieUndoLinkBtn: document.getElementById("zombieUndoLinkBtn"),
  zombieUndoText: document.getElementById("zombieUndoText"),
  zombieUndoBtn: document.getElementById("zombieUndoBtn"),
  whitelistTrigger: document.getElementById("whitelistTrigger"),
  whitelistCount: document.getElementById("whitelistCount"),
  whitelistPanel: document.getElementById("whitelistPanel"),
  whitelistForm: document.getElementById("whitelistForm"),
  whitelistInput: document.getElementById("whitelistInput"),
  whitelistChips: document.getElementById("whitelistChips"),
  footerStat: document.getElementById("footerStat"),
  openWelcomeBtn: document.getElementById("openWelcomeBtn"),
  openDashboardBtn: document.getElementById("openDashboardBtn"),
  overviewCount: document.getElementById("overviewCount"),
  overviewSavedBadge: document.getElementById("overviewSavedBadge"),
  overviewSubRow: document.getElementById("overviewSubRow"),
  overviewDot: document.getElementById("overviewDot"),
  overviewSub: document.getElementById("overviewSub"),
  overviewQuickBtn: document.getElementById("overviewQuickBtn"),
  autoGroupToggle: document.getElementById("autoGroupToggle"),
  autoGroupDesc: document.getElementById("autoGroupDesc"),
};

let currentState = {
  settings: { ...DEFAULT_SETTINGS },
  stats: createDefaultStats(),
  lastIntercepted: null,
  recentCleanedBatch: null,
  currentHostname: "",
  overviewSummary: {
    totalTabs: 0,
    zombieCount: 0,
    duplicateExtraCount: 0,
    duplicateGroupCount: 0,
    savedPendingCount: 0,
  },
};

function hydrateBrand() {
  els.brandName.textContent = BRAND.name;
}

async function loadState() {
  if (!hasExtensionEnv) {
    const analysis = analyzeUrl(demoState.currentTabUrl, { scope: "all" });
    currentState = {
      settings: demoState.settings,
      stats: demoState.stats,
      lastIntercepted: demoState.lastIntercepted,
      recentCleanedBatch: demoState.recentCleanedBatch,
      currentHostname: analysis.displayHost,
      overviewSummary: demoState.overviewSummary,
    };
    return;
  }

  const [
    settings,
    stats,
    lastIntercepted,
    activeTabs,
    allTabs,
    activity,
    dismissedZombies,
    savedTabs,
    cleanedZombies,
  ] = await Promise.all([
    getSettings(),
    getStats(),
    getLastIntercepted(),
    chrome.tabs.query({ active: true, currentWindow: true }),
    chrome.tabs.query({}),
    getTabActivity(),
    getDismissedZombies(),
    getSavedTabs(),
    getCleanedZombies(),
  ]);

  const activeTab = activeTabs[0];
  const rawUrl = activeTab?.url || "";
  const isWebUrl = /^https?:\/\//i.test(rawUrl);
  const analysis = isWebUrl
    ? analyzeUrl(rawUrl, { scope: "all" })
    : { displayHost: "" };

  const enriched = enrichTabs(allTabs, {
    activity,
    dismissedZombies,
    zombieThresholdHours: settings.zombieThresholdHours,
  });
  const model = buildDashboardModel(enriched);
  const savedPendingCount = (savedTabs || []).filter((i) => !i.done).length;
  const recentCleanedBatch = getRecentCleanedBatch(cleanedZombies);

  currentState = {
    settings,
    stats,
    lastIntercepted,
    recentCleanedBatch,
    currentHostname: isWebUrl
      ? analysis.displayHost || normalizeHostname(rawUrl)
      : "",
    overviewSummary: {
      ...model.summary,
      savedPendingCount,
    },
  };
}

async function persistSettings(partial) {
  if (!hasExtensionEnv) {
    demoState.settings = { ...demoState.settings, ...partial };
    currentState.settings = demoState.settings;
    render();
    return;
  }
  currentState.settings = await saveSettings(partial);
  render();
}

function getCurrentLocale() {
  return resolveLocale(currentState.settings?.language || "auto");
}

function renderWhitelistChips() {
  const locale = getCurrentLocale();
  const list = currentState.settings.whitelist || [];
  els.whitelistCount.textContent = String(list.length);
  els.whitelistChips.innerHTML = "";

  if (list.length === 0) {
    const empty = document.createElement("span");
    empty.className = "chip-empty";
    empty.textContent = t("popupWhitelistEmpty", {}, locale);
    els.whitelistChips.appendChild(empty);
    return;
  }

  for (const domain of list) {
    const chip = document.createElement("span");
    chip.className = "chip";

    const label = document.createElement("span");
    label.textContent = domain;

    const removeBtn = document.createElement("button");
    removeBtn.className = "chip-remove";
    removeBtn.type = "button";
    removeBtn.setAttribute(
      "aria-label",
      t("popupWhitelistRemoveAria", { domain }, locale)
    );
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => {
      const next = list.filter((item) => item !== domain);
      persistSettings({ whitelist: next });
    });

    chip.append(label, removeBtn);
    els.whitelistChips.appendChild(chip);
  }
}

function openDashboard(hash = "") {
  if (hasExtensionEnv) {
    chrome.runtime.sendMessage({
      type: "TABONCE_OPEN_DASHBOARD",
      hash,
    });
    window.close();
  } else {
    window.open(`../dashboard/dashboard.html${hash}`, "_blank", "noopener");
  }
}

function renderOverviewEntry(locale) {
  const summary = currentState.overviewSummary || {};
  const total = summary.totalTabs || 0;
  const zombies = summary.zombieCount || 0;
  const dupGroups = summary.duplicateGroupCount || 0;
  const dupExtras = summary.duplicateExtraCount || 0;
  const savedPending = summary.savedPendingCount || 0;

  if (els.overviewCount) {
    els.overviewCount.textContent = String(total);
  }

  if (savedPending > 0) {
    els.overviewSavedBadge.hidden = false;
    els.overviewSavedBadge.textContent = t(
      "popupSavedBadge",
      { count: savedPending },
      locale
    );
  } else {
    els.overviewSavedBadge.hidden = true;
  }

  els.overviewDot.classList.remove("is-amber", "is-blue");
  els.overviewQuickBtn.classList.remove("is-amber");
  delete els.overviewQuickBtn.dataset.hash;

  if (zombies > 0) {
    if (els.overviewSubRow) els.overviewSubRow.hidden = false;
    els.overviewDot.hidden = false;
    els.overviewDot.classList.add("is-amber");
    els.overviewSub.textContent = t(
      "popupOverviewMetaZombies",
      { total, zombies },
      locale
    );
    els.overviewQuickBtn.hidden = false;
    els.overviewQuickBtn.textContent = t("popupQuickClean", {}, locale);
    els.overviewQuickBtn.dataset.hash = "#filter=zombie";
  } else if (dupExtras > 0) {
    if (els.overviewSubRow) els.overviewSubRow.hidden = false;
    els.overviewDot.hidden = false;
    els.overviewDot.classList.add("is-blue");
    els.overviewSub.textContent = t(
      "popupOverviewMetaDupes",
      { total, groups: dupGroups },
      locale
    );
    els.overviewQuickBtn.hidden = false;
    els.overviewQuickBtn.textContent = t("popupQuickMerge", {}, locale);
    els.overviewQuickBtn.dataset.hash = "#filter=duplicate";
  } else {
    if (els.overviewSubRow) els.overviewSubRow.hidden = true;
    els.overviewDot.hidden = true;
    els.overviewQuickBtn.hidden = true;
    els.overviewSub.textContent = "";
  }

  els.openDashboardBtn.classList.toggle(
    "has-quick-btn",
    Boolean(els.overviewQuickBtn.dataset.hash)
  );
}

function render() {
  const {
    settings,
    stats,
    lastIntercepted,
    recentCleanedBatch,
    currentHostname,
  } = currentState;
  const locale = getCurrentLocale();
  applyDocumentI18n(locale);

  renderOverviewEntry(locale);

  els.shell.setAttribute("data-enabled", String(Boolean(settings.enabled)));
  els.enabledToggle.checked = Boolean(settings.enabled);
  els.brandSub.textContent = settings.enabled
    ? t("popupBrandSubOn", {}, locale)
    : t("popupBrandSubOff", {}, locale);

  const autoGroupEnabled = hasTabGroupsApi && Boolean(settings.autoGroupEnabled);
  if (els.autoGroupToggle) {
    els.autoGroupToggle.checked = autoGroupEnabled;
    els.autoGroupToggle.disabled = !hasTabGroupsApi;
  }
  if (els.autoGroupDesc) {
    els.autoGroupDesc.textContent = !hasTabGroupsApi
      ? t("popupAutoGroupDescUnsupported", {}, locale)
      : autoGroupEnabled
        ? t("popupAutoGroupDescOn", {}, locale)
        : t("popupAutoGroupDescOff", {}, locale);
  }

  // 撤销条（60 秒内展示）
  const isUndoFresh =
    lastIntercepted && Date.now() - (lastIntercepted.timestamp || 0) <= 60_000;
  if (isUndoFresh) {
    els.undoBar.hidden = false;
    els.undoText.textContent = lastIntercepted.platformLabel
      ? t(
          "popupUndoPlatform",
          { platform: lastIntercepted.platformLabel },
          locale
        )
      : t("popupUndoDefault", {}, locale);
  } else {
    els.undoBar.hidden = true;
  }

  // 最近清理僵尸页撤销条（1 分钟内展示）
  if (els.zombieUndoBar) {
    if (recentCleanedBatch && recentCleanedBatch.items.length > 0) {
      els.zombieUndoBar.hidden = false;
      els.zombieUndoText.textContent = t(
        "popupZombieUndoText",
        { count: recentCleanedBatch.items.length },
        locale
      );
    } else {
      els.zombieUndoBar.hidden = true;
    }
  }

  // 当前站点快捷控制
  if (currentHostname) {
    els.siteRow.hidden = false;
    els.currentHost.textContent = currentHostname;

    const whitelisted = isHostnameWhitelisted(
      currentHostname,
      settings.whitelist
    );
    els.siteDesc.textContent = whitelisted
      ? t("popupSiteDisabled", {}, locale)
      : t("popupSiteEnabled", {}, locale);
    els.whitelistToggleBtn.textContent = whitelisted
      ? t("popupSiteBtnEnable", {}, locale)
      : t("popupSiteBtnDisable", {}, locale);
    els.whitelistToggleBtn.classList.toggle("mac-btn-blue", whitelisted);
  } else {
    els.siteRow.hidden = true;
  }

  const showSiteSection =
    !els.siteRow.hidden ||
    !els.undoBar.hidden ||
    (els.zombieUndoBar && !els.zombieUndoBar.hidden);
  els.siteSection.hidden = !showSiteSection;
  if (els.siteDivider) {
    els.siteDivider.hidden = !showSiteSection;
  }

  // 底部克制反馈文案
  els.footerStat.textContent =
    stats.todayBlocked > 0
      ? t("popupFooterToday", { count: stats.todayBlocked }, locale)
      : t("popupFooterTotal", { count: stats.totalBlocked }, locale);
  els.footerStat.title = t(
    "popupFooterTotalTitle",
    { count: stats.totalBlocked },
    locale
  );

  renderWhitelistChips();
}

function bindEvents() {
  els.enabledToggle.addEventListener("change", (e) => {
    persistSettings({ enabled: e.target.checked });
  });

  els.autoGroupToggle?.addEventListener("change", (e) => {
    if (!hasTabGroupsApi) {
      e.target.checked = false;
      return;
    }
    persistSettings({ autoGroupEnabled: e.target.checked });
  });

  els.whitelistToggleBtn.addEventListener("click", () => {
    const host = currentState.currentHostname;
    if (!host) return;
    const list = currentState.settings.whitelist || [];
    const whitelisted = isHostnameWhitelisted(host, list);
    const next = whitelisted
      ? list.filter((d) => normalizeHostname(d) !== host)
      : [...new Set([...list, host])];
    persistSettings({ whitelist: next });
  });

  els.whitelistTrigger.addEventListener("click", () => {
    const expanded = els.whitelistTrigger.getAttribute("aria-expanded") === "true";
    els.whitelistTrigger.setAttribute("aria-expanded", String(!expanded));
    els.whitelistPanel.hidden = expanded;
  });

  els.whitelistForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const cleaned = normalizeHostname(els.whitelistInput.value);
    if (!cleaned) return;
    const list = currentState.settings.whitelist || [];
    if (!list.includes(cleaned)) {
      persistSettings({ whitelist: [...list, cleaned] });
    }
    els.whitelistInput.value = "";
  });

  els.undoBtn.addEventListener("click", async () => {
    const token = currentState.lastIntercepted?.token;
    if (!token) return;
    if (!hasExtensionEnv) {
      demoState.lastIntercepted = null;
      demoState.stats.totalBlocked = Math.max(0, demoState.stats.totalBlocked - 1);
      demoState.stats.todayBlocked = Math.max(0, demoState.stats.todayBlocked - 1);
      currentState.lastIntercepted = null;
      render();
      return;
    }
    await chrome.runtime.sendMessage({
      type: "TABONCE_REOPEN_DUPLICATE",
      token,
    });
    await loadState();
    render();
  });

  els.zombieUndoLinkBtn?.addEventListener("click", () => {
    openDashboard("#filter=zombie");
  });

  els.zombieUndoBtn?.addEventListener("click", async () => {
    const batch = currentState.recentCleanedBatch;
    if (!batch || batch.items.length === 0) return;
    if (!hasExtensionEnv) {
      demoState.recentCleanedBatch = null;
      currentState.recentCleanedBatch = null;
      render();
      return;
    }
    els.zombieUndoBtn.disabled = true;
    try {
      await chrome.runtime.sendMessage({
        type: "TABONCE_RESTORE_CLEANED_ZOMBIES",
        batchId: batch.batchId,
      });
      await loadState();
      render();
    } finally {
      els.zombieUndoBtn.disabled = false;
    }
  });

  els.openDashboardBtn.addEventListener("click", (e) => {
    if (
      e.target.closest("#overviewQuickBtn") ||
      e.target.closest("#overviewSavedBadge")
    ) {
      return;
    }
    openDashboard("");
  });

  els.overviewSavedBadge.addEventListener("click", (e) => {
    e.stopPropagation();
    openDashboard("#focus=saved");
  });

  els.openDashboardBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openDashboard("");
    }
  });

  els.overviewQuickBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    openDashboard(els.overviewQuickBtn.dataset.hash || "");
  });

  els.openWelcomeBtn.addEventListener("click", () => {
    if (hasExtensionEnv) {
      chrome.tabs.create({
        url: chrome.runtime.getURL("src/welcome/welcome.html"),
        active: true,
      });
    } else {
      window.open("../welcome/welcome.html", "_blank", "noopener");
    }
  });
}

(async function init() {
  hydrateBrand();
  bindEvents();
  await loadState();
  render();
})();
