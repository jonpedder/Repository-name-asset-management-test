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
