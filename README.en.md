<div align="center">

<img src="./assets/icon128.png" alt="TabOnce Logo" width="84" height="84" />

# TabOnce

### One document. One tab. Calm, local-first tab management.

Prevent duplicate document tabs at the source and organize open tabs with an on-demand **Liquid Glass Dashboard**, **Auto Smart Grouping**, **Inactive Tab Cleanup**, and **Save for Later** — without hijacking your New Tab page and with 100% local processing.

<p>
  <a href="https://github.com/sink0216/tabonce/releases/latest">
    <img src="https://img.shields.io/badge/version-v1.2.0-0A84FF?style=flat-square" alt="Version v1.2.0" />
  </a>
  <img src="https://img.shields.io/badge/Manifest-V3-2563EB?style=flat-square" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Browsers-Chrome%20%7C%20Edge%20%7C%20Firefox%20140%2B%20%7C%20Quark%20PC-0F172A?style=flat-square" alt="Supported Browsers" />
  <img src="https://img.shields.io/badge/Privacy-100%25%20Local%20%C2%B7%20Zero%20Uploads-10B981?style=flat-square" alt="100% Local Privacy" />
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-64748B?style=flat-square" alt="MIT License" />
  </a>
</p>

<p>
  <a href="./README.md">简体中文</a> · <strong>English</strong>
</p>

<p>
  <a href="#-highlights">Highlights</a> ·
  <a href="#-install">Install</a> ·
  <a href="#-14-built-in-work-platforms">Platforms</a> ·
  <a href="#-shortcuts">Shortcuts</a> ·
  <a href="#-privacy--permissions">Privacy</a> ·
  <a href="#-development--multi-browser-builds">Development</a>
</p>

<br />

<img src="./store-assets/01-dedup-toast-1280x800.png" alt="TabOnce duplicate tab prevention and Open Anyway toast" width="100%" />

</div>

---

## Why TabOnce?

Jumping between Google Docs, Notion, Figma, GitHub, and team chat leaves four copies of the same link cluttering your tab strip. Yet most tab managers either **take over your New Tab page**, force a heavy workspace model, or sync your browsing activity to external servers.

**TabOnce stays quiet and subtractive:**

- **Stop duplicates at the source:** Re-open an already open link and TabOnce closes the redundant tab and jumps straight back.
- **Organize on demand:** Press `⌥⇧O` (`Alt+Shift+O` on Windows/Linux) whenever your tab bar gets noisy, tidy up in seconds, and get back to work.
- **Native & private by design:** Keeps your default New Tab page and native browser Tab Groups, with zero telemetry and zero cloud servers.

---

## ✨ Highlights

### 01 · Forgiving Duplicate Prevention (Undo Anytime)

- **Smart URL matching:** Strips tracking parameters (`?from=`, `utm_*`, `?usp=`) and regular page anchors out of the box, while preserving genuinely distinct actions like Google Docs `/copy`, GitHub PR `/files`, and Figma `/proto`.
- **Subtle 3-second Liquid Glass toast:** Whenever TabOnce switches you back, click **"Open Anyway"** (hover to pause the countdown) to compare two copies side by side.
- **Respects intentional duplicates:** Never closes pinned tabs, established tabs with browsing history, or user-duplicated tabs (right-click Duplicate Tab, middle-click Reload, `Cmd+L` + `Option+Enter`).

---

### 02 · On-Demand Tab Dashboard · Auto Smart Grouping & Drag-and-Drop

<div align="center">
  <img src="./store-assets/02-dashboard-overview-1280x800.png" alt="TabOnce Tab Dashboard with native Tab Groups" width="100%" />
</div>

<br />

- **Auto Smart Grouping (New in v1.2.0):** Automatically places newly opened tabs into matching native Tab Groups or creates groups for related tabs — while respecting manual ungrouping so tabs you pull out stay out.
- **Real-time native Tab Groups sync:** Toggle between **Tab Groups** and **By Domain** views, search instantly across titles, domains, groups, windows, and `localhost` ports, and collapse, ungroup, or close groups directly.
- **Drag-and-drop, inline rename & `Cmd/Ctrl+Z` undo (New in v1.2.0):** Drag tabs across groups, drop onto the dock to create a new group or ungroup, merge two ungrouped tabs into a group, click any group title to rename/recolor inline, and undo anytime with `Cmd/Ctrl+Z`.

---

### 03 · Smart Inactive Tab Cleanup · 60s Undo & Save for Later

<div align="center">
  <img src="./store-assets/03-smart-insights-1280x800.png" alt="TabOnce Inactive Tab Cleanup and Save for Later" width="100%" />
</div>

<br />

- **Recency + visit frequency intelligence:** Separates truly forgotten low-visit tabs from frequently used essentials (`12h / 24h / 3d / 7d` thresholds). Active, pinned, and audio-playing tabs are always protected.
- **60-second undo with original group restore (New in v1.2.0):** Restore cleaned inactive tabs from either the Dashboard or Popup within 1 minute — recreating their original window and native Tab Group name & color.
- **Built-in Save for Later:** Park articles and docs you don't want to lose into a tidy reading list with an unread badge and archive state.

