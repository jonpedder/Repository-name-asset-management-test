# Build New App

A reusable Copilot skill for starting a new ArcGIS web app in its own GitHub repository. The skill guides you from naming the app through local validation, public GitHub Pages deployment, and organizational ArcGIS and Microsoft Teams setup. It is an instruction template, not a prebuilt app.

## Install

1. Extract the ZIP. Keep the `build-new-app` folder and the files inside it together.
2. For personal use with Copilot, place the folder under `~/.copilot/skills/` (on Windows, `%USERPROFILE%\.copilot\skills\`). For a shared repository, place it under `.github/skills/` at the repository root instead. The resulting path should end in `build-new-app/SKILL.md`.
3. In a new Copilot chat, enter `/build-new-app` or say “Use the Build New App skill.” If the slash command does not appear, check **Chat: Open Customizations** in VS Code and confirm your active Copilot harness can see the skill.

## Use

Run `/build-new-app` to be prompted for the app name, or start with “Use the Build New App skill to create Field Readiness.” Have the new repository owner, target ArcGIS organization, intended audience, and Teams tab scope ready. Before building, the skill also asks for an app logo to upload, any brand guidelines (uploaded or linked), and a reference website for logo, brand and colors. If none of these exist, it uses Calcite's default theme with a placeholder initials icon. It also asks for data: an existing feature service or Web Map, or an uploaded CSV or other file. It builds the schema and sample data from that data, and you confirm them before anything is published. With no data, it proposes a schema and generates synthetic sample records. It then asks the remaining questions it needs to build. Review and approve the deployment targets before anything is published. Public Pages hosting does not require public ArcGIS data.

The scaffold calls for Calcite branding, map tools and addable bookmarks, branding settings, in-app help with screenshots and a guided tour, and a report selector with PDF export.

## Companion skills

- `teams-integrated-authorization` is required for ArcGIS sign-in and validation in standalone browsers, Teams desktop, and Teams on the web. Every new app is scaffolded Teams-ready using its proven standard model: a Teams host page, PKCE sign-in, a saved session, restore screens, and a Teams package. Install it separately; this ZIP does not include it.
- Every new app ships with an automated regression test suite (auth, configuration, components, bookmarks, settings, data, reports, help, accessibility and cache versions) that must pass before each push.
- `js-sdk` provides ArcGIS SDK and Calcite compatibility guidance. Use the installed copy if available; the blueprint links to official Esri references as a fallback.

GitHub publishing, ArcGIS item creation, and Teams installation require access and approval in the target environments. If those are unavailable, the skill can still guide a local scaffold and document the pending steps.

## Package contents

- [SKILL.md](SKILL.md): Copilot entry point and workflow.
- [starter-blueprint.md](starter-blueprint.md): Scaffold requirements, platform setup, and acceptance checks.
- `README.md`: Installation and usage guide.
