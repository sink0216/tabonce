import test from "node:test";
import assert from "node:assert/strict";
import { analyzeUrl } from "../src/shared/url-normalizer.js";
import {
  classifyTabCreation,
  findDuplicateCandidate,
  isBlankOrNewTab,
  isFreshNavigationTab,
  isUserDuplicatedNavigation,
} from "../src/shared/dedup-engine.js";

const BASE_SETTINGS = {
  enabled: true,
  scope: "all",
  whitelist: [],
  toastDurationMs: 3200,
};

test("Prefers existing tab in the same window and earliest/pinned tab", () => {
  const url = "https://my.feishu.cn/docx/DocABC?from=chat";
  const currentTab = { id: 30, windowId: 2, url, incognito: false, pinned: false };
  const allTabs = [
    { id: 10, windowId: 1, url: "https://my.feishu.cn/docx/DocABC", incognito: false, pinned: true },
    { id: 20, windowId: 2, url: "https://my.feishu.cn/docx/DocABC?from=menu", incognito: false, pinned: false },
    currentTab,
  ];

  const decision = findDuplicateCandidate({
    currentTab,
    currentAnalysis: analyzeUrl(url, { scope: "all" }),
    allTabs,
    settings: BASE_SETTINGS,
  });

  assert.equal(decision.action, "switch_and_close");
  assert.equal(decision.targetTab.id, 20);
});

test("Isolates incognito tabs from normal tabs", () => {
  const url = "https://docs.google.com/document/d/Doc123/edit";
  const currentTab = { id: 2, windowId: 1, url, incognito: true, pinned: false };
  const allTabs = [
    { id: 1, windowId: 1, url, incognito: false, pinned: false },
    currentTab,
  ];

  const decision = findDuplicateCandidate({
    currentTab,
    currentAnalysis: analyzeUrl(url),
    allTabs,
    settings: BASE_SETTINGS,
  });

  assert.equal(decision.action, "noop");
  assert.equal(decision.reason, "no_duplicate");
});

test("Never closes pinned tabs or whitelisted domains or when disabled", () => {
  const url = "https://www.figma.com/design/Fig99/App";
  const analysis = analyzeUrl(url);
  const existing = { id: 1, windowId: 1, url, incognito: false, pinned: false };
  const currentTab = { id: 2, windowId: 1, url, incognito: false, pinned: true };

  assert.equal(
    findDuplicateCandidate({
      currentTab,
      currentAnalysis: analysis,
      allTabs: [existing, currentTab],
      settings: BASE_SETTINGS,
    }).reason,
    "pinned_tab"
  );

  assert.equal(
    findDuplicateCandidate({
      currentTab: { ...currentTab, pinned: false },
      currentAnalysis: analysis,
      allTabs: [existing, currentTab],
      settings: { ...BASE_SETTINGS, whitelist: ["figma.com"] },
    }).reason,
    "whitelisted"
  );

  assert.equal(
    findDuplicateCandidate({
      currentTab: { ...currentTab, pinned: false },
      currentAnalysis: analysis,
      allTabs: [existing, currentTab],
      settings: { ...BASE_SETTINGS, enabled: false },
    }).reason,
    "disabled"
  );
});

test("Respects active bypass token and ignores expired bypass token", () => {
  const url = "https://notion.so/Page-0123456789abcdef0123456789abcdef";
  const analysis = analyzeUrl(url);
  const existing = { id: 1, windowId: 1, url, incognito: false, pinned: false };
  const currentTab = { id: 2, windowId: 1, url, incognito: false, pinned: false };

  const activeBypass = findDuplicateCandidate({
    currentTab,
    currentAnalysis: analysis,
    allTabs: [existing, currentTab],
    settings: BASE_SETTINGS,
    bypassMap: { [analysis.canonicalKey]: 2000 },
    now: 1000,
  });
  assert.equal(activeBypass.action, "noop");
  assert.equal(activeBypass.reason, "bypassed");

  const expiredBypass = findDuplicateCandidate({
    currentTab,
    currentAnalysis: analysis,
    allTabs: [existing, currentTab],
    settings: BASE_SETTINGS,
    bypassMap: { [analysis.canonicalKey]: 500 },
    now: 1000,
  });
  assert.equal(expiredBypass.action, "switch_and_close");
});

