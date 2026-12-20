import { initializeAuth, registerTeamsCredential, setTeamsMode, getAuthenticatedUser } from "./auth.js?v=20261219-3";
import { authenticateTeamsOAuth, teamsOAuth } from "./teams-oauth.js?v=20261219-6";
import { loadConfig } from "./config.js?v=20261214-4";
import { createHostMessageHandler } from "./teams-host-bridge.js";

const gate = document.getElementById("authGate");
const frame = document.getElementById("appFrame");
const button = document.getElementById("signIn");
const error = document.getElementById("gateError");
const base = new URL("../", import.meta.url);
const paths = ["index.html", "settings.html"].map((name) => new URL(name, base).pathname);
let identityManager;
let expiryTimer;

function signOut(reason) {
  clearTimeout(expiryTimer);
  frame.hidden = true;
  frame.removeAttribute("src");
  identityManager.destroyCredentials();
  error.textContent = reason === "expired" ? "Your session expired. Please sign in again." : "";
  gate.hidden = false;
  button.disabled = false;
}

function openApp(credential) {
  const checkExpiry = () => {
    const remaining = credential.expires - Date.now() - 30000;
    if (remaining <= 0) {
      signOut("expired");
      return false;
    }
    expiryTimer = setTimeout(checkExpiry, Math.min(remaining, 2147483647));
    return true;
  };
  if (!checkExpiry()) return;
  const url = new URL("index.html", base);
  url.searchParams.set("arcgis-auth-origin", location.origin);
  url.searchParams.set("arcgis-auth-portal", `${teamsOAuth.portalUrl}/sharing/rest`);
  frame.src = url.href;
  gate.hidden = true;
  frame.hidden = false;
}

button.addEventListener("click", async () => {
  button.disabled = true;
  error.textContent = "";
  try {
    const result = await authenticateTeamsOAuth({
      teams: window.microsoftTeams, storage: window.localStorage, crypto: window.crypto,
      fetcher: window.fetch.bind(window), origin: window.location.origin
    });
    await registerTeamsCredential(result);
    const credential = identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`);
    if (!credential) throw new Error("ArcGIS credential registration failed.");
    const user = await getAuthenticatedUser();
    if (user?.username) credential.userId = user.username;
    openApp(credential);
  } catch {
    error.textContent = "Sign-in failed or was cancelled. Please try again.";
  } finally {
    button.disabled = false;
  }
});

async function initialize() {
  if (!window.microsoftTeams?.app) throw new Error("Microsoft Teams could not be loaded.");
  await window.microsoftTeams.app.initialize();
  const config = await loadConfig("./config/app.json");
  if (config.portalUrl.replace(/\/+$/, "") !== teamsOAuth.portalUrl ||
      !config.oauth?.enabled || config.oauth.clientId !== teamsOAuth.clientId) {
    throw new Error("The configured portal or OAuth client does not match the Teams test registration.");
  }
  setTeamsMode(true);
  await initializeAuth(config);
  [identityManager] = await $arcgis.import(["@arcgis/core/identity/IdentityManager.js"]);
  window.addEventListener("message", createHostMessageHandler({
    frame, origin: location.origin, allowedPaths: paths,
    getCredential: () => identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`), signOut
  }));
  button.disabled = false;
}

initialize().catch((failure) => {
  console.error("Teams test host initialization failed", failure);
  error.textContent = "Unable to initialize the Teams test application. Check the portal configuration and reload.";
});
