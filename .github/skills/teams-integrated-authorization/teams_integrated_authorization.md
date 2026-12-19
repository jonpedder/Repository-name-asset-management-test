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
8. **Authentication:** Ask how sign-in, sign-out, reload recovery, session expiry, and multi-page navigation should behave in Teams desktop, Teams browser, and standalone browser. Recommend blocking the application screen and operational data until authentication succeeds, but ask the user whether they prefer that or an application shell that appears before sign-in. If the app has multiple pages, ask whether repeated sign-in between pages is acceptable and discuss in-memory session handoff versus SDK-managed storage. Preserve the chosen behavior across clients and do not treat hiding the screen as an authorization boundary. Explain that retry can require an interactive prompt; do not promise silent sign-in.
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

## Teams package and deployment

- Use the current Teams manifest schema and required icon dimensions and formats. Generate only fields applicable to the selected personal or channel-tab scope, including the correct content, website, and configuration URLs.
- Teams may reject a package and request `supportsChannelFeatures: tier1`. This property requires manifest v1.25 or later and opts the app into private and shared channels; review access, tenant boundaries, and external members and obtain approval before enabling it. Schema validation alone does not establish support: test standard, private, and shared channels separately as appropriate.
- Configure necessary `validDomains` and other required settings using the actual deployment and current Microsoft guidance. Check HTTPS, app identifiers, callbacks, and all test-versus-production URLs. Never put tokens or client secrets in the manifest or package.
- Create the Teams ZIP with the manifest and required icons at the correct archive paths. Validate the manifest and package using available Microsoft tooling or documented checks. If required information, assets, permissions, or tooling are missing, report what remains instead of claiming the ZIP is ready.
- Provide separate test installation, administrator approval, production release, upgrade, and rollback steps. Do not upload, publish, or change existing installations without the user's explicit approval.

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

Production promotion must preserve intended editing and notification behavior unless the owner explicitly approves changing it. Test-only client-side write guards are not authorization boundaries; use appropriate service-side permissions. Review public repository contents, inherited history, screenshots, automated workflows, commit metadata, and the fact that pushing a Pages source branch can automatically deploy before approving a push.

## Validation checklist

Run the existing relevant automated tests and build safely, then add focused coverage for changed behavior. Inspect build scripts before running them if they overwrite output. Record actual commands and results; distinguish automated checks from tests that require the user.

For **Teams desktop**, **Teams browser**, and **standalone browser**, record pass, fail, or not tested separately:

- Confirm the intended test or production URL and authentication route actually loaded.
- Sign in, access the expected private ArcGIS items and operational layers, and compare actual results with agreed success criteria.
- Sign out, sign in again, reload, and exercise the available recovery path. Separately test a full Teams restart and expired credentials when practical. Record whether a prompt was required.
- Check cancellation, denied consent, timeout, malformed or mismatched state, stale attempts, repeated clicks, network failure, and cleanup.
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
