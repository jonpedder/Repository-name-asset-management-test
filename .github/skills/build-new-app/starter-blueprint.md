# New App Starter Blueprint

## Scaffold contract

Use the simplest static stack that supports the target SDK and the team's maintenance needs. The paths below are responsibilities, not mandatory names:

| Area | Starter contents |
| --- | --- |
| App shell | One authenticated shell with Map, Settings, Help, and Reports views; use in-page navigation so changing views does not restart auth. |
| Configuration | Checked-in example with only public-safe values; environment-specific portal, public OAuth client ID, exact URLs, Web Map item ID, and branding. Validate required configuration and show actionable startup errors. Keep org identifiers out of the public repo if the owner considers them sensitive. |
| Map | SDK-backed 2D map, standard controls, and a declared bookmark persistence scope. |
| Auth | The `teams-integrated-authorization` standard model from the first commit: the Teams host page, PKCE start and callback pages, the host modules for OAuth, session, bridge and sign-in screen, the config, privacy and terms pages, and `teams-app/` (see `SKILL.md` **Teams-ready by default**). Standalone use keeps the SDK's browser sign-in. |
| Help | In-app narratives, screenshots, configuration guide, and tour. Add a maintainer workflow for keeping them current. |
| Reports | Report catalog, dropdown, preview, and PDF download. One synthetic or approved sample report demonstrates the complete path. |
| Delivery | Source and lockfile where applicable, tests, README, reviewed Pages workflow, configuration instructions, and Teams packaging instructions. |

Use separate app and environment identifiers for browser-local preferences, auth state, deployment URLs, and Teams packages. Never copy identifiers, workspace paths, service URLs, logos, screenshots, or sample data from Assets or Mission into a new app by default.

## Shell, settings, help, and reports

- Compare the current Assets and Mission apps read-only. Reuse shared design patterns: a clearly branded header, map-first layout, consistent Settings and Help navigation, and visible status and error feedback. Use Calcite shell, navigation, panels, and form controls where appropriate, with a matching SDK-supported Calcite version. Keep color, spacing, and typography decisions centralized; preserve contrast, keyboard navigation, focus visibility, and responsive layout for Teams panes.
- Apply the brand intake from `SKILL.md` step 1a. Keep approved brand files under `assets/brand/` and colors and fonts in one theme file. Build the Teams `color.png` (192×192) and `outline.png` (32×32, white on transparent) from the approved logo, or from a labelled placeholder initials mark if there is no logo.
- Add **Settings > Branding** with app name, subtitle, approved logo, and approved theme/accent choices. Use deployment defaults and an accessible preview with Save and Reset. Apply the same effective branding to the app header, Help, and report headings. Default personal overrides to app-scoped browser storage for non-sensitive values only. Document that local settings do not update a deployment or other users; shared defaults go through reviewed config and redeployment. Render configured text as text, not HTML.
- Put **Help / How-to** one click from the shell. Include an overview narrative, tasks with step-by-step instructions, and a configuration guide explaining fields, permissions, defaults, and persistence. Capture screenshots of this app with synthetic or approved non-sensitive data; provide captions, descriptive alternative text, and maintainers' capture instructions. Include a user-started, keyboard-operable tour with Back, Next, Exit, and focus restoration. Walk through map controls, bookmarks, Branding, and Reports. Skip unavailable targets with an explanation and keep the written guide usable without the tour.
- Put a **Reports** dropdown in the shell or a dedicated report view. Give each report one catalog entry with a stable ID, display label, data loader, and document definition; drive preview and PDF export from the same authorized dataset. Use a maintained PDF library or an established project exporter. Provide a real `.pdf` download, not only a browser print dialog. Handle no selection, loading, no results, permission failures, and export errors explicitly. Put a synthetic example in demo mode and avoid including credentials, internal URLs, or unintended data in PDF content or metadata.

## Map Components

