import { analyzeUrl, normalizeHostname } from "./url-normalizer.js";

export const ZOMBIE_THRESHOLD_OPTIONS = [
  { hours: 12, label: "12 小时" },
  { hours: 24, label: "24 小时" },
  { hours: 72, label: "3 天" },
  { hours: 168, label: "7 天" },
];

export const CHROME_GROUP_COLORS = [
  "blue",
  "yellow",
  "purple",
  "red",
  "green",
  "cyan",
  "pink",
  "orange",
  "grey",
];

const PLATFORM_LABELS = {
  zh: {
    feishu: "飞书 / Lark",
    notion: "Notion",
    gdocs: "Google Docs",
    gdrive: "Google Drive",
    figma: "Figma",
    github: "GitHub",
    yuque: "语雀",
    qqdocs: "腾讯文档",
    kdocs: "金山文档",
    shimo: "石墨文档",
    confluence: "Confluence",
    jira: "Jira",
    linear: "Linear",
    miro: "Miro",
    coda: "Coda",
  },
  en: {
    feishu: "Feishu / Lark",
    notion: "Notion",
    gdocs: "Google Docs",
    gdrive: "Google Drive",
    figma: "Figma",
    github: "GitHub",
    yuque: "Yuque",
    qqdocs: "Tencent Docs",
    kdocs: "KDocs",
    shimo: "Shimo",
    confluence: "Confluence",
    jira: "Jira",
    linear: "Linear",
    miro: "Miro",
    coda: "Coda",
  },
};

/**
 * 精确匹配的子站点/独立产品词典（优先于主域名归并规则）
 */
const EXACT_SITE_RULES = new Map([
  // Google 生态独立服务
  ["mail.google.com", { key: "host:mail.google.com", zh: "Gmail", en: "Gmail" }],
  ["calendar.google.com", { key: "host:calendar.google.com", zh: "Google 日历", en: "Google Calendar" }],
  ["meet.google.com", { key: "host:meet.google.com", zh: "Google Meet", en: "Google Meet" }],
  ["docs.google.com", { key: "platform:gdocs", zh: "Google Docs", en: "Google Docs" }],
  ["drive.google.com", { key: "platform:gdrive", zh: "Google Drive", en: "Google Drive" }],
  ["gemini.google.com", { key: "host:gemini.google.com", zh: "Gemini", en: "Gemini" }],
  ["aistudio.google.com", { key: "host:aistudio.google.com", zh: "AI Studio", en: "AI Studio" }],
  ["notebooklm.google.com", { key: "host:notebooklm.google.com", zh: "NotebookLM", en: "NotebookLM" }],
  ["colab.research.google.com", { key: "host:colab.research.google.com", zh: "Google Colab", en: "Google Colab" }],
  ["console.cloud.google.com", { key: "host:cloud.google.com", zh: "Google Cloud", en: "Google Cloud" }],
  ["cloud.google.com", { key: "host:cloud.google.com", zh: "Google Cloud", en: "Google Cloud" }],
  ["console.firebase.google.com", { key: "host:firebase.google.com", zh: "Firebase", en: "Firebase" }],
  ["firebase.google.com", { key: "host:firebase.google.com", zh: "Firebase", en: "Firebase" }],
  ["analytics.google.com", { key: "host:analytics.google.com", zh: "Google Analytics", en: "Google Analytics" }],
  ["search.google.com", { key: "host:search.google.com", zh: "Search Console", en: "Search Console" }],
  ["chromewebstore.google.com", { key: "host:chromewebstore.google.com", zh: "Chrome 商店", en: "Chrome Web Store" }],
  ["translate.google.com", { key: "host:translate.google.com", zh: "Google 翻译", en: "Google Translate" }],
  ["maps.google.com", { key: "host:maps.google.com", zh: "Google 地图", en: "Google Maps" }],
  ["scholar.google.com", { key: "host:scholar.google.com", zh: "Google 学术", en: "Google Scholar" }],
  ["play.google.com", { key: "host:play.google.com", zh: "Google Play", en: "Google Play" }],
  ["fonts.google.com", { key: "host:fonts.google.com", zh: "Google Fonts", en: "Google Fonts" }],
  ["music.youtube.com", { key: "host:music.youtube.com", zh: "YouTube Music", en: "YouTube Music" }],
  ["studio.youtube.com", { key: "host:studio.youtube.com", zh: "YouTube Studio", en: "YouTube Studio" }],

  // 腾讯 / 微信生态独立产品
  ["mp.weixin.qq.com", { key: "host:mp.weixin.qq.com", zh: "微信公众号", en: "WeChat Article" }],
  ["wx.qq.com", { key: "host:wx.qq.com", zh: "微信", en: "WeChat" }],
  ["filehelper.weixin.qq.com", { key: "host:wx.qq.com", zh: "微信", en: "WeChat" }],
  ["work.weixin.qq.com", { key: "host:work.weixin.qq.com", zh: "企业微信", en: "WeCom" }],
  ["docs.qq.com", { key: "platform:qqdocs", zh: "腾讯文档", en: "Tencent Docs" }],
  ["mail.qq.com", { key: "host:mail.qq.com", zh: "QQ 邮箱", en: "QQ Mail" }],
  ["y.qq.com", { key: "host:y.qq.com", zh: "QQ 音乐", en: "QQ Music" }],
  ["v.qq.com", { key: "host:v.qq.com", zh: "腾讯视频", en: "Tencent Video" }],
  ["weread.qq.com", { key: "host:weread.qq.com", zh: "微信读书", en: "WeRead" }],
  ["cloud.tencent.com", { key: "host:cloud.tencent.com", zh: "腾讯云", en: "Tencent Cloud" }],
  ["console.cloud.tencent.com", { key: "host:cloud.tencent.com", zh: "腾讯云", en: "Tencent Cloud" }],
  ["yuanbao.tencent.com", { key: "host:yuanbao.tencent.com", zh: "腾讯元宝", en: "Yuanbao" }],

  // 阿里 / 百度 / 网易细分产品
  ["bailian.console.aliyun.com", { key: "host:bailian.console.aliyun.com", zh: "阿里云百炼", en: "Bailian" }],
  ["qianwen.aliyun.com", { key: "host:qianwen.aliyun.com", zh: "通义千问", en: "Qwen" }],
  ["tongyi.aliyun.com", { key: "host:qianwen.aliyun.com", zh: "通义千问", en: "Qwen" }],
  ["pan.baidu.com", { key: "host:pan.baidu.com", zh: "百度网盘", en: "Baidu Pan" }],
  ["fanyi.baidu.com", { key: "host:fanyi.baidu.com", zh: "百度翻译", en: "Baidu Translate" }],
  ["baike.baidu.com", { key: "host:baike.baidu.com", zh: "百度百科", en: "Baidu Baike" }],
  ["music.163.com", { key: "host:music.163.com", zh: "网易云音乐", en: "NetEase Music" }],
  ["mail.163.com", { key: "host:mail.163.com", zh: "网易邮箱", en: "163 Mail" }],

  // 微软 / 苹果 / OpenAI / Anthropic 细分服务
  ["outlook.live.com", { key: "host:outlook.com", zh: "Outlook", en: "Outlook" }],
  ["outlook.office.com", { key: "host:outlook.com", zh: "Outlook", en: "Outlook" }],
  ["outlook.office365.com", { key: "host:outlook.com", zh: "Outlook", en: "Outlook" }],
  ["teams.microsoft.com", { key: "host:teams.microsoft.com", zh: "Teams", en: "Teams" }],
  ["portal.azure.com", { key: "host:azure.com", zh: "Azure", en: "Azure" }],
  ["azure.microsoft.com", { key: "host:azure.com", zh: "Azure", en: "Azure" }],
  ["learn.microsoft.com", { key: "host:learn.microsoft.com", zh: "Microsoft Learn", en: "Microsoft Learn" }],
  ["copilot.microsoft.com", { key: "host:copilot.microsoft.com", zh: "Copilot", en: "Copilot" }],
  ["partner.microsoft.com", { key: "host:partner.microsoft.com", zh: "Microsoft Partner", en: "Microsoft Partner" }],
  ["developer.apple.com", { key: "host:developer.apple.com", zh: "Apple Developer", en: "Apple Developer" }],
  ["appstoreconnect.apple.com", { key: "host:appstoreconnect.apple.com", zh: "App Store Connect", en: "App Store Connect" }],
  ["chat.openai.com", { key: "host:chatgpt.com", zh: "ChatGPT", en: "ChatGPT" }],
  ["platform.openai.com", { key: "host:platform.openai.com", zh: "OpenAI", en: "OpenAI" }],
  ["console.anthropic.com", { key: "host:anthropic.com", zh: "Anthropic", en: "Anthropic" }],
  ["docs.anthropic.com", { key: "host:anthropic.com", zh: "Anthropic", en: "Anthropic" }],
  ["news.ycombinator.com", { key: "host:news.ycombinator.com", zh: "Hacker News", en: "Hacker News" }],
  ["developer.mozilla.org", { key: "host:developer.mozilla.org", zh: "MDN", en: "MDN" }],
  ["jimeng.jianying.com", { key: "host:jimeng.jianying.com", zh: "即梦", en: "Jimeng" }],
]);

/**
 * 按主域名（含子域名自动归并）匹配的常见站点词典
 */
