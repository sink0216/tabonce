# TabOnce 隐私政策 · Privacy Policy

**生效日期 / Effective Date:** 2026-12-16  
**适用版本 / Version:** TabOnce v1.1.0+

---

## 中文版（Chinese）

### 1. 核心承诺：100% 纯本地运行，零数据上传
**TabOnce（文档防重复标签页）** 是一款完全在用户本地浏览器中运行的效率工具。我们严格遵守「数据最小化」与「纯本地隐私」原则：
- **不收集个人身份信息**：无需注册账号，不收集姓名、邮箱、手机号或任何账户凭证。
- **不上传浏览历史与网页内容**：所有 URL 规范化匹配、重复标签切回、访问频次统计、僵尸页识别及 Chrome 原生分组建议，均在您设备的本地浏览器内存中完成。
- **零外部服务器通信**：扩展程序不包含任何远程服务器接口、不加载远程代码（No Remote Code）、无任何第三方埋点或统计 SDK。
- **绝不读取网页正文**：扩展程序不会抓取、解析或存储您打开的飞书、Notion、Google Docs、Figma、GitHub 等文档的页面正文内容。
- **绝不出售或共享数据**：我们不收集您的数据，因此也绝不会向任何第三方出售、出租或共享任何用户数据。

### 2. 权限使用说明
TabOnce 仅申请实现核心功能所必需的最小浏览器权限：
- **`tabs`**：用于读取已打开标签页的 URL、标题、网站图标路径与最近访问时间，以便检测重复文档、切回原标签页并展示本地标签页总览看板。
- **`tabGroups`**：用于在本地读取和同步 Chrome 原生标签页分组的名称、颜色与折叠状态，支持在用户主动点击后归组或新建标签分组。
- **`storage`**：仅用于在本地（`chrome.storage.local` 与 `chrome.storage.session`）保存插件开关、生效范围、白名单域名、拦截计数、标签页访问频次、「稍后阅读」清单及临时撤销状态。数据仅存于您的本地浏览器，卸载插件即自动清除。
- **`scripting` + 限定文档平台的 `host_permissions`**：仅用于在切回已有文档标签页时，在目标页面角落注入轻量的「已为你切回 · 仍要双开」提示浮层（Toast），绝不读取或修改网页业务数据。
- **`webNavigation`**：仅用于辅助区分用户主动复制/克隆标签页与无意中重复打开链接的导航行为，防止误关用户主动双开对照的标签页。

### 3. 联系与反馈
如果您对本隐私政策有任何疑问，或在使用中遇到问题，可通过 Chrome 商店扩展主页的「支持 / Support」渠道或作者公开主页反馈。

---

## English Version

### 1. Core Commitment: 100% Local Execution, Zero Data Collection
**TabOnce** is a Chrome Manifest V3 productivity extension designed to prevent duplicate document tabs and help you organize open tabs locally. We strictly adhere to privacy-by-design principles:
- **No Personal Data Collected**: No account is required, and we do not collect names, email addresses, credentials, or any personally identifiable information.
- **No External Servers & No Remote Code**: All URL canonicalization, duplicate tab detection, tab activity tracking, stale-tab suggestions, and native tab-group recommendations run strictly locally inside your browser. TabOnce makes zero network requests to external servers and does not execute any remote code.
- **No Webpage Content Reading**: TabOnce never reads, scrapes, parses, or transmits the body content of your documents on Feishu/Lark, Notion, Google Docs, Figma, GitHub, or any other website.
- **No Data Selling or Sharing**: Because we do not collect or transmit your data, we never sell, rent, or transfer user data to third parties.

### 2. Permissions Justification
TabOnce requests only the minimum permissions required for its single purpose:
- **`tabs`**: Reads open tab URLs, titles, favicon URLs, and access timestamps locally to switch back to existing duplicate tabs and render the local tab overview dashboard.
- **`tabGroups`**: Reads and updates Chrome native tab groups (title, color, collapsed state) locally only when requested by the user.
- **`storage`**: Stores extension preferences, domain whitelist, local block counts, tab visit frequency, and the "Save for Later" checklist locally in `chrome.storage.local` and `chrome.storage.session`.
- **`scripting` & Scoped `host_permissions`**: Injects only the lightweight in-page undo toast overlay ("Switched to existing tab · Open Anyway") on supported document platforms; never accesses page content.
- **`webNavigation`**: Distinguishes user-initiated tab duplication (e.g., Duplicate Tab or address-bar clone) from accidental duplicate link openings to prevent false positives.

### 3. Contact
If you have any questions about this Privacy Policy, please reach out through the Support tab on the TabOnce Chrome Web Store listing.
