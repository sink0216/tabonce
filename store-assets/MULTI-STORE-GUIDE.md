# TabOnce · 多端官方商店上架与自动发布指南（Edge / Firefox / 夸克 PC）

> Chrome Web Store 上架步骤详见 [`CHROME-WEB-STORE-GUIDE.md`](./CHROME-WEB-STORE-GUIDE.md)。  
> 本文覆盖 **Microsoft Edge Add-ons**、**Mozilla Add-ons (Firefox AMO)** 两大免费官方商店，以及 **夸克 PC 端（GitHub Releases）** 的分发与自动发布配置。

---

## 一、分发策略总览

| 浏览器 | 官方分发渠道 | 开发者费用 | 构建产物 | 自动发布脚本 |
| :--- | :--- | :--- | :--- | :--- |
| **Chrome** | Chrome Web Store | \$5 一次性 | `tabonce-extension.zip` / `dist/tabonce-chrome-v*.zip` | `npm run publish:cws` |
| **Microsoft Edge** | Microsoft Edge Add-ons | **免费**（国内直连） | `dist/tabonce-edge-v*.zip` | `npm run publish:edge` |
| **Firefox (140+)** | Mozilla Add-ons (AMO) | **免费** | `dist/tabonce-firefox-v*.zip` | `npm run publish:amo` |
| **夸克 PC** | GitHub Releases | **免费** | `dist/tabonce-quark-v*.zip` | Push `v*.*.*` Tag 自动发布 |

先在本地运行一次全量构建生成各端压缩包：

```bash
npm run build
```

---

## 二、Microsoft Edge Add-ons 上架指南（免费、国内直连）