const SUFFIX_SITE_RULES = new Map([
  // 办公与协作文档（覆盖非文档路径，如工作台/云盘/主页）
  ["feishu.cn", { key: "platform:feishu", zh: "飞书 / Lark", en: "Feishu / Lark" }],
  ["larkoffice.com", { key: "platform:feishu", zh: "飞书 / Lark", en: "Feishu / Lark" }],
  ["larksuite.com", { key: "platform:feishu", zh: "飞书 / Lark", en: "Feishu / Lark" }],
  ["notion.so", { key: "platform:notion", zh: "Notion", en: "Notion" }],
  ["notion.site", { key: "platform:notion", zh: "Notion", en: "Notion" }],
  ["figma.com", { key: "platform:figma", zh: "Figma", en: "Figma" }],
  ["github.com", { key: "platform:github", zh: "GitHub", en: "GitHub" }],
  ["yuque.com", { key: "platform:yuque", zh: "语雀", en: "Yuque" }],
  ["kdocs.cn", { key: "platform:kdocs", zh: "金山文档", en: "KDocs" }],
  ["shimo.im", { key: "platform:shimo", zh: "石墨文档", en: "Shimo" }],
  ["atlassian.net", { key: "host:atlassian.net", zh: "Atlassian", en: "Atlassian" }],
  ["linear.app", { key: "platform:linear", zh: "Linear", en: "Linear" }],
  ["miro.com", { key: "platform:miro", zh: "Miro", en: "Miro" }],
  ["coda.io", { key: "platform:coda", zh: "Coda", en: "Coda" }],
  ["dingtalk.com", { key: "host:dingtalk.com", zh: "钉钉", en: "DingTalk" }],
  ["slack.com", { key: "host:slack.com", zh: "Slack", en: "Slack" }],
  ["discord.com", { key: "host:discord.com", zh: "Discord", en: "Discord" }],
  ["telegram.org", { key: "host:telegram.org", zh: "Telegram", en: "Telegram" }],
  ["flowus.cn", { key: "host:flowus.cn", zh: "FlowUs", en: "FlowUs" }],
  ["wolai.com", { key: "host:wolai.com", zh: "wolai", en: "wolai" }],
  ["airtable.com", { key: "host:airtable.com", zh: "Airtable", en: "Airtable" }],
  ["trello.com", { key: "host:trello.com", zh: "Trello", en: "Trello" }],
  ["asana.com", { key: "host:asana.com", zh: "Asana", en: "Asana" }],
  ["clickup.com", { key: "host:clickup.com", zh: "ClickUp", en: "ClickUp" }],
  ["monday.com", { key: "host:monday.com", zh: "Monday", en: "Monday" }],
  ["obsidian.md", { key: "host:obsidian.md", zh: "Obsidian", en: "Obsidian" }],

  // AI 工具
  ["chatgpt.com", { key: "host:chatgpt.com", zh: "ChatGPT", en: "ChatGPT" }],
  ["claude.ai", { key: "host:claude.ai", zh: "Claude", en: "Claude" }],
  ["deepseek.com", { key: "host:deepseek.com", zh: "DeepSeek", en: "DeepSeek" }],
  ["kimi.com", { key: "host:kimi.com", zh: "Kimi", en: "Kimi" }],
  ["kimi.moonshot.cn", { key: "host:kimi.com", zh: "Kimi", en: "Kimi" }],
  ["doubao.com", { key: "host:doubao.com", zh: "豆包", en: "Doubao" }],
  ["perplexity.ai", { key: "host:perplexity.ai", zh: "Perplexity", en: "Perplexity" }],
  ["poe.com", { key: "host:poe.com", zh: "Poe", en: "Poe" }],
  ["grok.com", { key: "host:grok.com", zh: "Grok", en: "Grok" }],
  ["midjourney.com", { key: "host:midjourney.com", zh: "Midjourney", en: "Midjourney" }],
  ["cursor.com", { key: "host:cursor.com", zh: "Cursor", en: "Cursor" }],
  ["v0.dev", { key: "host:v0.dev", zh: "v0", en: "v0" }],
  ["v0.app", { key: "host:v0.dev", zh: "v0", en: "v0" }],
  ["bolt.new", { key: "host:bolt.new", zh: "Bolt", en: "Bolt" }],
  ["lovable.dev", { key: "host:lovable.dev", zh: "Lovable", en: "Lovable" }],
  ["replit.com", { key: "host:replit.com", zh: "Replit", en: "Replit" }],
  ["openrouter.ai", { key: "host:openrouter.ai", zh: "OpenRouter", en: "OpenRouter" }],
  ["huggingface.co", { key: "host:huggingface.co", zh: "Hugging Face", en: "Hugging Face" }],
  ["civitai.com", { key: "host:civitai.com", zh: "Civitai", en: "Civitai" }],
  ["klingai.com", { key: "host:klingai.com", zh: "可灵", en: "Kling AI" }],
  ["qwen.ai", { key: "host:qwen.ai", zh: "Qwen", en: "Qwen" }],

  // 开发、云服务与 SaaS
  ["gitlab.com", { key: "host:gitlab.com", zh: "GitLab", en: "GitLab" }],
  ["gitee.com", { key: "host:gitee.com", zh: "Gitee", en: "Gitee" }],
  ["stackoverflow.com", { key: "host:stackoverflow.com", zh: "Stack Overflow", en: "Stack Overflow" }],
  ["vercel.com", { key: "host:vercel.com", zh: "Vercel", en: "Vercel" }],
  ["netlify.com", { key: "host:netlify.com", zh: "Netlify", en: "Netlify" }],
  ["cloudflare.com", { key: "host:cloudflare.com", zh: "Cloudflare", en: "Cloudflare" }],
  ["supabase.com", { key: "host:supabase.com", zh: "Supabase", en: "Supabase" }],
  ["stripe.com", { key: "host:stripe.com", zh: "Stripe", en: "Stripe" }],
  ["npmjs.com", { key: "host:npmjs.com", zh: "npm", en: "npm" }],
  ["pypi.org", { key: "host:pypi.org", zh: "PyPI", en: "PyPI" }],
  ["docker.com", { key: "host:docker.com", zh: "Docker", en: "Docker" }],
  ["aws.amazon.com", { key: "host:aws.amazon.com", zh: "AWS", en: "AWS" }],
  ["aliyun.com", { key: "host:aliyun.com", zh: "阿里云", en: "Alibaba Cloud" }],
  ["alibabacloud.com", { key: "host:aliyun.com", zh: "阿里云", en: "Alibaba Cloud" }],
  ["volcengine.com", { key: "host:volcengine.com", zh: "火山引擎", en: "Volcengine" }],
  ["sentry.io", { key: "host:sentry.io", zh: "Sentry", en: "Sentry" }],
  ["posthog.com", { key: "host:posthog.com", zh: "PostHog", en: "PostHog" }],
  ["mixpanel.com", { key: "host:mixpanel.com", zh: "Mixpanel", en: "Mixpanel" }],
  ["amplitude.com", { key: "host:amplitude.com", zh: "Amplitude", en: "Amplitude" }],
  ["datadoghq.com", { key: "host:datadoghq.com", zh: "Datadog", en: "Datadog" }],
  ["grafana.com", { key: "host:grafana.com", zh: "Grafana", en: "Grafana" }],
  ["postman.com", { key: "host:postman.com", zh: "Postman", en: "Postman" }],
  ["tailwindcss.com", { key: "host:tailwindcss.com", zh: "Tailwind CSS", en: "Tailwind CSS" }],
  ["nextjs.org", { key: "host:nextjs.org", zh: "Next.js", en: "Next.js" }],
  ["react.dev", { key: "host:react.dev", zh: "React", en: "React" }],
  ["vuejs.org", { key: "host:vuejs.org", zh: "Vue", en: "Vue" }],
  ["vitejs.dev", { key: "host:vitejs.dev", zh: "Vite", en: "Vite" }],
  ["vite.dev", { key: "host:vitejs.dev", zh: "Vite", en: "Vite" }],
  ["typescriptlang.org", { key: "host:typescriptlang.org", zh: "TypeScript", en: "TypeScript" }],
  ["python.org", { key: "host:python.org", zh: "Python", en: "Python" }],
  ["rust-lang.org", { key: "host:rust-lang.org", zh: "Rust", en: "Rust" }],
  ["go.dev", { key: "host:go.dev", zh: "Go", en: "Go" }],
  ["nodejs.org", { key: "host:nodejs.org", zh: "Node.js", en: "Node.js" }],
  ["apple.com", { key: "host:apple.com", zh: "Apple", en: "Apple" }],

  // 设计与创意
  ["canva.com", { key: "host:canva.com", zh: "Canva", en: "Canva" }],
  ["canva.cn", { key: "host:canva.com", zh: "Canva", en: "Canva" }],
  ["dribbble.com", { key: "host:dribbble.com", zh: "Dribbble", en: "Dribbble" }],
  ["behance.net", { key: "host:behance.net", zh: "Behance", en: "Behance" }],
  ["pinterest.com", { key: "host:pinterest.com", zh: "Pinterest", en: "Pinterest" }],
  ["unsplash.com", { key: "host:unsplash.com", zh: "Unsplash", en: "Unsplash" }],
  ["mobbin.com", { key: "host:mobbin.com", zh: "Mobbin", en: "Mobbin" }],
  ["framer.com", { key: "host:framer.com", zh: "Framer", en: "Framer" }],
  ["webflow.com", { key: "host:webflow.com", zh: "Webflow", en: "Webflow" }],
  ["lanhuapp.com", { key: "host:lanhuapp.com", zh: "蓝湖", en: "Lanhu" }],
  ["mastergo.com", { key: "host:mastergo.com", zh: "MasterGo", en: "MasterGo" }],
  ["js.design", { key: "host:js.design", zh: "即时设计", en: "JS Design" }],
  ["modao.cc", { key: "host:modao.cc", zh: "墨刀", en: "Modao" }],
  ["processon.com", { key: "host:processon.com", zh: "ProcessOn", en: "ProcessOn" }],

  // 内容、社媒、社区与视频
  ["youtube.com", { key: "host:youtube.com", zh: "YouTube", en: "YouTube" }],
  ["bilibili.com", { key: "host:bilibili.com", zh: "哔哩哔哩", en: "Bilibili" }],
  ["xiaohongshu.com", { key: "host:xiaohongshu.com", zh: "小红书", en: "Xiaohongshu" }],
  ["zhihu.com", { key: "host:zhihu.com", zh: "知乎", en: "Zhihu" }],
  ["douyin.com", { key: "host:douyin.com", zh: "抖音", en: "Douyin" }],
  ["tiktok.com", { key: "host:tiktok.com", zh: "TikTok", en: "TikTok" }],
  ["instagram.com", { key: "host:instagram.com", zh: "Instagram", en: "Instagram" }],
  ["facebook.com", { key: "host:facebook.com", zh: "Facebook", en: "Facebook" }],
  ["threads.net", { key: "host:threads.net", zh: "Threads", en: "Threads" }],
  ["threads.com", { key: "host:threads.net", zh: "Threads", en: "Threads" }],
  ["x.com", { key: "host:x.com", zh: "X", en: "X" }],
  ["twitter.com", { key: "host:x.com", zh: "X", en: "X" }],
  ["linkedin.com", { key: "host:linkedin.com", zh: "LinkedIn", en: "LinkedIn" }],
  ["reddit.com", { key: "host:reddit.com", zh: "Reddit", en: "Reddit" }],
  ["producthunt.com", { key: "host:producthunt.com", zh: "Product Hunt", en: "Product Hunt" }],
  ["juejin.cn", { key: "host:juejin.cn", zh: "掘金", en: "Juejin" }],
  ["csdn.net", { key: "host:csdn.net", zh: "CSDN", en: "CSDN" }],
  ["cnblogs.com", { key: "host:cnblogs.com", zh: "博客园", en: "CNBlogs" }],
  ["segmentfault.com", { key: "host:segmentfault.com", zh: "思否", en: "SegmentFault" }],
  ["jianshu.com", { key: "host:jianshu.com", zh: "简书", en: "Jianshu" }],
  ["oschina.net", { key: "host:oschina.net", zh: "开源中国", en: "OSChina" }],
  ["infoq.cn", { key: "host:infoq.cn", zh: "InfoQ", en: "InfoQ" }],
  ["infoq.com", { key: "host:infoq.cn", zh: "InfoQ", en: "InfoQ" }],
  ["sspai.com", { key: "host:sspai.com", zh: "少数派", en: "sspai" }],
  ["36kr.com", { key: "host:36kr.com", zh: "36氪", en: "36Kr" }],
  ["huxiu.com", { key: "host:huxiu.com", zh: "虎嗅", en: "Huxiu" }],
  ["woshipm.com", { key: "host:woshipm.com", zh: "人人都是产品经理", en: "WoshiPM" }],
  ["weibo.com", { key: "host:weibo.com", zh: "微博", en: "Weibo" }],
  ["weibo.cn", { key: "host:weibo.com", zh: "微博", en: "Weibo" }],
  ["douban.com", { key: "host:douban.com", zh: "豆瓣", en: "Douban" }],
  ["v2ex.com", { key: "host:v2ex.com", zh: "V2EX", en: "V2EX" }],
  ["linux.do", { key: "host:linux.do", zh: "LINUX DO", en: "LINUX DO" }],
  ["medium.com", { key: "host:medium.com", zh: "Medium", en: "Medium" }],
  ["substack.com", { key: "host:substack.com", zh: "Substack", en: "Substack" }],
  ["dev.to", { key: "host:dev.to", zh: "DEV", en: "DEV" }],
  ["wikipedia.org", { key: "host:wikipedia.org", zh: "维基百科", en: "Wikipedia" }],
  ["arxiv.org", { key: "host:arxiv.org", zh: "arXiv", en: "arXiv" }],
  ["spotify.com", { key: "host:spotify.com", zh: "Spotify", en: "Spotify" }],
  ["netflix.com", { key: "host:netflix.com", zh: "Netflix", en: "Netflix" }],
  ["twitch.tv", { key: "host:twitch.tv", zh: "Twitch", en: "Twitch" }],
  ["iqiyi.com", { key: "host:iqiyi.com", zh: "爱奇艺", en: "iQIYI" }],
  ["youku.com", { key: "host:youku.com", zh: "优酷", en: "Youku" }],
  ["toutiao.com", { key: "host:toutiao.com", zh: "今日头条", en: "Toutiao" }],
  ["xiaoyuzhoufm.com", { key: "host:xiaoyuzhoufm.com", zh: "小宇宙", en: "Xiaoyuzhou" }],

  // 搜索与工具
  ["google.com", { key: "host:google.com", zh: "Google", en: "Google" }],
  ["baidu.com", { key: "host:baidu.com", zh: "百度", en: "Baidu" }],
  ["bing.com", { key: "host:bing.com", zh: "必应", en: "Bing" }],
  ["deepl.com", { key: "host:deepl.com", zh: "DeepL", en: "DeepL" }],

  // 电商与出行生活
  ["taobao.com", { key: "host:taobao.com", zh: "淘宝", en: "Taobao" }],
  ["tmall.com", { key: "host:tmall.com", zh: "天猫", en: "Tmall" }],
  ["jd.com", { key: "host:jd.com", zh: "京东", en: "JD" }],
  ["pinduoduo.com", { key: "host:pinduoduo.com", zh: "拼多多", en: "Pinduoduo" }],
  ["1688.com", { key: "host:1688.com", zh: "1688", en: "1688" }],
  ["amazon.com", { key: "host:amazon.com", zh: "亚马逊", en: "Amazon" }],
  ["amazon.co.jp", { key: "host:amazon.com", zh: "亚马逊", en: "Amazon" }],
  ["amazon.co.uk", { key: "host:amazon.com", zh: "亚马逊", en: "Amazon" }],
  ["amazon.de", { key: "host:amazon.com", zh: "亚马逊", en: "Amazon" }],
  ["amazon.cn", { key: "host:amazon.com", zh: "亚马逊", en: "Amazon" }],
  ["ebay.com", { key: "host:ebay.com", zh: "eBay", en: "eBay" }],
  ["shopify.com", { key: "host:shopify.com", zh: "Shopify", en: "Shopify" }],
  ["ctrip.com", { key: "host:trip.com", zh: "携程", en: "Trip.com" }],
  ["trip.com", { key: "host:trip.com", zh: "携程", en: "Trip.com" }],
  ["fliggy.com", { key: "host:fliggy.com", zh: "飞猪", en: "Fliggy" }],
  ["12306.cn", { key: "host:12306.cn", zh: "12306", en: "12306" }],
  ["airbnb.com", { key: "host:airbnb.com", zh: "Airbnb", en: "Airbnb" }],
  ["airbnb.cn", { key: "host:airbnb.com", zh: "Airbnb", en: "Airbnb" }],
  ["booking.com", { key: "host:booking.com", zh: "Booking", en: "Booking" }],
  ["meituan.com", { key: "host:meituan.com", zh: "美团", en: "Meituan" }],
  ["dianping.com", { key: "host:dianping.com", zh: "大众点评", en: "Dianping" }],
  ["amap.com", { key: "host:amap.com", zh: "高德地图", en: "Amap" }],
  ["gaode.com", { key: "host:amap.com", zh: "高德地图", en: "Amap" }],
]);

