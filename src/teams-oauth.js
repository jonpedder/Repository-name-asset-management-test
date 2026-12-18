export const teamsOAuth = Object.freeze({
  portalUrl: "https://publicsafety.maps.arcgis.com",
  clientId: "G0v7gtANMj18q3sy",
  redirectUri: "https://jonpedder.github.io/Repository-name-asset-management-test/teams-oauth-callback.html"
});

const attemptPrefix = "asset-management-test-teams-oauth-v1-";
const attemptLifetime = 5 * 60 * 1000;

function randomBase64Url(crypto) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function readAttempt(storage, state) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(state || "")) throw new Error("Invalid OAuth state.");
  const attempt = JSON.parse(storage.getItem(`${attemptPrefix}${state}`));
  const age = Date.now() - attempt?.createdAt;
  if (
    attempt?.state !== state ||
    !/^[A-Za-z0-9_-]{43}$/.test(attempt?.challenge || "") ||
    !Number.isFinite(attempt?.createdAt) || !Number.isFinite(age) || age < 0 || age > attemptLifetime
  ) throw new Error("OAuth attempt is missing or expired.");
  return attempt;
}

export function getTeamsAuthorizeUrl(storage, state) {
  const attempt = readAttempt(storage, state);
  const url = new URL(`${teamsOAuth.portalUrl}/sharing/rest/oauth2/authorize`);
  const params = {
    client_id: teamsOAuth.clientId,
    response_type: "code",
    redirect_uri: teamsOAuth.redirectUri,
    code_challenge: attempt.challenge,
    code_challenge_method: "S256",
    state
  };
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.href;
}

export function getTeamsOAuthResult(storage, query) {
  const params = new URLSearchParams(query);
  const states = params.getAll("state");
  if (states.length !== 1) throw new Error("Invalid OAuth state.");
  const state = states[0];
  readAttempt(storage, state);
  const codes = params.getAll("code");
  if (params.has("error") || codes.length !== 1 || !codes[0] || codes[0].length > 4096) {
    throw new Error("ArcGIS authorization was denied or returned an invalid response.");
  }
  return JSON.stringify({ type: "ARCGIS_OAUTH_CODE", version: 1, state, code: codes[0] });
}

export async function authenticateTeamsOAuth({ teams, storage, crypto, fetcher, origin }) {
  if (origin !== new URL(teamsOAuth.redirectUri).origin) throw new Error("Teams OAuth requires the test application origin.");
  const verifier = randomBase64Url(crypto);
  const state = randomBase64Url(crypto);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const key = `${attemptPrefix}${state}`;
  const startUrl = new URL("../teams-oauth-start.html", import.meta.url);
  startUrl.hash = state;
  let timer;

  try {
    storage.setItem(key, JSON.stringify({ state, challenge, createdAt: Date.now() }));
    const timeout = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error("Teams OAuth timed out.")), attemptLifetime);
    });
    const result = await Promise.race([
      teams.authentication.authenticate({ url: startUrl.href, width: 600, height: 535 }),
      timeout
    ]);
    clearTimeout(timer);
    let response;
    try {
      response = JSON.parse(result);
    } catch {
      throw new Error("Invalid Teams OAuth response.");
    }
    if (
      response?.type !== "ARCGIS_OAUTH_CODE" || response.version !== 1 ||
      response.state !== state || typeof response.code !== "string" ||
      !response.code || response.code.length > 4096
    ) throw new Error("Unexpected Teams OAuth response.");
    readAttempt(storage, state);

    const body = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: teamsOAuth.clientId,
      code: response.code,
      redirect_uri: teamsOAuth.redirectUri,
      code_verifier: verifier,
      f: "json"
    });
    const controller = new AbortController();
    const exchangeTimer = setTimeout(() => controller.abort(), 30000);
    let tokenResponse;
    try {
      tokenResponse = await fetcher(`${teamsOAuth.portalUrl}/sharing/rest/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal
      });
      if (!tokenResponse.ok) throw new Error("ArcGIS token exchange failed.");
      const payload = await tokenResponse.json();
      const lifetime = Number(payload?.expires_in);
      if (payload?.error || typeof payload?.access_token !== "string" || !payload.access_token || !Number.isFinite(lifetime) || lifetime <= 30) {
        throw new Error("ArcGIS token response is invalid or expired.");
      }
      const expiresAt = Date.now() + lifetime * 1000;
      if (!Number.isFinite(expiresAt)) throw new Error("ArcGIS token expiration is invalid.");
      return {
        type: "ARCGIS_OAUTH_CREDENTIAL",
        version: 1,
        portalUrl: teamsOAuth.portalUrl,
        clientId: teamsOAuth.clientId,
        accessToken: payload.access_token,
        expiresAt
      };
    } finally {
      clearTimeout(exchangeTimer);
    }
  } finally {
    clearTimeout(timer);
    storage.removeItem(key);
  }
}
