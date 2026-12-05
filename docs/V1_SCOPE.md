# FINISHIT V1 Scope

This document defines the smallest useful release direction. It is not a final locked blueprint until the user explicitly approves it.

## Included in the first usable release

- Linux-first localhost application.
- Global overview across multiple projects.
- Create, edit, archive and open projects.
- Project status, priorities, milestones and tasks.
- Discovery notes and blueprint drafts.
- Explicit approval and lock state for a blueprint.
- Local calendar entries and reminders.
- Daily briefing based on local project data.
- Basic Focus Mode.
- Agent registry with manual setup and capability/status display.
- One primary agent per project, with a clear handoff record.
- Offline access to core project data.
- Export/backup path before calling the data layer stable.

## Not required to ship the first usable release

- A proprietary AI model or model training.
- Autonomous multi-agent swarms.
- Guaranteed background reminders when the browser is closed.
- Automatic cloud synchronization.
- Team collaboration, accounts or hosted multi-tenancy.
- Windows/macOS packaging.
- DeepSeek Web automation as a dependable integration.
- Automatic code execution by agents without explicit user-controlled permissions.
- External calendar providers.

## Release gates

1. The app starts on Linux through documented commands.
2. Project data survives a browser refresh and an application restart.
3. The user can create and manage more than one project.
4. Core screens remain usable with no internet connection.
5. No agent action is represented as executed unless a connector actually performed it.
6. Backup/export and restore behavior is documented and tested before stable release.
7. Critical user flows have automated tests.