const COMPOUND_TLDS = new Set([
  "com.cn",
  "net.cn",
  "org.cn",
  "gov.cn",
  "edu.cn",
  "ac.cn",
  "co.uk",
  "org.uk",
  "ac.uk",
  "co.jp",
  "ne.jp",
  "or.jp",
  "com.hk",
  "com.tw",
  "com.sg",
  "com.au",
  "co.kr",
  "com.br",
]);

const HOSTING_APP_SUFFIXES = [
  "vercel.app",
  "netlify.app",
  "github.io",
  "gitlab.io",
  "pages.dev",
  "web.app",
  "firebaseapp.com",
  "herokuapp.com",
  "onrender.com",
  "fly.dev",
  "workers.dev",
  "zeabur.app",
  "railway.app",
  "replit.app",
  "lovable.app",
  "streamlit.app",
  "hf.space",
  "surge.sh",
];

const GENERIC_SUBDOMAINS = new Set([
  "www",
  "www2",
  "m",
  "mobile",
  "wap",
  "app",
  "web",
  "portal",
  "console",
  "dashboard",
  "dash",
  "admin",
  "manage",
  "docs",
  "doc",
  "help",
  "support",
  "blog",
  "news",
  "shop",
  "store",
  "item",
  "detail",
  "search",
  "space",
  "my",
  "home",
  "account",
  "accounts",
  "studio",
  "cloud",
  "api",
  "dev",
  "test",
  "staging",
  "beta",
  "alpha",
  "preview",
  "cn",
  "en",
  "zh",
  "us",
  "eu",
  "jp",
  "global",
  "open",
  "creator",
  "partner",
  "seller",
  "merchant",
  "analytics",
  "insights",
  "mail",
  "chat",
  "forum",
  "community",
  "status",
  "pay",
  "billing",
  "auth",
  "sso",
  "login",
  "static",
  "cdn",
  "img",
  "media",
]);

const GENERIC_TITLE_SEGMENTS = new Set([
  // English generic UI / section labels
  "home",
  "homepage",
  "index",
  "welcome",
  "login",
  "log in",
  "sign in",
  "sign up",
  "register",
  "dashboard",
  "overview",
  "settings",
  "profile",
  "account",
  "search",
  "docs",
  "documentation",
  "help",
  "help center",
  "support",
  "blog",
  "news",
  "about",
  "contact",
  "pricing",
  "page",
  "untitled",
  "loading",
  "error",
  "not found",
  "new tab",
  "admin",
  "console",
  "portal",
  "app",
  "web",
  "beta",
  "alpha",
  "preview",
  "demo",
  "test",
  "dev",
  "staging",
  "prod",
  "production",
  "official",
  "official site",
  "official website",
  "main",
  "list",
  "detail",
  "details",
  "edit",
  "view",
  "create",
  "new",
  "all",
  "more",
  "guide",
  "reference",
  "api",
  "api reference",
  "changelog",
  "status",
  // Chinese generic UI / section labels
  "首页",
  "主页",
  "官网",
  "官方网站",
  "官方主页",
  "登录",
  "注册",
  "管理后台",
  "后台管理",
  "工作台",
  "控制台",
  "详情",
  "详情页",
  "列表",
  "搜索",
  "搜索结果",
  "帮助",
  "帮助中心",
  "文档",
  "文档中心",
  "开发文档",
  "设置",
  "个人中心",
  "我的",
  "全部",
  "更多",
  "加载中",
  "未命名",
  "新标签页",
  "预览",
  "测试",
  "错误",
  "页面不存在",
  "上篇",
  "下篇",
  "完整版",
  "最新",
  "合集",
]);

const PREFIX_STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "how",
  "what",
  "why",
  "when",
  "where",
  "new",
  "my",
  "all",
  "get",
  "set",
  "use",
  "using",
  "about",
  "this",
  "that",
  "with",
  "from",
  "into",
  "for",
  "关于",
  "如何",
  "什么",
  "为什么",
  "怎么",
  "新建",
  "编辑",
  "查看",
  "我的",
  "全部",
]);

const CJK_CHAR_RE = /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/;
const TITLE_UNREAD_PREFIX_RE = /^(?:\(\d+\+?\)|\[\d+\+?\]|[•●·]\s*)\s*/;
const TITLE_SEGMENT_SPLIT_RE =
  /\s+(?:\||-|—|–|·|::|_)\s+|\s*[｜—–]\s*|\s*——\s*|(?<=[\u3400-\u9fff])_(?=[\u3400-\u9fff])/;
