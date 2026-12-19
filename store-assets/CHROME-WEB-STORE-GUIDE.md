# TabOnce · Chrome Web Store 上架完全指南（v1.2.0）

本指南已把所有要上传的文件和每一栏可以直接复制粘贴的文案（中英双语 + 英文审核理由）全部备齐，按步骤操作即可顺利提交审核。

---

## 一、前置材料清单（已全部生成）

| 用途 | 文件路径 | 规格要求 | 说明 |
| :--- | :--- | :--- | :--- |
| 扩展程序压缩包 | `tabonce-extension.zip` | MV3 ZIP 包（含 `manifest.json`、`_locales/`、`assets/`、`src/`） | 已排除 `.DS_Store`、`tests/`、`store-assets/` 等非运行文件 |
| 商店主图标 | `store-assets/store-icon-128x128.png` | `128×128` RGBA PNG（`96×96` 主体 + `16px` 透明边距） | 商店详情页图标 |
| 截图 1（核心防重复） | `store-assets/01-dedup-toast-1280x800.png` | `1280×800` 24-bit RGB PNG（无透明通道） | 英文默认版（中文版见 `store-assets/zh-CN/`）：展示重复打开对比与「Open Anyway」轻提示 |
| 截图 2（总览看板） | `store-assets/02-dashboard-overview-1280x800.png` | `1280×800` 24-bit RGB PNG（无透明通道） | 英文默认版（中文版见 `store-assets/zh-CN/`）：展示 `⌥⇧O` 看板、智能分组与原生 Chrome 分组联动 |
| 截图 3（闲置页分流整理） | `store-assets/03-smart-insights-1280x800.png` | `1280×800` 24-bit RGB PNG（无透明通道） | 英文默认版（中文版见 `store-assets/zh-CN/`）：展示低频清理、高频常用自动保护与稍后阅读 |
| 截图 4（极简弹窗与本地隐私） | `store-assets/04-popup-privacy-1280x800.png` | `1280×800` 24-bit RGB PNG（无透明通道） | 英文默认版（中文版见 `store-assets/zh-CN/`）：展示不抢新标签页、14+ 平台与 100% 纯本地承诺 |
| 小宣传图（Small Promo） | `store-assets/promo-small-440x280.png` | `440×280` 24-bit RGB PNG（无透明通道） | 深钴蓝品牌主视觉宣传卡（英文默认版，中文版见 `store-assets/zh-CN/`） |
| 隐私政策文本 | `PRIVACY.md` | 中英双语隐私政策 | 第 4 步需托管为公开 URL（如 GitHub / Gist） |

> **双语视觉素材说明**：`store-assets/` 根目录为英文主站点素材；`store-assets/zh-CN/` 下提供对应的简体中文全套 4 张截图与小宣传图（可用于 Chrome 商店简体中文本地化 Store Listing 或国内分发渠道）。

---

## 二、第 1 步：注册 Chrome Web Store 开发者账号

1. 打开 Chrome Web Store 开发者后台：  
   https://chrome.google.com/webstore/devconsole
2. 使用你常用的 **Google 账号** 登录（建议用长期稳定的账号，避免使用一次性小号）。
3. **支付一次性注册费（\$5 USD）**：
   - 支持 **Visa / Mastercard**（国内银行双币或全币种信用卡一般可用，部分虚拟卡会风控失败）；
   - **支付时网络注意**：尽量保持网络 IP 稳定，不要频繁切换地区节点，否则容易触发 Google Payments 风控。
4. 进入后台右上角 **Account（账号设置）**：
   - 填写并验证你的 **联系邮箱**（Google 会发一封验证邮件，**必须点链接完成验证**，否则无法提交发布）；
   - 填写 **Publisher Name（发布者名称）**，例如 `Ashwaka`；
   - 选择 **Non-trader（非商业/个人开发者）** 声明（如果只提供免费个人工具，选非商业即可，无需提供营业执照与地址公示；如果后续要加付费/订阅才需要填写 Trader 信息）。

---

## 三、第 2 步：上传扩展压缩包

1. 在开发者后台首页点击右上角 **「+ New Item（新建内容）」**。
2. 上传项目根目录的 **`tabonce-extension.zip`**（版本 `1.2.0`）。
3. 上传完成后会自动解析 `manifest.json` 并跳转到左侧菜单编辑页。

---

## 四、第 3 步：填写 Store Listing（商店详情）

### 1. 基本文字信息（按语言分别填写，可直接复制）

> **为什么分开填？**：`tabonce-extension.zip` 已内置 `_locales/en` 与 `_locales/zh_CN`。上传扩展包后，Chrome Web Store 后台 **Store Listing** 页面顶部会出现**语言切换下拉框**，你可以为英文和简体中文分别填写各自的详细描述，无需把两种语言混在同一个文本框里。

