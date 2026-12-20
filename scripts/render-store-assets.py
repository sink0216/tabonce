#!/usr/bin/env python3
"""Render Chrome Web Store icon, 1280x800 screenshots, and 440x280 promo tiles (EN + zh-CN) for TabOnce.

Visual system: Shazam / Apple Editorial minimalist composition + restrained cool-tech color rhythm,
100% faithful to TabOnce's real upgraded macOS 26 Liquid Glass UI:
  01 · Porcelain White   (Editorial Notion/Feishu-style doc + real browser tab bar + pop-out icon + dark HUD Toast)
  02 · Electric Blue     (Top-bleeding enlarged real TabOnce Dashboard Smart Grouping & Native Groups UI + bottom headline)
  03 · Ice Mist Blue     (Real single-accent Liquid Glass Inactive Tabs & Save for Later showcase + undo pill)
  04 · Midnight Obsidian (Real live upgraded TabOnce Popup iframe framed with luminous Liquid Glass rim)
"""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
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

  .brand-lockup {
    display: inline-flex;
    align-items: center;
    gap: 11px;
  }
  .brand-lockup img {
    width: 34px;
    height: 34px;
    display: block;
    filter: drop-shadow(0 6px 14px rgba(0, 113, 227, 0.28));
  }
  .brand-lockup span {
    font-size: 22px;
    font-weight: 800;
    letter-spacing: -0.03em;
  }

  .hero-h1 {
    margin: 0;
    font-weight: 800;
    line-height: 1.14;
    letter-spacing: -0.035em;
    text-align: center;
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
            "h1_size": "56px",
            "h1_line1": "Same document.",
            "h1_line2": "Just one tab.",
            "tab_active": "Q4 Product Roadmap · Docs",
            "tab_other": "Design System · Figma",
            "url": "docs.google.com/document/d/q4-product-roadmap",
            "toast_copy": "Switched back to existing tab",
            "toast_btn": "Open Anyway",
            "doc_crumb": "Product Workspace  /  Q4 Planning",
            "doc_title": "Q4 Product Launch &amp; Growth Spec",
            "doc_meta_author": "Alex Chen",
            "doc_meta_time": "Edited 2m ago · 4 viewing",
            "doc_sec1": "01 · Key Milestones",
            "doc_p1": "Ship unified tab grouping sync and zero-latency duplicate switching across Chrome, Edge, and Firefox.",
            "doc_check1": "Normalize tracking links across 14+ doc platforms",
            "doc_check2": "Keep active scroll position when jumping back",
            "doc_note_title": "Design Note",
            "doc_note_body": "Never hijack the New Tab page; keep all URL matching 100% local in memory.",
        },
        "s2": {
            "h1_size": "54px",
            "h1_line1": "Organize tabs",
            "h1_line2": "into native groups",
            "suggest_title": "5 tabs ready to group",
            "suggest_desc": "2 into existing · 1 new group",
            "suggest_cta": "Group All",
            "g1_name": "Docs",
            "g1_count": "2",
            "g1_meta": "Window 1",
            "g1_r1_ic": "D",
            "g1_r1_t": "Q4 Product Roadmap",
            "g1_r1_s": "1m ago · 15 visits",
            "g1_r2_ic": "N",
            "g1_r2_t": "Design System Spec 2.0",
            "g1_r2_s": "Yesterday · 9 visits",
            "g1_r2_st": "Primary ×2",
            "g2_name": "Design Review",
            "g2_count": "2",
            "g2_meta": "Window 1",
            "g2_r1_ic": "F",
            "g2_r1_t": "Design System UI Kit",
            "g2_r1_s": "40m ago · 9 visits",
            "g2_r2_ic": "L",
            "g2_r2_t": "TabOnce Local Preview",
            "g2_r2_s": "15m ago · 11 visits",
            "g2_r2_st": ":5173",
            "g3_name": "Workspace",
            "g3_count": "2",
            "g3_meta": "Window 2",
            "g3_r1_ic": "G",
            "g3_r1_t": "Inbox · Gmail",
            "g3_r1_s": "50m ago · 6 visits",
        },
        "s3": {
            "h1_size": "54px",
            "h1_line1": "Close idle tabs.",
            "h1_line2": "Keep what matters.",
            "card_head": "Inactive Tabs",
            "card_meta": "Idle over 24h",
            "row1_ic": "V",
            "row1_title": "vercel/next.js · Issue #12345",
            "row1_sub": "Idle 4 days · Visited once",
            "row1_btn": "Close",
            "row2_ic": "N",
            "row2_title": "Design System 2.0 · Notion",
            "row2_sub": "Idle 29 hours · Visited 9 times this week",
            "row2_status": "Protected",
            "row3_ic": "M",
            "row3_title": "Web Audio API · MDN Deep Dive",
            "row3_sub": "Great read · Park without losing it",
            "row3_btn": "Save for Later",
            "undo_copy": "Closed 3 low-visit inactive tabs",
            "undo_btn": "Undo",
            "undo_kbd": "⌘Z",
        },
        "s4": {
            "h1_size": "54px",
            "h1_line1": "Keeps your New Tab.",
            "h1_line2": "100% local &amp; private.",
        },
        "promo": {
            "tagline": "One document. One tab.",
            "tagline_size": "17px",
        },
    },
    "zh": {
        "html_lang": "zh-CN",
        "s1": {
            "h1_size": "56px",
            "h1_line1": "同一篇文档",
            "h1_line2": "只留一个标签页",
            "tab_active": "飞书 · Q4 产品方案评审",
            "tab_other": "Figma · 交互稿",
            "url": "feishu.cn/docx/q4-product-roadmap",
            "toast_copy": "已为你切回已打开的文档",
            "toast_btn": "仍要双开",
            "doc_crumb": "团队空间  /  产品设计  /  Q4 规划",
            "doc_title": "Q4 产品增长与体验升级方案",
            "doc_meta_author": "产品设计组",
            "doc_meta_time": "2 分钟前更新 · 4 人正在查看",
            "doc_sec1": "一、核心里程碑",
            "doc_p1": "打通多端标签防重复切回与浏览器原生彩色分组同步，让高频文档协作始终保持清爽专注。",
            "doc_check1": "内置飞书、Notion、Figma 等 14+ 平台智能去参",
            "doc_check2": "自动切回原标签并保留当前阅读滚动位置",
            "doc_note_title": "设计原则",
            "doc_note_body": "不接管浏览器新标签页，所有链接识别与分组建议均在本地内存完成。",
        },
        "s2": {
            "h1_size": "54px",
            "h1_line1": "杂乱标签页",
            "h1_line2": "一键归入原生分组",
            "suggest_title": "5 个标签可自动分组",
            "suggest_desc": "2 组归入现有 · 1 组新建分组",
            "suggest_cta": "一键分组",
            "g1_name": "文档",
            "g1_count": "2",
            "g1_meta": "窗口 1",
            "g1_r1_ic": "飞",
            "g1_r1_t": "Q4 产品方案评审",
            "g1_r1_s": "1 分钟前 · 15 次",
            "g1_r2_ic": "N",
            "g1_r2_t": "设计系统规范 2.0",
            "g1_r2_s": "昨天 · 9 次",
            "g1_r2_st": "主标签 ×2",
            "g2_name": "产品评审",
            "g2_count": "2",
            "g2_meta": "窗口 1",
            "g2_r1_ic": "F",
            "g2_r1_t": "Design System UI Kit",
            "g2_r1_s": "40 分钟前 · 9 次",
            "g2_r2_ic": "L",
            "g2_r2_t": "TabOnce 本地预览台",
            "g2_r2_s": "15 分钟前 · 11 次",
            "g2_r2_st": ":5173",
            "g3_name": "日常协同",
            "g3_count": "2",
            "g3_meta": "窗口 2",
            "g3_r1_ic": "M",
            "g3_r1_t": "收件箱 - Gmail",
            "g3_r1_s": "50 分钟前 · 6 次",
        },
        "s3": {
            "h1_size": "54px",
            "h1_line1": "闲置页轻松清理",
            "h1_line2": "常用页自动保护",
            "card_head": "闲置标签整理",
            "card_meta": "超过 24 小时未看",
            "row1_ic": "V",
            "row1_title": "vercel/next.js · Issue #12345",
            "row1_sub": "4 天未看 · 仅访问 1 次",
            "row1_btn": "直接关闭",
            "row2_ic": "N",
            "row2_title": "设计系统规范 2.0 · Notion",
            "row2_sub": "29 小时未看 · 本周常看 9 次",
            "row2_status": "自动保护",
            "row3_ic": "M",
            "row3_title": "Web Audio API · 深度参考指南",
            "row3_sub": "现在没空看 · 暂存不丢失",
            "row3_btn": "稍后阅读",
            "undo_copy": "已清理 3 个低频闲置标签",
            "undo_btn": "撤销恢复",
            "undo_kbd": "⌘Z",
        },
        "s4": {
            "h1_size": "54px",
            "h1_line1": "不抢新标签页",
            "h1_line2": "数据绝不出浏览器",
        },
        "promo": {
            "tagline": "同一篇文档，只留一个标签页",
            "tagline_size": "16.5px",
        },
    },
}