const SERIAL_SEGMENT_RE =
  /^(?:(?:part|page|chapter|section|step|vol|volume|episode|ep|issue|pr|day|week|month|year|phase|stage|round|level|module|unit|lesson)\s*#?\d+|第[\d一二三四五六七八九十百千]+[章节回讲课篇页步集期]|v?\d+(?:\.\d+)*|[\d.\-/:]+|#\d+)$/i;
const SENTENCE_PUNCT_RE = /[!?;。！？；,，()（）【】\[\]{}<>《》]/;
const IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isIpHost(host = "") {
  return IPV4_RE.test(host) || (host.startsWith("[") && host.endsWith("]"));
}

/**
 * 提取主域名（eTLD+1），用于识别同一站点下的子域名
 */
export function getRootDomain(rawHost = "") {
  const host = normalizeHostname(rawHost);
  if (!host || isIpHost(host)) return host;
  const parts = host.split(".").filter(Boolean);
  if (parts.length <= 2) return host;
  const lastTwo = parts.slice(-2).join(".");
  if (COMPOUND_TLDS.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join(".");
  }
  return lastTwo;
}

/**
 * 查找内置可读站点规则（先精确匹配独立子产品，再按主域名后缀归并）
 */
function matchBuiltInSiteRule(rawHost, displayHost) {
  if (EXACT_SITE_RULES.has(rawHost)) return EXACT_SITE_RULES.get(rawHost);
  if (EXACT_SITE_RULES.has(displayHost)) return EXACT_SITE_RULES.get(displayHost);

  const parts = displayHost.split(".").filter(Boolean);
  for (let i = 0; i < parts.length; i += 1) {
    const candidate = parts.slice(i).join(".");
    if (SUFFIX_SITE_RULES.has(candidate)) {
      return SUFFIX_SITE_RULES.get(candidate);
    }
  }
  return null;
}

/**
 * 从主机名中提取最具辨识度的产品/品牌标识段
 */
function extractHostBrandToken(displayHost = "") {
  if (!displayHost || isIpHost(displayHost)) return "";
  const lower = displayHost.toLowerCase();

  for (const suffix of HOSTING_APP_SUFFIXES) {
    if (lower.endsWith(`.${suffix}`)) {
      const sub = lower.slice(0, -(suffix.length + 1));
      const subParts = sub.split(".").filter(Boolean);
      while (subParts.length > 1 && GENERIC_SUBDOMAINS.has(subParts[0])) {
        subParts.shift();
      }
      if (subParts[0]) return subParts[0];
    }
  }

  const parts = lower.split(".").filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];

  const lastTwo = parts.slice(-2).join(".");
  if (COMPOUND_TLDS.has(lastTwo) && parts.length >= 3) {
    parts.splice(-2, 2);
  } else {
    parts.pop();
  }

  while (parts.length > 1 && GENERIC_SUBDOMAINS.has(parts[0])) {
    parts.shift();
  }

  return parts[0] || "";
}

const KNOWN_UPPERCASE_SHORT_WORDS = new Set([
  "ai",
  "bi",
  "ui",
  "ux",
  "qa",
  "hr",
  "it",
  "db",
  "io",
  "os",
  "tv",
  "im",
  "vr",
  "ar",
  "ip",
  "pm",
  "oa",
  "pr",
  "ci",
  "cd",
]);

function humanizeWord(word = "") {
  if (!word) return "";
  const lower = word.toLowerCase();
  if (KNOWN_UPPERCASE_SHORT_WORDS.has(lower)) {
    return lower.toUpperCase();
  }
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * 将原始域名美化为可读产品名（若页面标题中出现对应品牌词则保留其大小写）
 */
export function humanizeHostname(displayHost = "", rawTitle = "") {
  const host = (displayHost || "").trim().toLowerCase();
  if (!host || isIpHost(host)) return displayHost || "";

  const token = extractHostBrandToken(host);
  if (!token) return displayHost;

  const cleanTitle = (rawTitle || "").replace(TITLE_UNREAD_PREFIX_RE, "").trim();
  if (cleanTitle) {
    const compact = token.replace(/[-_]+/g, "");
    const variants = [token];
    if (compact !== token && compact.length >= 3) {
      variants.push(compact);
    }
    if (token.includes("-") || token.includes("_")) {
      variants.push(token.replace(/[-_]+/g, " "));
    }
    for (const v of variants) {
      if (v.length < 2) continue;
      const re = new RegExp(`(?<![a-z0-9])(${escapeRegExp(v)})(?![a-z0-9])`, "i");
      const m = cleanTitle.match(re);
      if (m && m[1]) {
        return m[1].trim();
      }
    }
  }

  const words = token
    .split(/[-_]+/)
    .filter(Boolean)
    .map(humanizeWord);
  return words.join(" ") || displayHost;
}

/**
 * 校验并清洗从页面标题中提取的站点/产品名候选
 */
function cleanSiteNameCandidate(raw = "") {
  if (!raw || typeof raw !== "string") return "";
  let s = raw
    .trim()
    .replace(/^[「『"']|[」』"']$/g, "")
    .trim();
  if (!s) return "";

  // 清洗常见「官网/官方网站」尾缀，使主页与详情页站名一致
  const strippedOfficial = s.replace(/(?:官方网站|官方主页|官网)$/, "").trim();
  if (strippedOfficial.length >= 2) {
    s = strippedOfficial;
  }

  if (
    s.length < 2 ||
    /^https?:\/\//i.test(s) ||
    s.includes("/") ||
    s.includes("@") ||
    SERIAL_SEGMENT_RE.test(s) ||
    SENTENCE_PUNCT_RE.test(s)
  ) {
    return "";
  }

  const hasCjk = CJK_CHAR_RE.test(s);
  if (hasCjk) {
    if (s.length > 12) return "";
  } else {
    const words = s.split(/\s+/).filter(Boolean);
    if (s.length > 22 || words.length > 3) return "";
  }

  if (GENERIC_TITLE_SEGMENTS.has(s.toLowerCase())) {
    return "";
  }

  return s;
}

function matchesHostToken(candidate = "", hostToken = "") {
  if (!candidate || !hostToken) return false;
  const normCand = candidate.toLowerCase().replace(/[^a-z0-9]/g, "");
  const normHost = hostToken.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (normCand.length < 2 || normHost.length < 2) return false;
  return (
    normCand === normHost ||
    (normHost.length >= 4 && normCand.includes(normHost)) ||
    (normCand.length >= 4 && normHost.includes(normCand))
  );
}

/**
 * 解析单条标签页标题的首尾站点/品牌候选段
 */
function extractTitleSiteCandidates(rawTitle = "", displayHost = "") {
  const cleanedTitle = (rawTitle || "")
    .replace(TITLE_UNREAD_PREFIX_RE, "")
    .trim();
  if (!cleanedTitle) {
    return { trailing: "", leading: "", hostMatchedLeading: false, hostMatchedTrailing: false };
  }

  const hostToken = extractHostBrandToken(displayHost);
  const segments = cleanedTitle
    .split(TITLE_SEGMENT_SPLIT_RE)
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length >= 2) {
    const firstRaw = segments[0];
    const lastRaw = segments[segments.length - 1];
    const trailing = firstRaw.length >= 2 ? cleanSiteNameCandidate(lastRaw) : "";
    const leading = lastRaw.length >= 2 ? cleanSiteNameCandidate(firstRaw) : "";
    return {
      trailing,
      leading,
      hostMatchedLeading: matchesHostToken(leading, hostToken),
      hostMatchedTrailing: matchesHostToken(trailing, hostToken),
    };
  }

  // 兼容「Brand: Page Title」或「产品名：页面标题」格式
  const colonMatch = cleanedTitle.match(/^([^:：]{2,18})[:：]\s+\S+/);
  if (colonMatch) {
    const leading = cleanSiteNameCandidate(colonMatch[1]);
    return {
      trailing: "",
      leading,
      hostMatchedLeading: matchesHostToken(leading, hostToken),
      hostMatchedTrailing: false,
    };
  }

  return { trailing: "", leading: "", hostMatchedLeading: false, hostMatchedTrailing: false };
}

/**
 * 从单条页面标题自动推断可读站点/产品名（仅在有明确结构信号时返回）
 */
export function extractSiteNameFromTitle(rawTitle = "", displayHost = "") {
  const { trailing, leading, hostMatchedLeading, hostMatchedTrailing } =
    extractTitleSiteCandidates(rawTitle, displayHost);

  if (hostMatchedTrailing && trailing) return trailing;
  if (hostMatchedLeading && leading) return leading;
  if (trailing) return trailing;
  return "";
}

/**
 * 跨多条标签页提取共识站点/产品名（适配公司内网、SaaS 与小众网站）
 */
export function extractConsensusSiteName(tabs = []) {
  const validTabs = (tabs || []).filter(Boolean);
  if (validTabs.length < 2) return "";

  const stats = new Map();
  const distinctTitleBrands = new Set();
  let lastSingleBrand = "";

  for (const tab of validTabs) {
    const title = tab.rawTitle || tab.title || tab.cleanTitle || "";
    const host = tab.displayHost || "";
    const cands = extractTitleSiteCandidates(title, host);
    const seenInTab = new Set();

    const record = (cand, { isTrailing = false, isHostMatch = false } = {}) => {
      if (!cand) return;
      const key = cand.toLowerCase();
      if (seenInTab.has(key)) return;
      seenInTab.add(key);
      const prev = stats.get(key) || {
        label: cand,
        count: 0,
        trailingCount: 0,
        hostMatchCount: 0,
      };
      prev.count += 1;
      if (isTrailing) prev.trailingCount += 1;
      if (isHostMatch) prev.hostMatchCount += 1;
      stats.set(key, prev);
    };

    record(cands.trailing, {
      isTrailing: true,
      isHostMatch: cands.hostMatchedTrailing,
    });
    record(cands.leading, {
      isTrailing: false,
      isHostMatch: cands.hostMatchedLeading,
    });

    const single = tab.titleSiteName || extractSiteNameFromTitle(title, host);
    if (single) {
      distinctTitleBrands.add(single.toLowerCase());
      lastSingleBrand = single;
    }
  }

  const ranked = Array.from(stats.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (b.hostMatchCount !== a.hostMatchCount) {
      return b.hostMatchCount - a.hostMatchCount;
    }
    if (b.trailingCount !== a.trailingCount) {
      return b.trailingCount - a.trailingCount;
    }
    return a.label.length - b.label.length;
  });

  if (ranked.length > 0 && ranked[0].count >= 2) {
    const top = ranked[0];
    const hasMajority = top.count * 2 >= validTabs.length;
    const clearlyAhead =
      ranked.length === 1 || top.count > ranked[1].count || top.trailingCount > 0;
    if (hasMajority || clearlyAhead) {
      return top.label;
    }
  }

  // 若仅有唯一无冲突的标题站名（例如部分页面无尾缀，其余页面有同一站名尾缀）
  if (distinctTitleBrands.size === 1 && lastSingleBrand) {
    return lastSingleBrand;
  }

  // 兜底：检查多条无分隔符标题的共同前缀词（如「北斗数据 流量看板」「北斗数据 留存分析」）
  const prefixCounts = new Map();
  for (const tab of validTabs) {
    const raw = (tab.cleanTitle || tab.rawTitle || tab.title || "")
      .replace(TITLE_UNREAD_PREFIX_RE, "")
      .trim();
    if (!raw) continue;
    const parts = raw.split(/\s+/).filter(Boolean);
    if (parts.length < 2) continue;
    const first = cleanSiteNameCandidate(parts[0]);
    if (!first || PREFIX_STOPWORDS.has(first.toLowerCase())) continue;
    const key = first.toLowerCase();
    const prev = prefixCounts.get(key) || { label: first, count: 0 };
    prev.count += 1;
    prefixCounts.set(key, prev);
  }

  const topPrefix = Array.from(prefixCounts.values()).sort(
    (a, b) => b.count - a.count
  )[0];
  if (
    topPrefix &&
    topPrefix.count >= 2 &&
    topPrefix.count * 2 >= validTabs.length
  ) {
    return topPrefix.label;
  }

  return "";
}

const TITLE_NOISE_SUFFIXES = [
  " - Google Docs",
  " - Google Sheets",
  " - Google Slides",
  " - Google Forms",
  " - Google Drive",
  " - 飞书云文档",
  " - 飞书文档",
  " - Lark Docs",
  " - YouTube",
  " - 知乎",
  " - 哔哩哔哩",
  " - bilibili",
  " - 掘金",
  " - 语雀",
  " · GitHub",
  " - GitHub",
  " | Notion",
  " | Figma",
  " — Mozilla",
  " - Stack Overflow",
  " - Google 搜索",
  " - Google Search",
];

const LOCALHOST_NAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]"]);