#### A. `English`（默认主语言）

- **Language（语言）**：`English`（默认）
- **Title（扩展名称）**：已自动读取 `_locales/en/messages.json` 中的 `TabOnce – Smart Tab Manager & Duplicate Tab Blocker`
- **Summary（简短描述，上限 132 字符）**：已自动读取，确认保持为：
  ```text
  Prevent duplicate tabs and organize your browser with smart grouping suggestions, inactive tab detection, and Save for Later.
  ```
- **Description（详细描述，直接复制下方全部文本）**：

```text
Less clutter. More focus.

TabOnce lightens your tab bar in two ways: it stops duplicate tabs at the source, and helps you organize the tabs you already have open.

Free to use. 100% local. Your New Tab page stays yours.


1. PREVENT DUPLICATE TABS AT THE SOURCE

Click any document link as usual. If it's already open, TabOnce closes the duplicate and jumps straight back to your existing tab.

• Smart link matching: Recognizes the same document even with different tracking parameters or URL variants, while preserving intentional actions such as creating document copies or viewing code file diffs.
• Keep two copies anytime: Click "Open Anyway" in the subtle 3-second toast (hover to pause). Intentional duplicates via Chrome's Duplicate Tab or shortcuts are respected automatically.
• Works out of the box: Built-in URL matching rules for popular cloud docs, team wikis, design files, code repositories, and project trackers—plus support for regular web pages with zero regex setup.


2. ORGANIZE OPEN TABS EFFORTLESSLY

Open the on-demand dashboard from the popup or press Alt+Shift+O (⌥⇧O on Mac).

• Clear overview & instant search: View tabs by website or native Chrome Tab Group, and search across titles, domains, groups, and windows.
• Local smart grouping suggestions: Get one-click suggestions to sort ungrouped tabs into existing or new Chrome Tab Groups—all analyzed locally.
• Native Chrome Tab Group control: Collapse, ungroup, or close entire groups directly from the dashboard.
• Smart inactive tab cleanup: Combines last visit time and visit frequency to separate forgotten tabs from frequently used ones (12h / 24h / 3d / 7d thresholds). Active, pinned, and audible tabs stay protected.
• One-click duplicate merge & Save for Later: Clean up existing duplicates, stash articles in a built-in reading list with an unread badge, and undo close or group actions within 6 seconds.


3. PRIVATE & UNOBTRUSIVE BY DESIGN

• Keeps your default New Tab page and native Chrome Tab Groups
• 100% local processing — no uploads, no analytics, no webpage body reading, no external servers


ACKNOWLEDGMENTS

Dashboard and Save for Later interactions were inspired by the MIT-licensed project zarazhangrui/tab-out and independently implemented for TabOnce.
```

#### B. `Chinese (Simplified)`（简体中文，在 Store Listing 顶部切换语言添加）

- **Language（语言）**：在 Store Listing 顶部语言菜单中选择 `Chinese (Simplified)`
- **Title（扩展名称）**：已自动读取 `_locales/zh_CN/messages.json` 中的 `TabOnce · 智能标签页管理与文档防重复`
- **Summary（简短描述）**：已自动读取，确认保持为：
  ```text
  从源头防重复、精简管存量：重复文档自动切回支持双开，内置原生分组建议、闲置僵尸页提醒与稍后阅读，100% 纯本地。
  ```
- **Description（详细描述，直接复制下方全部文本）**：

