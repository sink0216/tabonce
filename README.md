<div align="center">

<img src="./assets/icon128.png" alt="TabOnce Logo" width="84" height="84" />

# TabOnce

### 一个文档，只留一个标签页 · 轻盈克制的浏览器标签管理扩展

从源头拦截重复打开的文档并丝滑切回，配合按需唤出的 **Liquid Glass 总览看板**、**自动智能分组**、**闲置僵尸页清理** 与 **稍后阅读**——不抢新标签页，100% 纯本地零上传。

<p>
  <a href="https://github.com/sink0216/tabonce/releases/latest">
    <img src="https://img.shields.io/badge/version-v1.3.0-0A84FF?style=flat-square" alt="Version v1.3.0" />
  </a>
  <img src="https://img.shields.io/badge/Manifest-V3-2563EB?style=flat-square" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Browsers-Chrome%20%7C%20Edge%20%7C%20Firefox%20140%2B%20%7C%20%E5%A4%B8%E5%85%8B%20PC-0F172A?style=flat-square" alt="Supported Browsers" />
  <img src="https://img.shields.io/badge/Privacy-100%25%20Local%20%C2%B7%20Zero%20Uploads-10B981?style=flat-square" alt="100% Local Privacy" />
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-64748B?style=flat-square" alt="MIT License" />
  </a>
</p>

<p>
  <strong>简体中文</strong> · <a href="./README.en.md">English</a>
</p>

<p>
  <a href="#-核心亮点">核心亮点</a> ·
  <a href="#-下载与安装">下载与安装</a> ·
  <a href="#-开箱即用的-14-文档平台">支持平台</a> ·
  <a href="#-快捷键速查">快捷键</a> ·
  <a href="#-隐私与权限透明清单">隐私承诺</a> ·
  <a href="#-本地开发与多端构建">开发构建</a>
</p>

<br />

<img src="./store-assets/zh-CN/01-dedup-toast-1280x800.png" alt="TabOnce 自动去重切回与仍要双开轻提示" width="100%" />

</div>

---

## 为什么做 TabOnce？

每天在飞书群聊、Notion 知识库、Google Docs、Figma、GitHub 之间来回切换，同一篇文档不知不觉开了四五个标签页，浏览器顶部挤成一排小图标——但很多标签管理插件要么**劫持你的新标签页**，要么**强制你学习复杂的 Workspaces 体系**，甚至把浏览记录上传到云端。

**TabOnce 选择做减法**：

- **源头少开重复页**：再点开同一篇文档时，自动关闭多余标签并瞬间切回原处；
- **存量一键精简整理**：按 `⌥⇧O`（Windows / Linux 为 `Alt+Shift+O`）随时唤出清爽总览看板，整理完即走；
- **尊重原生与绝对隐私**：保留默认新标签页、原生彩色标签分组，零服务器、零埋点、零正文读取。

---

## ✨ 核心亮点

### 01 · 防误杀、可反悔的源头防重复

- **跨链接智能识别**：自动清洗 `?from=`、`utm_*`、`?usp=` 等分享追踪参数与普通页内锚点；同时精准区分真正不同的意图（例如保留 Google Docs `/copy` 创建副本、GitHub PR `/files` 对照视角、Figma `/proto` 演示模式）。
- **3 秒轻提示，随时「仍要双开」**：自动切回原标签页后，页面角落会弹出 macOS Liquid Glass 质感轻提示（鼠标悬停可暂停倒计时），需要双开对照时点一下 **「仍要双开」** 立刻放行。
- **尊重你的主动操作**：绝不误杀已在站内浏览多步的老标签页、固定标签页，以及主动复制的标签页（如右键「复制标签页」、中键点击刷新、`Cmd+L` 后按 `Option+Enter`）。

---

### 02 · 标签页总览看板 · 自动智能分组 & 拖拽整理

<div align="center">
  <img src="./store-assets/zh-CN/02-dashboard-overview-1280x800.png" alt="TabOnce 标签页总览看板与原生分组联动" width="100%" />
</div>

<br />

- **后台自动智能分组（v1.2.0 新增）**：在弹窗或看板开启「自动智能分组」后，新打开的网页会自动归入匹配的原生分组，或为同类页面新建彩色分组；手动移出分组后会自动记忆，未切换站点前绝不强行拉回。
- **与浏览器原生分组实时联动**：支持在「浏览器分组」与「按域名」视图间切换，跨窗口按标题、域名、分组名与 `localhost` 端口秒搜；直接在看板内收起、解散、关闭整组，或在分组内一键新建标签页。
- **拖拽整理 + 行内编辑 + `⌘Z` 撤销（v1.2.0 新增）**：支持拖拽标签页跨分组移动、拖到底部落区新建分组或移出分组、拖拽两个未分组标签合并建组；点击分组标题即可直接行内改名与换色，误操作随时 `⌘Z` / `Ctrl+Z` 撤销。

