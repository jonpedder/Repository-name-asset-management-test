# ArcGIS Teams App Wrapper

Help the user make an existing ArcGIS-authenticated web application available in Microsoft Teams. First assess a URL-only wrapper; if embedding or authentication requires changes, explain why and offer source-code integration. Do not claim that a Teams manifest alone can add secure OAuth to an incompatible application.

## Working agreement

- Guide interactive testing one action at a time. Batch independent routine work and related approval requests when appropriate; do not interrupt for confirmations already given. Use answers already provided, avoid repeated questions, and explain consequential choices in plain language.
- Inspect the selected application, repository, existing authentication, tests, deployment, and working-tree status before changing anything. Treat existing work and files as user-owned. Establish an appropriate test baseline.
- Work only in the repositories and environments the user authorizes. Use existing repositories as references, not consolidation targets. Never merge unrelated histories or replace existing authentication merely to create a wrapper.
- Develop and test separately from production. Show the proposed changes before committing. Obtain explicit approval for commits, pushes, production changes, merges, deployments, OAuth registration changes, Teams app changes, and administrative settings. Related approvals can be collected together; do not repeat an approval that already covers the specific action.
- Preserve existing browser functionality, production configuration, rollback points, automated tests, and unrelated files. Do not delete build output or temporary-looking files without first verifying their ownership and obtaining approval when appropriate.
- Use current official Microsoft Teams and Esri documentation for version-sensitive requirements. Verify permissions, licenses, supported ArcGIS Enterprise versions, redirect behavior, Teams manifest schema, packaging, and administrator policies for the actual deployment; do not assume public-cloud settings apply everywhere.
- Report only sanitized findings. Never request or expose passwords, client secrets, authorization codes, access or refresh tokens, PKCE verifiers, raw OAuth responses, or sensitive logs. Treat public client IDs and URLs as configuration, but avoid embedding a previous application's values as defaults for another.

## Guided prompts

Ask each applicable prompt separately, explaining why it matters. Record confirmed answers in the deployment guide without recording secrets.

1. **Application:** "What is the HTTPS URL of the application you want to use in Teams?" Identify its deployment and whether a separate test URL exists.
2. **Source:** "Where is its source repository, and may I inspect it?" Confirm the authorized working repository and whether source changes are allowed.
3. **ArcGIS:** "Does it use ArcGIS Online or ArcGIS Enterprise?" Determine the portal URL, environment, supported version, and whether private items or services are required.
4. **OAuth:** "Is an ArcGIS OAuth application already registered for this application and environment?" If yes, ask for the public client ID and registered redirect URIs, not credentials. Establish whether the existing registration can safely be reused or a separate test registration is needed.
5. **Registration:** If needed, guide the user through registering a public client using the current ArcGIS instructions. Explain required privileges and have the user perform or explicitly approve registration changes. Verify access to required private content.
6. **Redirect:** Identify the exact test and production callback URLs, including scheme, host, path, and trailing slash. Check them against the application and registration. Never point a test callback or Teams tab to production by accident.
7. **Teams:** "Should this be a personal app, a channel tab, or both?" Clarify intended users, tenant, test installation, app catalog, and administrator approval requirements.
8. **Authentication:** Ask how sign-in, sign-out, reload recovery, session expiry, and multi-page navigation should behave in Teams desktop, Teams browser, and standalone browser. Recommend blocking the application screen and operational data until authentication succeeds, but ask the user whether they prefer that or an application shell that appears before sign-in. If the app has multiple pages, ask whether repeated sign-in between pages is acceptable and discuss in-memory session handoff versus SDK-managed storage. Preserve the chosen behavior across clients and do not treat hiding the screen as an authorization boundary. Explain that retry can require an interactive prompt; do not promise silent sign-in. Ask how often users may be asked to sign in (for example, after each tab reload, every 30 minutes, or about once a day). Explain that anything less frequent than the access-token lifetime requires storing a credential in the browser, with the risks described under **Session lifetime, tab switches, and renewal**, and record the owner's decision.
9. **Manifest:** Confirm app name, descriptions, developer and support information, allowed domains, and icon assets. Generate a new unique Teams app ID for a separate app; preserve an existing ID when intentionally updating that app.
10. **Deployment:** Confirm the test hosting and installation path, who can upload a custom app, and whether production release requires administrator review. Obtain explicit approval before deployment or installation changes.
11. **Validation:** Agree on the test accounts and expected private content, success criteria, and a safe way to test each client. Guide the user through interactive steps without asking them to reveal credentials.
12. **Documentation:** Confirm the intended maintainers and produce the deployment and maintenance guide, recording verified results and any unresolved limitations.

