import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { authenticateTeamsOAuth, getTeamsAuthorizeUrl, getTeamsOAuthResult, teamsOAuth } from "../src/teams-oauth.js";
import { initializeAuth, registerTeamsCredential } from "../src/auth.js";

function createStorage() {
  const records = new Map();
  return {
    records,
    setItem(key, value) { records.set(key, value); },
    getItem(key) { return records.get(key) ?? null; },
    removeItem(key) { records.delete(key); }
  };
}

function dependencies(storage, authenticate, fetcher = async () => { throw new Error("Unexpected exchange."); }) {
  return {
    teams: { authentication: { authenticate } },
    storage,
    crypto: webcrypto,
    fetcher,
    origin: new URL(teamsOAuth.redirectUri).origin
  };
}

test("PKCE code handoff keeps the verifier and tokens out of storage and returns only the access credential", async () => {
  const storage = createStorage();
  const fakeCode = "test-authorization-code";
  const fakeAccessToken = "test-access-token";
  const fakeRefreshToken = "test-refresh-token";
  let state;
  let challenge;
  const authenticate = async ({ url }) => {
    state = new URL(url).hash.slice(1);
    const authorize = new URL(getTeamsAuthorizeUrl(storage, state));
    challenge = authorize.searchParams.get("code_challenge");
    assert.equal(authorize.searchParams.get("client_id"), teamsOAuth.clientId);
    assert.equal(authorize.searchParams.get("redirect_uri"), teamsOAuth.redirectUri);
    const [record] = storage.records.values();
    assert.deepEqual(Object.keys(JSON.parse(record)).sort(), ["challenge", "createdAt", "state"]);
    assert.doesNotMatch(record, /test-access-token|test-refresh-token/);
    const handoff = getTeamsOAuthResult(storage, new URLSearchParams({ state, code: fakeCode }).toString());
    assert.deepEqual(JSON.parse(handoff), { type: "ARCGIS_OAUTH_CODE", version: 1, state, code: fakeCode });
    return handoff;
  };
  const fetcher = async (url, options) => {
    assert.equal(url, `${teamsOAuth.portalUrl}/sharing/rest/oauth2/token`);
    assert.equal(options.body.get("code"), fakeCode);
    assert.equal(options.body.get("redirect_uri"), teamsOAuth.redirectUri);
    const verifier = options.body.get("code_verifier");
    const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    assert.equal(Buffer.from(digest).toString("base64url"), challenge);
    assert.equal([...storage.records.values()].some((record) => record.includes(verifier)), false);
    return { ok: true, json: async () => ({ access_token: fakeAccessToken, refresh_token: fakeRefreshToken, expires_in: 3600 }) };
  };

  const credential = await authenticateTeamsOAuth(dependencies(storage, authenticate, fetcher));
  assert.equal(credential.accessToken, fakeAccessToken);
  assert.equal(credential.clientId, teamsOAuth.clientId);
  assert.equal("refreshToken" in credential, false);
  assert.equal(storage.records.size, 0);
});

test("cancellation, malformed responses, and mismatched state never exchange a code and clean up", async () => {
  for (const authenticate of [
    async () => { throw new Error("cancelled"); },
    async () => "{",
    async () => JSON.stringify({ type: "ARCGIS_OAUTH_CODE", version: 1, state: "wrong", code: "fake" })
  ]) {
    const storage = createStorage();
    await assert.rejects(authenticateTeamsOAuth(dependencies(storage, authenticate)));
    assert.equal(storage.records.size, 0);
  }
});

test("callback rejects missing, duplicate, or expired state and malformed authorization responses", () => {
  const storage = createStorage();
  const state = "a".repeat(43);
  const key = `asset-management-test-teams-oauth-v1-${state}`;
  const put = (createdAt) => storage.setItem(key, JSON.stringify({ state, challenge: "b".repeat(43), createdAt }));
  put(Date.now());
  assert.throws(() => getTeamsOAuthResult(storage, `state=${state}&state=${state}&code=fake`));
  assert.throws(() => getTeamsOAuthResult(storage, `state=${state}&code=fake&code=other`));
  assert.throws(() => getTeamsOAuthResult(storage, `state=${state}&error=access_denied`));
  put(Date.now() - 300001);
  assert.throws(() => getTeamsAuthorizeUrl(storage, state));
  storage.removeItem(key);
  assert.throws(() => getTeamsOAuthResult(storage, `state=${state}&code=fake`));
});