/**
 * 判断标签页是否为真实网页（排除浏览器内置页与扩展页面）
 */
export function isRealWebTab(tab) {
  const url = tab?.url || tab?.pendingUrl || "";
  if (!url) return false;
  return (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("file://")
  );
}

/**
 * 识别常见高频站点的主页/信息流入口（绝不误伤具体文档、帖子、Issue 或 PR）
 */
export function isHomepageTab(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return false;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return false;

  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const path = (u.pathname || "/").replace(/\/+$/, "") || "/";

  // 飞书工作台 / 云盘主页
  if (
    host === "feishu.cn" ||
    host.endsWith(".feishu.cn") ||
    host === "larkoffice.com" ||
    host.endsWith(".larkoffice.com") ||
    host === "larksuite.com" ||
    host.endsWith(".larksuite.com")
  ) {
    return (
      path === "/" ||
      path === "/drive/home" ||
      path === "/next/messenger" ||
      path.startsWith("/drive/folder")
    );
  }

  if (host === "mail.google.com") {
    const hash = u.hash || "";
    return (
      path.startsWith("/mail") &&
      (hash === "" || hash === "#inbox" || hash === "#starred" || hash === "#sent")
    );
  }

  if (host === "github.com") {
    return (
      path === "/" ||
      path === "/dashboard" ||
      path === "/notifications" ||
      path === "/explore" ||
      path === "/pulls" ||
      path === "/issues"
    );
  }

  if (host === "x.com" || host === "twitter.com") {
    return path === "/" || path === "/home" || path === "/notifications";
  }

  if (host === "youtube.com") {
    return path === "/" || path === "/feed/subscriptions" || path === "/feed/explore";
  }

  if (host === "bilibili.com") {
    return path === "/" || path === "/v/popular";
  }

  if (host === "xiaohongshu.com") {
    return path === "/" || path === "/explore";
  }

  if (host === "zhihu.com") {
    return path === "/" || path === "/follow" || path === "/hot";
  }

  if (host === "linkedin.com") {
    return path === "/" || path === "/feed";
  }

  if (host === "chatgpt.com" || host === "chat.openai.com" || host === "claude.ai") {
    return path === "/" || path === "/new";
  }

  if (host === "gemini.google.com") {
    return path === "/" || path === "/app";
  }

  if (host === "google.com" || host === "baidu.com") {
    return path === "/";
  }

  if (host === "v2ex.com" || host === "news.ycombinator.com") {
    return path === "/";
  }

  return false;
}

/**
 * 计算标签页的友好分组键与可读展示信息：
 * 1) 内置协作平台与常见站点词典（自动归并同站子域名）
 * 2) 从页面标题自动提取站名/产品名（适配公司内网与小众站）
 * 3) 原始域名清洗美化兜底
 */
export function getFriendlyGroupInfo(rawUrl, analysis, locale = "zh", rawTitle = "") {
  const isEn = locale === "en";
  if (!rawUrl) {
    return {
      groupKey: "other",
      groupLabel: isEn ? "Other" : "其他网页",
      displayHost: "",
      rootDomain: "",
      port: "",
      isLocalhost: false,
      isKnownSite: true,
      titleSiteName: "",
    };
  }

  let urlObj = null;
  try {
    urlObj = new URL(rawUrl);
  } catch {
    return {
      groupKey: "other",
      groupLabel: isEn ? "Other" : "其他网页",
      displayHost: "",
      rootDomain: "",
      port: "",
      isLocalhost: false,
      isKnownSite: true,
      titleSiteName: "",
    };
  }

  if (urlObj.protocol === "file:") {
    return {
      groupKey: "local-files",
      groupLabel: isEn ? "Local Files" : "本地文件",
      displayHost: "file://",
      rootDomain: "",
      port: "",
      isLocalhost: false,
      isKnownSite: true,
      titleSiteName: "",
    };
  }

  const rawHost = urlObj.hostname.toLowerCase();
  const displayHost = normalizeHostname(rawHost) || rawHost;
  const rootDomain = getRootDomain(displayHost);
  const port = urlObj.port || "";

  if (LOCALHOST_NAMES.has(rawHost) || LOCALHOST_NAMES.has(displayHost)) {
    return {
      groupKey: "localhost",
      groupLabel: isEn ? "Local Dev (localhost)" : "本地开发 (localhost)",
      displayHost: port ? `${displayHost}:${port}` : displayHost,
      rootDomain: "localhost",
      port,
      isLocalhost: true,
      isKnownSite: true,
      titleSiteName: "",
    };
  }

  if (analysis?.isDocPlatform && analysis.platform) {
    const labelMap = isEn ? PLATFORM_LABELS.en : PLATFORM_LABELS.zh;
    return {
      groupKey: `platform:${analysis.platform}`,
      groupLabel: labelMap[analysis.platform] || analysis.platformLabel || displayHost,
      displayHost,
      rootDomain,
      port,
      isLocalhost: false,
      isKnownSite: true,
      titleSiteName: "",
    };
  }

  const builtIn = matchBuiltInSiteRule(rawHost, displayHost);
  if (builtIn) {
    return {
      groupKey: builtIn.key,
      groupLabel: isEn ? builtIn.en : builtIn.zh,
      displayHost,
      rootDomain,
      port,
      isLocalhost: false,
      isKnownSite: true,
      titleSiteName: "",
    };
  }

  const titleSiteName = extractSiteNameFromTitle(rawTitle, displayHost);
  const humanized = humanizeHostname(displayHost, rawTitle);

  return {
    groupKey: `host:${displayHost}`,
    groupLabel: titleSiteName || humanized || displayHost,
    displayHost,
    rootDomain,
    port,
    isLocalhost: false,
    isKnownSite: false,
    titleSiteName,
  };
}

/**
 * 清洗页面标题噪音并优化退化 URL 标题
 */
export function formatSmartTitle(title, url, locale = "zh") {
  const rawTitle = (title || "").trim();
  let cleaned = rawTitle;

  if (cleaned) {
    for (const suffix of TITLE_NOISE_SUFFIXES) {
      if (cleaned.endsWith(suffix)) {
        const candidate = cleaned.slice(0, -suffix.length).trim();
        if (candidate.length >= 4) {
          cleaned = candidate;
          break;
        }
      }
    }
  }

  if (!url) return cleaned || (locale === "en" ? "Untitled Tab" : "未命名标签页");

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return cleaned || url;
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname || "/";
  const looksLikeRawUrl =
    !cleaned ||
    cleaned === url ||
    cleaned.startsWith("http://") ||
    cleaned.startsWith("https://") ||
    cleaned === host;

  if (looksLikeRawUrl && (host === "github.com" || host === "www.github.com")) {
    const parts = path.split("/").filter(Boolean);
    if (parts.length >= 2) {
      const [owner, repo, kind, id, ...rest] = parts;
      if (kind === "issues" && id) return `${owner}/${repo} · Issue #${id}`;
      if (kind === "pull" && id) return `${owner}/${repo} · PR #${id}`;
      if ((kind === "blob" || kind === "tree") && rest.length > 0) {
        return `${owner}/${repo} — ${rest.join("/")}`;
      }
      return `${owner}/${repo}`;
    }
  }

  if (parsed.protocol === "file:" && looksLikeRawUrl) {
    const seg = path.split("/").filter(Boolean).pop();
    return seg ? decodeURIComponent(seg) : url;
  }

  return cleaned || parsed.hostname || url;
}

/**
 * 中文相对时间格式化
 */
export function formatRelativeTime(timestamp, now = Date.now(), locale = "zh") {
  const isEn = locale === "en";
  if (!timestamp || !Number.isFinite(timestamp)) return isEn ? "just now" : "刚刚";
  const diffMs = Math.max(0, now - timestamp);
  const mins = Math.floor(diffMs / 60_000);
  const hours = Math.floor(diffMs / 3_600_000);
  const days = Math.floor(diffMs / 86_400_000);

  if (isEn) {
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return "yesterday";
    return `${days}d ago`;
  }

  if (mins < 1) return "刚刚";
  if (mins < 60) return `${mins} 分钟前`;
  if (hours < 24) return `${hours} 小时前`;
  if (days === 1) return "昨天";
  return `${days} 天前`;
}

