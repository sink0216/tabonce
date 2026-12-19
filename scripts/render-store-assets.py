#!/usr/bin/env python3
"""Render Chrome Web Store icon, 1280x800 screenshots, and 440x280 promo tiles (EN + zh-CN) for TabOnce."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import subprocess
import tempfile
import threading
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
STORE_DIR = ROOT / "store-assets"
ZH_STORE_DIR = STORE_DIR / "zh-CN"
CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

BASE_CSS = """
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
      "PingFang SC", "Hiragino Sans GB", "Helvetica Neue", sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  /* Quiet brand lockup (no pill wrapper) */
  .brand-lockup {
    display: inline-flex;
    align-items: center;
    gap: 11px;
  }
  .brand-lockup img {
    width: 28px;
    height: 28px;
    display: block;
    filter: drop-shadow(0 6px 14px rgba(10, 132, 255, 0.35));
  }
  .brand-lockup span {
    font-size: 16.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  /* Deep Cobalt Studio Theme (Slides 1 & 4) */
  .studio-dark {
    position: relative;
    width: 100%;
    height: 100%;
    color: #ffffff;
    background:
      radial-gradient(circle at 76% 52%, rgba(56, 156, 255, 0.34) 0%, rgba(10, 78, 194, 0.14) 38%, transparent 66%),
      radial-gradient(circle at 14% 12%, rgba(90, 178, 255, 0.14) 0%, transparent 45%),
      linear-gradient(135deg, #061022 0%, #091c44 48%, #0b337d 100%);
  }
  .studio-dark::after {
    content: "";
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px);
    background-size: 28px 28px;
    mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.45), transparent 85%);
    pointer-events: none;
  }
  .studio-dark .brand-lockup span {
    color: rgba(255, 255, 255, 0.94);
  }
  .studio-dark .editorial-h1 {
    margin: 0;
    font-size: 48px;
    font-weight: 800;
    line-height: 1.13;
    letter-spacing: -0.03em;
    color: #ffffff;
  }
  .studio-dark .editorial-h1 .accent {
    color: #60b7ff;
  }
  .studio-dark .editorial-sub {
    margin: 0;
    font-size: 17.5px;
    font-weight: 450;
    line-height: 1.56;
    color: rgba(226, 238, 255, 0.78);
  }

  /* Porcelain Light Studio Theme (Slides 2 & 3) */
  .studio-light {
    position: relative;
    width: 100%;
    height: 100%;
    color: #0f172a;
    background:
      radial-gradient(circle at 72% 48%, rgba(56, 156, 255, 0.15) 0%, rgba(10, 132, 255, 0.05) 42%, transparent 70%),
      radial-gradient(circle at 14% 14%, rgba(90, 178, 255, 0.14) 0%, transparent 45%),
      linear-gradient(145deg, #f7f9fd 0%, #ecf2fb 100%);
  }
  .studio-light .brand-lockup span {
    color: #0f172a;
  }
  .studio-light .editorial-h1 {
    margin: 0;
    font-size: 44px;
    font-weight: 800;
    line-height: 1.13;
    letter-spacing: -0.03em;
    color: #0f172a;
  }
  .studio-light .editorial-h1 .accent {
    color: #0066e5;
  }
  .studio-light .editorial-sub {
    margin: 0;
    font-size: 17px;
    font-weight: 450;
    line-height: 1.56;
    color: #526074;
  }

  .tl {
    width: 10.5px;
    height: 10.5px;
    border-radius: 999px;
    display: inline-block;
  }
  .tl-r { background: #ff5f57; }
  .tl-y { background: #febc2e; }
  .tl-g { background: #28c840; }
"""

COPY = {
    "en": {
        "html_lang": "en",
        "s1": {
            "h1_size": "48px",
            "h1_line1": "Same doc.",
            "h1_line2": "Not five times.",
            "sub": "Click a shared Google Doc, Notion, or Figma link again—TabOnce closes the duplicate and jumps right back.",
            "note": "Need two side by side? Click <strong>Open Anyway</strong> anytime.",
            "before_caption": "Before · Same link opened again and again",
            "before_tabs": [
                ("Q4 Roadmap", True),
                ("Q4 Roadmap?usp", True),
                ("Figma", False),
                ("Q4 Roadmap#h2", True),
                ("Q4 Roadmap (2)", True),
            ],
            "bridge": "Auto-detects duplicate links · 4 tabs → 1",
            "after_tab_active": "Google Docs · Q4 Product Roadmap",
            "after_tab_other": "Figma · Design Spec",
            "toast_copy": "Switched back to existing tab",
            "toast_btn": "Open Anyway",
            "doc_path": "Workspace / Product / Q4 Roadmap",
            "doc_heading": "Q4 Product Launch &amp; Growth Plan",
        },
        "s2": {
            "h1_size": "44px",
            "h1_line1": "Too many tabs?",
            "h1_line2": "Group in one click.",
            "sub": "Press ⌥⇧O for your local dashboard—auto-group tabs, drag across native Tab Groups, and rename inline.",
            "lines": [
                "Auto Smart Grouping & drag-and-drop organize",
                "Search across every window · ⌘Z instant undo",
            ],
            "titlebar": "TabOnce · Tab Dashboard",
            "replacements": [
                ["【商业化】全端免费权益收紧方案 - 飞书云文档", "Q4 Pricing & Free Tier Spec"],
                ["【商业化】全端免费权益收紧方案", "Q4 Pricing & Free Tier Spec"],
                ["Q4 产品方案评审 - 飞书云文档", "Q4 Product Roadmap"],
                ["Q4 产品方案评审", "Q4 Product Roadmap"],
                ["Web Audio API · MDN 参考手册", "Web Audio API · MDN Guide"],
                ["某篇忘了关的长文分析 - 知乎", "Deep Dive on Web Performance"],
                ["某篇忘了关的长文分析", "Deep Dive on Web Performance"],
                ["Zawa 竞品数据分析", "Competitor UX Teardown"],
                ["TabOnce 本地预览台", "TabOnce Local Preview"],
                ["设计系统规范 2.0", "Design System Spec 2.0"],
                ["ZAWA UI Kit", "Design System UI Kit"],
                ["收件箱 - Gmail", "Inbox - Gmail"],
                ["本地开发 (localhost)", "Local Dev (localhost)"],
                ["本地开发", "Local Dev"],
                ["Zawa", "Design"],
                ["Ashwaka", "Workspace"],
                ["文档", "Docs"],
            ],
        },
        "s3": {
            "h1_size": "44px",
            "h1_line1": "Open for days,",
            "h1_line2": "afraid to close?",
            "sub": "TabOnce combines recency and visit frequency to separate forgotten tabs from everyday essentials—and parks good reads for later.",
            "foot": "Custom 12h / 24h / 3d / 7d thresholds<br />Restore closed tabs to original groups within 60s",
            "card_title": "Inactive Tabs",
            "card_meta": "Idle over 24 hours",
            "row1_name": "vercel/next.js · Issue #12345",
            "row1_desc": "Idle 4 days · Visited once · Safe to close",
            "row1_btn": "Close Tab",
            "row2_name": "Design System 2.0 · Notion",
            "row2_desc": "Idle 29 hours · Visited 9 times this week",
            "row2_status": "✓ Frequently used · Protected",
            "row3_name": "Web Audio API · Deep Dive Guide",
            "row3_desc": "Worth reading, just not right now",
            "row3_btn": "Save for Later",
            "undo_text": "Closed 3 low-visit inactive tabs",
            "undo_link": "Undo (60s)",
        },
        "s4": {
            "h1_size": "44px",
            "h1_line1": "Keeps your New Tab.",
            "h1_line2": "Never leaves your browser.",
            "sub": "Works out of the box with Google Docs, Notion, Figma, GitHub, and 14+ work tools—calm, quiet, and there only when you need it.",
            "trust": [
                ("100%", "Local processing<br />Zero page reading"),
                ("14+", "Work platforms<br />Zero regex setup"),
                ("⌥⇧O", "On-demand dashboard<br />Keeps your New Tab"),
            ],
            "platforms": ["Google Docs", "Notion", "Figma", "GitHub", "Linear", "Feishu"],
        },
        "promo": {
            "tagline": "One document. One tab.",
            "tagline_size": "16.5px",
            "sub": "Duplicate Blocker · Smart Groups · 100% Local",
        },
    },
    "zh": {
        "html_lang": "zh-CN",
        "s1": {
            "h1_size": "50px",
            "h1_line1": "同一篇文档，",
            "h1_line2": "别再开五遍了。",
            "sub": "从群聊重复点开飞书、Notion 或 Google 文档，自动关闭新页并瞬间切回原标签。",
            "note": "需要双开对照？点右上角 <strong>「仍要双开」</strong> 随时保留两份",
            "before_caption": "以前 · 同一个链接越点越长",
            "before_tabs": [
                ("飞书 · Q4方案", True),
                ("Q4方案?from", True),
                ("Figma", False),
                ("Q4方案#top", True),
                ("Q4方案 (2)", True),
            ],
            "bridge": "自动识别重复链接 · 4 个标签合为 1 个",
            "after_tab_active": "飞书 · Q4 产品方案评审",
            "after_tab_other": "Figma · 交互稿",
            "toast_copy": "已为你切回已打开的文档",
            "toast_btn": "仍要双开",
            "doc_path": "团队空间 / 产品设计 / Q4 产品方案评审",
            "doc_heading": "Q4 产品增长与商业化方案评审",
        },
        "s2": {
            "h1_size": "42px",
            "h1_line1": "标签页开爆了？",
            "h1_line2": "一键归入原生分组。",
            "sub": "按 ⌥⇧O 唤出总览看板，支持自动智能分组与拖拽整理，与浏览器原生彩色分组实时同步。",
            "lines": [
                "自动智能分组 · 拖拽跨组与行内改名换色",
                "跨窗口按标题与域名秒搜 · ⌘Z 一键撤销",
            ],
            "titlebar": "TabOnce · 标签页总览看板",
            "replacements": [
                ["Zawa 竞品数据分析", "竞品体验拆解文档"],
                ["ZAWA UI Kit", "Design System UI Kit"],
                ["Zawa", "产品评审"],
                ["Ashwaka", "日常协同"],
            ],
        },
        "s3": {
            "h1_size": "46px",
            "h1_line1": "开了几天舍不得关？",
            "h1_line2": "只留真正有用的。",
            "sub": "结合访问频次识别僵尸页，低频一键清理，长文收进稍后阅读，常用和固定标签自动保护。",
            "foot": "支持 12h / 24h / 3 天 / 7 天 闲置阈值<br />清理后 60 秒内一键撤销，自动还原原分组",
            "card_title": "闲置标签整理",
            "card_meta": "超过 24 小时未看",
            "row1_name": "vercel/next.js · Issue #12345",
            "row1_desc": "4 天未看 · 仅打开 1 次 · 建议清理",
            "row1_btn": "直接关闭",
            "row2_name": "设计系统规范 2.0 · Notion",
            "row2_desc": "29 小时未看 · 本周常看 9 次",
            "row2_status": "✓ 高频常用 · 自动保护",
            "row3_name": "Web Audio API · 深度参考指南",
            "row3_desc": "现在没空看，但舍不得关",
            "row3_btn": "存进稍后阅读",
            "undo_text": "已清理 3 个低频闲置标签",
            "undo_link": "撤销恢复 (60s)",
        },
        "s4": {
            "h1_size": "48px",
            "h1_line1": "不抢新标签页，",
            "h1_line2": "数据绝不出浏览器。",
            "sub": "飞书、Notion、Google Docs、Figma、GitHub 等 14+ 办公平台开箱即用，克制安静，需要时才出现。",
            "trust": [
                ("100%", "纯本地运行<br />绝不读取正文"),
                ("14+", "主流协作平台<br />免配置开箱即用"),
                ("⌥⇧O", "随时按键唤出<br />保留原新标签页"),
            ],
            "platforms": ["飞书", "Notion", "Google Docs", "Figma", "GitHub", "语雀"],
        },
        "promo": {
            "tagline": "同一篇文档，只留一个标签页",
            "tagline_size": "16px",
            "sub": "防重复标签 · 智能分组 · 纯本地",
        },
    },
}


def build_slide_01_html(lang: str = "en") -> str:
    c = COPY[lang]
    s = c["s1"]
    before_tabs_html = "\n            ".join(
        f'<div class="dup-tab {"is-dup" if is_dup else "is-other"}">'
        f'<span class="mini-dot{"" if is_dup else " purple"}"></span>{label}</div>'
        for label, is_dup in s["before_tabs"]
    )
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
{BASE_CSS}
  .layout {{
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    padding: 62px 0 62px 68px;
    display: flex;
    align-items: center;
    gap: 54px;
  }}

  .editorial {{
    width: 422px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }}
  .editorial .editorial-h1 {{
    font-size: {s['h1_size']};
  }}
  .editorial-note {{
    margin-top: 12px;
    padding-top: 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.14);
    font-size: 14.5px;
    font-weight: 500;
    line-height: 1.5;
    color: rgba(191, 219, 254, 0.85);
  }}
  .editorial-note strong {{
    color: #ffffff;
    font-weight: 600;
  }}

  .stage {{
    flex: 1;
    min-width: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }}

  .before-wrap {{
    margin-right: 48px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    opacity: 0.92;
  }}
  .stage-caption {{
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.015em;
    color: rgba(191, 219, 254, 0.72);
    padding-left: 4px;
  }}
  .before-bar {{
    height: 52px;
    padding: 0 12px;
    border-radius: 15px;
    background: rgba(10, 22, 52, 0.68);
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 16px 36px -14px rgba(0, 0, 0, 0.48);
    display: flex;
    align-items: center;
    gap: 6px;
    overflow: hidden;
  }}
  .dup-tab {{
    flex: 1;
    min-width: 0;
    height: 32px;
    padding: 0 8px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }}
  .dup-tab.is-dup {{
    background: rgba(255, 95, 87, 0.14);
    border: 1px solid rgba(255, 118, 112, 0.36);
    color: rgba(255, 224, 222, 0.9);
  }}
  .dup-tab.is-other {{
    flex: 0.62;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: rgba(255, 255, 255, 0.52);
  }}
  .mini-dot {{
    width: 7px;
    height: 7px;
    border-radius: 2px;
    flex-shrink: 0;
    background: #ff7b72;
  }}
  .mini-dot.purple {{ background: #a78bfa; }}

  .merge-bridge {{
    margin-right: 48px;
    height: 54px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
  }}
  .merge-pill {{
    display: inline-flex;
    align-items: center;
    gap: 9px;
    padding: 6px 14px;
    border-radius: 999px;
    background: rgba(10, 132, 255, 0.24);
    border: 1px solid rgba(96, 183, 255, 0.45);
    box-shadow: 0 10px 26px -6px rgba(10, 132, 255, 0.55);
    font-size: 12.5px;
    font-weight: 600;
    color: #ffffff;
  }}
  .merge-arrow {{
    width: 18px;
    height: 18px;
    border-radius: 999px;
    background: #389cff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    line-height: 1;
  }}

  .after-window {{
    height: 458px;
    border-radius: 20px 0 0 20px;
    background: rgba(255, 255, 255, 0.96);
    border: 1px solid rgba(255, 255, 255, 0.65);
    border-right: none;
    box-shadow:
      0 40px 90px -20px rgba(2, 8, 24, 0.65),
      0 10px 28px -8px rgba(2, 8, 24, 0.32),
      inset 0 1px 0 rgba(255, 255, 255, 1);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }}
  .mac-titlebar {{
    height: 48px;
    padding: 0 20px;
    background: #f3f6fb;
    border-bottom: 1px solid rgba(15, 23, 42, 0.075);
    display: flex;
    align-items: center;
    gap: 16px;
    flex-shrink: 0;
  }}
  .traffic-lights {{
    display: flex;
    gap: 7.5px;
  }}
  .clean-tabs {{
    display: flex;
    align-items: center;
    gap: 8px;
  }}
  .clean-tab {{
    height: 32px;
    padding: 0 14px;
    border-radius: 9px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 500;
    color: #64748b;
    background: rgba(15, 23, 42, 0.04);
  }}
  .clean-tab.active {{
    background: #ffffff;
    color: #0f172a;
    font-weight: 650;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(0, 113, 227, 0.14);
  }}
  .tab-dot-blue {{
    width: 9px;
    height: 9px;
    border-radius: 3px;
    background: linear-gradient(135deg, #5ab2ff, #0066e5);
  }}
  .tab-dot-purple {{
    width: 9px;
    height: 9px;
    border-radius: 3px;
    background: #8b5cf6;
  }}

  .doc-viewport {{
    position: relative;
    flex: 1;
    padding: 36px 40px;
    background: linear-gradient(180deg, #ffffff 0%, #f8fafd 100%);
    overflow: hidden;
  }}

  .hero-toast {{
    position: absolute;
    top: 26px;
    right: 46px;
    z-index: 3;
    transform: scale(1.14);
    transform-origin: top right;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px 11px 13px;
    border-radius: 16px;
    background: rgba(250, 251, 254, 0.92);
    backdrop-filter: blur(28px) saturate(190%);
    border: 0.5px solid rgba(15, 23, 42, 0.1);
    box-shadow:
      0 24px 52px -12px rgba(15, 23, 42, 0.24),
      0 6px 16px -4px rgba(0, 102, 229, 0.14),
      inset 0 1px 0 rgba(255, 255, 255, 0.98);
    overflow: hidden;
  }}
  .toast-brand-icon {{
    width: 22px;
    height: 22px;
    display: block;
    flex-shrink: 0;
  }}
  .toast-copy {{
    font-size: 13.5px;
    font-weight: 550;
    color: #1d1d1f;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }}
  .toast-divider {{
    width: 1px;
    height: 14px;
    background: rgba(15, 23, 42, 0.11);
    flex-shrink: 0;
  }}
  .toast-btn {{
    padding: 6px 12px;
    border-radius: 999px;
    background: rgba(0, 113, 227, 0.1);
    border: 0.5px solid rgba(0, 113, 227, 0.24);
    color: #0066cc;
    font-size: 12.5px;
    font-weight: 600;
    white-space: nowrap;
  }}
  .toast-progress {{
    position: absolute;
    left: 0;
    bottom: 0;
    height: 2.5px;
    width: 68%;
    background: linear-gradient(90deg, #389cff, #0071e3);
    border-radius: 0 2px 2px 0;
  }}

  .doc-body {{
    max-width: 560px;
    margin-top: 72px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }}
  .doc-path {{
    font-size: 13px;
    font-weight: 500;
    color: #94a3b8;
  }}
  .doc-heading {{
    margin: 0;
    font-size: 27px;
    font-weight: 750;
    letter-spacing: -0.02em;
    color: #0f172a;
  }}
  .skel-line {{
    height: 11px;
    border-radius: 6px;
    background: rgba(15, 23, 42, 0.065);
  }}
  .skel-block {{
    margin-top: 8px;
    padding: 20px;
    border-radius: 14px;
    background: rgba(15, 23, 42, 0.03);
    border: 1px solid rgba(15, 23, 42, 0.045);
    display: flex;
    flex-direction: column;
    gap: 11px;
  }}
</style>
</head>
<body>
  <div class="studio-dark">
    <div class="layout">
      <section class="editorial">
        <div class="brand-lockup">
          <img src="/assets/icon128.png" alt="TabOnce" />
          <span>TabOnce</span>
        </div>

        <h1 class="editorial-h1">
          {s['h1_line1']}<br />
          <span class="accent">{s['h1_line2']}</span>
        </h1>

        <p class="editorial-sub">{s['sub']}</p>

        <div class="editorial-note">{s['note']}</div>
      </section>

      <section class="stage">
        <div class="before-wrap">
          <div class="stage-caption">{s['before_caption']}</div>
          <div class="before-bar">
            {before_tabs_html}
          </div>
        </div>

        <div class="merge-bridge">
          <div class="merge-pill">
            <span class="merge-arrow">↓</span>
            <span>{s['bridge']}</span>
          </div>
        </div>

        <div class="after-window">
          <div class="mac-titlebar">
            <div class="traffic-lights">
              <span class="tl tl-r"></span>
              <span class="tl tl-y"></span>
              <span class="tl tl-g"></span>
            </div>
            <div class="clean-tabs">
              <div class="clean-tab active">
                <span class="tab-dot-blue"></span>
                {s['after_tab_active']}
              </div>
              <div class="clean-tab">
                <span class="tab-dot-purple"></span>
                {s['after_tab_other']}
              </div>
            </div>
          </div>

          <div class="doc-viewport">
            <div class="hero-toast">
              <img class="toast-brand-icon" src="/assets/icon128.png" alt="" />
              <span class="toast-copy">{s['toast_copy']}</span>
              <span class="toast-divider"></span>
              <span class="toast-btn">{s['toast_btn']}</span>
              <span class="toast-progress"></span>
            </div>

            <div class="doc-body">
              <div class="doc-path">{s['doc_path']}</div>
              <h2 class="doc-heading">{s['doc_heading']}</h2>
              <div class="skel-line" style="width: 84%;"></div>
              <div class="skel-line" style="width: 66%;"></div>
              <div class="skel-block">
                <div class="skel-line" style="width: 42%; background: rgba(0, 102, 229, 0.14);"></div>
                <div class="skel-line" style="width: 92%;"></div>
                <div class="skel-line" style="width: 74%;"></div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</body>
</html>"""


def build_slide_02_html(lang: str = "en") -> str:
    c = COPY[lang]
    s = c["s2"]
    lines_html = "\n          ".join(f"<div>{line}</div>" for line in s["lines"])
    replacements_json = json.dumps(s["replacements"], ensure_ascii=False)
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
{BASE_CSS}
  .layout {{
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    padding: 56px 0 0 58px;
    display: flex;
    align-items: stretch;
    gap: 38px;
  }}

  .editorial {{
    width: 392px;
    flex-shrink: 0;
    padding-top: 26px;
    padding-bottom: 56px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 22px;
  }}
  .editorial .editorial-h1 {{
    font-size: {s['h1_size']};
  }}
  .feature-lines {{
    margin-top: 10px;
    padding-left: 16px;
    border-left: 3px solid #0066e5;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }}
  .feature-lines div {{
    font-size: 14.5px;
    font-weight: 550;
    color: #334155;
    line-height: 1.45;
  }}

  .stage {{
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }}

  .browser-bleed {{
    height: 736px;
    border-radius: 20px 0 0 0;
    background: #ffffff;
    border: 1px solid rgba(15, 23, 42, 0.1);
    border-right: none;
    border-bottom: none;
    box-shadow:
      0 34px 80px -20px rgba(15, 23, 42, 0.22),
      0 8px 24px -8px rgba(15, 23, 42, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 1);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }}

  .mac-titlebar {{
    height: 44px;
    padding: 0 18px;
    background: #f4f6fa;
    border-bottom: 1px solid rgba(15, 23, 42, 0.075);
    display: flex;
    align-items: center;
    gap: 14px;
    flex-shrink: 0;
  }}
  .traffic-lights {{
    display: flex;
    gap: 7px;
  }}
  .titlebar-text {{
    font-size: 12.5px;
    font-weight: 600;
    color: #64748b;
  }}

  .frame-wrap {{
    flex: 1;
    min-height: 0;
    position: relative;
    overflow: hidden;
    background: #f5f5f7;
  }}
  .dash-iframe {{
    width: 1040px;
    height: 890px;
    border: 0;
    transform: scale(0.778);
    transform-origin: top left;
  }}
</style>
</head>
<body>
  <div class="studio-light">
    <div class="layout">
      <section class="editorial">
        <div class="brand-lockup">
          <img src="/assets/icon128.png" alt="TabOnce" />
          <span>TabOnce</span>
        </div>

        <h1 class="editorial-h1">
          {s['h1_line1']}<br />
          <span class="accent">{s['h1_line2']}</span>
        </h1>

        <p class="editorial-sub">{s['sub']}</p>

        <div class="feature-lines">
          {lines_html}
        </div>
      </section>

      <section class="stage">
        <div class="browser-bleed">
          <div class="mac-titlebar">
            <div class="traffic-lights">
              <span class="tl tl-r"></span>
              <span class="tl tl-y"></span>
              <span class="tl tl-g"></span>
            </div>
            <span class="titlebar-text">{s['titlebar']}</span>
          </div>
          <div class="frame-wrap">
            <iframe id="dashFrame" class="dash-iframe" src="/src/dashboard/dashboard.html?lang={lang}"></iframe>
          </div>
        </div>
      </section>
    </div>
  </div>

  <script>
    (function () {{
      const iframe = document.getElementById("dashFrame");
      const replacements = {replacements_json};

      function polishIframe() {{
        let doc;
        try {{
          doc = iframe.contentDocument;
        }} catch (e) {{
          return;
        }}
        if (!doc || !doc.head || !doc.body) return;

        if (!doc.getElementById("store-polish-style")) {{
          const style = doc.createElement("style");
          style.id = "store-polish-style";
          style.textContent = `
            #demoModeBadge,
            #tabGroupsNoticeBanner,
            #zombieBanner,
            #duplicateBanner,
            .topbar-controls {{
              display: none !important;
            }}
            .app-shell {{
              padding: 16px 20px 32px !important;
              gap: 12px !important;
            }}
            .topbar {{
              padding: 12px 16px !important;
              flex-wrap: nowrap !important;
            }}
            .workspace-grid {{
              grid-template-columns: minmax(0, 1fr) 268px !important;
              gap: 14px !important;
            }}
            .groups-grid {{
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
              gap: 12px !important;
            }}
          `;
          doc.head.appendChild(style);
        }}

        const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {{
          let val = node.nodeValue;
          let changed = false;
          for (const [from, to] of replacements) {{
            if (val.includes(from)) {{
              val = val.split(from).join(to);
              changed = true;
            }}
          }}
          if (changed) node.nodeValue = val;
        }}
      }}

      function waitAndPolish() {{
        let attempts = 0;
        const timer = setInterval(() => {{
          attempts += 1;
          polishIframe();
          try {{
            const doc = iframe.contentDocument;
            const ready =
              doc &&
              doc.querySelectorAll("#groupsGrid .group-card").length > 0;
            if (ready || attempts >= 50) {{
              clearInterval(timer);
              polishIframe();
              setTimeout(polishIframe, 250);
            }}
          }} catch (e) {{
            if (attempts >= 50) clearInterval(timer);
          }}
        }}, 100);
      }}

      iframe.addEventListener("load", () => {{
        polishIframe();
        const obs = new MutationObserver(polishIframe);
        if (iframe.contentDocument && iframe.contentDocument.body) {{
          obs.observe(iframe.contentDocument.body, {{
            childList: true,
            subtree: true,
            characterData: true
          }});
        }}
        waitAndPolish();
      }});
      waitAndPolish();
    }})();
  </script>
</body>
</html>"""


def build_slide_03_html(lang: str = "en") -> str:
    c = COPY[lang]
    s = c["s3"]
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
{BASE_CSS}
  .studio-light {{
    background:
      radial-gradient(circle at 28% 50%, rgba(217, 119, 6, 0.085) 0%, transparent 52%),
      radial-gradient(circle at 78% 20%, rgba(0, 113, 227, 0.1) 0%, transparent 48%),
      linear-gradient(145deg, #f8fafd 0%, #edf2fa 100%);
  }}

  .layout {{
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    padding: 58px 66px;
    display: flex;
    align-items: center;
    gap: 54px;
  }}

  .stage {{
    width: 676px;
    flex-shrink: 0;
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }}

  .triage-card {{
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(26px);
    border: 1px solid rgba(15, 23, 42, 0.085);
    box-shadow:
      0 36px 80px -24px rgba(15, 23, 42, 0.18),
      0 8px 20px -8px rgba(15, 23, 42, 0.06),
      inset 0 1px 0 rgba(255, 255, 255, 1);
    padding: 26px 28px 28px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }}

  .triage-head {{
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 0 4px 10px;
    border-bottom: 1px solid rgba(15, 23, 42, 0.07);
  }}
  .triage-title {{
    font-size: 19px;
    font-weight: 750;
    letter-spacing: -0.02em;
    color: #0f172a;
  }}
  .triage-meta {{
    font-size: 13.5px;
    font-weight: 550;
    color: #64748b;
  }}

  .triage-row {{
    padding: 20px 20px 20px 22px;
    border-radius: 17px;
    background: #f8fafd;
    border: 1px solid rgba(15, 23, 42, 0.06);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
  }}
  .triage-row.is-stale {{
    background: rgba(254, 243, 199, 0.34);
    border-color: rgba(217, 119, 6, 0.22);
    border-left: 4px solid #d97706;
  }}
  .triage-row.is-protected {{
    background: rgba(240, 253, 244, 0.56);
    border-color: rgba(22, 163, 74, 0.18);
  }}
  .triage-row.is-later {{
    background: rgba(239, 246, 255, 0.65);
    border-color: rgba(0, 113, 227, 0.16);
  }}

  .row-info {{
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }}
  .row-name {{
    font-size: 16.5px;
    font-weight: 700;
    color: #0f172a;
    letter-spacing: -0.015em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }}
  .row-desc {{
    font-size: 13.5px;
    font-weight: 500;
    color: #526074;
  }}

  .action-btn {{
    padding: 10px 18px;
    border-radius: 12px;
    font-size: 13.5px;
    font-weight: 650;
    white-space: nowrap;
    flex-shrink: 0;
  }}
  .btn-amber {{
    background: rgba(217, 119, 6, 0.14);
    border: 1px solid rgba(217, 119, 6, 0.34);
    color: #b45309;
  }}
  .btn-blue {{
    background: #0066e5;
    border: 1px solid #0058c7;
    color: #ffffff;
    box-shadow: 0 8px 18px -6px rgba(0, 102, 229, 0.45);
  }}
  .status-safe {{
    font-size: 13.5px;
    font-weight: 650;
    color: #15803d;
    white-space: nowrap;
    flex-shrink: 0;
  }}

  .undo-float {{
    align-self: center;
    display: inline-flex;
    align-items: center;
    gap: 16px;
    padding: 11px 18px 11px 20px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.9);
    color: #ffffff;
    box-shadow: 0 18px 40px -12px rgba(15, 23, 42, 0.35);
    font-size: 13.5px;
    font-weight: 500;
  }}
  .undo-float .dot {{
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: #389cff;
  }}
  .undo-float .undo-link {{
    color: #60b7ff;
    font-weight: 700;
  }}

  .editorial {{
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }}
  .editorial .editorial-h1 {{
    font-size: {s['h1_size']};
  }}
  .editorial-foot {{
    margin-top: 8px;
    padding-top: 20px;
    border-top: 1px solid rgba(15, 23, 42, 0.1);
    font-size: 14px;
    font-weight: 550;
    color: #475569;
    line-height: 1.55;
  }}
</style>
</head>
<body>
  <div class="studio-light">
    <div class="layout">
      <section class="stage">
        <div class="triage-card">
          <div class="triage-head">
            <span class="triage-title">{s['card_title']}</span>
            <span class="triage-meta">{s['card_meta']}</span>
          </div>

          <div class="triage-row is-stale">
            <div class="row-info">
              <div class="row-name">{s['row1_name']}</div>
              <div class="row-desc">{s['row1_desc']}</div>
            </div>
            <div class="action-btn btn-amber">{s['row1_btn']}</div>
          </div>

          <div class="triage-row is-protected">
            <div class="row-info">
              <div class="row-name">{s['row2_name']}</div>
              <div class="row-desc">{s['row2_desc']}</div>
            </div>
            <div class="status-safe">{s['row2_status']}</div>
          </div>

          <div class="triage-row is-later">
            <div class="row-info">
              <div class="row-name">{s['row3_name']}</div>
              <div class="row-desc">{s['row3_desc']}</div>
            </div>
            <div class="action-btn btn-blue">{s['row3_btn']}</div>
          </div>
        </div>

        <div class="undo-float">
          <span class="dot"></span>
          <span>{s['undo_text']}</span>
          <span class="undo-link">{s['undo_link']}</span>
        </div>
      </section>

      <section class="editorial">
        <div class="brand-lockup">
          <img src="/assets/icon128.png" alt="TabOnce" />
          <span>TabOnce</span>
        </div>

        <h1 class="editorial-h1">
          {s['h1_line1']}<br />
          <span class="accent">{s['h1_line2']}</span>
        </h1>

        <p class="editorial-sub">{s['sub']}</p>

        <div class="editorial-foot">{s['foot']}</div>
      </section>
    </div>
  </div>
</body>
</html>"""


def build_slide_04_html(lang: str = "en") -> str:
    c = COPY[lang]
    s = c["s4"]
    trust_html = "\n          ".join(
        f"""<div class="trust-item">
            <div class="trust-num">{num}</div>
            <div class="trust-label">{label}</div>
          </div>"""
        for num, label in s["trust"]
    )
    platforms_html = '<span class="sep">·</span>\n          '.join(
        f"<span>{p}</span>" for p in s["platforms"]
    )
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
{BASE_CSS}
  .layout {{
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    padding: 64px 68px;
    display: flex;
    align-items: center;
    gap: 56px;
  }}

  .editorial {{
    width: 576px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }}
  .editorial .editorial-h1 {{
    font-size: {s['h1_size']};
  }}

  .trust-grid {{
    margin-top: 20px;
    padding-top: 28px;
    border-top: 1px solid rgba(255, 255, 255, 0.14);
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 18px;
  }}
  .trust-item {{
    display: flex;
    flex-direction: column;
    gap: 6px;
  }}
  .trust-item + .trust-item {{
    padding-left: 18px;
    border-left: 1px solid rgba(255, 255, 255, 0.13);
  }}
  .trust-num {{
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.025em;
    color: #ffffff;
    line-height: 1.1;
  }}
  .trust-label {{
    font-size: 13.5px;
    font-weight: 500;
    line-height: 1.45;
    color: rgba(191, 219, 254, 0.78);
  }}

  .stage {{
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 28px;
  }}

  .popup-glow-wrap {{
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }}
  .popup-glow-wrap::before {{
    content: "";
    position: absolute;
    width: 340px;
    height: 340px;
    border-radius: 999px;
    background: radial-gradient(circle, rgba(90, 178, 255, 0.38) 0%, transparent 70%);
    filter: blur(24px);
    z-index: 0;
    pointer-events: none;
  }}

  .popup-shell-outer {{
    position: relative;
    z-index: 1;
    width: 368px;
    height: 468px;
    border-radius: 18px;
    overflow: hidden;
    background: rgba(248, 249, 252, 0.98);
    border: 1px solid rgba(255, 255, 255, 0.7);
    box-shadow:
      0 38px 88px -18px rgba(2, 8, 24, 0.68),
      0 12px 28px -8px rgba(2, 8, 24, 0.35);
  }}
  .popup-iframe {{
    width: 320px;
    height: 407px;
    border: 0;
    display: block;
    transform: scale(1.15);
    transform-origin: top left;
  }}

  .platform-strip {{
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font-size: 13px;
    font-weight: 550;
    color: rgba(226, 238, 255, 0.76);
    white-space: nowrap;
  }}
  .platform-strip .sep {{
    color: rgba(96, 183, 255, 0.55);
  }}
</style>
</head>
<body>
  <div class="studio-dark">
    <div class="layout">
      <section class="editorial">
        <div class="brand-lockup">
          <img src="/assets/icon128.png" alt="TabOnce" />
          <span>TabOnce</span>
        </div>

        <h1 class="editorial-h1">
          {s['h1_line1']}<br />
          <span class="accent">{s['h1_line2']}</span>
        </h1>

        <p class="editorial-sub">{s['sub']}</p>

        <div class="trust-grid">
          {trust_html}
        </div>
      </section>

      <section class="stage">
        <div class="popup-glow-wrap">
          <div class="popup-shell-outer" id="popupOuter">
            <iframe id="popupFrame" class="popup-iframe" src="/src/popup/popup.html?lang={lang}"></iframe>
          </div>
        </div>

        <div class="platform-strip">
          {platforms_html}
        </div>
      </section>
    </div>
  </div>

  <script>
    (function () {{
      const iframe = document.getElementById("popupFrame");
      const outer = document.getElementById("popupOuter");
      const SCALE = 1.15;

      function syncHeight() {{
        try {{
          const doc = iframe.contentDocument;
          if (!doc || !doc.body) return;
          const shell = doc.getElementById("popupShell");
          const h = shell ? shell.scrollHeight : doc.body.scrollHeight;
          if (h > 300) {{
            iframe.style.height = h + "px";
            outer.style.height = Math.ceil(h * SCALE) + "px";
          }}
        }} catch (e) {{}}
      }}

      function waitAndSync() {{
        let attempts = 0;
        const timer = setInterval(() => {{
          attempts += 1;
          syncHeight();
          try {{
            const doc = iframe.contentDocument;
            const subText = doc?.getElementById("overviewSub")?.textContent || "";
            if (subText.includes("14") || attempts >= 50) {{
              clearInterval(timer);
              syncHeight();
              setTimeout(syncHeight, 250);
            }}
          }} catch (e) {{
            if (attempts >= 50) clearInterval(timer);
          }}
        }}, 100);
      }}

      iframe.addEventListener("load", () => {{
        syncHeight();
        if (iframe.contentDocument && iframe.contentDocument.body) {{
          const obs = new MutationObserver(syncHeight);
          obs.observe(iframe.contentDocument.body, {{
            childList: true,
            subtree: true,
            characterData: true
          }});
        }}
        waitAndSync();
      }});
      waitAndSync();
    }})();
  </script>
</body>
</html>"""


def build_promo_small_html(lang: str = "en") -> str:
    c = COPY[lang]
    p = c["promo"]
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
  * {{ box-sizing: border-box; }}
  html, body {{
    margin: 0;
    padding: 0;
    width: 440px;
    height: 280px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
      "PingFang SC", "Hiragino Sans GB", "Helvetica Neue", sans-serif;
    -webkit-font-smoothing: antialiased;
  }}
  .tile {{
    position: relative;
    width: 440px;
    height: 280px;
    padding: 30px 32px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    color: #0f172a;
    background:
      radial-gradient(circle at 86% 22%, rgba(56, 156, 255, 0.22) 0%, rgba(10, 132, 255, 0.07) 42%, transparent 66%),
      radial-gradient(circle at 12% 88%, rgba(90, 178, 255, 0.16) 0%, transparent 50%),
      linear-gradient(145deg, #f8fbff 0%, #edf4fe 56%, #e2eeff 100%);
  }}

  .watermark {{
    position: absolute;
    right: -12px;
    top: 24px;
    width: 176px;
    height: 176px;
    pointer-events: none;
  }}
  .wm-back {{
    position: absolute;
    left: 0;
    top: 0;
    width: 104px;
    height: 104px;
    border-radius: 26px;
    background: rgba(255, 255, 255, 0.52);
    border: 1px solid rgba(255, 255, 255, 0.9);
    box-shadow: 0 12px 28px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.95);
  }}
  .wm-front {{
    position: absolute;
    right: 0;
    bottom: 0;
    width: 104px;
    height: 104px;
    border-radius: 26px;
    background: linear-gradient(145deg, rgba(90, 178, 255, 0.28), rgba(10, 132, 255, 0.18));
    border: 1px solid rgba(255, 255, 255, 0.82);
    box-shadow: 0 14px 32px rgba(10, 132, 255, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  }}

  .icon {{
    position: relative;
    z-index: 1;
    width: 56px;
    height: 56px;
    display: block;
    filter: drop-shadow(0 10px 20px rgba(10, 132, 255, 0.28));
  }}

  .titles {{
    position: relative;
    z-index: 1;
  }}
  .titles h1 {{
    margin: 0;
    font-size: 36px;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.08;
    color: #0f172a;
  }}
  .titles .tagline {{
    margin: 7px 0 4px;
    font-size: {p['tagline_size']};
    font-weight: 650;
    color: #0066e5;
  }}
  .titles .sub {{
    margin: 0;
    font-size: 12px;
    font-weight: 500;
    color: #526074;
  }}
</style>
</head>
<body>
  <div class="tile">
    <div class="watermark" aria-hidden="true">
      <div class="wm-back"></div>
      <div class="wm-front"></div>
    </div>

    <img class="icon" src="/assets/icon128.png" alt="TabOnce" />

    <div class="titles">
      <h1>TabOnce</h1>
      <p class="tagline">{p['tagline']}</p>
      <p class="sub">{p['sub']}</p>
    </div>
  </div>
</body>
</html>"""


def render_store_icon():
    src = Image.open(ROOT / "assets/icon128.png").convert("RGBA")
    canvas = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    inner = src.resize((96, 96), Image.Resampling.LANCZOS)
    canvas.paste(inner, (16, 16), inner)
    out = STORE_DIR / "store-icon-128x128.png"
    canvas.save(out, format="PNG")
    print(f"Saved {out.relative_to(ROOT)}: {canvas.size} {canvas.mode}")


class QuietAssetHandler(SimpleHTTPRequestHandler):
    requested_paths = set()

    def do_GET(self):
        clean_path = self.path.split("?", 1)[0]
        type(self).requested_paths.add(clean_path)
        if clean_path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()

    def log_message(self, format, *args):
        return


def capture_html_to_rgb_png(
    base_url: str,
    html_rel_path: str,
    width: int,
    height: int,
    out_path: Path,
    profile_dir: Path,
    required_asset=None,
):
    raw_shot = out_path.parent / f"_raw_{out_path.name}"
    max_attempts = 4 if required_asset else 1
    for attempt in range(1, max_attempts + 1):
        QuietAssetHandler.requested_paths.clear()
        attempt_profile = profile_dir / f"run-{attempt}"
        attempt_profile.mkdir(parents=True, exist_ok=True)
        cmd = [
            CHROME_BIN,
            "--headless=new",
            "--disable-gpu",
            "--no-first-run",
            "--no-default-browser-check",
            f"--user-data-dir={attempt_profile}",
            "--hide-scrollbars",
            "--force-device-scale-factor=2",
            f"--window-size={width},{height}",
            "--virtual-time-budget=20000",
            "--run-all-compositor-stages-before-draw",
            f"--screenshot={raw_shot}",
            f"{base_url}/{html_rel_path}",
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if not required_asset or required_asset in QuietAssetHandler.requested_paths:
            break
        print(
            f"Retrying {out_path.relative_to(ROOT)} (attempt {attempt}/{max_attempts}: {required_asset} not loaded yet)"
        )
    else:
        raise RuntimeError(
            f"Failed to load required asset {required_asset} for {out_path.name}"
        )

    with Image.open(raw_shot) as img:
        rgb = img.convert("RGB")
        if rgb.size != (width, height):
            rgb = rgb.resize((width, height), Image.Resampling.LANCZOS)
        rgb.save(out_path, format="PNG", optimize=True)
    raw_shot.unlink(missing_ok=True)
    with Image.open(out_path) as check:
        print(f"Saved {out_path.relative_to(ROOT)}: {check.size} {check.mode}")


def main():
    STORE_DIR.mkdir(parents=True, exist_ok=True)
    ZH_STORE_DIR.mkdir(parents=True, exist_ok=True)
    render_store_icon()

    locales = [
        ("en", STORE_DIR),
        ("zh", ZH_STORE_DIR),
    ]

    with tempfile.TemporaryDirectory(dir=ROOT) as tmp_dir:
        tmp_path = Path(tmp_dir)
        handler = partial(QuietAssetHandler, directory=str(ROOT))
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        port = server.server_address[1]
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            base_url = f"http://127.0.0.1:{port}"
            for lang, out_dir in locales:
                pages = [
                    ("01-dedup-toast-1280x800.png", build_slide_01_html(lang), 1280, 800, None),
                    ("02-dashboard-overview-1280x800.png", build_slide_02_html(lang), 1280, 800, "/src/shared/rules.js"),
                    ("03-smart-insights-1280x800.png", build_slide_03_html(lang), 1280, 800, None),
                    ("04-popup-privacy-1280x800.png", build_slide_04_html(lang), 1280, 800, "/src/shared/rules.js"),
                    ("promo-small-440x280.png", build_promo_small_html(lang), 440, 280, None),
                ]
                for filename, html, w, h, req_asset in pages:
                    html_file = tmp_path / f"{lang}-{filename}.html"
                    html_file.write_text(html, encoding="utf-8")
                    profile_dir = tmp_path / f"profile-{lang}-{filename}"
                    profile_dir.mkdir(exist_ok=True)
                    rel = html_file.relative_to(ROOT).as_posix()
                    capture_html_to_rgb_png(
                        base_url,
                        rel,
                        w,
                        h,
                        out_dir / filename,
                        profile_dir,
                        required_asset=req_asset,
                    )
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
