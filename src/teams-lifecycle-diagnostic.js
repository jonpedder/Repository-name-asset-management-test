const markerKey = "asset-management-test-lifecycle-load-count";

export function recordLoadMarker(getStorage) {
  try {
    const storage = getStorage();
    const previous = storage.getItem(markerKey);
    const count = previous === null ? 0 : Number(previous);
    if (!Number.isSafeInteger(count) || count < 0 || count >= Number.MAX_SAFE_INTEGER) {
      return "invalid";
    }
    storage.setItem(markerKey, String(count + 1));
    return String(count + 1);
  } catch {
    return "unavailable";
  }
}

if (typeof document !== "undefined") {
  const instance = performance.timeOrigin;
  const session = recordLoadMarker(() => window.sessionStorage);
  const local = recordLoadMarker(() => window.localStorage);
  document.getElementById("lifecycleDiagnostic").textContent =
    `TEST lifecycle | host ${instance} | session marker ${session} | local marker ${local}`;
}