function formatIdleDuration(idleMs, locale = "zh") {
  const hours = Math.floor(idleMs / 3_600_000);
  const days = Math.floor(hours / 24);
  if (locale === "en") {
    if (days >= 1) return `${days}d`;
    return `${Math.max(1, hours)}h`;
  }
  if (days >= 1) {
    return `${days} 天`;
  }
  return `${Math.max(1, hours)} 小时`;
}

/**
 * 为存活标签页注入智能分析、访问时间/频次、存量重复标记与僵尸页提醒
 */
export function enrichTabs(
  rawTabs = [],
  {
    activity = { byTabId: {}, byKey: {} },
    dismissedZombies = {},
    zombieThresholdHours = 24,
    tabGroups = [],
    locale = "zh",
    now = Date.now(),
  } = {}
) {
  const isEn = locale === "en";
  const byTabId = activity?.byTabId || {};
  const byKey = activity?.byKey || {};
  const thresholdMs = Math.max(1, Number(zombieThresholdHours) || 24) * 3_600_000;

  const groupMap = new Map();
  for (const g of tabGroups || []) {
    if (g && g.id != null && g.id !== -1) {
      groupMap.set(g.id, g);
    }
  }

  const realTabs = (rawTabs || []).filter(isRealWebTab);

  // 为多窗口建立从 1 开始的稳定序号
  const windowOrder = [];
  const windowIndexMap = new Map();
  for (const tab of realTabs) {
    if (tab.windowId != null && !windowIndexMap.has(tab.windowId)) {
      windowOrder.push(tab.windowId);
      windowIndexMap.set(tab.windowId, windowOrder.length);
    }
  }

  const prelim = realTabs.map((tab) => {
    const url = tab.url || tab.pendingUrl || "";
    const analysis = analyzeUrl(url, { scope: "all" });
    const dedupKey = analysis.eligible ? analysis.canonicalKey : `raw:${url}`;
    const groupInfo = getFriendlyGroupInfo(url, analysis, locale, tab.title || "");
    const tabRec = byTabId[String(tab.id)];
    const keyRec = byKey[dedupKey];

    const nativeLastAccessed =
      typeof tab.lastAccessed === "number" && tab.lastAccessed > 0
        ? tab.lastAccessed
        : 0;
    const trackedLastAccessed =
      typeof tabRec?.lastAccessedAt === "number" && tabRec.lastAccessedAt > 0
        ? tabRec.lastAccessedAt
        : 0;
    const lastAccessedAt =
      Math.max(trackedLastAccessed, nativeLastAccessed) ||
      tabRec?.firstSeenAt ||
      now;

    const tabVisits = Math.max(1, Number(tabRec?.visitCount) || 1);
    const historyVisits = Math.max(tabVisits, Number(keyRec?.totalVisits) || 0);

    const idleMs = Math.max(0, now - lastAccessedAt);
    const isDismissed = Boolean(dismissedZombies?.[String(tab.id)]);
    const isProtected = Boolean(
      tab.active ||
        tab.pinned ||
        tab.audible ||
        tab.status === "loading" ||
        isDismissed
    );

    let zombieLevel = null;
    let zombieReason = "";
    if (!isProtected && idleMs >= thresholdMs) {
      const idleLabel = formatIdleDuration(idleMs, locale);
      if (tabVisits <= 2 || idleMs >= thresholdMs * 3) {
        zombieLevel = "high";
        zombieReason = isEn
          ? `Inactive ${idleLabel} · ${tabVisits} visit(s)`
          : `超过 ${idleLabel}未看 · 当前标签仅访问 ${tabVisits} 次`;
      } else {
        zombieLevel = "medium";
        zombieReason = isEn
          ? `Inactive ${idleLabel} · ${historyVisits} total visits`
          : `超过 ${idleLabel}未看 · 累计访问 ${historyVisits} 次`;
      }
    }

    const hasGroupId = typeof tab.groupId === "number" && tab.groupId >= 0;
    const matchedNativeGroup = hasGroupId ? groupMap.get(tab.groupId) : null;
    const tabGroupId = hasGroupId ? tab.groupId : -1;
    const tabGroupTitle = hasGroupId
      ? matchedNativeGroup
        ? (matchedNativeGroup.title || "").trim() ||
          (isEn ? "Untitled Group" : "未命名分组")
        : isEn
          ? "Grouped"
          : "已分组"
      : "";
    const tabGroupColor = hasGroupId
      ? matchedNativeGroup?.color || "grey"
      : "";
    const tabGroupCollapsed = Boolean(matchedNativeGroup?.collapsed);

    const localizedPlatformLabel = analysis.isDocPlatform
      ? (isEn ? PLATFORM_LABELS.en : PLATFORM_LABELS.zh)[analysis.platform] ||
        analysis.platformLabel
      : groupInfo.displayHost;

    return {
      id: tab.id,
      windowId: tab.windowId,
      windowIndex: windowIndexMap.get(tab.windowId) || 1,
      index: tab.index ?? 0,
      url,
      rawTitle: tab.title || "",
      cleanTitle: formatSmartTitle(tab.title, url, locale),
      favIconUrl: tab.favIconUrl || "",
      active: Boolean(tab.active),
      pinned: Boolean(tab.pinned),
      audible: Boolean(tab.audible),
      incognito: Boolean(tab.incognito),
      tabGroupId,
      tabGroupTitle,
      tabGroupColor,
      tabGroupCollapsed,
      isDocPlatform: Boolean(analysis.isDocPlatform),
      platform: analysis.platform || "web",
      platformLabel: localizedPlatformLabel || groupInfo.displayHost,
      canonicalKey: analysis.canonicalKey || dedupKey,
      dedupKey,
      groupKey: groupInfo.groupKey,
      groupLabel: groupInfo.groupLabel,
      displayHost: groupInfo.displayHost,
      rootDomain: groupInfo.rootDomain,
      port: groupInfo.port,
      isLocalhost: groupInfo.isLocalhost,
      isKnownSite: Boolean(groupInfo.isKnownSite),
      titleSiteName: groupInfo.titleSiteName || "",
      isHomepage: isHomepageTab(url),
      lastAccessedAt,
      relativeLastAccessed: formatRelativeTime(lastAccessedAt, now, locale),
      tabVisits,
      historyVisits,
      idleMs,
      isProtected,
      isDismissed,
      zombieLevel,
      zombieReason,
      duplicateCount: 1,
      isDuplicatePrimary: false,
      isDuplicateExtra: false,
    };
  });

  // 按智能去重键聚合并标记存量重复页
  const byDedup = new Map();
  for (const item of prelim) {
    if (!byDedup.has(item.dedupKey)) {
      byDedup.set(item.dedupKey, []);
    }
    byDedup.get(item.dedupKey).push(item);
  }

  for (const list of byDedup.values()) {
    if (list.length <= 1) continue;
    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (a.id ?? 0) - (b.id ?? 0);
    });
    list.forEach((item, idx) => {
      item.duplicateCount = list.length;
      item.isDuplicatePrimary = idx === 0;
      item.isDuplicateExtra = idx > 0;
    });
  }

  // 对未命中内置词典的同域多标签进行标题站名共识校准：
  // 一致的站名同步到该域全部标签；若不同页面尾缀冲突则回退为美化域名，避免误取副标题
  const unlistedByGroupKey = new Map();
  for (const item of prelim) {
    if (item.isKnownSite) continue;
    if (!unlistedByGroupKey.has(item.groupKey)) {
      unlistedByGroupKey.set(item.groupKey, []);
    }
    unlistedByGroupKey.get(item.groupKey).push(item);
  }
  for (const hostTabs of unlistedByGroupKey.values()) {
    if (hostTabs.length < 2) continue;
    const consensus = extractConsensusSiteName(hostTabs);
    if (consensus) {
      for (const item of hostTabs) {
        item.groupLabel = consensus;
        if (!item.titleSiteName) item.titleSiteName = consensus;
      }
    } else {
      const distinctBrands = new Set(
        hostTabs
          .map((item) => (item.titleSiteName || "").toLowerCase())
          .filter(Boolean)
      );
      if (distinctBrands.size >= 2) {
        for (const item of hostTabs) {
          item.groupLabel =
            humanizeHostname(item.displayHost, item.rawTitle) || item.displayHost;
          item.titleSiteName = "";
        }
      }
    }
  }

  return prelim;
}

function containsGroupTerm(haystack, needle) {
  if (!haystack || !needle) return false;
  if (/^[a-z0-9]+$/i.test(needle)) {
    const re = new RegExp(`(?<![a-z0-9])${escapeRegExp(needle)}(?![a-z0-9])`, "i");
    return re.test(haystack);
  }
  return haystack.includes(needle);
}

function matchesReadableGroupName(groupTitleLower, labelText) {
  if (!groupTitleLower || !labelText) return false;
  if (groupTitleLower === labelText) return true;
  if (groupTitleLower.length < 2 || labelText.length < 2) return false;

  return (
    containsGroupTerm(labelText, groupTitleLower) ||
    containsGroupTerm(groupTitleLower, labelText)
  );
}

const DOC_GROUP_NAME_RE = /文档|doc|wiki|知识|笔记|spec/i;

/**
 * 提取标题中的【主题】或 [主题] 前缀标签（过滤纯数字/纯日期）
 */
export function extractTopicTags(title = "") {
  if (!title || typeof title !== "string") return [];
  const tags = [];
  const seen = new Set();
  const re = /[【\[]([^【\[\]】]{2,12})[】\]]/g;
  let m;
  while ((m = re.exec(title)) !== null) {
    const raw = m[1].trim();
    if (!raw || /^[\d.\-/:]+$/.test(raw)) continue;
    const lower = raw.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      tags.push(raw);
    }
  }
  return tags;
}

/**
 * 纯本地智能分组建议：
 * 1) 归队建议：为同窗口未分组（且非固定）标签匹配最契合的现有原生分组
 * 2) 新建分组建议：为剩余未分组标签按【主题】或平台/域名聚类建议新建分组
 */
