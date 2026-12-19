/**
 * 跨浏览器环境识别与能力适配（Chrome / Edge / 夸克 PC / Firefox）
 */

export const BROWSER_PROFILES = {
  chrome: {
    id: "chrome",
    name: "Chrome",
    zhName: "Chrome",
    extensionsUrl: "chrome://extensions/",
    fallbackExtensionsUrl: "",
    canOpenExtensionsPage: true,
    manifestBadgeEn: "Manifest V3 · 100% Local & Private",
    manifestBadgeZh: "Manifest V3 · 纯本地零上传",
  },
  edge: {
    id: "edge",
    name: "Edge",
    zhName: "Edge",
    extensionsUrl: "edge://extensions/",
    fallbackExtensionsUrl: "chrome://extensions/",
    canOpenExtensionsPage: true,
    manifestBadgeEn: "Edge MV3 · 100% Local & Private",
    manifestBadgeZh: "Edge MV3 · 纯本地零上传",
  },
  quark: {
    id: "quark",
    name: "Quark",
    zhName: "夸克浏览器",
    extensionsUrl: "quark://extensions/",
    fallbackExtensionsUrl: "chrome://extensions/",
    canOpenExtensionsPage: true,
    manifestBadgeEn: "Quark MV3 · 100% Local & Private",
    manifestBadgeZh: "夸克 PC MV3 · 纯本地零上传",
  },
  firefox: {
    id: "firefox",
    name: "Firefox",
    zhName: "Firefox",
    extensionsUrl: "about:addons",
    fallbackExtensionsUrl: "",
    // Firefox 禁止扩展通过 tabs.create 打开特权页面 about:addons
    canOpenExtensionsPage: false,
    manifestBadgeEn: "Firefox MV3 · 100% Local & Private",
    manifestBadgeZh: "Firefox MV3 · 纯本地零上传",
  },
};

export function getExtensionApi() {
  if (typeof globalThis.browser !== "undefined" && globalThis.browser?.runtime) {
    return globalThis.browser;
  }
  if (typeof globalThis.chrome !== "undefined" && globalThis.chrome) {
    return globalThis.chrome;
  }
  return null;
}

export function detectBrowser({ userAgent, runtimeUrl } = {}) {
  let resolvedRuntimeUrl = typeof runtimeUrl === "string" ? runtimeUrl : "";
  if (!resolvedRuntimeUrl) {
    try {
      const api = getExtensionApi();
      if (typeof api?.runtime?.getURL === "function") {
        resolvedRuntimeUrl = api.runtime.getURL("");
      }
    } catch {
      // 忽略非扩展环境
    }
  }
  if (!resolvedRuntimeUrl && typeof globalThis.location?.protocol === "string") {
    resolvedRuntimeUrl = globalThis.location.protocol;
  }

  if (resolvedRuntimeUrl.startsWith("moz-extension:")) {
    return "firefox";
  }

  const ua =
    typeof userAgent === "string"
      ? userAgent
      : typeof globalThis.navigator?.userAgent === "string"
        ? globalThis.navigator.userAgent
        : "";

  if (/\bFirefox\//i.test(ua) && !/\bSeamonkey\//i.test(ua)) {
    return "firefox";
  }
  if (/\bEdg(?:A|iOS)?\//i.test(ua)) {
    return "edge";
  }
  if (/\bQuark(?:PC|Browser)?\//i.test(ua)) {
    return "quark";
  }
  return "chrome";
}

export function getBrowserInfo(input = undefined) {
  const id =
    typeof input === "string" && BROWSER_PROFILES[input]
      ? input
      : detectBrowser(typeof input === "object" && input ? input : {});
  return BROWSER_PROFILES[id] || BROWSER_PROFILES.chrome;
}

export function hasNativeTabGroupsApi(extApi = getExtensionApi()) {
  return Boolean(
    extApi &&
      typeof extApi.tabGroups?.query === "function" &&
      typeof extApi.tabGroups?.update === "function" &&
      typeof extApi.tabs?.group === "function"
  );
}

export async function openExtensionsPage(
  extApi = getExtensionApi(),
  browserInfo = getBrowserInfo()
) {
  if (!extApi?.tabs?.create || !browserInfo?.canOpenExtensionsPage) {
    return false;
  }

  try {
    await extApi.tabs.create({ url: browserInfo.extensionsUrl, active: true });
    return true;
  } catch {
    if (browserInfo.fallbackExtensionsUrl) {
      try {
        await extApi.tabs.create({
          url: browserInfo.fallbackExtensionsUrl,
          active: true,
        });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}