Resolve the latest supported stable ArcGIS SDK and compatible Calcite pair for the deployment; pin versions and cite the [Esri version matrix](https://developers.arcgis.com/javascript/latest/version-matrix/). Verify every tag and property against the [component references](https://developers.arcgis.com/javascript/latest/references/map-components/) for the chosen release. Use supported components, not `@arcgis/core/widgets`, AMD modules, or deprecated props. Core ES modules for data models and auth are fine.

| Capability | Component and behavior |
| --- | --- |
| Map | `arcgis-map`, backed by the organization's Web Map; assign the portal-backed map after auth. |
| Home and zoom | `arcgis-home`, `arcgis-zoom`; Home returns to the agreed initial viewpoint. |
| Basemaps | `arcgis-basemap-gallery`; use the authorized portal gallery or approved sources. |
| Layers and legend | `arcgis-layer-list`, `arcgis-legend`; layer toggles and legend reflect the loaded Web Map. |
| Bookmarks | `arcgis-bookmarks`, including the current viewpoint Add action. Use the target version's supported API, e.g. `show-add-bookmark-button`. |
| Measure | `arcgis-distance-measurement-2d` and `arcgis-area-measurement-2d`; keep only the active tool measuring and provide Clear/Reset. |
| Search | `arcgis-search` with an approved locator and any configured, authorized feature-layer sources. Explain credits or privileges where applicable. |

Example composition: place Home and Zoom in the map's top-left slot and the other controls in accessible collapsible panels using supported `arcgis-expand` or Calcite patterns. Configure distance and area as mutually exclusive controls. Keep the map usable in a narrow Teams pane. See Esri's [Bookmarks example](https://developers.arcgis.com/javascript/latest/sample-code/bookmarks/) and [Measurement in 2D](https://developers.arcgis.com/javascript/latest/sample-code/measurement-2d/).

Default new bookmarks to personal, session-only entries unless the owner approves another persistence model. Clearly label that new entries are lost on reload. Do not overwrite organization bookmarks or call Web Map save when adding a personal bookmark. If shared editing is approved, implement it as a separate permission-checked action and test it with editor and viewer accounts.

## ArcGIS and Teams setup

1. Start from the confirmed `data/schema.json` from the `SKILL.md` data intake (built from an existing feature service, an uploaded CSV/file, or a proposed schema). If an existing service was supplied and approved, reference it instead of publishing a new one. Otherwise publish from the confirmed schema and load `data/sample-data.*` only if it is synthetic or approved. Record the approved portal, owner, group, geometry type, coordinate system, and fields (type, length, nullability, domains, and editor tracking). Publish a hosted feature layer / feature service using [ArcGIS Online publishing](https://doc.arcgis.com/en/arcgis-online/manage-data/publish-features.htm) or the target Enterprise equivalent. Use the publisher's approved sign-in; keep credentials out of config, source, commands, and logs. Start with no real records unless approved. Set sharing with least privilege; enable writes only for approved editors, using separate restricted service views if appropriate.
2. Use Map Viewer to add the layer, configure styling, default extent, popups, a suitable basemap, and any approved bookmarks. Save a separate Web Map item. Record the item ID, layer ID, service endpoint, ownership, and audience in approved documentation. Check the dependencies share correctly: being able to open the Web Map does not prove access to its layers. Never fall back to an old portal or silently use a public test layer.
3. Use a distinct ArcGIS public-client registration with supported authorization-code PKCE. Use SDK-supported browser sign-in and the Teams authentication route in `teams-integrated-authorization`. Set exact redirects for each environment from the deployed site, including the project base path. Gate data initialization until authorized. In Teams, use the host's PKCE refresh session for the lifetime the owner approved in intake (proven default: 12 hours), or memory-only credentials if the owner declined stored credentials. Surface cancellation, expiry, sign-out, and host failures on the sign-in screen. Do not fall back from a failed Teams popup to opening sign-in inside the Teams frame. An unsupported embedded host should get a clear error.
4. Follow the auth skill to validate framing in the current Teams clients. Fill in the scaffolded manifest with this environment's URLs and `validDomains`, a new GUID `id` and the brand icons. Use distinct test and production app IDs when packaging separate installations, and keep the production `id` for every later update. Validate the package and client behavior before declaring Teams support.

## GitHub Pages delivery

Review the initial working tree, build output, screenshots, sample data, metadata, and history for public exposure before committing or pushing. Publish only the static build artifact. Use relative or correctly base-prefixed assets, routes, and OAuth callback URLs; `/index.html` may point to a different site than `/field-readiness/index.html`. Do not deploy from reference app workflows. Use the current [official Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), least workflow permissions, and the approved public Pages configuration. Report any organization policy that blocks public hosting rather than bypassing it. Publish HTTPS and confirm the live URL is accessible without GitHub sign-in; an ArcGIS sign-in gate on that URL is expected.

## Regression test suite

Ship automated tests with the first commit and run them (for example `node --test tests/*.test.js`) in a CI workflow and before every push. They run offline with stubbed ArcGIS views, elements, `fetch`, storage and timers. Behaviour is tested by driving real modules; source checks are only for things that cannot run offline. Every bug found later gets a failing test first, then the fix.

| Area | Tests must prove |
| --- | --- |
| Auth and Teams | Every test in the `teams-integrated-authorization` **Required regression tests** table. |
| Configuration | Valid configuration loads. Missing, non-HTTPS or malformed values (portal, client ID, Web Map ID, URLs) fail with an actionable startup error. The checked-in example holds only public-safe values. |
| Components and loader | No page imports `@arcgis/core/widgets/*` or `esri/widgets/*`. Each page uses one SDK loader, and array-form `$arcgis.import` results are destructured as arrays. Every standard control is created with its view and placement. Distance and area are mutually exclusive, and clear back to idle. |
| Bookmarks | Adding, renaming, selecting and deleting a personal bookmark works, and the persistence scope is respected. Organization bookmarks are never overwritten, and adding a personal bookmark never saves the Web Map. |
| Settings and branding | Settings save, reload and reset in their declared scope. Brand colors map to the theme tokens and meet WCAG AA contrast. Each app's storage keys use its own slug. |
| Data and schema | Fields in `data/schema.json` match the popups, labels, forms, filters and report columns. Demo data is synthetic and loads only in labelled demo mode, never in production. |
| Reports | Each catalog entry has a stable ID and produces a real `.pdf` (correct header, filename, title and pages) from the sample data. No selection, no results, permission failure and export errors are each handled without a false success. |
| Help | Every Help link targets an existing section, and the documented button and menu labels match the UI. |
| Accessibility and encoding | Gate, navigation and dialogs are keyboard reachable with visible focus. HTML is UTF-8, and the app name and text show no `?` or `\uFFFD` characters. |
| Cache versions | Every script and module has a matching `?v=` version across entry points. |

Never weaken or delete an assertion to get a pass. Record the command and pass count in the handoff.

## Acceptance checks

Record pass, fail, or not tested with evidence. A local demo pass does not imply live ArcGIS or Teams success.

| Area | Check the actual outcome |
| --- | --- |
| Build and Pages | Run the full **Regression test suite** (all pass) and the production build. Verify the live HTTPS project URL in a signed-out browser; check assets, callbacks, and direct reload under the project prefix. |
| Auth | In standalone browser, Teams desktop, and Teams browser separately, check the sign-in gate, authorized layers, cancellation, reload, expiry, and sign-out. Verify denied users cannot fetch the operational data directly. In Teams, check the restoring and checking screens, with no disabled sign-in button. Run the auth skill's persistence test: switch across tabs and fully reload Teams on the web, with no further prompt. All of the auth skill's **Required regression tests** pass. |
| Map | Exercise Home, zoom, basemap changes, layer visibility, legend, search, distance, and area. Add a bookmark from a new viewpoint, select it, and verify it returns there. Reload and verify the documented persistence policy. |
| Branding and Help | Save, reload, and reset branding; verify its scope and see it in the shell, Help, and PDF. Open Help from the map, inspect screenshot captions and configuration steps, and navigate/exit the tour by keyboard in both wide and narrow layouts. |
| Reports | Choose the sample report, preview it, and open the downloaded PDF. Verify filename, PDF format, title, pages and sample values, and test a report failure without a false download success. |
| ArcGIS items | Verify the new map references the new feature layer and check the agreed viewer, editor, and unauthenticated permissions. Exercise writes only where approved. |
| Teams package | Check manifest schema, icons, exact callback/content URLs, scope, and installation on approved clients. Record package version and rollback instructions. |
