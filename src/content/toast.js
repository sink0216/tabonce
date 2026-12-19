/**
 * TabOnce 页面内嵌 macOS 2027 Liquid Glass 轻提示浮层
 * 支持在真实扩展环境与本地预览页中独立运行，使用 Shadow DOM 彻底隔离宿主网页样式
 */
(() => {
  const HOST_ID = "tabonce-toast-host";

  function clampOffsetY(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return 8;
    return Math.max(0, Math.min(120, Math.round(num)));
  }

  function getHostPlacement(position, offsetY) {
    const y = clampOffsetY(offsetY);
    switch (position) {
      case "top-center":
        return {
          css: `top: ${y}px; left: 50%; right: auto; bottom: auto; transform: translateX(-50%);`,
          isBottom: false,
        };
      case "bottom-right":
        return {
          css: `bottom: ${y}px; right: 16px; left: auto; top: auto; transform: none;`,
          isBottom: true,
        };
      case "bottom-left":
        return {
          css: `bottom: ${y}px; left: 16px; right: auto; top: auto; transform: none;`,
          isBottom: true,
        };
      case "top-right":
      default:
        return {
          css: `top: ${y}px; right: 16px; left: auto; bottom: auto; transform: none;`,
          isBottom: false,
        };
    }
  }

  function buildStyles(themeOverride, position = "top-right", offsetY = 8) {
    const forceDark = themeOverride === "dark";
    const forceLight = themeOverride === "light";
    const placement = getHostPlacement(position, offsetY);
    const enterY = placement.isBottom ? "10px" : "-10px";
    const leaveY = placement.isBottom ? "6px" : "-6px";

    const darkVars = `
      --to-surface: rgba(24, 26, 32, 0.84);
      --to-border: rgba(255, 255, 255, 0.14);
      --to-specular: rgba(255, 255, 255, 0.24);
      --to-shadow: 0 18px 42px -10px rgba(0, 0, 0, 0.52), 0 4px 12px rgba(0, 0, 0, 0.28);
      --to-text: #F5F5F7;
      --to-subtext: #A1A1A6;
      --to-divider: rgba(255, 255, 255, 0.14);
      --to-btn-bg: rgba(10, 132, 255, 0.20);
      --to-btn-bg-hover: rgba(10, 132, 255, 0.30);
      --to-btn-border: rgba(10, 132, 255, 0.36);
      --to-btn-text: #64B5FF;
      --to-progress: rgba(10, 132, 255, 0.88);
    `;

    const lightVars = `
      --to-surface: rgba(250, 251, 254, 0.86);
      --to-border: rgba(15, 23, 42, 0.09);
      --to-specular: rgba(255, 255, 255, 0.94);
      --to-shadow: 0 16px 38px -10px rgba(15, 23, 42, 0.16), 0 4px 12px rgba(15, 23, 42, 0.06);
      --to-text: #1D1D1F;
      --to-subtext: #6E6E73;
      --to-divider: rgba(15, 23, 42, 0.09);
      --to-btn-bg: rgba(0, 113, 227, 0.10);
      --to-btn-bg-hover: rgba(0, 113, 227, 0.16);
      --to-btn-border: rgba(0, 113, 227, 0.22);
      --to-btn-text: #0066CC;
      --to-progress: rgba(0, 113, 227, 0.82);
    `;

    const autoDarkBlock =
      !forceDark && !forceLight
        ? `@media (prefers-color-scheme: dark) { :host { ${darkVars} } }`
        : "";

    return `
      :host {
        ${forceDark ? darkVars : lightVars}
        all: initial;
        position: fixed;
        ${placement.css}
        z-index: 2147483647;
        pointer-events: none;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "PingFang SC", "Hiragino Sans GB", sans-serif;
        -webkit-font-smoothing: antialiased;
      }

      ${autoDarkBlock}

      .to-toast {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 9px 11px 10px 12px;
        border-radius: 16px;
        background: var(--to-surface);
        backdrop-filter: blur(30px) saturate(190%);
        -webkit-backdrop-filter: blur(30px) saturate(190%);
        border: 0.5px solid var(--to-border);
        box-shadow: var(--to-shadow), inset 0 1px 0 var(--to-specular);
        color: var(--to-text);
        pointer-events: auto;
        overflow: hidden;
        opacity: 0;
        transform: translate3d(0, ${enterY}, 0) scale(0.95);
        transition:
          opacity 240ms cubic-bezier(0.22, 1.15, 0.36, 1),
          transform 360ms cubic-bezier(0.22, 1.15, 0.36, 1);
        user-select: none;
      }

      .to-toast[data-visible="true"] {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
      }

      .to-toast[data-leaving="true"] {
        opacity: 0;
        transform: translate3d(0, ${leaveY}, 0) scale(0.97);
        transition:
          opacity 220ms cubic-bezier(0.4, 0, 0.2, 1),
          transform 220ms cubic-bezier(0.4, 0, 0.2, 1);
      }

      .to-icon {
        width: 22px;
        height: 22px;
        flex-shrink: 0;
        display: block;
      }

      .to-copy {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        line-height: 1.25;
        font-weight: 500;
        letter-spacing: -0.01em;
        white-space: nowrap;
      }

      .to-divider {
        width: 1px;
        height: 14px;
        background: var(--to-divider);
        flex-shrink: 0;
      }

      .to-btn {
        appearance: none;
        border: 0.5px solid var(--to-btn-border);
        background: var(--to-btn-bg);
        color: var(--to-btn-text);
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        line-height: 1;
        padding: 6px 10px;
        border-radius: 999px;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 140ms ease, transform 120ms ease;
      }

      .to-btn:hover {
        background: var(--to-btn-bg-hover);
      }

      .to-btn:active {
        transform: scale(0.95);
      }

      .to-progress-track {
        position: absolute;
        left: 12px;
        right: 12px;
        bottom: 0;
        height: 2px;
        border-radius: 2px;
        overflow: hidden;
        opacity: 0.85;
      }

      .to-progress-bar {
        width: 100%;
        height: 100%;
        background: var(--to-progress);
        transform-origin: left center;
        transform: scaleX(1);
      }

      @media (prefers-reduced-motion: reduce) {
        .to-toast {
          transition: opacity 120ms linear;
          transform: none;
        }
        .to-toast[data-visible="true"],
        .to-toast[data-leaving="true"] {
          transform: none;
        }
      }
    `;
  }

  function createSquircleSvg() {
    return `
      <svg class="to-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="toBack" x1="8.7" y1="1.5" x2="8.7" y2="15.9" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#5AB2FF"/>
            <stop offset="100%" stop-color="#3A95FF"/>
          </linearGradient>
          <linearGradient id="toFront" x1="15.3" y1="8.1" x2="15.3" y2="22.5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#0A84FF"/>
            <stop offset="100%" stop-color="#0052CC"/>
          </linearGradient>
          <mask id="toCutoutGap">
            <rect width="24" height="24" fill="#FFFFFF"/>
            <rect x="6.6" y="6.6" width="17.4" height="17.4" rx="5" fill="#000000"/>
          </mask>
        </defs>
        <rect x="1.5" y="1.5" width="14.4" height="14.4" rx="3.7" fill="url(#toBack)" mask="url(#toCutoutGap)"/>
        <rect x="8.1" y="8.1" width="14.4" height="14.4" rx="3.7" fill="url(#toFront)"/>
      </svg>
    `;
  }

  function resolveToastStrings(locale = "auto") {
    const isZh =
      locale === "zh" ||
      (locale === "auto" &&
        ((typeof chrome !== "undefined" &&
          chrome.i18n?.getUILanguage &&
          /^zh\b/i.test(chrome.i18n.getUILanguage())) ||
          (typeof navigator !== "undefined" &&
            /^zh\b/i.test(navigator.language || ""))));

    const getMsg = (key, fallback) => {
      if (locale === "auto" && typeof chrome !== "undefined" && chrome.i18n?.getMessage) {
        const msg = chrome.i18n.getMessage(key);
        if (msg) return msg;
      }
      return fallback;
    };

    if (isZh) {
      return {
        switched: getMsg("toastSwitched", "已为你切回已打开的文档"),
        openAnyway: getMsg("toastOpenAnyway", "仍要双开"),
        previewOk: getMsg("toastPreviewOk", "预览正常"),
        opened: getMsg("toastOpened", "已为你打开"),
      };
    }

    return {
      switched: getMsg("toastSwitched", "Switched back to existing tab"),
      openAnyway: getMsg("toastOpenAnyway", "Open Anyway"),
      previewOk: getMsg("toastPreviewOk", "Preview OK"),
      opened: getMsg("toastOpened", "Opened"),
    };
  }

  function showToast({
    token,
    durationMs = 3200,
    theme = "auto",
    position = "top-right",
    offsetY = 8,
    locale = "auto",
    isPreview = false,
    onReopen,
    mountTarget,
  } = {}) {
    const copy = resolveToastStrings(locale);
    const existing = document.getElementById(HOST_ID);
    if (existing) {
      existing.remove();
    }

    const host = document.createElement("div");
    host.id = HOST_ID;

    const shadow = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = buildStyles(theme, position, offsetY);

    if (mountTarget) {
      host.style.position = "absolute";
    }

    const toast = document.createElement("div");
    toast.className = "to-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");

    const copyEl = document.createElement("div");
    copyEl.className = "to-copy";
    copyEl.textContent = copy.switched;

    const divider = document.createElement("span");
    divider.className = "to-divider";
    divider.setAttribute("aria-hidden", "true");

    const openBtn = document.createElement("button");
    openBtn.className = "to-btn";
    openBtn.type = "button";
    openBtn.textContent = copy.openAnyway;

    const track = document.createElement("div");
    track.className = "to-progress-track";
    track.setAttribute("aria-hidden", "true");
    const trackBar = document.createElement("div");
    trackBar.className = "to-progress-bar";
    track.appendChild(trackBar);

    toast.innerHTML = createSquircleSvg();
    toast.append(copyEl, divider, openBtn, track);

    shadow.appendChild(style);
    shadow.appendChild(toast);

    const parent = mountTarget || document.documentElement || document.body;
    parent.appendChild(host);

    const btn = toast.querySelector(".to-btn");
    const bar = toast.querySelector(".to-progress-bar");

    let remainingMs = Math.max(1200, Number(durationMs) || 3200);
    let startedAt = 0;
    let timerId = null;
    let closed = false;

    function dismiss() {
      if (closed) return;
      closed = true;
      clearTimeout(timerId);
      toast.setAttribute("data-leaving", "true");
      toast.removeAttribute("data-visible");
      setTimeout(() => {
        host.remove();
      }, 240);
    }

    function startCountdown() {
      if (closed) return;
      startedAt = performance.now();
      clearTimeout(timerId);
      if (bar) {
        const currentRatio = Math.max(0, Math.min(1, remainingMs / durationMs));
        bar.style.transition = "none";
        bar.style.transform = `scaleX(${currentRatio})`;
        // 强制重排确保动画起点生效
        void bar.offsetWidth;
        bar.style.transition = `transform ${remainingMs}ms linear`;
        bar.style.transform = "scaleX(0)";
      }
      timerId = setTimeout(dismiss, remainingMs);
    }

    function pauseCountdown() {
      if (closed) return;
      clearTimeout(timerId);
      const elapsed = performance.now() - startedAt;
      remainingMs = Math.max(0, remainingMs - elapsed);
      if (bar) {
        const ratio = Math.max(0, Math.min(1, remainingMs / durationMs));
        bar.style.transition = "none";
        bar.style.transform = `scaleX(${ratio})`;
      }
    }

    toast.addEventListener("mouseenter", pauseCountdown);
    toast.addEventListener("mouseleave", startCountdown);

    btn.addEventListener("click", async () => {
      btn.disabled = true;
      btn.textContent = isPreview ? copy.previewOk : copy.opened;
      clearTimeout(timerId);
      try {
        if (typeof onReopen === "function") {
          await onReopen(token);
        } else if (
          !isPreview &&
          typeof chrome !== "undefined" &&
          chrome.runtime?.sendMessage
        ) {
          await chrome.runtime.sendMessage({
            type: "TABONCE_REOPEN_DUPLICATE",
            token,
          });
        }
      } catch {
        // 忽略消息发送异常
      }
      setTimeout(dismiss, 180);
    });

    requestAnimationFrame(() => {
      toast.setAttribute("data-visible", "true");
      startCountdown();
    });

    return { dismiss };
  }

  globalThis.__TABONCE_SHOW_TOAST__ = showToast;
})();