def build_slide_01_html(lang: str = "en") -> str:
    """Slide 1: Porcelain White Canvas · Editorial Real Document + Tab Bar + Pop-out Icon + Dark HUD Toast."""
    c = COPY[lang]
    s = c["s1"]
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
{BASE_CSS}
  .canvas {{
    position: relative;
    width: 100%;
    height: 100%;
    background:
      radial-gradient(circle at 50% 0%, rgba(56, 152, 255, 0.09) 0%, transparent 56%),
      linear-gradient(180deg, #fbfdff 0%, #eff3f9 100%);
    color: #0e1320;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 48px 72px 0;
  }}

  .header {{
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    z-index: 2;
  }}
  .header .brand-lockup span {{ color: #0e1320; }}
  .header .hero-h1 {{
    font-size: {s['h1_size']};
    color: #0e1320;
  }}

  .browser-stage {{
    position: relative;
    margin-top: auto;
    width: 1048px;
    height: 504px;
    border-radius: 24px 24px 0 0;
    background: #ffffff;
    border: 1px solid rgba(15, 23, 42, 0.09);
    border-bottom: none;
    box-shadow:
      0 -10px 48px -18px rgba(15, 23, 42, 0.12),
      0 34px 80px -20px rgba(15, 23, 42, 0.22);
    display: flex;
    flex-direction: column;
    overflow: visible;
  }}

  /* Authentic Chrome-style tab strip + clean address row */
  .chrome-tabs {{
    height: 46px;
    padding: 8px 24px 0 20px;
    background: #eef2f7;
    border-radius: 24px 24px 0 0;
    display: flex;
    align-items: flex-end;
    gap: 10px;
    flex-shrink: 0;
  }}
  .traffic-lights {{
    display: flex;
    gap: 7.5px;
    padding-bottom: 13px;
    margin-right: 10px;
  }}
  .b-tab {{
    height: 36px;
    padding: 0 16px;
    border-radius: 12px 12px 0 0;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 550;
    color: #64748b;
  }}
  .b-tab.is-active {{
    background: #ffffff;
    color: #111318;
    font-weight: 650;
    box-shadow: 0 -2px 10px rgba(15, 23, 42, 0.05);
  }}
  .b-tab-dot {{
    width: 8px;
    height: 8px;
    border-radius: 3px;
    background: #0071e3;
  }}
  .b-tab-dot.is-muted {{ background: #94a3b8; }}

  .chrome-omnibox {{
    height: 42px;
    padding: 0 24px 0 22px;
    background: #ffffff;
    border-bottom: 1px solid rgba(15, 23, 42, 0.065);
    display: flex;
    align-items: center;
    gap: 14px;
    flex-shrink: 0;
  }}
  .nav-arrows {{
    display: flex;
    gap: 10px;
    color: #9aa3b4;
    font-size: 14px;
    font-weight: 600;
  }}
  .url-bar {{
    flex: 1;
    height: 28px;
    padding: 0 13px;
    border-radius: 999px;
    background: #f4f6fa;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12.5px;
    font-weight: 500;
    color: #64748b;
  }}
  .url-dot {{
    width: 6.5px;
    height: 6.5px;
    border-radius: 999px;
    background: #0071e3;
  }}

  /* Sunlit Apple / Notion / Feishu Editorial Document Page */
  .doc-stage {{
    position: relative;
    flex: 1;
    background: #ffffff;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }}

  /* Serene luminous abstract sapphire-pearl editorial cover banner */
  .doc-cover {{
    height: 112px;
    background:
      radial-gradient(ellipse at 18% 40%, rgba(125, 200, 255, 0.52) 0%, transparent 56%),
      radial-gradient(ellipse at 74% 30%, rgba(0, 113, 227, 0.24) 0%, transparent 58%),
      linear-gradient(125deg, #e7f1ff 0%, #f3f7fe 48%, #dcebff 100%);
    border-bottom: 1px solid rgba(15, 23, 42, 0.05);
    position: relative;
    flex-shrink: 0;
  }}
  .doc-cover-crumb {{
    position: absolute;
    left: 64px;
    top: 22px;
    font-size: 12px;
    font-weight: 600;
    color: rgba(15, 23, 42, 0.48);
    letter-spacing: 0.01em;
  }}

  /* Real upgraded TabOnce Dark Frosted Liquid Glass HUD Toast (ultra crisp over bright doc!) */
  .hud-toast {{
    position: absolute;
    top: 28px;
    right: 36px;
    z-index: 10;
    display: inline-flex;
    align-items: center;
    gap: 14px;
    padding: 13px 15px 15px 17px;
    border-radius: 20px;
    background: rgba(18, 22, 32, 0.9);
    backdrop-filter: blur(36px) saturate(195%);
    border: 1px solid rgba(255, 255, 255, 0.16);
    box-shadow:
      0 30px 64px -16px rgba(15, 23, 42, 0.42),
      0 10px 24px -8px rgba(15, 23, 42, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.22);
    overflow: hidden;
  }}
  .hud-toast img {{
    width: 28px;
    height: 28px;
    display: block;
    flex-shrink: 0;
  }}
  .hud-copy {{
    font-size: 16.5px;
    font-weight: 600;
    letter-spacing: -0.015em;
    color: #f8fafc;
    white-space: nowrap;
  }}
  .hud-divider {{
    width: 1px;
    height: 18px;
    background: rgba(255, 255, 255, 0.16);
  }}
  .hud-btn {{
    padding: 8.5px 16px;
    border-radius: 999px;
    background: #0a84ff;
    color: #ffffff;
    font-size: 14px;
    font-weight: 650;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }}
  .hud-progress {{
    position: absolute;
    left: 0;
    bottom: 0;
    height: 3px;
    width: 68%;
    background: linear-gradient(90deg, #60b7ff, #0a84ff);
  }}

  /* Editorial two-column document canvas */
  .doc-sheet {{
    flex: 1;
    padding: 28px 64px 0;
    display: grid;
    grid-template-columns: 1.45fr 0.85fr;
    gap: 44px;
    align-items: start;
  }}
  .doc-h1 {{
    margin: 0;
    font-size: 31px;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.18;
    color: #111318;
  }}
  .doc-meta {{
    margin-top: 12px;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13px;
    color: #64748b;
  }}
  .doc-avatar {{
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: #e6f0ff;
    color: #0071e3;
    font-size: 11px;
    font-weight: 750;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }}
  .doc-sec {{
    margin-top: 22px;
    font-size: 14px;
    font-weight: 750;
    color: #111318;
    letter-spacing: -0.01em;
  }}
  .doc-p {{
    margin: 7px 0 0;
    font-size: 14px;
    line-height: 1.62;
    color: #4b5563;
  }}
  .doc-checks {{
    margin-top: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }}
  .doc-check-row {{
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 13.5px;
    font-weight: 500;
    color: #1f2937;
  }}
  .check-box {{
    width: 17px;
    height: 17px;
    border-radius: 5px;
    background: #0071e3;
    color: #ffffff;
    font-size: 11px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }}

  /* Right editorial callout card (subtle Notion/Craft feel) */
  .doc-callout {{
    margin-top: 10px;
    padding: 20px 22px;
    border-radius: 16px;
    background: #f6f9fd;
    border: 1px solid rgba(15, 23, 42, 0.06);
  }}
  .doc-callout-title {{
    font-size: 12px;
    font-weight: 750;
    letter-spacing: 0.03em;
    color: #0071e3;
    text-transform: uppercase;
  }}
  .doc-callout-body {{
    margin-top: 8px;
    font-size: 13.5px;
    line-height: 1.6;
    color: #475569;
  }}
</style>
</head>
<body>
  <div class="canvas">
    <header class="header">
      <div class="brand-lockup">
        <img src="/assets/icon128.png" alt="TabOnce" />
        <span>TabOnce</span>
      </div>
      <h1 class="hero-h1">
        {s['h1_line1']}<br />{s['h1_line2']}
      </h1>
    </header>

    <section class="browser-stage">
      <div class="chrome-tabs">
        <div class="traffic-lights">
          <span class="tl tl-r"></span>
          <span class="tl tl-y"></span>
          <span class="tl tl-g"></span>
        </div>
        <div class="b-tab is-active">
          <span class="b-tab-dot"></span>
          <span>{s['tab_active']}</span>
        </div>
        <div class="b-tab">
          <span class="b-tab-dot is-muted"></span>
          <span>{s['tab_other']}</span>
        </div>
      </div>

      <div class="chrome-omnibox">
        <div class="nav-arrows">
          <span>←</span>
          <span>→</span>
          <span>↻</span>
        </div>
        <div class="url-bar">
          <span class="url-dot"></span>
          <span>{s['url']}</span>
        </div>
      </div>

      <div class="doc-stage">
        <div class="doc-cover">
          <span class="doc-cover-crumb">{s['doc_crumb']}</span>
        </div>

        <div class="hud-toast">
          <img src="/assets/icon128.png" alt="" />
          <span class="hud-copy">{s['toast_copy']}</span>
          <span class="hud-divider"></span>
          <span class="hud-btn">{s['toast_btn']}</span>
          <span class="hud-progress"></span>
        </div>

        <div class="doc-sheet">
          <div>
            <h2 class="doc-h1">{s['doc_title']}</h2>
            <div class="doc-meta">
              <span class="doc-avatar">T</span>
              <span><strong>{s['doc_meta_author']}</strong></span>
              <span>·</span>
              <span>{s['doc_meta_time']}</span>
            </div>
            <div class="doc-sec">{s['doc_sec1']}</div>
            <p class="doc-p">{s['doc_p1']}</p>
            <div class="doc-checks">
              <div class="doc-check-row"><span class="check-box">✓</span><span>{s['doc_check1']}</span></div>
              <div class="doc-check-row"><span class="check-box">✓</span><span>{s['doc_check2']}</span></div>
            </div>
          </div>

          <aside class="doc-callout">
            <div class="doc-callout-title">{s['doc_note_title']}</div>
            <div class="doc-callout-body">{s['doc_note_body']}</div>
          </aside>
        </div>
      </div>
    </section>
  </div>
</body>
</html>"""


def build_slide_02_html(lang: str = "en") -> str:
    """Slide 2: Electric Blue Canvas · Top-bleeding Enlarged REAL TabOnce Dashboard UI + Bottom Headline."""
    c = COPY[lang]
    s = c["s2"]
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
{BASE_CSS}
  .canvas {{
    position: relative;
    width: 100%;
    height: 100%;
    background:
      radial-gradient(circle at 50% 6%, rgba(120, 200, 255, 0.36) 0%, transparent 56%),
      linear-gradient(155deg, #1682ff 0%, #0060e5 52%, #0040b3 100%);
    color: #ffffff;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0 72px 54px;
  }}

  /* Top-bleeding enlarged real TabOnce Dashboard Glass Stage */
  .dash-stage {{
    width: 1020px;
    background: linear-gradient(160deg, #f3f6fb 0%, #f7f9fc 100%);
    border: 1px solid rgba(255, 255, 255, 0.85);
    border-top: none;
    border-radius: 0 0 32px 32px;
    box-shadow:
      0 44px 96px -22px rgba(0, 22, 74, 0.5),
      0 14px 32px -10px rgba(0, 22, 74, 0.22);
    padding: 28px 32px 30px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    color: #111318;
  }}

  /* Real TabOnce Insights Strip (exact 1:1 visual language) */
  .suggest-bar {{
    background: rgba(255, 255, 255, 0.88);
    border: 1px solid rgba(15, 23, 42, 0.068);
    border-radius: 17px;
    padding: 13px 16px;
    box-shadow: 0 10px 26px -14px rgba(15, 23, 42, 0.1), inset 0 1px 0 #ffffff;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }}
  .suggest-left {{
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }}
  .suggest-ic {{
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: rgba(0, 113, 227, 0.1);
    color: #0071e3;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }}
  .suggest-copy {{
    display: flex;
    align-items: baseline;
    gap: 9px;
    font-size: 16px;
    white-space: nowrap;
  }}
  .suggest-copy strong {{ font-weight: 700; color: #111318; letter-spacing: -0.015em; }}
  .suggest-copy span {{ font-size: 14.5px; color: #647084; font-weight: 500; }}
  .cta-pill {{
    padding: 9px 18px;
    border-radius: 999px;
    background: #0071e3;
    color: #ffffff;
    font-size: 14.5px;
    font-weight: 650;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }}

  /* Real TabOnce Native Group Liquid Glass Cards (2-column masonry feel) */
  .groups-row {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }}
  .g-card {{
    background: rgba(255, 255, 255, 0.88);
    border: 1px solid rgba(15, 23, 42, 0.068);
    border-radius: 22px;
    padding: 18px 18px 16px;
    box-shadow: 0 12px 30px -16px rgba(15, 23, 42, 0.1), inset 0 1px 0 #ffffff;
    display: flex;
    flex-direction: column;
    gap: 11px;
  }}
  .g-head {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 2px;
  }}
  .g-title-wrap {{
    display: flex;
    align-items: center;
    gap: 10px;
  }}
  .cg-dot {{
    width: 10px;
    height: 10px;
    border-radius: 999px;
    flex-shrink: 0;
  }}
  .cg-yellow {{ background: #f29900; box-shadow: 0 0 0 4px rgba(242, 153, 0, 0.16); }}
  .cg-purple {{ background: #9333ea; box-shadow: 0 0 0 4px rgba(147, 51, 234, 0.16); }}
  .g-name {{
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #111318;
  }}
  .g-count {{
    font-size: 13.5px;
    font-weight: 550;
    color: #8a92a3;
  }}
  .g-meta {{
    font-size: 12.5px;
    color: #8a92a3;
    font-weight: 500;
  }}

  .t-list {{
    display: flex;
    flex-direction: column;
    gap: 5px;
  }}
  .t-row {{
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 11px 12px;
    border-radius: 14px;
  }}
  .t-row.is-active {{
    background: rgba(0, 113, 227, 0.085);
  }}
  .t-row.is-active::before {{
    content: "";
    position: absolute;
    left: 0;
    top: 11px;
    bottom: 11px;
    width: 3px;
    border-radius: 99px;
    background: #0071e3;
  }}
  .t-fav {{
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: rgba(15, 23, 42, 0.048);
    border: 0.5px solid rgba(15, 23, 42, 0.07);
    color: #5c6372;
    font-size: 14px;
    font-weight: 750;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }}
  .t-info {{ flex: 1; min-width: 0; }}
  .t-title {{
    font-size: 15.5px;
    font-weight: 620;
    letter-spacing: -0.015em;
    color: #111318;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }}
  .t-sub {{
    margin-top: 2px;
    font-size: 12.5px;
    color: #8a92a3;
  }}
  .t-status {{
    font-size: 13px;
    font-weight: 650;
    color: #0071e3;
    white-space: nowrap;
    flex-shrink: 0;
  }}

  .bottom-headline {{
    margin-top: auto;
    padding-top: 24px;
    text-align: center;
  }}
  .bottom-headline .hero-h1 {{
    font-size: {s['h1_size']};
    color: #ffffff;
    text-shadow: 0 10px 28px rgba(0, 26, 86, 0.24);
  }}
</style>
</head>
<body>
  <div class="canvas">
    <section class="dash-stage">
      <!-- Real Smart Grouping Strip -->
      <div class="suggest-bar">
        <div class="suggest-left">
          <span class="suggest-ic">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="2.5" width="5" height="4.5" rx="1.2" stroke="currentColor" stroke-width="1.45" />
              <rect x="9" y="2.5" width="5" height="4.5" rx="1.2" stroke="currentColor" stroke-width="1.45" />
              <rect x="2" y="9" width="12" height="4.5" rx="1.2" stroke="currentColor" stroke-width="1.45" />
            </svg>
          </span>
          <div class="suggest-copy">
            <strong>{s['suggest_title']}</strong>
            <span>· {s['suggest_desc']}</span>
          </div>
        </div>
        <span class="cta-pill">{s['suggest_cta']}</span>
      </div>

      <!-- Real Native Tab Group Cards -->
      <div class="groups-row">
        <div class="g-card">
          <div class="g-head">
            <div class="g-title-wrap">
              <span class="cg-dot cg-yellow"></span>
              <span class="g-name">{s['g1_name']}</span>
              <span class="g-count">{s['g1_count']}</span>
            </div>
            <span class="g-meta">{s['g1_meta']}</span>
          </div>
          <div class="t-list">
            <div class="t-row is-active">
              <span class="t-fav" style="color:#0071e3;background:rgba(0,113,227,0.1);border-color:rgba(0,113,227,0.16);">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="3" y="2.2" width="10" height="11.6" rx="2.2" stroke="currentColor" stroke-width="1.4"/>
                  <path d="M5.5 5.8H10.5M5.5 8.4H10.5M5.5 11H8.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
                </svg>
              </span>
              <div class="t-info">
                <div class="t-title">{s['g1_r1_t']}</div>
                <div class="t-sub">{s['g1_r1_s']}</div>
              </div>
            </div>
            <div class="t-row">
              <span class="t-fav">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 4.5C3 3.4 3.9 2.5 5 2.5H11C12.1 2.5 13 3.4 13 4.5V11.5C13 12.6 12.1 13.5 11 13.5H5C3.9 13.5 3 12.6 3 11.5V4.5Z" stroke="currentColor" stroke-width="1.4"/>
                  <path d="M6 10.5V5.5L10 10.5V5.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </span>
              <div class="t-info">
                <div class="t-title">{s['g1_r2_t']}</div>
                <div class="t-sub">{s['g1_r2_s']}</div>
              </div>
              <span class="t-status">{s['g1_r2_st']}</span>
            </div>
          </div>
        </div>

        <div class="g-card">
          <div class="g-head">
            <div class="g-title-wrap">
              <span class="cg-dot cg-purple"></span>
              <span class="g-name">{s['g2_name']}</span>
              <span class="g-count">{s['g2_count']}</span>
            </div>
            <span class="g-meta">{s['g2_meta']}</span>
          </div>
          <div class="t-list">
            <div class="t-row">
              <span class="t-fav">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2.5" y="2.5" width="4.8" height="4.8" rx="1.4" stroke="currentColor" stroke-width="1.35"/>
                  <rect x="8.7" y="2.5" width="4.8" height="4.8" rx="2.4" stroke="currentColor" stroke-width="1.35"/>
                  <rect x="2.5" y="8.7" width="4.8" height="4.8" rx="2.4" stroke="currentColor" stroke-width="1.35"/>
                  <circle cx="11.1" cy="11.1" r="2.4" stroke="currentColor" stroke-width="1.35"/>
                </svg>
              </span>
              <div class="t-info">
                <div class="t-title">{s['g2_r1_t']}</div>
                <div class="t-sub">{s['g2_r1_s']}</div>
              </div>
            </div>
            <div class="t-row">
              <span class="t-fav">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M5.6 5.2L2.8 8L5.6 10.8M10.4 5.2L13.2 8L10.4 10.8M8.8 3.6L7.2 12.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </span>
              <div class="t-info">
                <div class="t-title">{s['g2_r2_t']}</div>
                <div class="t-sub">{s['g2_r2_s']}</div>
              </div>
              <span class="t-status">{s['g2_r2_st']}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="bottom-headline">
      <h1 class="hero-h1">{s['h1_line1']}<br />{s['h1_line2']}</h1>
    </div>
  </div>
</body>
</html>"""


def build_slide_03_html(lang: str = "en") -> str:
    """Slide 3: Airy Ice Mist Blue Canvas · Unified Single-Accent Liquid Glass Cleanup Card."""
    c = COPY[lang]
    s = c["s3"]
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
{BASE_CSS}
  .canvas {{
    position: relative;
    width: 100%;
    height: 100%;
    background:
      radial-gradient(circle at 22% 18%, rgba(56, 152, 255, 0.2) 0%, transparent 52%),
      linear-gradient(155deg, #eef5ff 0%, #dcebff 100%);
    color: #0e1320;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 56px 72px 52px;
  }}

  .header .hero-h1 {{
    font-size: {s['h1_size']};
    color: #0c1424;
  }}

  .stage {{
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 22px;
    width: 100%;
  }}

  .cleanup-card {{
    width: 820px;
    border-radius: 28px;
    background: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(32px) saturate(190%);
    border: 1px solid rgba(255, 255, 255, 0.96);
    box-shadow:
      0 38px 80px -24px rgba(15, 42, 92, 0.18),
      0 10px 26px -8px rgba(15, 42, 92, 0.07),
      inset 0 1px 0 #ffffff;
    padding: 28px 32px 30px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }}

  .card-head {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 12px;
    border-bottom: 1px solid rgba(15, 23, 42, 0.065);
  }}
  .card-head-title {{
    font-size: 16px;
    font-weight: 750;
    letter-spacing: -0.015em;
    color: #111318;
  }}
  .card-head-meta {{
    font-size: 14px;
    font-weight: 550;
    color: #8a92a3;
  }}

  .item-row {{
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 15px 18px;
    border-radius: 18px;
    background: rgba(244, 247, 252, 0.85);
    border: 1px solid rgba(15, 23, 42, 0.045);
  }}
  .item-row.is-protected {{
    background: rgba(0, 113, 227, 0.06);
    border-color: rgba(0, 113, 227, 0.14);
  }}
  .item-ic {{
    width: 46px;
    height: 46px;
    border-radius: 13px;
    background: #ffffff;
    border: 1px solid rgba(15, 23, 42, 0.08);
    box-shadow: 0 4px 12px -6px rgba(15, 23, 42, 0.14);
    color: #334155;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }}
  .item-ic.is-blue {{
    background: rgba(0, 113, 227, 0.1);
    border-color: rgba(0, 113, 227, 0.18);
    color: #0071e3;
    box-shadow: none;
  }}
  .item-info {{
    flex: 1;
    min-width: 0;
  }}
  .item-title {{
    font-size: 18.5px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #111318;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }}
  .item-sub {{
    margin-top: 3px;
    font-size: 13.8px;
    font-weight: 500;
    color: #717b8e;
  }}

  .pill-neutral {{
    padding: 9.5px 19px;
    border-radius: 999px;
    background: #ffffff;
    border: 1px solid rgba(15, 23, 42, 0.1);
    color: #111318;
    font-size: 14px;
    font-weight: 650;
    white-space: nowrap;
  }}
  .pill-blue {{
    padding: 9.5px 19px;
    border-radius: 999px;
    background: #0071e3;
    color: #ffffff;
    font-size: 14px;
    font-weight: 650;
    white-space: nowrap;
  }}
  .status-protected {{
    font-size: 14.5px;
    font-weight: 700;
    color: #0071e3;
    white-space: nowrap;
    padding-right: 6px;
  }}

  .undo-pill {{
    display: inline-flex;
    align-items: center;
    gap: 14px;
    padding: 12px 16px 12px 22px;
    border-radius: 999px;
    background: rgba(17, 20, 28, 0.9);
    backdrop-filter: blur(24px);
    color: #ffffff;
    font-size: 15px;
    font-weight: 550;
    box-shadow: 0 22px 44px -12px rgba(15, 23, 42, 0.34);
  }}
  .undo-dot {{
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: #60b7ff;
  }}
  .undo-action {{
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 13px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    color: #ffffff;
    font-size: 13.5px;
    font-weight: 700;
  }}
  .undo-kbd {{
    font-size: 12px;
    opacity: 0.78;
  }}
</style>
</head>
<body>
  <div class="canvas">
    <header class="header">
      <h1 class="hero-h1">{s['h1_line1']}<br />{s['h1_line2']}</h1>
    </header>

    <section class="stage">
      <div class="cleanup-card">
        <div class="card-head">
          <span class="card-head-title">{s['card_head']}</span>
          <span class="card-head-meta">{s['card_meta']}</span>
        </div>

        <div class="item-row">
          <span class="item-ic">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.75"/>
              <circle cx="12" cy="12" r="2.2" fill="currentColor"/>
              <path d="M12 6.5V8.2M12 15.8V17.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
          </span>
          <div class="item-info">
            <div class="item-title">{s['row1_title']}</div>
            <div class="item-sub">{s['row1_sub']}</div>
          </div>
          <span class="pill-neutral">{s['row1_btn']}</span>
        </div>

        <div class="item-row is-protected">
          <span class="item-ic is-blue">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
              <path d="M12 3.2L19 6.2V11.6C19 16.1 16 19.6 12 20.8C8 19.6 5 16.1 5 11.6V6.2L12 3.2Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
              <path d="M9 12.1L11.1 14.2L15.3 9.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
          <div class="item-info">
            <div class="item-title">{s['row2_title']}</div>
            <div class="item-sub">{s['row2_sub']}</div>
          </div>
          <span class="status-protected">✓ {s['row2_status']}</span>
        </div>

        <div class="item-row">
          <span class="item-ic">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M6.5 4.2C6.5 3.54 7.04 3 7.7 3H16.3C16.96 3 17.5 3.54 17.5 4.2V20.5L12 16.8L6.5 20.5V4.2Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
            </svg>
          </span>
          <div class="item-info">
            <div class="item-title">{s['row3_title']}</div>
            <div class="item-sub">{s['row3_sub']}</div>
          </div>
          <span class="pill-blue">{s['row3_btn']}</span>
        </div>
      </div>

      <div class="undo-pill">
        <span class="undo-dot"></span>
        <span>{s['undo_copy']}</span>
        <span class="undo-action">{s['undo_btn']} <span class="undo-kbd">{s['undo_kbd']}</span></span>
      </div>
    </section>
  </div>
</body>
</html>"""


def build_slide_04_html(lang: str = "en") -> str:
    """Slide 4: Midnight Obsidian Canvas · Real Live Upgraded Popup Rising From Bottom."""
    c = COPY[lang]
    s = c["s4"]
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
{BASE_CSS}
  .canvas {{
    position: relative;
    width: 100%;
    height: 100%;
    background:
      radial-gradient(circle at 50% 62%, rgba(45, 136, 255, 0.34) 0%, rgba(12, 54, 140, 0.16) 42%, transparent 70%),
      linear-gradient(160deg, #070b14 0%, #0d1527 55%, #091120 100%);
    color: #ffffff;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 58px 72px 0;
  }}

  .header {{
    text-align: center;
    z-index: 2;
  }}
  .header .hero-h1 {{
    font-size: {s['h1_size']};
    color: #ffffff;
  }}

  .popup-stage {{
    margin-top: auto;
    position: relative;
    z-index: 2;
    padding-bottom: 34px;
    display: flex;
    align-items: center;
    justify-content: center;
  }}

  .popup-frame {{
    width: 426px;
    height: 468px;
    border-radius: 28px;
    overflow: hidden;
    background: #f5f7fb;
    border: 1.5px solid rgba(255, 255, 255, 0.85);
    box-shadow:
      0 48px 110px -18px rgba(0, 0, 0, 0.78),
      0 0 0 10px rgba(255, 255, 255, 0.06),
      0 12px 44px -10px rgba(56, 152, 255, 0.42);
    position: relative;
  }}

  .popup-frame iframe {{
    width: 296px;
    height: 326px;
    border: none;
    transform: scale(1.44);
    transform-origin: top left;
    display: block;
    pointer-events: none;
  }}
</style>
</head>
<body>
  <div class="canvas">
    <header class="header">
      <h1 class="hero-h1">{s['h1_line1']}<br />{s['h1_line2']}</h1>
    </header>

    <section class="popup-stage">
      <div class="popup-frame">
        <iframe id="popFrame" src="/src/popup/popup.html?lang={lang}" title="TabOnce Popup"></iframe>
      </div>
    </section>
  </div>
</body>
</html>"""


def build_promo_small_html(lang: str = "en") -> str:
    """440x280 Chrome Web Store Small Promo Tile — Apple Editorial Cool-Tech Purity."""
    c = COPY[lang]
    p = c["promo"]
    return f"""<!DOCTYPE html>
<html lang="{c['html_lang']}">
<head>
<meta charset="UTF-8" />
<style>
{BASE_CSS}
  .tile {{
    position: relative;
    width: 440px;
    height: 280px;
    padding: 34px 32px;
    background:
      radial-gradient(circle at 50% 18%, rgba(56, 152, 255, 0.2) 0%, transparent 62%),
      linear-gradient(155deg, #fbfdff 0%, #eaf2fe 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    overflow: hidden;
    text-align: center;
  }}
  .icon-card {{
    width: 82px;
    height: 82px;
    border-radius: 23px;
    background: rgba(255, 255, 255, 0.94);
    border: 1px solid rgba(255, 255, 255, 0.98);
    box-shadow:
      0 20px 40px -12px rgba(0, 102, 229, 0.3),
      0 6px 16px -6px rgba(15, 23, 42, 0.1);
    display: flex;
    align-items: center;
    justify-content: center;
  }}
  .icon-card img {{
    width: 58px;
    height: 58px;
    display: block;
    filter: drop-shadow(0 6px 12px rgba(0, 102, 229, 0.24));
  }}
  .titles h1 {{
    margin: 0;
    font-size: 38px;
    font-weight: 800;
    letter-spacing: -0.035em;
    line-height: 1.06;
    color: #0e1320;
  }}
  .titles p {{
    margin: 9px 0 0;
    font-size: {p['tagline_size']};
    font-weight: 650;
    letter-spacing: -0.015em;
    color: #0066e5;
  }}
</style>
</head>
<body>
  <div class="tile">
    <div class="icon-card">
      <img src="/assets/icon128.png" alt="TabOnce" />
    </div>
    <div class="titles">
      <h1>TabOnce</h1>
      <p>{p['tagline']}</p>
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
                    ("02-dashboard-overview-1280x800.png", build_slide_02_html(lang), 1280, 800, None),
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

    if (ROOT / "docs/assets/en").exists():
        shutil.copy2(STORE_DIR / "promo-small-440x280.png", ROOT / "docs/assets/en/promo-small-440x280.png")
    if (ROOT / "docs/assets/zh").exists():
        shutil.copy2(ZH_STORE_DIR / "promo-small-440x280.png", ROOT / "docs/assets/zh/promo-small-440x280.png")


if __name__ == "__main__":
    main()
