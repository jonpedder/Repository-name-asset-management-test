# Asset Management

Static operational resource and facility inventory with browser-local CSV staging and carefully gated asset editing.

## Features

- ArcGIS Maps SDK for JavaScript 5.1 CDN with `$arcgis.import`
- Read-only NERIS apparatus discovery with incident address/My Location, searchable multi-select types, distance rings, per-station route deduplication, drive-time ranking with straight-line fallback, candidate map selection, and explicit availability warning
- NERIS Fire Departments and Fire Stations reference layers plus combined address/place and NERIS map search; public item/service IDs are deployment-managed in `config/app.json`
- ArcGIS sign-in gate before opening the inventory or Settings
- Explicit, authorized Resources updates and complete Facilities add/update/remove using loaded SDK FeatureLayers and capability gates
- Accessible inventory table with combined search/source/facility/city/ZIP filters, persistent checkbox selection, details, map selection, and source provenance
- Explicit bulk facility assignment for imported and authorized service assets, plus facility form editing, address preview, and one-shot map placement
- Robust local CSV parsing and normalization; no CSV upload or persistence
- Location hierarchy: current resource match, facility match, deterministic mocked county point
- Category-based resource picture symbols shared by the Web Map and inventory list, plus distinct imported/mocked symbology and mocked-point visibility control
- Invented demo data available only after the operational service cannot load
- Settings & Help page with browser-local branding, labels, colors, connection diagnostics, and startup defaults
- Dependency-free, branded Help & How-to PDF generation in the browser
- Allowlisted `site/` build artifact for GitHub Pages

## Local development

Requirements: Node.js 20+ and a static web server. No npm packages are required.

```bash
npm test
npm run build
npx serve site
```

Opening `index.html` directly with `file://` is unsupported because modules and config are fetched over HTTP.

## Configuration

Runtime public configuration is in `config/app.json`. The OAuth client ID is a public identifier, not a secret. This test candidate uses its separate test client and the registered test root as the standalone full-page redirect. The production registration and its existing callbacks are not modified.

The test Teams host authenticates before embedding Inventory and Settings, keeps its access credential in memory, and passes it only to its approved same-origin child pages. A test-only refresh-session prototype can restore a short-lived access credential after a host reload. It is enabled in the checked-in `config/app.json`, which points to the operational ArcGIS organization and service; the app owner approved this for testing with the current account. Use a dedicated least-privilege test account and non-production services where possible, and disable it before any wider use. When enabled, the prototype stores a bearer refresh token in `localStorage`, which is readable by JavaScript on the shared `jonpedder.github.io` origin. Sign-in asks ArcGIS for a 12-hour refresh token (`expiration=720`), and the host never saves one for longer. ArcGIS access tokens from this sign-in flow last only 30 minutes, so the host uses the refresh token to renew the access token 5 minutes before it expires and after a Teams tab reload. Because browsers can delay or freeze timers in background tabs, the host also tries the refresh token before signing out when an expired token is found on tab return or when Inventory or Settings requests a credential. GitHub Pages paths are not a security boundary. Sign-out removes the saved token and requests ArcGIS revocation; if the request cannot be confirmed, the host displays a warning. Expiry without renewal keeps the refresh token until its own expiry. To survive Teams tab switches, the test host also saves the ArcGIS SDK credential state (a short-lived access token) in `localStorage` under `asset-management-test-teams-identity-v1`, also readable on the shared origin. On reload it restores that state only when the token is valid for more than 30 seconds and ArcGIS verifies it; otherwise it discards it. Every sign-out, including expiry, removes it. This is not approved for production or sensitive data. Client-side gates do not replace ArcGIS service permissions.

On 2026-12-23 in Teams on the web, the app owner restarted this app and Mission Insights Test at 8:36 a.m. and left both tabs in the background. At about 9:25 a.m., after their 30-minute access tokens had expired, both apps reopened on a tab switch without a sign-in prompt (`d2f6f52`). In Teams desktop, both apps were signed in at 9:28 a.m. and, at about 10:34 a.m., reopened on a tab switch without a sign-in prompt; Asset took a few seconds to load its layers. A full Teams restart and refresh-token expiry after 12 hours were not retested with this build.

The temporary test-only lifecycle banner displays the host document's time origin and a load counter in each of `sessionStorage` and `localStorage`. The counters contain no credentials. Compare the banner before and after switching away from and back to the same test channel tab: a changed host value indicates a new document; a higher counter indicates that particular storage survived between those loads. Counters can also be affected by other copies of this test host, so test one copy at a time. An unchanged host value does not prove that authentication remained valid. Remove this diagnostic before production promotion.

Teams sign-in uses the separate test client and callback in `src/teams-oauth.js`. The initiating tab retains the PKCE verifier in memory, and the popup returns an authorization code. Temporary OAuth-attempt storage contains metadata but not the access token or verifier. The optional refresh-session prototype stores only the refresh token in the host's `localStorage`, never in the popup or URL. SDK and other network requests are not inspected by these tests.

The Teams pages use TeamsJS 2.19.0, the minimum version [Microsoft recommends](https://learn.microsoft.com/en-us/microsoftteams/platform/tabs/how-to/tab-requirements) for Microsoft 365 web hosts migrating to `*.cloud.microsoft`. Teams desktop and web authentication must be revalidated after changing the SDK.

The callback initially receives the authorization code in its URL before removing it. SDK and other network requests, Teams host logs, and server logs are not inspected by these tests.

The fallback center is configured to an approximate San Mateo County map center. It is used only to create clearly labeled deterministic mock points when no resource or facility geometry can be matched; it is not an operational asset location.

## Privacy and data safety

Import begins in Settings. CSV text is parsed locally and discarded; normalized records and imported edits, including bulk facility assignment, remain in `sessionStorage` for the current tab/session. Imports are not bulk geocoded or uploaded. Signed-in operators can explicitly update resources and add, update, or remove facilities only when the loaded FeatureLayer reports the required capability and payload checks pass. Facility removal never removes or reassigns assets. All service writes use `FeatureLayer.applyEdits`; there is no tokenized REST write path. Address geocoding and service edits can consume services or credits and require permission.

## Symbol sources

The resource-category taxonomy is informed by the [NAPSG Foundation Symbol Library](https://www.napsgfoundation.org/symbology). The bundled SVG artwork uses modified [Font Awesome Free](https://fontawesome.com/) solid icons under CC BY 4.0; the complete license is published at `assets/resource-icons/FONT-AWESOME-LICENSE.txt`. The protected Red Cross emblem is not used; medical resources use a general first-aid kit symbol.

## Build and deployment

`npm run build` deletes and recreates `site/`, copying only `index.html`, `oauth-callback.html`, `src/`, `styles/`, and the public runtime `config/app.json`. GitHub Pages deploys only `site/`; tests, docs, scripts, workflow source, and local files are not published.

See [architecture](docs/architecture.md), [data model](docs/data-model.md), and [privacy](docs/privacy.md).
