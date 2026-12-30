---
name: build-new-app
description: Scaffold, validate, and publish a new ArcGIS web app that is natively Teams-ready (standard Teams host, PKCE sign-in, saved session, Teams package) for standalone browsers and Microsoft Teams, with Calcite branding, map tools, help, settings, and PDF-ready reports. Use for a new app in its own repository, not a feature in an existing app.
---

# Build New App

Build a working starter for a named app. Do not copy or modify Assets or Mission; use them as read-only design references. Follow [starter-blueprint.md](starter-blueprint.md) for the scaffold, ordering, and acceptance checks.

## 1. Start with the name

If the user has not already named the new app, start with one prompt: **What should the new app be called?** Do not use a placeholder when creating a repo or any external item. Preserve the display name for branding and derive a lowercase hyphenated repository slug (for example, `Field Readiness` -> `field-readiness`). Confirm collisions or material slug changes rather than taking over existing resources.

Next establish the GitHub owner and new local folder, app audience and use case, target ArcGIS organization (Online or Enterprise and version), map extent and feature schema, authorized readers/editors, and required Teams tab scope. Use answers already provided. Ask for items that block progress; defer environment-specific values until needed. Keep this app separate from existing projects. Do not initialize a repo in a scratch chat or modify another app's repository.

## 1a. Brand and readiness intake

Before scaffolding, ask the brand questions and the remaining build questions in one structured form (use the `ask_user` tool when available), skipping anything already answered:

1. **Logo:** "Do you have a logo for the app? If so, upload it." Prefer SVG, otherwise a PNG at least 512 px. Ask for light and dark variants and a square mark if they exist.
2. **Brand guidelines:** "Do you have brand guidelines? If so, upload them or give a link." Extract colors (hex), typography, logo clear space and minimum size, and do/don't rules.
3. **Reference website:** "Is there a reference website to follow for logo, brand and colors?" Inspect it read-only for the palette, fonts, header style and tone. Do not copy its images, logos or text unless the user confirms the rights.
4. **Data:** "Do you have data for the app? Give an existing feature service or Web Map URL/item ID, or upload a CSV (or Excel, GeoJSON or zipped shapefile)." Also ask which fields users edit, and whether the supplied records may be used as sample data. Real data can only be loaded with the owner's approval; otherwise use synthetic records built from it.
5. **Ready-to-build questions**, asked in the same form:
   - App subtitle or tagline, and the organization name shown in the header and on reports.
   - Primary and accent colors, if they are not covered by the guidelines; light, dark or both themes.
   - Required pages beyond Map, Settings, Help and Reports.
   - Reports needed at launch.
   - Accessibility target (for example, WCAG 2.1 AA) and languages.
   - The OAuth client ID if one already exists. Otherwise, note that one is needed before publishing.
   - Teams: tab scope (channel, personal or both), the target team and channel, and how often users may be asked to sign in (default: once per 12 hours per client).

Handle the answers as follows:
- Save approved brand files under `assets/brand/` in the new repo. Record their source and usage notes in `assets/brand/README.md`.
- Put colors and fonts in one theme file of CSS custom properties mapped to Calcite tokens. Check text and controls meet WCAG AA contrast.
- Derive the Teams icons from the approved logo: `color.png` (192×192, full color) and `outline.png` (32×32, white on a transparent background). If there is no logo, generate a simple initials mark in the brand colors, label it a placeholder and tell the user.
- If the user has no logo, guidelines or reference site, use Calcite's default theme with the initials mark, record that choice and continue. Do not stop the build for branding.

Turn the supplied data into the schema and sample data:
- **Existing feature service:** read its metadata (`<layer>?f=json`) with the user's approved sign-in. Record the geometry type, spatial reference, fields (name, alias, type, length, nullability, domains), editor tracking and capabilities. Reuse the service rather than republishing it, and never write to it during the build. Take up to about 25 records as a sample only if the owner approves; otherwise generate synthetic records that fit the schema.
- **CSV or other file:** profile the columns and infer field types: integer, double, date, string with a length, and coded-value domains for columns with few distinct values. Detect the location columns (latitude/longitude, X/Y, or an address to geocode with approval). Show the proposed schema to the user (field, alias, type, length, domain, required) and confirm it before publishing.
- Write the confirmed schema to `data/schema.json`. Write sample data to `data/sample-data.csv` or `data/sample-data.geojson`, plus a short `data/README.md` covering the source, field definitions and whether the records are real or synthetic. Remove or mask personal or sensitive values before anything is committed to the public repo.
- Use the same schema for the hosted layer (blueprint "ArcGIS and Teams setup"), the popups, the field labels, editing forms, filters and the sample report, and for the clearly labelled local demo data.
- If no data is supplied, propose a minimal schema for the use case, confirm it, and generate synthetic sample records.

## 2. Load the companion skills