test("Protects established tabs with browsing history via isFreshNavigationTab", () => {
  assert.equal(
    isFreshNavigationTab(
      { createdAt: 1000, settledOnDifferentPage: false, wasNewTab: false },
      5000
    ),
    true
  );
  assert.equal(
    isFreshNavigationTab(
      { createdAt: 1000, settledOnDifferentPage: true, wasNewTab: false },
      5000
    ),
    false
  );
  assert.equal(
    isFreshNavigationTab(
      { createdAt: 1000, settledOnDifferentPage: false, wasNewTab: true },
      60000
    ),
    true
  );
  assert.equal(
    isFreshNavigationTab(
      { createdAt: 1000, settledOnDifferentPage: false, wasNewTab: false },
      25000
    ),
    false
  );
  assert.equal(
    isFreshNavigationTab(
      {
        createdAt: 1000,
        settledOnDifferentPage: false,
        wasNewTab: false,
        isUserDuplicated: true,
      },
      1200
    ),
    false
  );
});

test("isBlankOrNewTab detects blank and browser newtab URLs", () => {
  assert.equal(isBlankOrNewTab(""), true);
  assert.equal(isBlankOrNewTab("about:blank"), true);
  assert.equal(isBlankOrNewTab("about:newtab"), true);
  assert.equal(isBlankOrNewTab("about:home"), true);
  assert.equal(isBlankOrNewTab("about:privatebrowsing"), true);
  assert.equal(isBlankOrNewTab("chrome://newtab/"), true);
  assert.equal(isBlankOrNewTab("edge://newtab"), true);
  assert.equal(isBlankOrNewTab("edge://new-tab-page/"), true);
  assert.equal(isBlankOrNewTab("chrome://new-tab-page/"), true);
  assert.equal(isBlankOrNewTab("quark://newtab/"), true);
  assert.equal(isBlankOrNewTab("quark://startpage/"), true);
  assert.equal(isBlankOrNewTab("https://my.feishu.cn/docx/DocABC"), false);
});

test("classifyTabCreation detects committed and pending+title user-duplicated tabs", () => {
  const url = "https://my.feishu.cn/docx/DocABC";

  // Active/background/pinned/multi-tab duplicate where tab.url is already committed at onCreated
  const activeSibling = {
    id: 10,
    windowId: 1,
    index: 2,
    url,
    title: "Q4 产品方案",
    incognito: false,
    pinned: false,
  };
  const committedDup = {
    id: 11,
    windowId: 1,
    index: 3,
    url,
    incognito: false,
    pinned: false,
  };
  assert.deepEqual(classifyTabCreation(committedDup, [activeSibling, committedDup]), {
    wasNewTab: false,
    isUserDuplicated: true,
    pendingDuplicateVerify: false,
    initialUrl: url,
  });

  // Pinned tab duplicated (placed after pinned tabs) with committed URL
  const pinnedSibling = {
    id: 12,
    windowId: 1,
    index: 0,
    url,
    title: "Q4 产品方案",
    incognito: false,
    pinned: true,
  };
  const pinnedDup = {
    id: 13,
    windowId: 1,
    index: 1,
    url,
    incognito: false,
    pinned: false,
  };
  assert.deepEqual(classifyTabCreation(pinnedDup, [pinnedSibling, pinnedDup]), {
    wasNewTab: false,
    isUserDuplicated: true,
    pendingDuplicateVerify: false,
    initialUrl: url,
  });

  // Pending URL + copied title next to sibling
  const pendingTitleDup = {
    id: 14,
    windowId: 1,
    index: 3,
    url: "",
    pendingUrl: url,
    title: "Q4 产品方案",
    incognito: false,
    pinned: false,
  };
  assert.deepEqual(classifyTabCreation(pendingTitleDup, [activeSibling, pendingTitleDup]), {
    wasNewTab: false,
    isUserDuplicated: true,
    pendingDuplicateVerify: false,
    initialUrl: url,
  });
});

