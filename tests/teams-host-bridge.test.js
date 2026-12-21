import test from "node:test";
import assert from "node:assert/strict";
import { createHostedAppUrl, createHostMessageHandler } from "../src/teams-host-bridge.js";

function setup() {
  const messages = [];
  const child = { location: { pathname: "/test/index.html" }, postMessage: (...args) => messages.push(args) };
  const frame = { contentWindow: child };
  let credential = { token: "test-token", server: "https://example.test/sharing/rest", ssl: true, expires: Date.now() + 60000, userId: "test-user" };
  const signOuts = [];
  const handle = createHostMessageHandler({
    frame, origin: "https://example.test", allowedPaths: ["/test/index.html", "/test/settings.html"],
    getCredential: () => credential, signOut: (reason) => signOuts.push(reason)
  });
  return {
    child, messages, signOuts, handle,
    event: { origin: "https://example.test", source: child, data: { type: "arcgis:auth:requestCredential" } },
    expire: () => { credential = { ...credential, expires: Date.now() }; }
  };
}

test("host app URL includes auth context and a per-load cache key", () => {
  const first = createHostedAppUrl({
    base: "https://example.test/test/",
    origin: "https://example.test",
    portalUrl: "https://publicsafety.maps.arcgis.com",
    loadId: 123
  });
  const second = createHostedAppUrl({
    base: "https://example.test/test/",
    origin: "https://example.test",
    portalUrl: "https://publicsafety.maps.arcgis.com",
    loadId: 456
  });
  assert.equal(first.pathname, "/test/index.html");
  assert.equal(first.searchParams.get("arcgis-auth-origin"), "https://example.test");
  assert.equal(first.searchParams.get("arcgis-auth-portal"), "https://publicsafety.maps.arcgis.com/sharing/rest");
  assert.equal(first.searchParams.get("teams-app-load"), "123");
  assert.notEqual(first.href, second.href);
});

test("host only shares a credential with its approved frame and pages", () => {
  const s = setup();
  s.handle(s.event);
  assert.equal(s.messages.length, 1);
  assert.equal(s.messages[0][0].type, "arcgis:auth:credential");
  assert.equal(s.messages[0][0].credential.token, "test-token");
  assert.equal(s.messages[0][1], "https://example.test");
  s.messages.length = 0;
  s.handle({ ...s.event, origin: "https://other.test" });
  s.handle({ ...s.event, source: { location: s.child.location } });
  s.child.location.pathname = "/other/index.html";
  s.handle(s.event);
  s.child.location.pathname = "/test/index.html";
  s.handle({ ...s.event, data: null });
  assert.equal(s.messages.length, 0);
});

test("expired credentials close the host and sign-out is restricted to the approved frame", () => {
  const s = setup();
  s.expire();
  s.handle(s.event);
  assert.equal(s.messages[0][0].type, "arcgis:auth:error");
  assert.deepEqual(s.signOuts, ["expired"]);
  s.handle({ ...s.event, origin: "https://other.test", data: { type: "asset-management-test:sign-out" } });
  s.handle({ ...s.event, data: { type: "asset-management-test:sign-out" } });
  assert.deepEqual(s.signOuts, ["expired", undefined]);
});
