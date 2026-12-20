import test from "node:test";
import assert from "node:assert/strict";

const basePath = new URL("../index.html", import.meta.url).pathname;
const origin = "https://example.test";
const portal = "https://publicsafety.maps.arcgis.com/sharing/rest";
const parent = { messages: [], postMessage(...args) { this.messages.push(args); } };
globalThis.location = new URL(`${origin}${basePath}?arcgis-auth-origin=${encodeURIComponent(origin)}&arcgis-auth-portal=${encodeURIComponent(portal)}`);
globalThis.window = { parent };
globalThis.document = { addEventListener() {} };
const { appPageUrl, assertHostedConfig, isHostedPage, notifyHostSignOut } = await import("../src/teams-child.js");

test("hosted navigation retains authentication parameters and existing query and hash", () => {
  assert.equal(isHostedPage(), true);
  const url = new URL(appPageUrl("./settings.html?tour=1#demo-video-guide"));
  assert.equal(url.searchParams.get("tour"), "1");
  assert.equal(url.searchParams.get("arcgis-auth-origin"), origin);
  assert.equal(url.searchParams.get("arcgis-auth-portal"), portal);
  assert.equal(url.hash, "#demo-video-guide");
  assert.equal(new URL(appPageUrl("https://other.test/")).search, "");
  assert.equal(notifyHostSignOut(), true);
  assert.deepEqual(parent.messages[0], [{ type: "asset-management-test:sign-out" }, origin]);
  assert.doesNotThrow(() => assertHostedConfig({ portalUrl: portal.replace("/sharing/rest", ""), oauth: { enabled: true, clientId: "G0v7gtANMj18q3sy" } }));
  assert.throws(() => assertHostedConfig({ portalUrl: portal.replace("/sharing/rest", ""), oauth: { enabled: true, clientId: "other-client" } }), /do not match/);
});

test("standalone navigation does not add host parameters or notify a parent", () => {
  globalThis.window.parent = globalThis.window;
  assert.equal(isHostedPage(), false);
  assert.equal(new URL(appPageUrl("./settings.html?tour=1")).searchParams.has("arcgis-auth-origin"), false);
  assert.equal(notifyHostSignOut(), false);
});