```text
少一点杂乱，多一点专注。

TabOnce 从两个方面为你的标签栏减负：一边从源头阻止重复标签页产生，一边帮你精简整理已经打开的页面。

免费使用，100% 纯本地运行，不接管默认新标签页。


01 / 从源头防重复 · 一个文档，一个标签页

像往常一样点击文档链接即可。如果页面已经打开，TabOnce 会自动关闭冗余标签页，并切回原来的页面。

• 识别不同分享链接：自动去除追踪参数与链接差异，同时保留「创建文档副本」「查看代码变更对比」等独立用途链接。
• 随时支持双开对照：自动切回后右上角弹出 3 秒轻提示，点击「仍要双开」即可保留两份（悬停可暂停倒计时）；同时自动尊重右键「复制标签页」与主动双开操作。
• 开箱即用的办公文档规则：内置主流在线文档、团队知识库、设计协作、代码仓库与项目管理平台的链接去重规则，同时也支持普通网页，无需手动配置正则。


02 / 精简管存量 · 按需打开总览看板

点击扩展图标，或按 Alt+Shift+O（Mac 使用 ⌥⇧O）即可唤出标签页总览看板。

• 全景浏览与即时搜索：支持按网站域名或 Chrome 原生标签组查看，按标题、域名、分组和窗口快速检索。
• 本地智能分组建议：结合页面标题与已有分组，一键将未分组标签归入现有分组或新建分组，全部分析均在本地完成。
• 原生标签组联动：保留你的 Chrome 分组习惯，直接在看板内收起、解散或关闭整个分组。
• 智能识别闲置页面：结合上次访问时间与访问频次，区分「建议关闭」与「沉睡常用」（支持 12 小时 / 24 小时 / 3 天 / 7 天阈值），自动保护正在使用、已固定和播放声音的标签页。
• 一键合并重复与稍后阅读：清理存量重复页面；将舍不得关的页面存进内置「稍后阅读」并标记归档；关闭与分组操作均支持 6 秒撤销。


03 / 克制设计与隐私优先

• 不接管默认新标签页，采用受 macOS Liquid Glass 启发的轻盈界面，只在需要时出现
• 100% 纯本地处理——不上传浏览数据、不接入第三方追踪、不读取网页正文、不连接外部服务器


开源致谢

标签页总览与「稍后阅读」的交互设计灵感来自 MIT 开源项目 zarazhangrui/tab-out，并基于 TabOnce 独立实现。
```

### 2. 分类与视觉素材上传

- **Category（分类）**：`Productivity`（效率工具）→ 如有子分类可选 `Workflow & Planning`
- **Store Icon（商店图标）**：上传 `store-assets/store-icon-128x128.png`
- **Screenshots（截图，按顺序上传 4 张）**：
  1. `store-assets/01-dedup-toast-1280x800.png`
  2. `store-assets/02-dashboard-overview-1280x800.png`
  3. `store-assets/03-smart-insights-1280x800.png`
  4. `store-assets/04-popup-privacy-1280x800.png`
- **Small Promo Tile（小宣传图，440×280）**：上传 `store-assets/promo-small-440x280.png`
- **Official URL / Homepage URL（可选）**：若有产品官网或个人主页可填入，没有可直接留空。

---

## 五、第 4 步：填写 Privacy Practices（隐私规范，过审最关键）

Chrome 商店审核员会逐字核对这里的权限理由，请**直接复制以下英文填写**：

### 1. Single Purpose Description（单一用途描述）

```text
TabOnce helps users prevent duplicate document tabs by switching back to already-open tabs and provides an on-demand local tab overview dashboard to organize open tabs, native tab groups, stale tabs, and a local reading list.
```

### 2. Permission Justifications（权限申请理由）

- **`tabs`**：
  ```text
  Used locally to read open tab URLs, titles, favicon URLs, and access timestamps in order to detect duplicate pages, switch focus back to existing tabs, close redundant tabs, and display the local tab overview dashboard.
  ```
- **`tabGroups`**：
  ```text
  Used locally to read existing Chrome tab group metadata (title, color, collapsed state) and create, update, or ungroup tab groups only when explicitly triggered by the user inside the TabOnce dashboard.
  ```
- **`storage`**：
  ```text
  Used strictly with chrome.storage.local and chrome.storage.session to store user preferences (enabled state, scope, domain whitelist, stale threshold), local block statistics, tab visit counts, and the local "Save for Later" list.
  ```
- **`scripting`**：
  ```text
  Used only to inject a lightweight in-page toast notification ("Switched back to existing tab · Open Anyway") onto the target document tab when a duplicate tab is closed, allowing the user to undo immediately. It never reads or transmits page content.
  ```
- **`webNavigation`**：
  ```text
  Used to inspect top-frame navigation transition types (such as reload or address-bar clone) so TabOnce can distinguish user-initiated tab duplication from accidental duplicate link openings and avoid false-positive tab closures.
  ```
- **`host_permissions`（17 个文档与协作平台域名）**：
  ```text
  Scoped strictly to the supported document and collaboration platforms (Feishu/Lark, Notion, Google Docs/Drive, Figma, GitHub, Yuque, Tencent Docs, KDocs, Shimo, Atlassian, Linear, Coda, Miro) solely to render the lightweight in-page undo toast overlay when switching back to an existing document tab. TabOnce never reads webpage content or communicates with external servers.
  ```

### 3. Remote Code（是否使用远程代码）

- 选择：**`No, I am not using Remote code`**（完全准确，本扩展全部 JS 均在本地扩展包内）。

### 4. Data Usage（数据收集声明）

- 上方所有数据类型（Personally identifiable information、Web history、User activity 等）**全部不要勾选**（因为本扩展纯本地运行，没有任何数据上传至开发者服务器）。
- 勾选下方 **3 项开发者合规声明**（确认不出售数据、不用于无关用途等）。