export function computeGroupingSuggestions(
  enrichedTabs = [],
  tabGroups = [],
  { locale = "zh", excludeTabIds = null } = {}
) {
  const isEn = locale === "en";
  const untitledGroupLabel = isEn ? "Untitled Group" : "未命名分组";
  const groupMetaMap = new Map();
  for (const g of tabGroups || []) {
    if (g && g.id != null && g.id !== -1) {
      groupMetaMap.set(g.id, g);
    }
  }

  // 按现有原生分组聚合特征
  const groupProfiles = new Map();
  const usedColorsByWindow = new Map();

  for (const tab of enrichedTabs) {
    if (tab.tabGroupId == null || tab.tabGroupId === -1) continue;
    if (!usedColorsByWindow.has(tab.windowId)) {
      usedColorsByWindow.set(tab.windowId, new Set());
    }
    if (tab.tabGroupColor) {
      usedColorsByWindow.get(tab.windowId).add(tab.tabGroupColor);
    }

    const meta = groupMetaMap.get(tab.tabGroupId);
    if (!meta) continue;

    if (!groupProfiles.has(tab.tabGroupId)) {
      groupProfiles.set(tab.tabGroupId, {
        groupId: tab.tabGroupId,
        windowId: meta.windowId ?? tab.windowId,
        title:
          (meta.title || tab.tabGroupTitle || "").trim() || untitledGroupLabel,
        color: meta.color || tab.tabGroupColor || "grey",
        domainCounts: new Map(),
        groupKeyCounts: new Map(),
        siteLabelCounts: new Map(),
        platformCounts: new Map(),
        topicTagCounts: new Map(),
        docCount: 0,
        tabCount: 0,
      });
    }

    const p = groupProfiles.get(tab.tabGroupId);
    p.tabCount += 1;
    if (tab.isDocPlatform) p.docCount += 1;
    if (tab.displayHost) {
      p.domainCounts.set(
        tab.displayHost,
        (p.domainCounts.get(tab.displayHost) || 0) + 1
      );
    }
    if (tab.groupKey) {
      p.groupKeyCounts.set(
        tab.groupKey,
        (p.groupKeyCounts.get(tab.groupKey) || 0) + 1
      );
    }
    const readableLabel = (tab.titleSiteName || tab.groupLabel || "")
      .trim()
      .toLowerCase();
    if (readableLabel) {
      p.siteLabelCounts.set(
        readableLabel,
        (p.siteLabelCounts.get(readableLabel) || 0) + 1
      );
    }
    if (tab.isDocPlatform && tab.platform) {
      p.platformCounts.set(
        tab.platform,
        (p.platformCounts.get(tab.platform) || 0) + 1
      );
    }
    for (const tag of extractTopicTags(tab.cleanTitle || tab.rawTitle)) {
      const lower = tag.toLowerCase();
      const prev = p.topicTagCounts.get(lower);
      p.topicTagCounts.set(lower, {
        label: prev?.label || tag,
        count: (prev?.count || 0) + 1,
      });
    }
  }

  // 只处理未分组且非固定的标签页（Chrome 不支持把 pinned 标签加入分组）
  const ungroupedTabs = enrichedTabs.filter(
    (t) =>
      t.tabGroupId === -1 &&
      !t.pinned &&
      !(excludeTabIds && excludeTabIds.has(t.id))
  );

  // 第一阶段：归队建议（同窗口匹配）
  const assignBuckets = new Map();
  const assignedTabIdSet = new Set();
  const suggestedGroupByTabId = {};

  for (const tab of ungroupedTabs) {
    const titleText = `${tab.cleanTitle} ${tab.rawTitle}`.toLowerCase();
    const hostText = (tab.displayHost || "").toLowerCase();
    const labelText = (tab.groupLabel || "").trim().toLowerCase();
    const tabTopics = extractTopicTags(tab.cleanTitle || tab.rawTitle);

    let best = null;
    for (const p of groupProfiles.values()) {
      if (p.windowId !== tab.windowId || p.tabCount === 0) continue;

      let score = 0;
      const reasons = [];

      const groupTitleLower = p.title.toLowerCase();
      const matchesGroupName =
        p.title !== untitledGroupLabel &&
        ((groupTitleLower.length >= 2 &&
          (containsGroupTerm(titleText, groupTitleLower) ||
            containsGroupTerm(hostText, groupTitleLower) ||
            matchesReadableGroupName(groupTitleLower, labelText))) ||
          (groupTitleLower.length === 1 && labelText === groupTitleLower));
      if (matchesGroupName) {
        score += 60;
        reasons.push(
          isEn ? `Matches group "${p.title}"` : `匹配分组名「${p.title}」`
        );
      }

      const domainHits = tab.displayHost
        ? p.domainCounts.get(tab.displayHost) || 0
        : 0;
      const groupKeyHits = tab.groupKey
        ? p.groupKeyCounts.get(tab.groupKey) || 0
        : 0;
      const siteLabelHits =
        tab.titleSiteName && p.siteLabelCounts.get(tab.titleSiteName.toLowerCase())
          ? p.siteLabelCounts.get(tab.titleSiteName.toLowerCase())
          : 0;
      const sameSiteHits = Math.max(domainHits, groupKeyHits, siteLabelHits);
      if (sameSiteHits > 0) {
        score += sameSiteHits >= 2 ? 55 : 45;
        const readableSite = tab.groupLabel || tab.displayHost;
        reasons.push(
          isEn ? `Same site "${readableSite}"` : `同站点「${readableSite}」`
        );
      }

      for (const tag of tabTopics) {
        const hit = p.topicTagCounts.get(tag.toLowerCase());
        if (hit && hit.count > 0) {
          score += 45;
          reasons.push(
            isEn ? `Shared topic "${hit.label}"` : `同主题「${hit.label}」`
          );
          break;
        }
      }

      if (tab.isDocPlatform && p.platformCounts.get(tab.platform) > 0) {
        score += 35;
        reasons.push(
          isEn
            ? `Same platform (${tab.platformLabel})`
            : `同属「${tab.platformLabel}」`
        );
      }

      const docRatio = p.tabCount > 0 ? p.docCount / p.tabCount : 0;
      if (
        tab.isDocPlatform &&
        (docRatio >= 0.6 || DOC_GROUP_NAME_RE.test(p.title))
      ) {
        score += 25;
        if (reasons.length === 0) {
          reasons.push(isEn ? "Work document" : "协作文档归类");
        }
      }

      if (score >= 35 && (!best || score > best.score)) {
        best = {
          profile: p,
          score,
          reason:
            reasons[0] ||
            (isEn ? `Move to "${p.title}"` : `推荐归入「${p.title}」`),
        };
      }
    }

    if (best) {
      assignedTabIdSet.add(tab.id);
      suggestedGroupByTabId[String(tab.id)] = {
        groupId: best.profile.groupId,
        title: best.profile.title,
        color: best.profile.color,
        reason: best.reason,
      };

      const bucketKey = `${tab.windowId}:${best.profile.groupId}`;
      if (!assignBuckets.has(bucketKey)) {
        assignBuckets.set(bucketKey, {
          id: `assign:${bucketKey}`,
          type: "assign_to_existing",
          windowId: tab.windowId,
          targetGroupId: best.profile.groupId,
          targetGroupTitle: best.profile.title,
          targetGroupColor: best.profile.color,
          tabIds: [],
          tabs: [],
          reasonSet: new Set(),
        });
      }
      const bucket = assignBuckets.get(bucketKey);
      bucket.tabIds.push(tab.id);
      bucket.tabs.push(tab);
      bucket.reasonSet.add(best.reason);
    }
  }

  const assignSuggestions = Array.from(assignBuckets.values()).map((b) => ({
    id: b.id,
    type: b.type,
    windowId: b.windowId,
    targetGroupId: b.targetGroupId,
    targetGroupTitle: b.targetGroupTitle,
    targetGroupColor: b.targetGroupColor,
    tabIds: b.tabIds,
    tabs: b.tabs,
    reason: Array.from(b.reasonSet).slice(0, 2).join(isEn ? ", " : "、"),
  }));

  // 第二阶段：对剩余未归队标签按【主题】或同平台/域名聚类建议新建分组
  const remaining = ungroupedTabs.filter((t) => !assignedTabIdSet.has(t.id));
  const createSuggestions = [];
  const usedInCreate = new Set();

  const pickColorForWindow = (windowId) => {
    if (!usedColorsByWindow.has(windowId)) {
      usedColorsByWindow.set(windowId, new Set());
    }
    const used = usedColorsByWindow.get(windowId);
    const available =
      CHROME_GROUP_COLORS.find((c) => !used.has(c)) || "blue";
    used.add(available);
    return available;
  };

  // 2a. 按同窗口 + 相同【主题】标签聚类（>= 2 个）
  const topicClusters = new Map();
  for (const tab of remaining) {
    const tags = extractTopicTags(tab.cleanTitle || tab.rawTitle);
    if (tags.length === 0) continue;
    const primaryTag = tags[0];
    const clusterKey = `${tab.windowId}:topic:${primaryTag.toLowerCase()}`;
    if (!topicClusters.has(clusterKey)) {
      topicClusters.set(clusterKey, {
        windowId: tab.windowId,
        label: primaryTag,
        tabs: [],
      });
    }
    topicClusters.get(clusterKey).tabs.push(tab);
  }

  for (const cluster of topicClusters.values()) {
    if (cluster.tabs.length < 2) continue;
    for (const t of cluster.tabs) usedInCreate.add(t.id);
    const color = pickColorForWindow(cluster.windowId);
    createSuggestions.push({
      id: `create:${cluster.windowId}:topic:${cluster.label}`,
      type: "create_new_group",
      windowId: cluster.windowId,
      suggestedTitle: cluster.label,
      suggestedColor: color,
      tabIds: cluster.tabs.map((t) => t.id),
      tabs: cluster.tabs,
      reason: isEn
        ? `Shared topic "${cluster.label}"`
        : `共享主题「${cluster.label}」`,
    });
  }

  // 2b. 剩余按同窗口 + 同一可读站点/groupKey 聚类（>= 2 个）
  const domainClusters = new Map();
  for (const tab of remaining) {
    if (usedInCreate.has(tab.id)) continue;
    const useTitleSiteCluster =
      !tab.isKnownSite && Boolean(tab.titleSiteName) && Boolean(tab.rootDomain);
    const clusterKey = useTitleSiteCluster
      ? `${tab.windowId}:site:${tab.rootDomain}:${tab.titleSiteName.toLowerCase()}`
      : `${tab.windowId}:group:${tab.groupKey}`;
    if (!domainClusters.has(clusterKey)) {
      domainClusters.set(clusterKey, {
        windowId: tab.windowId,
        groupKey: tab.groupKey,
        clusterKey,
        isKnownSite: Boolean(tab.isKnownSite),
        label: tab.groupLabel,
        tabs: [],
      });
    }
    domainClusters.get(clusterKey).tabs.push(tab);
  }

  for (const cluster of domainClusters.values()) {
    if (cluster.tabs.length < 2) continue;
    const color = pickColorForWindow(cluster.windowId);
    let shortTitle = "";
    if (cluster.groupKey === "localhost") {
      shortTitle = isEn ? "Local Dev" : "本地开发";
    } else if (cluster.groupKey === "local-files") {
      shortTitle = isEn ? "Local Files" : "本地文件";
    } else if (cluster.isKnownSite) {
      shortTitle = cluster.label.replace(/^www\./, "");
    } else {
      const consensus = extractConsensusSiteName(cluster.tabs);
      shortTitle = (
        consensus ||
        cluster.label ||
        humanizeHostname(cluster.tabs[0]?.displayHost || "", cluster.tabs[0]?.rawTitle || "")
      )
        .replace(/^www\./, "")
        .trim();
    }
    createSuggestions.push({
      id: `create:${cluster.clusterKey}`,
      type: "create_new_group",
      windowId: cluster.windowId,
      suggestedTitle: shortTitle,
      suggestedColor: color,
      tabIds: cluster.tabs.map((t) => t.id),
      tabs: cluster.tabs,
      reason: isEn
        ? `Same site "${shortTitle}" (${cluster.tabs.length} tabs)`
        : `同属「${shortTitle}」(${cluster.tabs.length} 个标签)`,
    });
  }

  const suggestions = [...assignSuggestions, ...createSuggestions];
  return {
    suggestions,
    assignCount: assignSuggestions.length,
    createCount: createSuggestions.length,
    ungroupedCount: ungroupedTabs.length,
    suggestedGroupByTabId,
  };
}