test("classifyTabCreation marks ambiguous pending candidates for webNavigation verification and ignores non-duplicates", () => {
  const url = "https://docs.google.com/document/d/Doc123/edit";
  const sibling = {
    id: 20,
    windowId: 1,
    index: 1,
    url,
    title: "Doc123",
    incognito: false,
    pinned: false,
  };
  const pinnedSibling = {
    id: 21,
    windowId: 1,
    index: 0,
    url,
    title: "PinnedDoc",
    incognito: false,
    pinned: true,
  };

  // Adjacent tab with pendingUrl only -> pendingDuplicateVerify
  const adjacentPending = {
    id: 22,
    windowId: 1,
    index: 2,
    url: "",
    pendingUrl: url,
    incognito: false,
    pinned: false,
  };
  assert.deepEqual(classifyTabCreation(adjacentPending, [sibling, adjacentPending]), {
    wasNewTab: false,
    isUserDuplicated: false,
    pendingDuplicateVerify: true,
    initialUrl: url,
  });

  // Duplicated from pinned tab at first unpinned index (index === pinnedCount)
  const fromPinnedPending = {
    id: 23,
    windowId: 1,
    index: 1,
    url: "",
    pendingUrl: url,
    incognito: false,
    pinned: false,
  };
  assert.deepEqual(
    classifyTabCreation(fromPinnedPending, [pinnedSibling, { id: 24, windowId: 1, index: 2, url: "https://example.com", incognito: false, pinned: false }, fromPinnedPending]),
    {
      wasNewTab: false,
      isUserDuplicated: false,
      pendingDuplicateVerify: true,
      initialUrl: url,
    }
  );

  // openerTabId matches sibling
  const openerPending = {
    id: 25,
    windowId: 1,
    index: 5,
    openerTabId: 20,
    url: "",
    pendingUrl: url,
    incognito: false,
    pinned: false,
  };
  assert.deepEqual(classifyTabCreation(openerPending, [sibling, openerPending]), {
    wasNewTab: false,
    isUserDuplicated: false,
    pendingDuplicateVerify: true,
    initialUrl: url,
  });

  // New tab / blank tab -> wasNewTab: true
  assert.deepEqual(
    classifyTabCreation(
      { id: 26, windowId: 1, index: 2, url: "chrome://newtab/", incognito: false },
      [sibling]
    ),
    {
      wasNewTab: true,
      isUserDuplicated: false,
      pendingDuplicateVerify: false,
      initialUrl: "chrome://newtab/",
    }
  );

  // External app link opened not adjacent and without opener -> not user-duplicated
  assert.deepEqual(
    classifyTabCreation(
      {
        id: 27,
        windowId: 1,
        index: 4,
        url: "",
        pendingUrl: url,
        incognito: false,
      },
      [sibling]
    ),
    {
      wasNewTab: false,
      isUserDuplicated: false,
      pendingDuplicateVerify: false,
      initialUrl: url,
    }
  );

  // Incognito tab with same URL as normal sibling -> isolated, not user-duplicated
  assert.deepEqual(
    classifyTabCreation(
      {
        id: 28,
        windowId: 1,
        index: 2,
        url,
        incognito: true,
      },
      [sibling]
    ),
    {
      wasNewTab: false,
      isUserDuplicated: false,
      pendingDuplicateVerify: false,
      initialUrl: url,
    }
  );
});

test("isUserDuplicatedNavigation recognizes reload and address-bar clone transitions", () => {
  // reload on main frame -> true regardless of pendingDuplicateVerify
  assert.equal(
    isUserDuplicatedNavigation(
      { frameId: 0, transitionType: "reload", transitionQualifiers: [] },
      { wasNewTab: false, pendingDuplicateVerify: false }
    ),
    true
  );
  assert.equal(
    isUserDuplicatedNavigation(
      { frameId: 0, transitionType: "reload", transitionQualifiers: [] },
      { wasNewTab: false, pendingDuplicateVerify: true }
    ),
    true
  );

  // Cmd+L + Option+Enter on current tab (pendingDuplicateVerify && !wasNewTab && from_address_bar) -> true
  assert.equal(
    isUserDuplicatedNavigation(
      {
        frameId: 0,
        transitionType: "typed",
        transitionQualifiers: ["from_address_bar"],
      },
      { wasNewTab: false, pendingDuplicateVerify: true }
    ),
    true
  );

  // Cmd+T + paste URL (wasNewTab: true) -> false (should still deduplicate)
  assert.equal(
    isUserDuplicatedNavigation(
      {
        frameId: 0,
        transitionType: "typed",
        transitionQualifiers: ["from_address_bar"],
      },
      { wasNewTab: true, pendingDuplicateVerify: false }
    ),
    false
  );

  // auto_toplevel / link / auto_bookmark even when pendingDuplicateVerify is true -> false
  for (const transitionType of ["auto_toplevel", "link", "auto_bookmark"]) {
    assert.equal(
      isUserDuplicatedNavigation(
        { frameId: 0, transitionType, transitionQualifiers: [] },
        { wasNewTab: false, pendingDuplicateVerify: true }
      ),
      false
    );
  }

  // Subframe navigation -> false
  assert.equal(
    isUserDuplicatedNavigation(
      { frameId: 1, transitionType: "reload", transitionQualifiers: [] },
      { wasNewTab: false, pendingDuplicateVerify: true }
    ),
    false
  );
});