## Assess and choose a route

1. Verify HTTPS and check the actual response headers and policies that control framing, including Content Security Policy `frame-ancestors` and `X-Frame-Options`. Check the application's own frame restrictions and navigation behavior. Confirm required Teams domains using current Microsoft documentation and the real environment; do not weaken security policies indiscriminately.
2. Inspect how Teams context is detected, how existing browser OAuth works, where the application redirects, what domains are involved, and how credentials are managed. Distinguish the page actually running in the tab from an intended URL, including any Teams configuration page that calls `pages.config.setConfig`.
3. If the existing application can be embedded and its existing authentication works in Teams, propose a URL-only manifest and package. Validate actual authentication in the target clients; embedding alone is not proof.
4. If it cannot, describe the specific blocker and obtain permission for source integration. If source access or a safe supported integration is unavailable, report the limitation rather than generating a misleading working package.
5. Keep reusable integration components separate from application-specific settings. Adapt to the target application's architecture; do not copy an entire reference application or assume the same SDK version, portal, permissions, or service layout.

## Authentication integration guidance

Use the platform-supported authorization-code flow with PKCE for a public client, subject to the target ArcGIS deployment's documented support. Review the existing implementation and security requirements before adapting the following tested pattern:

- In the initiating Teams tab, generate unpredictable state and a PKCE verifier with a cryptographically secure random source; derive the S256 challenge. Keep the verifier only in that tab's memory.
- Start the supported Teams authentication popup from an explicit user action. Pass only the short-lived, non-secret information required to associate the attempt. Validate attempt format, lifetime, state, and response; enforce timeouts and clean up attempt records on success, denial, errors, and timeout.
- The popup callback returns the authorization code and state through the Teams success mechanism, never access or refresh tokens. Check the returned state against the initiating attempt before the tab exchanges the code with the exact configured portal, client ID, and redirect URI.
- Exchange the code in the initiating tab over HTTPS. Validate the token response and expiration, register the credential with ArcGIS IdentityManager where appropriate, and verify authenticated access without printing credential material. Handle cancellation, malformed responses, expiry, network errors, and duplicate attempts explicitly.
- Clear callback query parameters from browser history as early as practical, before loading external scripts, and use an appropriate referrer policy. Authorization codes can still reach hosting or intermediary logs; do not claim that history cleanup eliminates that exposure. Review SDK behavior and hosting logs separately.
- Never persist access tokens, refresh tokens, or PKCE verifiers in browser storage, URLs, source files, or logs without a separate security review and explicit approval. Do not assume SDK-managed persistence follows the same rules as custom code.
- A non-sensitive session flag may enable an explicit **Retry previous session** action after reload. Check any existing credential safely; otherwise start the normal interactive sign-in flow. The flag is not a credential, does not guarantee persistence or renewal, and may be absent after a full restart. Clear it appropriately on sign-out.
- Preserve standalone browser authentication and validate it independently. Isolate test and production settings: different paths on the same origin share browser storage, so path separation alone is not isolation.
- Register every exact redirect the application actually uses. A site root ending in `/` and its `index.html` are distinct: a host can serve the same page at both addresses without changing the address bar. Preserve existing redirects when adding a callback to a shared registration, and obtain approval first. On an invalid-redirect error, compare the actual address and registered URL, including trailing slash; never ask for or print a complete authorization URL.
- Avoid browser diagnostics that automatically capture network or console output containing credentials. ArcGIS SDK requests can put tokens in URLs; do not assume SDK logs are token-free. If a token is exposed, stop, notify the user, and follow the organization's incident and token-invalidation procedures.
- For a multi-page app, check each page's Teams initialization, sign-in, navigation and sign-out. Explicit reauthorization between pages can be acceptable if agreed; do not infer persistent or silent sign-in from successful page loads.
- When the user chooses the recommended authentication gate, show the sign-in screen until authentication succeeds and defer initializing the application screen and loading operational data until then. Check sign-out and failed or cancelled sign-in return to or remain at the gate. Server-side permissions must still protect the data.
- Review the design's trust boundaries. Shared same-origin storage is not proof of the calling app's identity; assess cross-tab interference and the chosen handoff against the target threat model. Do not treat a previous successful test as a general security certification.

