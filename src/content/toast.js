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
      --to-surface: rgba(18, 20, 27, 0.86);
      --to-border: rgba(255, 255, 255, 0.14);
      --to-specular: rgba(255, 255, 255, 0.22);
      --to-shadow: 0 22px 48px -12px rgba(0, 0, 0, 0.54), 0 6px 16px rgba(0, 0, 0, 0.26);
      --to-text: #F5F7FA;
      --to-subtext: #A1A7B5;
      --to-divider: rgba(255, 255, 255, 0.13);
      --to-btn-bg: #0A84FF;
      --to-btn-bg-hover: #2997FF;
      --to-btn-border: transparent;
      --to-btn-text: #FFFFFF;
      --to-progress: linear-gradient(90deg, #5AB2FF, #0A84FF);
    `;

    const lightVars = `
      --to-surface: rgba(252, 253, 255, 0.88);
      --to-border: rgba(15, 23, 42, 0.095);
      --to-specular: rgba(255, 255, 255, 0.98);
      --to-shadow: 0 20px 44px -12px rgba(15, 23, 42, 0.18), 0 6px 16px rgba(15, 23, 42, 0.06);
      --to-text: #111318;
      --to-subtext: #5C6372;
      --to-divider: rgba(15, 23, 42, 0.085);
      --to-btn-bg: #0071E3;
      --to-btn-bg-hover: #0062C8;
      --to-btn-border: transparent;
      --to-btn-text: #FFFFFF;
      --to-progress: linear-gradient(90deg, #389CFF, #0071E3);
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
        gap: 11px;
        padding: 9.5px 11px 10.5px 13px;
        border-radius: 17px;
        background: var(--to-surface);
        backdrop-filter: blur(32px) saturate(195%);
        -webkit-backdrop-filter: blur(32px) saturate(195%);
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
        font-weight: 650;
        letter-spacing: -0.01em;
        line-height: 1;
        padding: 7px 11.5px;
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
      <svg class="to-icon" viewBox="0 0 128 128" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="toBg" x1="20" y1="6" x2="108" y2="122" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#339BFF"/>
            <stop offset="52%" stop-color="#0A7BFF"/>
            <stop offset="100%" stop-color="#0052D4"/>
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="116" height="116" rx="28" fill="url(#toBg)"/>
        <rect x="33" y="27" width="62" height="18" rx="9" fill="#FFFFFF" fill-opacity="0.34"/>
        <rect x="27" y="38" width="74" height="24" rx="11" fill="#FFFFFF" fill-opacity="0.56"/>
        <rect x="22" y="49" width="84" height="54" rx="15" fill="#FFFFFF"/>
        <rect x="36" y="64" width="24" height="7" rx="3.5" fill="#0071E3" fill-opacity="0.9"/>
        <rect x="36" y="77" width="44" height="5.5" rx="2.75" fill="#0071E3" fill-opacity="0.24"/>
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
