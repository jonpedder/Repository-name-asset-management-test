import { initializeAuth, registerTeamsCredential, setTeamsMode, getAuthenticatedUser, checkExistingTeamsCredential } from "./auth.js?v=20261220-1";
import { authenticateTeamsOAuth, clearTeamsIdentity, clearTeamsRefreshSession, hasTeamsIdentity, hasTeamsRefreshSession, restoreTeamsIdentity, restoreTeamsOAuthSession, revokeTeamsOAuthSession, saveTeamsIdentity, storeTeamsRefreshSession, teamsOAuth } from "./teams-oauth.js?v=20261222-1";
import { loadConfig } from "./config.js?v=20261214-4";
import { createHostedAppUrl, createHostMessageHandler } from "./teams-host-bridge.js?v=20261221-2";

const gate = document.getElementById("authGate");
const frame = document.getElementById("appFrame");
const button = document.getElementById("signIn");
const error = document.getElementById("gateError");
const message = document.getElementById("gateMessage");
const signInMessage = message.textContent;
const base = new URL("../", import.meta.url);
const paths = ["index.html", "settings.html"].map((name) => new URL(name, base).pathname);
let identityManager;
let expiryTimer;
let sessionRecoveryEnabled = false;

function setRestoring(restoring) {
  message.textContent = restoring ? "Restoring your ArcGIS session..." : signInMessage;
  button.hidden = restoring;
}

try {
  if (hasTeamsIdentity(window.localStorage) || hasTeamsRefreshSession(window.sessionStorage)) setRestoring(true);
} catch {
  // Storage may be unavailable; fall back to the normal sign-in prompt.
}

function saveIdentity() {
  try {
    saveTeamsIdentity(window.localStorage, identityManager);
  } catch {
    error.textContent = "Signed in, but the session could not be saved. Switching Teams tabs may require signing in again.";
  }
}

async function signOut(reason) {
  clearTimeout(expiryTimer);
  frame.hidden = true;
  frame.removeAttribute("src");
  identityManager.destroyCredentials();
  gate.hidden = false;
  button.disabled = reason !== "expired";
  error.textContent = reason === "expired" ? "Your session expired. Select Sign in to continue." : "";
  try {
    clearTeamsIdentity(window.localStorage);
  } catch {
    error.textContent = "Signed out of this tab, but the saved ArcGIS session could not be cleared from browser storage.";
  }
  if (reason === "expired" && sessionRecoveryEnabled) {
    button.disabled = false;
    return;
  }
  if (!sessionRecoveryEnabled) {
    try {
      clearTeamsRefreshSession(window.sessionStorage);
    } catch {
      error.textContent = "Signed out of this tab, but saved session data could not be cleared.";
    }
    button.disabled = false;
    return;
  }
  try {
    await revokeTeamsOAuthSession({ storage: window.sessionStorage, fetcher: window.fetch.bind(window) });
  } catch {
    error.textContent = "You are signed out of this tab, but ArcGIS token revocation could not be confirmed.";
  } finally {
    button.disabled = false;
  }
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
  const url = createHostedAppUrl({
    base,
    origin: location.origin,
    portalUrl: teamsOAuth.portalUrl,
    loadId: Date.now()
  });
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
    if (sessionRecoveryEnabled) {
      try {
        if (!storeTeamsRefreshSession(window.sessionStorage, result)) {
          throw new Error("ArcGIS did not provide a usable refresh credential for this test.");
        }
      } catch (failure) {
        identityManager.destroyCredentials();
        throw failure;
      }
    }
    const credential = identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`);
    if (!credential) throw new Error("ArcGIS credential registration failed.");
    const user = await getAuthenticatedUser();
    if (user?.username) credential.userId = user.username;
    saveIdentity();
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
  sessionRecoveryEnabled = config.teamsTestSessionRecovery?.enabled === true;
  setTeamsMode(true);
  await initializeAuth(config);
  [identityManager] = await $arcgis.import(["@arcgis/core/identity/IdentityManager.js"]);
  window.addEventListener("message", createHostMessageHandler({
    frame, origin: location.origin, allowedPaths: paths,
    getCredential: () => identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`), signOut
  }));
  let restored = false;
  try {
    const credential = await restoreTeamsIdentity({
      storage: window.localStorage,
      identityManager,
      verify: () => checkExistingTeamsCredential(window.fetch.bind(window))
    });
    if (credential) {
      const user = await getAuthenticatedUser();
      if (user?.username) credential.userId = user.username;
      openApp(credential);
      restored = true;
    }
  } catch {
    error.textContent = "The saved ArcGIS session could not be verified. Select Sign in or reload to retry.";
  }
  if (sessionRecoveryEnabled && !restored) {
    try {
      const credential = await restoreTeamsOAuthSession({
        storage: window.sessionStorage,
        fetcher: window.fetch.bind(window)
      });
      if (credential) {
        await registerTeamsCredential(credential);
        const user = await getAuthenticatedUser();
        const registered = identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`);
        if (registered && user?.username) registered.userId = user.username;
        if (registered) {
          saveIdentity();
          openApp(registered);
        }
      }
    } catch {
      error.textContent = "The saved ArcGIS session could not be restored. Select Sign in to authenticate again.";
    }
  }
  setRestoring(false);
  button.disabled = false;
}

initialize().catch((failure) => {
  setRestoring(false);
  console.error("Teams test host initialization failed", failure);
  error.textContent = "Unable to initialize the Teams test application. Check the portal configuration and reload.";
});