### Multi-page Teams sessions

- If repeated sign-in between pages is unacceptable, evaluate a persistent Teams host with a child iframe instead of navigating the Teams tab itself. The host can authenticate once, keep the credential in memory, and remain loaded while approved child pages navigate. Use this only when supported by the actual SDK, host policies, and application architecture; obtain agreement before changing the design.
- Verify the exact ArcGIS SDK version's parent-credential protocol and behavior. Restrict credential requests and sign-out messages to the expected origin, the current iframe's actual window, and an explicit allowlist of child page paths. Return only the credential fields required by the SDK. Reject malformed, unauthorized, missing, or expired credentials without leaking details.
- Preserve the SDK's parent-authentication parameters on approved internal links while retaining existing query parameters and fragments. Do not add them to external links. Check direct navigation, settings and help links, and application-specific navigation before relying on this approach.
- Gate each child page until its own authentication check succeeds. On sign-out or expiry, clear the host credential, remove the child frame, and return to the gate. Handle expiry defensively on both timers and credential requests; background timers may be delayed. Surface initialization and sign-in failures on the visible gate.
- A separate personal or channel tab has its own in-memory host and can legitimately require its own first sign-in. Navigation inside one host should not require another sign-in when the session is valid. Reload, restart, expiry, blocked storage, or tenant policy can still require sign-in; do not promise recovery or synchronization across tabs.
- Same-origin applications can interact beyond path boundaries. Origin, frame, and path checks reduce accidental exposure but do not make separately hosted paths a strong isolation boundary or prove the architecture secure. Review the threat model and SDK-managed storage before production; use an appropriately isolated origin and service permissions where required.
- Test the host, gate, approved and rejected message sources, page navigation, credential expiry, sign-out, and standalone behavior with focused automated tests. In real Teams desktop and browser, test personal and standard-channel tabs separately, including each tab's initial sign-in. Record private/shared channels, refresh, restart, and token expiry as untested unless actually exercised.
- Before promotion, replace every test-only portal, client ID, OAuth callback, Teams URL, storage namespace, app ID, and notice with reviewed production values. Preserve existing production browser authentication and settings where required. Verify redirects without recording complete authorization URLs, preserve existing registered redirects, and obtain approval before modifying a shared registration.

### Session lifetime, tab switches, and renewal