### 5. Privacy Policy URL（隐私政策链接）

Chrome 商店要求提供一个公开可访问的隐私政策 URL（直接上传本地文件不行）。最快 1 分钟获取方法：
1. 打开 https://gist.github.com/ （登录 GitHub）；
2. 文件名填 `TabOnce-Privacy-Policy.md`，将项目根目录 [PRIVACY.md](../PRIVACY.md) 的全文复制进去；
3. 点击 **Create public gist**（创建公开 Gist）；
4. 复制浏览器地址栏中的 Gist 链接（形如 `https://gist.github.com/你的用户名/xxxxx`），粘贴到 **Privacy Policy URL** 栏即可。

*(无需公开插件源代码：单文件公开 Gist、Notion 公开页或 Cloudflare Pages 静态页均可作为隐私政策链接。)*

---

## 六、第 5 步：提交审核 & 常见问题预防

1. 在左侧 **Distribution（分发范围）** 中：
   - Visibility 选 **Public（公开）**（或仅想自己和特定链接安装可选 **Unlisted（不公开列出）**）；
   - Regions 建议勾选 **All regions**。
2. 点击右上角 **Save Draft（保存草稿）**，确认所有页签均已出现绿色对勾后点击 **Submit for Review（提交审核）**。
3. **审核周期**：通常为 **1–3 个工作日**。首次提交含 `host_permissions` 的扩展时，审核通常严谨但合理；由于我们严格限定了 17 个文档平台域名（未用 `<all_urls>`）且无远程代码，一般一次即可过审。
4. **若审核员来信询问如何演示**：可直接附上一小段本地操作录屏（打开两个相同文档触发自动切回 + 点击「仍要双开」+ 按 `Alt+Shift+O` 打开看板使用原生分组建议与稍后阅读）。

---

## 七、GitHub Actions 自动发布配置（Chrome Web Store API v2）

仓库已内置工作流 [`.github/workflows/publish-chrome-web-store.yml`](../.github/workflows/publish-chrome-web-store.yml) 与零依赖发布脚本 [`scripts/publish-cws.mjs`](../scripts/publish-cws.mjs)。推荐使用 **Google Cloud Service Account（永久有效、无需 7 天续期、无需浏览器人工点 OAuth 同意页）** 完成一次配置：

### 1. 在 Google Cloud Console 创建服务账号
1. 打开 [Google Cloud Console](https://console.cloud.google.com/)，新建或选择一个项目。
2. 搜索并启用 **Chrome Web Store API**。
3. 进入 **IAM & Admin（IAM 与管理）→ Service Accounts（服务账号）** → 点击 **Create Service Account**（无需分配额外 IAM 角色，直接完成）。
4. 点进刚创建的服务账号：
   - 复制其邮箱地址（形如 `xxx@xxx.iam.gserviceaccount.com`）；
   - 切到 **Keys（密钥）** 标签页 → **Add Key → Create new key → JSON**，下载保存 JSON 密钥文件（切勿提交到 Git）。

### 2. 在 Chrome Web Store 开发者后台绑定服务账号
1. 打开 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/)，进入左侧 **Account（账号）** 页面。
2. 在页面中找到 **Service account / API access** 区域，粘贴上面的服务账号邮箱并保存绑定。
3. 在同一页面记录你的 **Publisher ID**（一串 UUID）。

### 3. 配置 GitHub 仓库 Secrets
在 GitHub 仓库的 **Settings → Secrets and variables → Actions → Repository secrets** 中添加以下 2 个 Secret：
- `CWS_PUBLISHER_ID`：第 2 步复制的 Publisher ID
- `CWS_SERVICE_ACCOUNT_JSON`：第 1 步下载的 JSON 密钥文件全文（或 Base64 编码）

*(注：工作流默认已绑定扩展 ID `ccoicbklcblhpfihmaejbgjbddkacehh`，如需更换可在 Repository variables 中设置 `CWS_EXTENSION_ID`。)*

### 4. 日常发版流程
1. 修改 `manifest.json` 中的 `version`（必须高于线上版本，例如 `1.1.1`），并更新 `src/welcome/welcome.js` 更新日志。
2. 提交代码并推送 tag：
   ```bash
   git add -A
   git commit -m "chore: release v1.1.1"
   git tag v1.1.1
   git push origin main --tags
   ```
3. GitHub Actions 会自动运行 `npm test` → `npm run zip` → 上传新包到 Chrome Web Store 并提交审核 → 创建对应 GitHub Release 附带 zip 包。也可在 GitHub 仓库 **Actions** 页面手动触发（支持选择 `DEFAULT_PUBLISH` / `STAGED_PUBLISH` / `UPLOAD_ONLY`）。
