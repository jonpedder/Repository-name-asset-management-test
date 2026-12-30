---
name: arcgis-component-migration
description: Migrate existing ArcGIS Maps SDK for JavaScript apps from deprecated widgets and Calcite APIs to supported components while preserving map behavior and browser or Microsoft Teams authentication, backed by required regression tests.
---

# Migrate legacy ArcGIS widgets to components

Use this skill on an existing app when console messages report `DEPRECATED`, when code imports `@arcgis/core/widgets/*` or `esri/widgets/*`, or when upgrading a Calcite API used by map UI. Do not use it to redesign the app or replace its sign-in flow.

## 1. Inventory and establish a baseline

1. Record the SDK and Calcite versions, loader and build method, and console warnings per page. Search static imports, `$arcgis.import`, dynamic imports, AMD `require`, constructors, widget `.watch()` calls, and generated popup or panel markup. Find related tests and identify the deployed source of truth.
2. For each widget, record placement, options, sources, events, initial and reset state, keyboard behavior, and dependencies on the view. Include custom controls that call widget methods.
3. Keep authentication changes out of the diff. Preserve `OAuthInfo` options, portal and app registration, redirect and callback URLs, PKCE, credential registration and startup order, storage and renewal, host/iframe message checks, and sign-out. If a loader change touches an identity import, change only the import mechanics: ensure map requests and credential registration use the same `IdentityManager` and config within that page. Do not assume browser module singletons are shared across iframe boundaries.

## 2. Pick the loading and view pattern

- **Existing npm app:** Use compatible pinned `@arcgis/core`, `@arcgis/map-components`, and Calcite versions. Register the components through the package's documented entry points; use package imports for core APIs. Do not add a CDN loader alongside the bundled SDK.
- **Existing static CDN app on 5.x:** Keep the existing SDK release unless a required feature needs a separate upgrade. The supported CDN module loader is `<script type="module" src="https://js.arcgis.com/5.0/"></script>` for the 5.0 example. After it runs, load core APIs with `await $arcgis.import(...)`, including lazy imports. Do not mix in direct `https://js.arcgis.com/.../@arcgis/core/...` ESM imports on that page. If removing a second Calcite loader, verify the SDK's Calcite release covers all elements and revisit any changed APIs. Apply this per page; do not silently switch the loader on a working Teams host or OAuth callback.
- **Programmatic `MapView`/`SceneView`:** Keep the existing authenticated initialization, WebMap, layers, popups, and analysis. Attach component elements to the existing view using their documented `view` property; keep `view.ui.add()` placement and the core theme CSS. Use `autoDestroyDisabled` only when a component must survive being detached or moved; explicitly clean up owned elements and handles on teardown.
- **Existing `<arcgis-map>`/`<arcgis-scene>`:** Use layout slots and associate controls outside the map via `reference-element`. Use `viewOnReady()` when the map component owns the view. Do not introduce a second view.

Check the API references for the app's target version. A component is a DOM element, not a widget constructor: wait for custom-element registration before assigning JS properties if registration can be deferred. If a method needs a connected, initialized element, mount it first and await readiness before calling it.

## 3. Replace the controls without changing their behavior

| Legacy | Replacement | Preserve and verify |
| --- | --- | --- |
| `BasemapGallery` | `arcgis-basemap-gallery` | Gallery source, portal restrictions, selection, and map updates |
| `Home` | `arcgis-home` | Explicit `Viewpoint` and extent; do not reset to an unrelated initial view |
| `Search` | `arcgis-search` | Configured sources and defaults, result selection, navigation, and popups |
| `Bookmarks` | `arcgis-bookmarks` | Custom bookmark order, names, geometries, and viewpoints |
| `LayerList` | `arcgis-layer-list` | Visibility, list-item actions, and custom status or filtering |
| `Expand` | `arcgis-expand` | Append the panel or component as DOM content; preserve corner, group, icons, tooltips, dismissal, and close side effects |
| `Measurement` | `arcgis-distance-measurement-2d` and `arcgis-area-measurement-2d` | Keep the desktop/mobile controls, units, snapping, and inactive default if applicable. For 3D, use `arcgis-direct-line-measurement-3d` and `arcgis-area-measurement-3d` instead. |

For example, with registered components and an existing ready `MapView`, replace `new Expand({ view, content: panel, group: "map-tools" })` and `expand.watch("expanded", ...)`:

```js
const expand = document.createElement("arcgis-expand");
Object.assign(expand, {
  view,
  group: "map-tools",
  expandIcon: "analysis",
  expandTooltip: "Map analysis",
});
expand.append(panel);
view.ui.add(expand, "top-right");
await expand.componentOnReady();
const expandedHandle = reactiveUtils.watch(
  () => expand.expanded,
  (expanded) => {
    if (!expanded) restoreMapCursor();
  },
);
```

Import `reactiveUtils` from `@arcgis/core/core/reactiveUtils.js` using the app's loader and call `expandedHandle.remove()` at teardown. Use a documented component change event only if it fires for all the paths the app needs. In the 5.0 harness, `arcgisPropertyChange` reported a programmatic open but not the close caused by opening another panel in the group; `reactiveUtils.watch` observed both. Keep custom pointer/reset behavior; do not replace it with a fake widget `.watch()` method.