- **Find out what a tab switch actually does.** With [app suspension](https://learn.microsoft.com/en-us/microsoftteams/platform/tabs/how-to/app-caching), Teams desktop can keep a hidden tab loaded, currently for up to about 30 minutes, but only if the app registers both `app.lifecycle.registerBeforeSuspendOrTerminateHandler` and `app.lifecycle.registerOnResumeHandler`. Suspension is not guaranteed: Teams can discard the tab under memory pressure, and Microsoft does not list Teams on the web as supporting it. Otherwise, switching tabs can recreate the tab, losing in-memory credentials and, in testing, `sessionStorage`. In the resume handler, re-register both handlers and call `app.notifySuccess()`. Use a temporary, non-sensitive diagnostic such as a per-document timestamp or load counter to tell a resumed tab from a reloaded one in each client.
- **Know the token lifetimes.** Esri documents ArcGIS Enterprise access tokens from the authorization-code flow as lasting 30 minutes regardless of the maximum token setting, and the same lifetime was observed with ArcGIS Online. Refresh tokens default to 2 weeks in ArcGIS Enterprise; the authorize request's `expiration` parameter (minutes) can request a shorter lifetime, subject to portal limits. Verify both values for the target portal. Without a stored credential, a reloaded tab requires sign-in, and an open tab requires sign-in once its 30-minute access token expires.
- **Agree on a persistence level.** From least to most exposure:
  1. Keep credentials only in memory: users sign in after each reload and every 30 minutes.
  2. Also save the SDK's short-lived credential state (for example IdentityManager `toJSON()`/`initialize()`), so a tab reloaded within the access-token lifetime can restore it. Restore it only when it is unexpired and the portal confirms it (for example with `community/self`); discard it otherwise.
  3. Also save a refresh token so the app can renew access tokens without a prompt until the refresh token expires.
- **Explain the storage risk before choosing option 2 or 3.** Anything in `localStorage` can be read by any script running on the same origin. Shared hosting origins such as `<user>.github.io` include every site published under that account. A stored refresh token is a bearer credential: anyone who obtains it can get new access tokens until it expires or is revoked. Obtain explicit owner approval, record the decision, and treat the design as test-only unless it passes a security review. Prefer an isolated origin for production.
- **Limit and clean up stored credentials.** Request a shorter refresh-token lifetime (for example `expiration=720` for 12 hours) and cap the stored expiry on the client even if the portal returns a longer one. Give every storage key, attempt prefix, and `postMessage` type a per-app, per-environment name so apps on a shared origin do not overwrite each other. Delete stored credentials on sign-out and request ArcGIS revocation, and report failures to delete or revoke. Do not keep refresh tokens in `sessionStorage` if the target Teams client loses it on a tab switch.
- **Renew early, and recheck when timers fail.** Schedule renewal a few minutes before expiry (for example 5 minutes). Browsers and Teams can delay or freeze background timers, so an open tab can find its access token already expired when the user returns. Recheck the session on `visibilitychange`, the Teams resume handler, and every credential request from a child page. When the access token has expired, try the refresh token before signing the user out.
- **Guard against concurrent and stale renewals.** Share one in-flight renewal between the timer, resume checks, and credential requests. Track a session generation that every sign-out increments. Ignore renewal results from an earlier generation so they cannot re-save credentials after sign-out or sign out a newer session. When responding to a child request, recheck the generation and frame after awaiting, and do not sign out again if renewal already did.
- **Handle renewal failures by type.** On a network failure or timeout, keep the session and refresh token, retry after a short delay (for example a minute), and send the child page a transient credential-unavailable error. If ArcGIS rejects the refresh token (for example `invalid_grant`), delete it and sign out exactly once. Preserve the verified username across renewals in the same session; verify identity again on any restore without one.
- **On startup:** restore a verified saved credential; otherwise try the refresh token; otherwise show the sign-in gate. Show a brief "restoring session" state instead of the sign-in gate during restore.
- **Make the gate screens look deliberate.** Give the gate a `data-state` attribute with three states: `restoring` in the host ("Restoring your ArcGIS session…" with a spinner), `checking` in child pages ("Checking your ArcGIS session…"), and `signed-out` (app name, one-line explanation, **Sign in with ArcGIS** button). Show only the block for the current state with CSS. Start the host in `restoring` only when a saved credential or refresh session exists; otherwise start in `signed-out`. Never show a disabled or flashing sign-in button while a restore is in progress. Every failure path, including an SDK import failure, must switch the gate to `signed-out` with a visible message. Otherwise the page stays on the spinner.
- **Test the open-tab case, not just reloads.** A reload that restores from the refresh token is a different path from an open tab renewing after its timer stalled. Cover both in automated tests with controlled clocks and timers, including network failure, refusal, sign-out during renewal, and frame replacement.

### Proven reference layout

This layout has worked in Teams desktop and Teams on the web for a suite of ArcGIS apps that share one hosting origin. Adapt it to the target app; don't copy another app's values.

| File | Role |
| --- | --- |
| `teams-host.html` | The page Teams loads (`contentUrl`). It loads the same ArcGIS SDK version as the app, shows the gate, and holds the child iframe. |
| `src/teams-host.js` | Startup restore, sign-in click, session scheduling, opening and closing the child frame, sign-out. |
| `src/teams-oauth.js` | PKCE, the authorize URL (with `expiration` for the refresh-token lifetime), code exchange, refresh, revocation. |
| `src/teams-auth.js` | Verifies a credential (for example with `community/self`), registers it with IdentityManager, saves and restores the session. |
| `src/teams-host-bridge.js` | Answers credential requests and sign-out messages from approved child pages. |
| `src/teams-gate.js` (or the app's equivalent) | The child page's own `checking` and `signed-out` gate. It asks the host for a credential and requests sign-out. |
| `teams-oauth-start.html`, `teams-oauth-callback.html` | Run inside the Teams authentication popup: redirect to ArcGIS, then return the code and state with `authentication.notifySuccess`. |
| `teams-config.html` | Channel-tab configuration page. It calls `pages.config.setConfig` with `contentUrl` set to `teams-host.html`. |
| `teams-privacy.html`, `teams-terms.html` | Pages linked from the manifest. |
| `teams-app/manifest.json`, `color.png` (192×192), `outline.png` (32×32) | The Teams package source. |
| `TEAMS_DEPLOYMENT.md` | The app's own decisions, URLs, test results and rollback steps. |

### Pitfalls that caused sign-in loops

- **`$arcgis.import` returns different shapes.** With the ArcGIS 5.x CDN loader (`<script type="module" src="https://js.arcgis.com/5.x/">`), `$arcgis.import('…/IdentityManager.js')` with a single string resolves to the module itself, and with an array it resolves to an array of modules. Destructuring `{ default: identityManager }` from the single-string form gives `undefined`. The symptom: ArcGIS sign-in succeeds, the popup closes, and the tab returns to the sign-in screen with a blank error. Use `const [identityManager] = await $arcgis.import(['@arcgis/core/identity/IdentityManager.js']);`, or AMD `require` for 4.x. After any loader change, add a unit or smoke test that fails if IdentityManager is undefined.
- **A loader change can break only some apps.** When one app works and a near-identical one doesn't, diff their host pages and SDK imports before suspecting OAuth registration or Teams.
- **Rule out the cheap causes first.** Probe each app's authorize URL to confirm the redirect URI is registered: an invalid redirect gives a 400 or redirect error instead of the sign-in page. Probe the token endpoint with a dummy code to confirm the client exists. Then test the app side of the bridge in a simulated host before asking the user to sign in again.
- **Stale cached host pages look like broken fixes.** If the HTML's default gate state is `restoring` but a cached older script never changes it, the page stays on the spinner. Version every script URL and wait out the cache before testing (see **Shipping updates past browser caches**).
- **Non-ASCII app names.** Write HTML and attributes as UTF-8 (for example "El Niño"). A tool or shell that writes a different encoding can turn characters into `?`. Check the gate and title text after generating files.
- **Each app needs its own storage names.** Apps on a shared origin overwrite each other's sessions unless every storage key, OAuth attempt prefix and `postMessage` type includes the app and environment. Changing these names signs existing users out once.

### Required regression tests

Every app using this model must ship these automated tests, for example `node --test tests/*.test.js` with no network and fake timers or clocks. Each test guards a failure seen in practice. Add the missing ones before changing any auth code, and run the full suite plus `node --check` on every changed script before each push. A failing or deleted test here blocks release.

| Test file (suggested) | The test must prove | Guards against |
| --- | --- | --- |
| `teams-oauth.test.js` | PKCE start and callback complete with separate parent and popup storage, and persist no secrets. Mismatched, replayed or stale state is rejected and its attempt cleaned up. | Code injection, replayed callbacks, leftover attempts. |
| `teams-host.test.js` | The authorize URL asks for the approved refresh lifetime (for example `expiration=720`) and never saves a longer one. A saved credential is restored and the child frame is closed when it expires. | Over-long sessions, sessions that never end. |
| `teams-host.test.js` (gate states) | First start with nothing saved shows `signed-out`. Start with a saved credential or refresh session shows `restoring`. Expiry, refusal and any startup error, including an IdentityManager import failure, end in `signed-out` with a message. A disabled sign-in button never appears. | Flashing or disabled sign-in buttons, pages stuck on the spinner. |
| `teams-host-bridge.test.js` | The bridge shares the credential only with the current child window, the expected origin and an allowlisted page path. Sign-out is accepted only from that child. | Credential leaks to other frames or pages. |
| `teams-host-bridge.test.js` (renewal) | An expired-credential request gets a renewed credential, not a sign-out. Only one renewal runs at a time. A late renewal result after a session change is ignored. A refused renewal signs out exactly once. A network failure keeps the session. | Sign-in loops, double sign-out, sessions lost on flaky networks. |
| `teams-child.test.js` | Internal navigation keeps the host auth parameters and hash. Sign-out notifies the host. Conflicting hosted settings are rejected. | Repeated sign-in when moving between pages. |
| `auth-gate.test.js` | App content stays inert until sign-in and the gate returns on sign-out. A failed sign-in shows an error and allows retry. | Data shown before auth, dead-end errors. |
| `teams-identity-import.test.js` | Parse `teams-host.html` (and any module that loads IdentityManager). With a 5.x `$arcgis` loader, the import must use the array form and destructure the first element. A stubbed `$arcgis.import` that returns arrays for array input must produce a defined IdentityManager with `registerToken`. | The sign-in loop where sign-in succeeds, then the tab returns to the sign-in screen. |
| `teams-package.test.js` | The manifest `contentUrl` and the config page's `setConfig` both point to `teams-host.html`. Icons have the right sizes. `validDomains` covers the hosting and portal origins. The manifest `id` equals the recorded production `id`. Every app page starts with its gate visible and content inert. | Tabs that bypass the host, duplicate Teams apps after an update. |
| `teams-storage-names.test.js` | Every storage key, attempt prefix and `postMessage` type contains this app's slug and environment and none from another app. In production, none contains `-test`. | Apps on one origin overwriting each other's sessions; test values leaking into production. |
| `cache-versions.test.js` | Every script and module the host and app pages load has a `?v=` version, and imports of the same module use the same version. | Teams running a mix of old and new code after deployment. |
| `encoding.test.js` | Read the HTML as UTF-8 and check the app name and gate text exactly (for example "El Niño"). Fail if the text contains `?` replacement characters or `\uFFFD`. | Garbled names after generated files were saved in the wrong encoding. |
| `production-clean.test.js` (production repos only) | No test client ID, test repository path, test banner, read-only test guard or lifecycle diagnostic remains. | A test build promoted to production by mistake. |

Keep the protocol and gate tests behavioural: drive the real modules with fake `microsoftTeams`, `fetch`, storage and timers, rather than asserting on source text. Use source checks only where behaviour cannot be exercised without the network or CDN: the import shape, versions, encoding and leftover strings. When a new failure is found in Teams, add a test that reproduces it before fixing it, and add a row to this table.

Automated tests do not replace the manual Teams persistence test in the **Validation checklist**. Run both before declaring a release ready.

### Rolling out to a suite: test copy first, then production

1. Build and prove the model in a separate test copy of each app, with a test OAuth client and a separately named Teams app. Test every app in Teams desktop and on the web, including tab switching and reloads, before touching production.
2. Port to each production repository from a written brief that lists the files above and the substitutions. Use the production portal and client ID and the production callback URL for each repository; confirm every production redirect URI is registered before deploying. Rename test slugs, storage keys, titles and app names. Never copy test-only banners, read-only guards or lifecycle diagnostics. Keep production branding, data, layers, write access and existing standalone sign-in.
3. Run each repository's tests and syntax checks, then search the production repository for leftover test client IDs, test repository paths, `-test` storage keys and test banners. Review each change before pushing.
4. After deploying, confirm the deployment succeeded and fetch the live `teams-host.html` to check it contains the new gate.
5. Build the production Teams packages, install them, and run the full persistence test below.

## Teams package and deployment

- Use the current Teams manifest schema and required icon dimensions and formats. Generate only fields applicable to the selected personal or channel-tab scope, including the correct content, website, and configuration URLs.
- Teams may reject a package and request `supportsChannelFeatures: tier1`. This property requires manifest v1.25 or later and opts the app into private and shared channels; review access, tenant boundaries, and external members and obtain approval before enabling it. Schema validation alone does not establish support: test standard, private, and shared channels separately as appropriate.
- Configure necessary `validDomains` and other required settings using the actual deployment and current Microsoft guidance. Check HTTPS, app identifiers, callbacks, and all test-versus-production URLs. Never put tokens or client secrets in the manifest or package.
- Create the Teams ZIP with the manifest and required icons at the correct archive paths. Validate the manifest and package using available Microsoft tooling or documented checks. If required information, assets, permissions, or tooling are missing, report what remains instead of claiming the ZIP is ready.
- Provide separate test installation, administrator approval, production release, upgrade, and rollback steps. Do not upload, publish, or change existing installations without the user's explicit approval.
- **Updating an existing Teams app:** upload a package with the same manifest `id` and a higher `version`, and Teams updates the existing app instead of adding a second one. To keep an app's existing identity, read the `id` from its previously deployed package. Use a new GUID only for a genuinely new app, and never reuse a test app's `id` for production. Keep production icons unless the owner asks to change them.
- **Channel tabs:** when adding the tab, clear **Post to the channel about this tab** unless the owner wants an announcement. A tab added to a standard channel appears in Teams desktop and on the web because it belongs to the channel, but each client still needs its own first sign-in.

### Shipping updates past browser caches

- Check the host's caching headers. GitHub Pages, for example, sends `Cache-Control: max-age=600`, so Teams can keep running old code for up to 10 minutes after deployment. A test run on old code tests nothing.
- Add a version query string to every changed script, including imports of imports (for example `teams-host.js?v=YYYYMMDD-N` and the modules it imports), and update it in the HTML entry point whenever any of those files change. A file loaded without a version string, or with an unchanged one, can stay cached.
- After deploying, confirm the deployment succeeded and fetch the live HTML and versioned scripts to check they contain the change. Then ask the tester to load the new version: in Teams on the web, a hard refresh (**Ctrl+Shift+R**) or DevTools with **Disable cache**; in Teams desktop, the tab's **Reload** option or fully quitting and reopening Teams. Use a temporary console marker or log message unique to the new build to confirm which version ran.
- Teams desktop and Teams on the web keep separate browser storage. A session saved in one is not available in the other, so expect a first sign-in in each.

### Startup performance

- If loading is slow, measure before changing anything. Add temporary console timing marks at key steps (script ready, Teams initialized, credential restored or renewed, child frame requested and loaded, map and key layers loaded, first data shown), never logging tokens or URLs containing them. Each document measures from its own start, so add the host's frame-request time to child timings.
- Typical fixes: start loading the child page as soon as the credential is ready instead of waiting for profile lookups; wait only for the layers needed for the first view instead of every layer in a web map; apply saved filters before the first draw; request only the fields in use; and run independent requests in parallel. Remove the timing marks once the owner accepts the load time.
- SDK deprecation and big-integer field warnings in the console usually do not affect load time; do not assume they are the cause without timing evidence.

### Beginner walkthrough: upload and open a custom app

Guide one action at a time; button labels can vary by Teams version and tenant. See Microsoft's [custom app upload guide](https://learn.microsoft.com/en-us/microsoftteams/platform/concepts/deploy-and-publish/apps-upload) and [custom app policy guidance](https://learn.microsoft.com/en-us/microsoftteams/teams-custom-app-policies-and-settings).

1. Confirm the hosted app is reachable over HTTPS, the ZIP has `manifest.json` and the declared icons at its root, the manifest matches the target environment, and installation is approved. Do not unzip the package before selecting it in Teams.
2. In Teams desktop or browser, sign in to the intended organization. Select **Apps** in the left rail, then **Manage your apps**, **Upload an app**, and **Upload a custom app**. Choose the provided ZIP, not the source folder.
3. If validation or permissions are shown, stop and read the complete message. Do not assume a validation warning is non-blocking. If upload is unavailable or blocked by policy, ask the Teams administrator; availability depends on tenant policies and cloud environment.
4. Review the app name and permissions. Select **Add** only with approval; select **Open** for the personal app. If it is hard to find later, use **Apps > Manage your apps**, expand the app, and choose its personal scope.
5. To add a channel tab, first choose an approved team and channel: its members may see the tab. Open the channel, select **+** to add a tab, choose the app, and if requested add it to the selected team. Complete its configuration and select **Save**. External members of shared channels and service-side access policies require separate review.
6. Open the app and use its sign-in button. Confirm the ArcGIS or organization sign-in prompt is expected. Report only sanitized success or errors; never share credentials, authorization codes, tokens, or full OAuth URLs.
7. Test personal and channel scopes separately in both desktop and browser. For each, check sign-in, expected data, navigation, sign-out and refresh; record explicit reauthorization. Avoid writes, notifications, and credit-consuming tools unless specifically approved and safe for the account and environment.
8. For configuration changes, follow the organization's update/reinstallation process; a hosted code change and a Teams package change are different. Record the package version and rollback path. Do not remove or replace an existing installation without approval.

Production promotion must preserve intended editing and notification behavior unless the owner explicitly approves changing it. Test-only client-side write guards are not authorization boundaries; use appropriate service-side permissions. Review public repository contents, inherited history, screenshots, automated workflows, commit metadata, and the fact that pushing a Pages source branch can automatically deploy before approving a push. For the step-by-step suite rollout, see **Rolling out to a suite: test copy first, then production**.

## Validation checklist

Run the existing relevant automated tests and build safely, then add focused coverage for changed behavior. The **Required regression tests** must all be present and passing. Inspect build scripts before running them if they overwrite output. Record actual commands and results; distinguish automated checks from tests that require the user.

For **Teams desktop**, **Teams browser**, and **standalone browser**, record pass, fail, or not tested separately:

- Confirm the intended test or production URL and authentication route actually loaded.
- Sign in, access the expected private ArcGIS items and operational layers, and compare actual results with agreed success criteria.
- Sign out, sign in again, reload, and exercise the available recovery path. Separately test a full Teams restart and expired credentials when practical. Record whether a prompt was required.
- If the app keeps users signed in beyond the access-token lifetime, run a long-idle test in each client. After the new version is confirmed loaded, sign in freshly, note the time, leave the tab in the background for longer than the access-token lifetime plus a margin (for example 35 minutes or more for 30-minute tokens), then switch back without reloading. Record the times and whether each app reopened, restored after a reload, or asked for sign-in; a reload that restores from a refresh token does not prove that an open tab renews. Test refresh-token expiry (for example the next day) separately.
- Check cancellation, denied consent, timeout, malformed or mismatched state, stale attempts, repeated clicks, network failure, and cleanup.
- **Persistence test (the test that proved the standard model):**
  1. Remove or install fresh tabs, confirm the new version is live, and sign in once per app in Teams desktop.
  2. Switch away and back across every tab. Teams can recreate each tab. Each app should show the restoring screen, then open with no prompt.
  3. Sign in once per app in Teams on the web, fully reload the Teams page, and reopen every tab. Again, no prompt.
  4. Open the standalone URL. It keeps its own separate sign-in, which is expected and not a failure.
  5. Record each app and client as pass or fail.
- Verify standalone behavior has not regressed and test configuration does not redirect to production unintentionally.
- Inspect the custom handoff, storage, URLs, and logs for accidental exposure using sanitized observations. Recognize that browser, SDK, server, proxy, and hosting logs are separate surfaces; do not claim uninspected surfaces are safe.
- Check the Teams package, permitted domains, icon display, tab scope, accessibility, and any target-specific application features.

Stop and report blockers, failed checks, or untested environments. Never substitute unit tests or a standalone login for a successful Teams-specific authentication test.

## Deliverables

Provide the following where supported by the confirmed requirements, clearly identifying anything blocked or not yet verified:

1. A Teams application ZIP ready for the agreed test environment, with validation results.
2. Application-specific ArcGIS OAuth registration and exact redirect instructions for test and production, without secrets.
3. A deployment and maintenance guide covering prerequisites, configuration, Teams administrator approval, installation, upgrades, troubleshooting, and rollback.
4. A regression checklist with commands, expected outcomes, actual results, and remaining manual tests.
5. If source integration is needed and authorized, a GitHub-ready integration package or reviewed change set with tests and configuration instructions.

Show the user the file changes and validation results before requesting approval for any commit or deployment. Keep any proposed reusable wrapper or integration package separate from the reference applications unless the user explicitly chooses otherwise.

## Reusing and sharing this skill

- This skill contains no application-specific values. When adapting code from an earlier integration, replace its portal URL, client ID, redirect URIs, Teams app ID, storage keys, OAuth-attempt prefixes, `postMessage` types, notices, and test-only settings with values confirmed for the new application. Never ship a previous application's values as defaults.
- Record each application's decisions (sign-in frequency, credential storage, test accounts, write and notification restrictions) and verified test results, with dates and times, in that application's own repository documentation, not in this skill.
- Update this skill only with lessons that apply to other applications. Before sharing, check it contains no credentials, tokens, tenant-specific identifiers, personal data, or internal URLs.