---

### 03 · 闲置僵尸页智能分流 · 60 秒反悔 & 稍后阅读

<div align="center">
  <img src="./store-assets/zh-CN/03-smart-insights-1280x800.png" alt="TabOnce 僵尸页智能清理与稍后阅读" width="100%" />
</div>

<br />

- **不仅看多久没看，还看平时常不常用**：结合「上次访问时间」与「累计访问频次」，将闲置页分为 **「建议关闭」**（低频搁置）与 **「沉睡常用」**（高频但近期未看，自动保护不误删），支持 `12 小时 / 24 小时 / 3 天 / 7 天` 自定义阈值；固定标签、正在播放音频及活跃页面始终受保护。
- **60 秒撤销并还原原分组（v1.2.0 新增）**：一键清理低频僵尸页后，看板与弹窗在 1 分钟内均提供 **「撤销恢复」**，不仅恢复页面，还会自动放回原窗口并还原原来的原生分组名称与颜色。
- **内置「稍后阅读」清单**：舍不得关的长文与参考资料一键转入右侧稍后阅读，顶部显示待读数量角标，看完点击「已读」归档，彻底给标签栏松绑。

---

### 04 · 极简克制弹窗 · 不抢新标签页 · 100% 纯本地

<div align="center">
  <img src="./store-assets/zh-CN/04-popup-privacy-1280x800.png" alt="TabOnce 极简弹窗与 100% 纯本地隐私承诺" width="100%" />
</div>

<br />

- **需要时才出现**：点击扩展图标即可一键开关全局防重复、开关自动智能分组、为当前站点添加白名单、查看今日拦截统计，或一步跳进总览看板清理闲置/重复页。
- **100% 纯本地零上传**：全部 URL 清洗、访问频次记录、分组推理与稍后阅读数据均保存在本机浏览器内存中，绝不读取网页正文，不连接任何外部服务器。

---

## 🌐 下载与安装

TabOnce 采用「**主流浏览器走官方扩展商店 + 夸克 PC 走 GitHub Releases**」的分发方式，所有端共享同一套纯原生 Manifest V3 代码：