Keep distance and area components mounted if the panel reuses them. When selected, show and `start()` the chosen tool and clear the previous one before switching. `Clear` calls `clear()` on the active tool and returns the panel to its original idle state. Preserve the existing close behavior rather than automatically clearing on every collapse. Test opening, switching, clearing, and reopening; merely checking that both tags exist is not enough.

For Calcite versions that replaced `calcite-block`'s `open` with `expanded`, update markup, conditional string builders, property access, listeners, and CSS selectors where applicable. For example, change `<calcite-block open heading="Details">` to `<calcite-block expanded heading="Details">`. Keep the original initially open/closed rules. Do not globally replace `open`; other Calcite elements and native elements may still use it.

## 4. Classify remaining console output

- **`DEPRECATED`:** Remove the app's obsolete usage. For lazy panels, inspect the console again after opening and using them.
- **"Only use ES modules from ArcGIS CDN for testing":** Check for deep CDN ESM imports, including lazy paths. Use the documented CDN loader for a static page or npm imports for a bundled app. If the notice remains, identify which document and loader emits it; do not filter the console to make it disappear.
- **`FeatureLayer #fields` big-integer `objectid`:** This describes the service field, not a widget deprecation. Do not cast or renumber IDs, change the feature service, or alter its WebMap item as part of this task. Report the warning separately; any schema remediation needs data-owner approval and compatibility checks.
- **Startup timings and Calcite's version banner:** Informational; retain useful diagnostics.

## 5. Regression tests (required)

Before migrating anything, run the app's existing suite and record the baseline. A migration is not finished until these automated tests exist and pass with no network access, using stubbed elements and views, alongside the existing auth tests:

| Test | Must prove | Guards against |
| --- | --- | --- |
| `no-deprecated-widgets.test.*` | No page or module imports `@arcgis/core/widgets/*` or `esri/widgets/*`, constructs a legacy widget, or calls widget `.watch()`. The check scans every HTML entry point and lazily loaded module. | A deprecated widget slipping back in, or a lazy panel missed by the console check. |
| `loader.test.*` | Each static page uses one SDK loader: either the documented CDN loader with `$arcgis.import`, or npm imports. Deep CDN ESM paths are absent. Any `$arcgis.import([...])` with an array input is destructured as an array, especially for `IdentityManager`. | The "ES modules for testing" notice, and the sign-in loop caused by an `undefined` IdentityManager. |
| `components.test.*` | Each replacement element is created with its required `view` or `reference-element`, its group, icons, tooltips and placement. Home keeps the original `Viewpoint`. Search keeps its sources. Bookmarks keep their order. The Basemap Gallery keeps its source. | Controls that render but lost their configuration. |
| `expand-behavior.test.*` | Opening one Expand in a group closes the others. A closed panel runs the original side effect, such as resetting the cursor, through `reactiveUtils.watch`. Handles are removed on teardown. | Close side effects lost when `.watch()` was replaced. |
| `measurement.test.*` | Distance and area start, switch (clearing the previous tool), clear back to idle, and reopen. Units and the default tool are kept. | Measurement tools that stack, stay active or forget the user's units. |
| `calcite-api.test.*` | `calcite-block` uses `expanded` (not `open`) in markup, string builders, properties and CSS. The initial open or closed state matches the baseline. Other elements' `open` is unchanged. | Panels that silently stopped opening. |
| Auth regression suite | The app's existing auth tests, plus the `teams-integrated-authorization` **Required regression tests** when the app runs in Teams, all still pass with no changes to auth expectations. | Migration diffs that break sign-in. |

Update an existing test only to use the new API. Never weaken or delete a behavioural assertion to get a pass. When manual verification finds a new problem, add a failing test for it before fixing it. Run `node --check` (or the project's type check) on every changed script.

## 6. Verify and hand off

1. Review the diff for unrelated auth, Teams package, service, and data changes. Run the full test suite, including the regression tests above and the existing component and auth tests, and the smallest build/type-check when applicable. Update directly affected tests for the new API without weakening checks on behavior.
2. Use a real browser to confirm every migrated component upgrades and renders. Exercise Home, Search, bookmarks, basemaps, layer toggles, Expand grouping and cursor reset, distance and area start/switch/clear, popup sections, and retained analysis tools. Watch for the original warnings, failed modules/assets, and new errors in each affected frame. A public-map harness can validate component behavior without credentials; it does not verify production authentication.
3. Smoke-test standalone sign-in and protected layers plus Teams hosted sign-in, navigation between child pages, tab switch and session renewal, and sign-out using the existing test flow. Avoid writes or credit-consuming tasks unless approved; use a fixture or test environment. Report missing access and unverified paths explicitly. Never log credentials, tokens, or callback query strings.
4. Report what was migrated, which warnings disappeared in verification, which notices remain and why, which regression tests were added and the suite results, and whether anything still requires manual validation.

References: [Esri migration guide](https://developers.arcgis.com/javascript/latest/migrating-to-components/), [component references](https://developers.arcgis.com/javascript/latest/references/map-components/), [2D measurement sample](https://developers.arcgis.com/javascript/latest/sample-code/measurement-2d/), [SDK loading options](https://developers.arcgis.com/javascript/latest/get-started/), and [Calcite Block](https://developers.arcgis.com/calcite-design-system/components/block/).