function sortTabList(tabs, sort) {
  return [...tabs].sort((a, b) => {
    if (sort === "stale") {
      return a.lastAccessedAt - b.lastAccessedAt;
    }
    if (sort === "recent") {
      return b.lastAccessedAt - a.lastAccessedAt;
    }
    if (sort === "frequency") {
      if (b.historyVisits !== a.historyVisits) {
        return b.historyVisits - a.historyVisits;
      }
      return b.lastAccessedAt - a.lastAccessedAt;
    }
    // 默认：重复/僵尸优先便于浏览，再按最近访问排序
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.lastAccessedAt - a.lastAccessedAt;
  });
}

function sortGroups(groups, sort) {
  return [...groups].sort((a, b) => {
    if (Boolean(a.isHomepagesGroup) !== Boolean(b.isHomepagesGroup)) {
      return a.isHomepagesGroup ? -1 : 1;
    }
    if (Boolean(a.isUngroupedBucket) !== Boolean(b.isUngroupedBucket)) {
      return a.isUngroupedBucket ? 1 : -1;
    }
    if (sort === "stale") {
      return a.oldestAccessedAt - b.oldestAccessedAt;
    }
    if (sort === "recent") {
      return b.newestAccessedAt - a.newestAccessedAt;
    }
    if (sort === "frequency") {
      return b.maxVisits - a.maxVisits;
    }
    if (b.tabs.length !== a.tabs.length) {
      return b.tabs.length - a.tabs.length;
    }
    return b.newestAccessedAt - a.newestAccessedAt;
  });
}

/**
 * 构建总览看板视图模型（汇总统计 + 筛选搜索 + 域名/原生分组 + 排序 + 分组建议）
 */
export function buildDashboardModel(
  enrichedTabs = [],
  {
    filter = "all",
    sort = "count",
    query = "",
    groupBy = "domain",
    tabGroups = [],
    locale = "zh",
  } = {}
) {
  const isEn = locale === "en";
  const windowIds = new Set();
  const duplicateGroupKeys = new Set();
  const nativeGroupIds = new Set();
  const duplicateExtraIds = [];
  const zombieIds = [];
  const highConfidenceZombieIds = [];
  let docTabsCount = 0;
  let ungroupedCount = 0;

  for (const tab of enrichedTabs) {
    if (tab.windowId != null) windowIds.add(tab.windowId);
    if (tab.isDocPlatform) docTabsCount += 1;
    if (tab.duplicateCount > 1) duplicateGroupKeys.add(tab.dedupKey);
    if (tab.isDuplicateExtra) duplicateExtraIds.push(tab.id);
    if (tab.tabGroupId != null && tab.tabGroupId !== -1) {
      nativeGroupIds.add(tab.tabGroupId);
    } else {
      ungroupedCount += 1;
    }
    if (tab.zombieLevel) {
      zombieIds.push(tab.id);
      if (tab.zombieLevel === "high") {
        highConfidenceZombieIds.push(tab.id);
      }
    }
  }

  const summary = {
    totalTabs: enrichedTabs.length,
    totalWindows: windowIds.size,
    docTabsCount,
    nativeGroupCount: nativeGroupIds.size,
    ungroupedCount,
    zombieCount: zombieIds.length,
    highConfidenceZombieCount: highConfidenceZombieIds.length,
    duplicateGroupCount: duplicateGroupKeys.size,
    duplicateExtraCount: duplicateExtraIds.length,
    duplicateExtraIds,
    zombieIds,
    highConfidenceZombieIds,
  };

  const normalizedQuery = (query || "").trim().toLowerCase();

  const filtered = enrichedTabs.filter((tab) => {
    if (filter === "zombie" && !tab.zombieLevel) return false;
    if (filter === "duplicate" && tab.duplicateCount <= 1) return false;
    if (filter === "docs" && !tab.isDocPlatform) return false;

    if (!normalizedQuery) return true;
    const haystack = [
      tab.cleanTitle,
      tab.rawTitle,
      tab.displayHost,
      tab.groupLabel,
      tab.platformLabel,
      tab.tabGroupTitle,
      tab.url,
      tab.port ? `:${tab.port}` : "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const groupMap = new Map();

  if (groupBy === "browser_group") {
    for (const tab of filtered) {
      const hasNativeGroup = tab.tabGroupId != null && tab.tabGroupId !== -1;
      const key = hasNativeGroup
        ? `native:${tab.tabGroupId}`
        : "browser-group:ungrouped";

      if (!groupMap.has(key)) {
        groupMap.set(key, {
          groupKey: key,
          groupLabel: hasNativeGroup
            ? tab.tabGroupTitle
            : isEn
              ? "Ungrouped"
              : "未分组",
          subtitle: hasNativeGroup
            ? summary.totalWindows > 1
              ? isEn
                ? `Tab Group · Window ${tab.windowIndex}`
                : `浏览器分组 · 窗口 ${tab.windowIndex}`
              : isEn
                ? "Browser Tab Group"
                : "浏览器标签页分组"
            : isEn
              ? "Tabs not yet in a browser Tab Group"
              : "尚未归入浏览器分组的标签页",
          isHomepagesGroup: false,
          isDocPlatform: false,
          isNativeGroup: hasNativeGroup,
          isUngroupedBucket: !hasNativeGroup,
          nativeGroupId: hasNativeGroup ? tab.tabGroupId : -1,
          nativeGroupTitle: hasNativeGroup ? tab.tabGroupTitle : "",
          nativeGroupColor: hasNativeGroup ? tab.tabGroupColor : "",
          nativeGroupCollapsed: hasNativeGroup ? tab.tabGroupCollapsed : false,
          windowId: tab.windowId,
          tabs: [],
        });
      }
      groupMap.get(key).tabs.push(tab);
    }
  } else {
    // 仅在全部视图且无搜索词时，将 ≥2 个主页聚合到置顶「常用主页」卡片
    const homepageCandidates =
      filter === "all" && !normalizedQuery
        ? filtered.filter((t) => t.isHomepage)
        : [];
    const useHomepageGroup = homepageCandidates.length >= 2;
    const homepageIdSet = new Set(
      useHomepageGroup ? homepageCandidates.map((t) => t.id) : []
    );

    if (useHomepageGroup) {
      groupMap.set("homepages", {
        groupKey: "homepages",
        groupLabel: isEn ? "Homepages" : "常用主页",
        subtitle: isEn
          ? "Frequent dashboards & feeds"
          : "高频站点与工作台入口",
        isHomepagesGroup: true,
        isDocPlatform: false,
        tabs: homepageCandidates,
      });
    }

    for (const tab of filtered) {
      if (homepageIdSet.has(tab.id)) continue;
      const key =
        filter === "duplicate" ? `dup:${tab.dedupKey}` : tab.groupKey;
      const label =
        filter === "duplicate"
          ? `${tab.groupLabel} · ${tab.cleanTitle}`
          : tab.groupLabel;

      if (!groupMap.has(key)) {
        groupMap.set(key, {
          groupKey: key,
          groupLabel: label,
          subtitle: tab.isDocPlatform
            ? isEn
              ? "Collaborative Platform"
              : "协作文档平台"
            : tab.displayHost,
          isHomepagesGroup: false,
          isDocPlatform: tab.isDocPlatform,
          tabs: [],
        });
      }
      groupMap.get(key).tabs.push(tab);
    }
  }

  const groups = Array.from(groupMap.values()).map((group) => {
    const sortedTabs = sortTabList(group.tabs, sort);
    let oldestAccessedAt = Infinity;
    let newestAccessedAt = 0;
    let maxVisits = 0;
    let groupZombieCount = 0;
    let groupDuplicateCount = 0;

    for (const t of sortedTabs) {
      if (t.lastAccessedAt < oldestAccessedAt) oldestAccessedAt = t.lastAccessedAt;
      if (t.lastAccessedAt > newestAccessedAt) newestAccessedAt = t.lastAccessedAt;
      if (t.historyVisits > maxVisits) maxVisits = t.historyVisits;
      if (t.zombieLevel) groupZombieCount += 1;
      if (t.isDuplicateExtra) groupDuplicateCount += 1;
    }

    return {
      ...group,
      tabs: sortedTabs,
      oldestAccessedAt: Number.isFinite(oldestAccessedAt) ? oldestAccessedAt : 0,
      newestAccessedAt,
      maxVisits,
      zombieCount: groupZombieCount,
      duplicateExtraCount: groupDuplicateCount,
    };
  });

  return {
    summary,
    filteredCount: filtered.length,
    groups: sortGroups(groups, sort),
    groupingSuggestions: computeGroupingSuggestions(enrichedTabs, tabGroups, {
      locale,
    }),
  };
}