### 1. 注册 Partner Center 开发者账号（免费）
1. 打开 [Microsoft Partner Center · Edge 扩展后台](https://partner.microsoft.com/dashboard/microsoftedge/overview)。
2. 使用个人微软账号登录并注册 **Microsoft Edge Program**（**\$0 免费**，个人开发者即可）。

### 2. 上传扩展包（Packages）
1. 点击 **Create new extension（新建扩展）**。
2. 上传 `dist/tabonce-edge-v1.2.0.zip`。
3. 系统会自动解析 `manifest.json` 与 `_locales/en`、`_locales/zh_CN` 双语名称。

### 3. 填写商店素材与属性（Store listings & Properties）
- **Category（分类）**：`Productivity`（效率工具）
- **Privacy Policy URL**：`https://gist.github.com/sink0216/7f405aae19585eecf9df2614abfb5c1a`（复用 Chrome 商店公开 Gist，源自根目录 `PRIVACY.md`）
- **Store Logo（必填，推荐 `300×300` PNG）**：直接上传 `store-assets/edge-store-icon-300x300.png`
- **Screenshots（`1280×800` PNG，按顺序上传 4 张）**：
  - 英文站点：`store-assets/01-dedup-toast-1280x800.png` ~ `04-popup-privacy-1280x800.png`
  - 简体中文站点（`Chinese (Simplified)`）：`store-assets/zh-CN/01-dedup-toast-1280x800.png` ~ `04-popup-privacy-1280x800.png`
- **Small Promotional Tile（可选，`440×280`）**：`store-assets/promo-small-440x280.png`（中文版见 `store-assets/zh-CN/promo-small-440x280.png`）
- **详细描述（English & 简体中文）**：直接复用 [`CHROME-WEB-STORE-GUIDE.md`](./CHROME-WEB-STORE-GUIDE.md) 中的中英文详细描述（将正文里的 `Chrome` 替换为 `Edge` 即可）。

### 4. 审核备注（Notes for certification，直接复制）
```text
TabOnce is a 100% local, zero-server tab deduplication and tab management extension for Microsoft Edge.
- No login or account is required to test.
- Test deduplication: open any supported document URL (e.g. a GitHub repo/issue or public Notion/Google Doc page), then open the same URL in a new tab. TabOnce automatically closes the duplicate tab, switches back to the original tab, and shows a 3-second "Open Anyway" toast overlay.
- Test Dashboard & native Tab Groups: click the extension icon or press Alt+Shift+O to view open tabs, filter inactive/duplicate tabs, apply local grouping suggestions, or stash tabs to Save for Later.
- All processing happens strictly in local browser memory; no webpage content or user data is read or transmitted externally.
```

### 5. 配置 GitHub Actions 自动发布（Edge Publish API v1.1）
首次手动提交过审后，开启自动发布仅需 3 步：
1. 在 Partner Center 左侧进入 **Publish API** → 勾选启用 API v1.1 → 点击 **Create API credentials**，复制保存 **`Client ID`** 和 **`API Key`**。
2. 在扩展 **Extension overview** 页面复制 **`Product ID`**（一串 GUID）。
3. 在 GitHub 仓库 **Settings → Secrets and variables → Actions → Repository secrets** 添加：
   - `EDGE_PRODUCT_ID`
   - `EDGE_CLIENT_ID`
   - `EDGE_API_KEY`

---

## 三、Mozilla Add-ons（Firefox AMO）上架指南（免费）

### 1. 注册 AMO 开发者账号（免费）
1. 打开 [Firefox Add-on Developer Hub](https://addons.mozilla.org/developers/)。
2. 登录 Mozilla 账号并同意开发者协议（**\$0 免费**）。

### 2. 上传扩展包（Submit a New Add-on）
1. 选择 **On this site（上架到 AMO 公开商店）**，仅勾选 **Firefox**（Desktop，当前针对桌面端 140+）。
2. 上传 `dist/tabonce-firefox-v1.2.0.zip`（构建脚本已自动配置好 `background.scripts` + `type: "module"`、`strict_min_version: "140.0"` 与 `data_collection_permissions: { required: ["none"] }`）。
3. **是否需要提交源代码（Do You Need to Submit Source Code?）**：选择 **No**。  
   *原因：TabOnce 为纯原生未混淆、未打包压缩的 JavaScript，压缩包内即为完整可读源码，符合 Mozilla 审核规范。*
4. **License（开源协议）**：按你的仓库协议选择（如 MIT License）。

### 3. 填写商店信息与审核备注
- **Categories（分类）**：`Tabs` + `Appearance` 或 `Other`
- **Support / Privacy Policy**：填入 `https://gist.github.com/sink0216/7f405aae19585eecf9df2614abfb5c1a`（源自 `PRIVACY.md`）
- **Icon & Screenshots**：上传 `store-assets/store-icon-128x128.png` 及 4 张 `1280×800` 截图（支持添加 `zh-CN` 本地化标题与描述）。
- **Notes to Reviewers（直接复制）**：
```text
TabOnce is a 100% local Manifest V3 extension with no external servers, no telemetry, and no bundled/minified code. All source files inside the ZIP are human-readable ES modules.
- Permissions:
  * tabs & webNavigation: detect duplicate tabs by normalized URL, avoid closing intentional duplicates (reload / address-bar clone), and display open tabs in the local Dashboard.
  * tabGroups: read and manage native Firefox 140+ Tab Groups locally.
  * storage: store preferences, whitelist, local counts, and Save for Later items in storage.local / storage.session.
  * scripting + host_permissions (17 work/doc domains): inject only a Shadow DOM toast ("Switched back to existing tab · Open Anyway") after deduplicating a tab; never reads or sends page content.
- Data collection: none (declared via browser_specific_settings.gecko.data_collection_permissions.required = ["none"]).
```

### 4. 配置 GitHub Actions 自动发布（AMO API v5）
首次在 AMO 创建完扩展页面后，开启自动发布仅需 2 步：
1. 打开 [AMO Manage API Keys](https://addons.mozilla.org/developers/addon/api/key/) 生成凭证，复制 **`JWT issuer`** 与 **`JWT secret`**。
2. 在 GitHub 仓库 **Settings → Secrets and variables → Actions → Repository secrets** 添加：
   - `AMO_JWT_ISSUER`
   - `AMO_JWT_SECRET`
   *(默认扩展 ID 为 `tabonce@ashwaka.dev`，如需修改可在 Repository variables 中配置 `AMO_ADDON_ID`。)*

---

## 四、夸克浏览器 PC 端分发（GitHub Releases）

由于夸克电脑版暂无公开自助的第三方开发者商店，仓库的 GitHub Actions 工作流（`.github/workflows/publish-chrome-web-store.yml`）会在每次推送 `v*.*.*` Tag 时自动：
1. 运行全套单测并校验 Tag 与 `manifest.json` 版本号一致；
2. 自动构建 4 端扩展包；
3. 自动向已配置 Secrets 的 **Chrome Web Store / Edge Add-ons / Firefox AMO** 提审新版本；
4. 自动创建 GitHub Release，附件提供 **`tabonce-quark-v*.zip`** 与 **`SHA256SUMS-quark.txt`**，并在 Release 正文附带夸克 PC 安装步骤及三大官方商店入口。

本地发版命令：

```bash
# 1. 更新 manifest.json 版本号并本地验证
npm test && npm run build

# 2. 推送版本 Tag 触发多商店 + 夸克 GitHub Release 一键发布
git add -A
git commit -m "chore: release v1.1.1"
git tag v1.1.1
git push origin main --tags
```