test("popup timeout removes the attempt without exchanging a code", async (t) => {
  t.mock.method(globalThis, "setTimeout", (callback, delay) => {
    assert.equal(delay, 300000);
    queueMicrotask(callback);
    return 0;
  });
  const storage = createStorage();
  const pending = authenticateTeamsOAuth(dependencies(storage, () => new Promise(() => {})));
  await assert.rejects(pending, /timed out/);
  assert.equal(storage.records.size, 0);
});

test("failed or invalid token exchanges remove the pending attempt", async () => {
  for (const fetcher of [
    async () => ({ ok: false }),
    async () => ({ ok: true, json: async () => ({ error: { code: 400 } }) }),
    async () => ({ ok: true, json: async () => ({ access_token: "test-access-token", expires_in: 30 }) }),
    async () => { throw new Error("Network failure."); }
  ]) {
    const storage = createStorage();
    const authenticate = async ({ url }) => {
      const state = new URL(url).hash.slice(1);
      return getTeamsOAuthResult(storage, new URLSearchParams({ state, code: "fake" }).toString());
    };
    await assert.rejects(authenticateTeamsOAuth(dependencies(storage, authenticate, fetcher)));
    assert.equal(storage.records.size, 0);
  }
});

test("opt-in diagnostic reports only sanitized handoff and cleanup observations", async () => {
  const storage = createStorage();
  const observations = {};
  const authenticate = async ({ url }) => {
    const state = new URL(url).hash.slice(1);
    return getTeamsOAuthResult(storage, new URLSearchParams({ state, code: "test-code" }).toString());
  };
  const fetcher = async () => ({
    ok: true,
    json: async () => ({ access_token: "test-access-token", refresh_token: "test-refresh-token", expires_in: 3600 })
  });
  const deps = dependencies(storage, authenticate, fetcher);
  deps.onDiagnostic = (name, value) => { observations[name] = value; };

  await authenticateTeamsOAuth(deps);
  assert.deepEqual(observations, {
    attemptRecordFieldsExpected: true,
    attemptRecordExcludesVerifier: true,
    popupFieldsExpected: true,
    exchangeUrlExcludesCredentials: true,
    tokenResponseObserved: true,
    popupExcludesTokens: true,
    attemptRecordExcludesTokens: true,
    attemptRecordRemoved: true
  });
  assert.equal(Object.values(observations).every((value) => typeof value === "boolean"), true);
  assert.doesNotMatch(JSON.stringify(observations), /test-code|test-access-token|test-refresh-token/);
});

test("diagnostic reports unexpected popup fields and cleanup on failure", async () => {
  const storage = createStorage();
  const observations = {};
  const deps = dependencies(storage, async () => JSON.stringify({ type: "wrong", accessToken: "test-access-token" }));
  deps.onDiagnostic = (name, value) => { observations[name] = value; };

  await assert.rejects(authenticateTeamsOAuth(deps));
  assert.equal(observations.popupFieldsExpected, false);
  assert.equal(observations.attemptRecordRemoved, true);
  assert.equal("attemptRecordExcludesTokens" in observations, false);
  assert.doesNotMatch(JSON.stringify(observations), /test-access-token/);
});

test("IdentityManager registers only the expected test portal and client credential", async () => {
  const previousWindow = globalThis.window;
  const previousArcgis = globalThis.$arcgis;
  let registered;
  const manager = {
    registerOAuthInfos() {},
    async checkSignInStatus() { throw new Error("Not signed in."); },
    registerToken(value) { registered = value; },
    findCredential() { return registered; }
  };
  class OAuthInfo {
    constructor(properties) { Object.assign(this, properties); }
  }
  globalThis.window = { self: {}, top: {} };
  globalThis.$arcgis = { import: async () => [OAuthInfo, manager] };
  try {
    await initializeAuth({ portalUrl: teamsOAuth.portalUrl, oauth: { enabled: true, clientId: "browser-client" } });
    const response = {
      type: "ARCGIS_OAUTH_CREDENTIAL",
      version: 1,
      portalUrl: teamsOAuth.portalUrl,
      clientId: teamsOAuth.clientId,
      accessToken: "test-access-token",
      expiresAt: Date.now() + 60000
    };
    await assert.rejects(registerTeamsCredential({ ...response, clientId: "wrong-client" }));
    await assert.rejects(registerTeamsCredential({ ...response, expiresAt: Date.now() }));
    assert.deepEqual(await registerTeamsCredential(response), { registered: true, expiresAt: response.expiresAt });
    assert.equal(registered.server, `${teamsOAuth.portalUrl}/sharing/rest`);
    assert.equal(registered.token, response.accessToken);
  } finally {
    globalThis.window = previousWindow;
    globalThis.$arcgis = previousArcgis;
  }
});
