# Skills

Copilot skills for building, migrating and Teams-enabling ArcGIS web apps. Each folder has a `SKILL.md` that Copilot loads by name.

| Skill | Use it to |
| --- | --- |
| [build-new-app](build-new-app/SKILL.md) | Scaffold, test and publish a new ArcGIS web app that is Teams-ready from the first commit. |
| [arcgis-component-migration](arcgis-component-migration/SKILL.md) | Replace deprecated ArcGIS widgets and Calcite APIs with components without changing behaviour or sign-in. |
| [teams-integrated-authorization](teams-integrated-authorization/SKILL.md) | Add, test and deploy ArcGIS sign-in for Microsoft Teams (host iframe, PKCE, saved session, packaging). |

Every skill requires an automated regression test suite that must pass before each push.

## Install for all repositories

Copy the skill folders to your personal skills folder so Copilot can use them in any repository:

```powershell
Copy-Item .github\skills\* "$env:USERPROFILE\.copilot\skills\" -Recurse -Force -Exclude README.md
```

Skills in this folder also load automatically when working in this repository. Keep this copy and the personal copy in sync after editing either one.

## Companion skills from other authors (not stored here)

These skills are also installed locally (in `~/.claude/skills`), but they are owned by other GitHub users and have no licence, so they are not copied into this public repository. Install them from their source instead:

| Skills | Source |
| --- | --- |
| `arcade`, `arcgis-custom-data-feeds`, `arcgis-docs-lookup`, `arcgis-html-css`, `exb-widget`, `js-sdk`, `python-notebook` | [valdesrosier/skills](https://github.com/valdesrosier/skills) (public) |
| `arcgis-dashboards-deploy`, `arcgis-experience-builder`, `arcgis-lrs-onboarding`, `arcgis-rest-toolkit`, `arcgis-velocity-deploy`, `arcgis-workflow-manager-deploy` | A colleague's private repository; ask the owner for access. |

`build-new-app` uses `js-sdk` as a companion skill when it is available.