---

### 04 · Minimal Popup · Keeps Your New Tab · 100% Local

<div align="center">
  <img src="./store-assets/04-popup-privacy-1280x800.png" alt="TabOnce Minimal Popup and 100% Local Privacy" width="100%" />
</div>

<br />

- **Calm, zero-clutter controls:** Toggle duplicate guard, toggle Auto Smart Grouping, whitelist the current site in one click, check today's stats, or jump straight to the Dashboard.
- **Zero servers, zero body reading:** All URL normalization, activity tracking, and grouping logic run strictly in local browser storage and memory.

---

## 🌐 Install

| Browser | Distribution Channel | Parity | Notes |
| :--- | :--- | :---: | :--- |
| **Chrome** | [Chrome Web Store](https://chromewebstore.google.com/detail/tabonce/ccoicbklcblhpfihmaejbgjbddkacehh) | 100% | Official store install & automatic updates |
| **Microsoft Edge** | Microsoft Edge Add-ons *(Review pending)* | 100% | Free official store; or build locally via `npm run build:edge` |
| **Firefox (140+)** | Mozilla Add-ons (AMO) *(Review pending)* | 100% | Full native Tab Groups support; or build locally via `npm run build:firefox` |
| **Quark PC** | [GitHub Releases](https://github.com/sink0216/tabonce/releases/latest) | 100% | Download `tabonce-quark-v*.zip` and load unpacked at `quark://extensions/` |

---

## 📚 14+ Built-in Work Platforms

Works on **all regular web pages**, plus built-in smart normalization rules for:

| Category | Platforms | Smart Normalization |
| :--- | :--- | :--- |
| **Docs & Wikis** | Feishu / Lark · Notion · Yuque · Tencent Docs · KDocs · Shimo · Coda | Strips `?from=`, tracking params & block anchors; matches Notion 32-hex IDs including `?p=` side-peek |
| **Google Workspace** | Google Docs · Sheets · Slides · Forms · Google Drive | Unifies `/edit` and `/view` while keeping `/copy` separate |
| **Design & Boards** | Figma · Miro | Unifies Figma `/file` and `/design` while keeping `/proto` distinct; ignores Miro canvas coordinates |
| **Engineering & PM** | GitHub · Confluence · Jira · Linear | Matches repos, issues, PRs, and files (ignores line hashes, preserves PR `/files` diff view) |

---

## ⌨️ Shortcuts

| Shortcut | Scope | Action |
| :--- | :--- | :--- |
| `⌥⇧O` / `Alt+Shift+O` | Global | Open or focus the TabOnce Dashboard |
| `/` or `⌘K` / `Ctrl+K` | Dashboard | Focus instant search |
| `N` | Dashboard | Open a new ungrouped tab in current window |
| `⌘Z` / `Ctrl+Z` | Dashboard | Undo recent group move, merge, or cleanup |
| `Esc` | Dashboard | Clear search or cancel inline editing |

---

## 🔒 Privacy & Permissions

See [`PRIVACY.md`](./PRIVACY.md) for the full bilingual privacy policy.

| Permission | Purpose |
| :--- | :--- |
| `tabs` + `webNavigation` | Compare open tab URLs in memory, distinguish intentional tab duplication from accidental duplicates, switch focus, and close redundant tabs |
| `tabGroups` | Read and organize native browser Tab Groups (name, color, collapsed state) locally |
| `storage` | Store preferences, domain whitelist, local counts, activity timestamps, and Save for Later strictly in `storage.local` / `storage.session` |
| `scripting` + scoped `host_permissions` | Render only the isolated Shadow DOM "Open Anyway" toast on supported document platforms; **never reads or transmits page content** |

---

## 🛠️ Development & Multi-Browser Builds

Zero external runtime dependencies — only Node.js 20+ (22 recommended):

```bash
# Run all unit tests (55 tests)
npm test

# Build unpacked folders, ZIP archives, and SHA256SUMS.txt for all 4 browsers
npm run build

# Build a specific browser target
npm run build:chrome
npm run build:edge
npm run build:quark
npm run build:firefox

# Dry-run official store publish scripts
npm run publish:cws -- --dry-run
npm run publish:edge -- --dry-run
npm run publish:amo -- --dry-run

# Regenerate icons (including 300x300 Edge Add-ons store logo)
npm run icons
```

Store listing & CI release guides: [`store-assets/CHROME-WEB-STORE-GUIDE.md`](./store-assets/CHROME-WEB-STORE-GUIDE.md) and [`store-assets/MULTI-STORE-GUIDE.md`](./store-assets/MULTI-STORE-GUIDE.md).

---

## 🙏 Acknowledgments & License

- Dashboard and Save for Later interactions were inspired by the MIT-licensed project [`zarazhangrui/tab-out`](https://github.com/zarazhangrui/tab-out), independently re-architected with TabOnce's 14+ platform deduplication rules, Auto Smart Grouping, 60-second zombie recovery, and macOS Liquid Glass design system.
- Released under the [MIT License](./LICENSE).
