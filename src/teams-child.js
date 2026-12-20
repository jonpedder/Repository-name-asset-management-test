import { teamsOAuth } from "./teams-oauth.js?v=20261219-6";

const portal = `${teamsOAuth.portalUrl}/sharing/rest`;
const base = new URL("../", import.meta.url);
const paths = ["index.html", "settings.html"].map((name) => new URL(name, base).pathname);

export function isHostedPage() {
  const params = new URLSearchParams(location.search);
  return window.parent !== window &&
    params.get("arcgis-auth-origin") === location.origin &&
    params.get("arcgis-auth-portal") === portal;
}

export function assertHostedConfig(config) {
  if (isHostedPage() && (config.portalUrl.replace(/\/+$/, "") !== teamsOAuth.portalUrl ||
      !config.oauth?.enabled || config.oauth.clientId !== teamsOAuth.clientId)) {
    throw new Error("The browser's portal or OAuth settings do not match the Teams test registration.");
  }
}

export function notifyHostSignOut() {
  if (!isHostedPage()) return false;
  window.parent.postMessage({ type: "asset-management-test:sign-out" }, location.origin);
  return true;
}

export function appPageUrl(target) {
  const url = new URL(target, location.href);
  if (isHostedPage() && url.origin === location.origin && paths.includes(url.pathname)) {
    url.searchParams.set("arcgis-auth-origin", location.origin);
    url.searchParams.set("arcgis-auth-portal", portal);
  }
  return url.href;
}

if (isHostedPage()) {
  document.addEventListener("click", (event) => {
    const anchor = event.target.closest?.("a[href]");
    if (!anchor) return;
    anchor.href = appPageUrl(anchor.href);
  }, true);
}