| 浏览器 | 安装渠道 | 特性完整度 | 说明 |
| :--- | :--- | :---: | :--- |
| **Chrome** | [Chrome Web Store](https://chromewebstore.google.com/detail/tabonce/ccoicbklcblhpfihmaejbgjbddkacehh) | 100% | 官方商店一键安装与自动更新 |
| **Microsoft Edge** | Microsoft Edge Add-ons *(上架审核中)* | 100% | 免费、国内直连自动更新；亦可本地运行 `npm run build:edge` 加载 |
| **Firefox (140+)** | Mozilla Add-ons (AMO) *(上架审核中)* | 100% | 原生支持 Firefox 140+ 标签组；亦可本地运行 `npm run build:firefox` 体验 |
| **夸克浏览器（PC 端）** | [GitHub Releases](https://github.com/sink0216/tabonce/releases/latest) | 100% | 下载 `tabonce-quark-v*.zip` 离线加载（手机端夸克不支持第三方扩展） |

### 夸克浏览器（PC 端）4 步安装指南

1. 前往 [**Releases 页面**](https://github.com/sink0216/tabonce/releases/latest) 下载最新的 `tabonce-quark-v*.zip` 并解压到本地文件夹（请保留解压后的文件夹不要删除）。
2. 在夸克电脑版地址栏输入并打开 `quark://extensions/`。
3. 打开页面右上角的 **「开发者模式」** 开关。
4. 点击 **「加载已解压的扩展程序」**，选择刚刚解压出的文件夹即可完成安装。

> **Firefox 用户可选提示**：Firefox MV3 默认将站点访问权限设为按需开启；核心去重、切回与原生分组均开箱即用，如需在目标文档页角落显示「仍要双开」页内浮层，可在 `about:addons` → TabOnce →「权限」中开启站点权限。

---

## 📚 开箱即用的 14+ 文档平台

除覆盖**全部普通网页**外，TabOnce 内置 14+ 现代办公与协作平台精细去重规则，零正则配置开箱即用：

| 类别 | 内置平台 | 智能识别细节 |
| :--- | :--- | :--- |
| **在线文档与知识库** | 飞书 / Lark · Notion · 语雀 · 腾讯文档 · 金山文档 · 石墨文档 · Coda | 自动清洗 `?from=`、`?ccm_open_type=`、分享追踪参数与 `#block` 锚点；识别 Notion 32 位 ID 与 `?p=` 侧栏预览 |
| **Google Workspace** | Google Docs · Sheets · Slides · Forms · Google Drive | 合并 `/edit` 与 `/view` 视图，主动保留 `/copy` 创建副本操作 |
| **设计与白板协作** | Figma · Miro | 统一 Figma `/file` 与 `/design`，保留 `/proto` 演示视图；忽略 Miro 画布视口坐标 |
| **研发与项目管理** | GitHub · Confluence · Jira · Linear | 精准识别仓库、Issue、PR 与源码文件（忽略行号锚点，保留 PR `/files` 代码对照视角） |

---

## ⌨️ 快捷键速查

| 快捷键 | 作用域 | 功能 |
| :--- | :--- | :--- |
| `⌥⇧O` / `Alt+Shift+O` | 全局（可在浏览器扩展快捷键页自定义） | 打开 / 切回 TabOnce 标签页总览看板 |
| `/` 或 `⌘K` / `Ctrl+K` | 总览看板内 | 立即聚焦搜索框（支持标题、域名、分组、端口） |
| `N` | 总览看板内 | 在当前窗口新建未分组标签页 |
| `⌘Z` / `Ctrl+Z` | 总览看板内 | 撤销最近一次分组移动 / 合并 / 清理操作 |
| `Esc` | 总览看板内 | 清空搜索词或关闭当前行内编辑 |

---

## 🔒 隐私与权限透明清单

TabOnce 严格遵守最小权限原则，完整隐私政策见 [`PRIVACY.md`](./PRIVACY.md)。

| 权限 | 用途说明 |
| :--- | :--- |
| `tabs` + `webNavigation` | 在内存中比对已打开标签页 URL，区分主动复制与意外重复链接，并在命中重复时切回原标签、关闭冗余标签 |
| `tabGroups` | 纯本地读取、同步与管理浏览器原生标签组名称、颜色与折叠状态 |
| `storage` | 仅在本地 `storage.local` / `storage.session` 保存开关偏好、域名白名单、拦截计数、活跃度与稍后阅读清单 |
| `scripting` + 限定文档平台 `host_permissions` | 仅用于在切回目标文档页后渲染角落 3 秒「仍要双开」轻提示浮层（Shadow DOM 隔离），**绝不读取或上传任何网页正文** |

---

## 🛠️ 本地开发与多端构建

零构建依赖，只需 Node.js 20+（推荐 22）即可运行全部单测与四端构建：

```bash
# 运行全部单元测试（55 项测试：URL 规则 / 去重引擎 / 自动分组 / 僵尸恢复 / 跨浏览器构建 / 发布脚本）
npm test

# 一键构建全部 4 端（Chrome / Edge / 夸克 PC / Firefox）解压目录、ZIP 与 SHA256SUMS.txt
npm run build

# 单独构建某个浏览器目标
npm run build:chrome
npm run build:edge
npm run build:quark
npm run build:firefox

# 各官方商店自动发布脚本（支持 --dry-run 本地预检）
npm run publish:cws -- --dry-run
npm run publish:edge -- --dry-run
npm run publish:amo -- --dry-run

# 重新生成 macOS Squircle 多尺寸图标（含 Edge 300×300 商店 Logo）
npm run icons
```

- **Chrome / Edge / Firefox 官方商店上架与 CI 自动发布指南**：详见 [`store-assets/CHROME-WEB-STORE-GUIDE.md`](./store-assets/CHROME-WEB-STORE-GUIDE.md) 与 [`store-assets/MULTI-STORE-GUIDE.md`](./store-assets/MULTI-STORE-GUIDE.md)。
- **品牌与欢迎页定制**：编辑 [`src/shared/brand.js`](./src/shared/brand.js) 即可自定义署名与个人主页。

---

## 🙏 开源致谢 & License

- 标签页总览看板与「稍后阅读」交互灵感参考自 MIT 开源项目 [`zarazhangrui/tab-out`](https://github.com/zarazhangrui/tab-out)，并结合 TabOnce 的 14+ 平台防重复规则、后台自动智能分组、僵尸页 60 秒撤销与 Liquid Glass 视觉体系独立重构实现。
- 本项目基于 [MIT License](./LICENSE) 开源。