- **`teams-integrated-authorization`** is required for browser and Teams auth, packaging, approvals, and end-to-end testing. Read its linked workflow, including **Proven reference layout**, **Pitfalls that caused sign-in loops**, and the persistence test. Every new app is Teams-ready from its first commit: scaffold the standard model in step 3, not as a later add-on (see **Teams-ready by default** below). Never substitute a URL-only wrapper for a working integration.
- **`js-sdk`** is the ArcGIS Maps SDK companion for supported versions and Map Components. Use the installed skill where available. If it is not exposed by the active harness, look for the user's existing `~/.claude/skills/js-sdk/SKILL.md` and use its SDK, Calcite, and component guidance, subject to the Teams auth skill and the app's approved registration. If unavailable, note it and use the official Esri references in the blueprint. Do not silently use legacy widgets or assume a previous app's SDK version.

### Teams-ready by default

Build the auth skill's standard model into the scaffold:

- **Files:**
  - `teams-host.html`, the Teams `contentUrl`. It loads the same SDK version as the app.
  - `src/teams-host.js`, `src/teams-oauth.js`, `src/teams-auth.js`, `src/teams-host-bridge.js` and `src/teams-gate.js`.
  - `teams-oauth-start.html` and `teams-oauth-callback.html`.
  - `teams-config.html`, `teams-privacy.html` and `teams-terms.html`.
  - `teams-app/manifest.json` with the brand icons.
  - `TEAMS_DEPLOYMENT.md`.
- **Sign-in flow:** the Teams host signs in with PKCE in the Teams authentication popup. It passes the credential to the app's pages in the child iframe through the bridge. Standalone use keeps the SDK's normal browser sign-in.
- **Screens:** the host shows "Restoring your ArcGIS session…" while it restores a saved session, and child pages show "Checking your ArcGIS session…". Otherwise both show the **Sign in with ArcGIS** screen. Never show a disabled sign-in button, and send every failure to the sign-in screen with a message.
- **Session lifetime:** ask the owner in step 1a how often users may be asked to sign in. The proven default is a 12-hour refresh session (`expiration=720`), renewed before expiry with a single renewal at a time. Explain the stored-credential risk and record the decision. Use memory-only credentials if the owner declines.
- **Storage names:** name every storage key, OAuth attempt prefix and `postMessage` type after this app and environment (for example `field-readiness-teams-session`). The app shares a hosting origin with other apps.
- **IdentityManager on the SDK 5.x CDN:** load it with `const [identityManager] = await $arcgis.import(['@arcgis/core/identity/IdentityManager.js']);`. Add a test that fails if it is undefined.
- **Script versions:** give every script a `?v=` version and bump it on each change.
- **Manifest:** generate a new GUID for the manifest `id`, keep it for every later update and bump `version` on each release. Use a separate `id` for any test copy.
- **Redirect URIs:** list the exact redirect URIs to register: `teams-oauth-callback.html`, the standalone callback and the app pages.
- **Adapt, don't copy:** adapt the reference files from the auth skill to this app. Never copy another app's client ID, Teams app ID, storage keys or URLs.

## 3. Scaffold and validate locally

Create a separate local Git repository and implement the starter, not just a plan. Use a static HTTPS-deployable build, the matching Calcite and ArcGIS Map Components, and the Assets/Mission navigation and branding conventions. Include all standard map controls, editable personal bookmarks, in-app Settings, Help / How-to, and the Reports selector with a working safe sample PDF. Include the Teams host, sign-in screens, bridge and package files from **Teams-ready by default**, with every test in the auth skill's **Required regression tests** table (OAuth handoff, host start states, bridge origin and renewal, child navigation, IdentityManager import shape, package, storage names, cache versions and encoding). Run them in CI or before every push, together with the app-wide **Regression test suite** in the blueprint. Include a clearly labelled local demo with synthetic data if live services are not configured; never silently load demo data in production. Document the app-specific configuration and run the local checks in the blueprint, including `node --check` on every script.

## 4. Provision and publish

Show the user the proposed public files and the target GitHub, ArcGIS, and Teams environments. Before each external write, confirm the authorization covers its exact target and visibility; batch related approvals as allowed by the companion skill. Where approved and authorized:

1. Create a fresh GitHub repository, enable **public GitHub Pages**, and deploy the reviewed static build. Plan the project-site base path before implementing URLs. Use the approved account and repository name; never overwrite another remote or change an existing repository's visibility.
2. Publish the scoped feature service and save a Web Map item in the target ArcGIS organization. Restrict both to their approved audience. A public app shell does **not** make its operational map or data public.
3. Confirm every redirect URI is registered by probing the authorize URL (it should return the sign-in page, not a redirect error). Then validate standalone browser, Teams desktop and Teams browser separately. Build the Teams ZIP for the approved scope. Upload it and add the tab only with approval, clearing **Post to the channel about this tab**. Run the auth skill's persistence test: sign in once per client, switch across tabs, and fully reload Teams on the web, with no further prompt. A standalone URL keeps its own sign-in.

If external access, privileges, approved values, or interactive sign-in are unavailable, finish and verify the local scaffold and document the exact steps still blocked. Do not imply external resources exist or that authentication passed.

## 5. Handoff

Return the repository and public Pages URL, the approved ArcGIS item identifiers and sharing status, and the Teams package scope and location, where created. Include the regression test command and results, the verification matrix and remaining manual tests or approvals. List app files or run commands users need to configure, test, or redeploy. Do not disclose credential material.
