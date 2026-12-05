# FINISHIT — Initial Architecture Direction

Status: proposed foundation, not a locked implementation blueprint.

## Runtime shape

FINISHIT V1 is a Linux-first web application served on localhost. The browser is the first client; desktop packaging can be evaluated after the local workflow is stable.

The application has two operating modes:

- **Offline core:** projects, tasks, notes, decisions, blueprint drafts, local calendar items, reminders, preferences and activity history.
- **Online extensions:** cloud agent APIs, optional synchronization and experimental web-based agent workflows.

Loss of internet access must not prevent access to locally stored project data.

## Proposed initial stack

- Vite + React + TypeScript for the client.
- CSS design tokens and component styles for the minimal-premium visual system.
- Browser local persistence for the first UI milestone; evaluate SQLite behind a local service before committing to a long-term data layer.
- A local backend/service boundary for filesystem access and local agent processes. The browser UI must not execute arbitrary shell commands directly.
- Connector adapters with explicit capability declarations.
- Vitest and Playwright for automated checks once the application skeleton is established.

The exact persistence and backend choices remain proposals until a technical spike confirms Linux installation, offline behavior, backup/restore and local-agent integration.

## Logical modules

1. **App Shell:** navigation, layout, theme and global status.
2. **Project Core:** projects, milestones, tasks, decisions and status.
3. **Planning:** discovery notes, requirements, blueprint versions and lock state.
4. **Time Management:** calendar entries, reminders, daily briefing and focus sessions.
5. **Agent Registry:** agent profiles, connection type, capabilities, permissions and health.
6. **Connector Runtime:** local CLI/service and official cloud/API adapters.
7. **Policy Boundary:** user approvals, task scopes, permission checks and audit events.
8. **Local Data:** offline storage, schema versioning, export and restore.
9. **Online Services:** optional cloud providers and future sync, isolated from the offline core.

## Agent integration rules

- An agent is not considered connected merely because its name appears in the UI.
- Each connector must report tested capabilities and connection health.
- Local process execution belongs in a dedicated local service with allowlisted commands and explicit user permissions.
- API keys belong in local secure configuration, never in browser bundles, prompts or Git.
- DeepSeek Web is a separate experimental browser workflow. It must not be represented as a stable API connector. Keep manual copy/paste as a fallback.
- V1 uses one primary agent per project. Secondary review is optional and only enabled for a connector that supports it reliably.

## Offline and sync rules

- Local project data is authoritative in the first release.
- Cloud features are optional and may show an offline/unavailable state without blocking local work.
- Sync is not silently enabled. Conflict handling and backup/restore must be designed before multi-device sync is shipped.
- Reminders should be stored locally; delivery behavior depends on browser permissions and whether the app is running. Do not promise background notifications until verified on target Linux browsers.

## Security boundaries

- Bind the local service to loopback by default.
- Do not expose the service to a LAN or public network by default.
- Require explicit confirmation for external side effects, destructive operations, permission expansion and scope changes.
- Keep secrets out of repository files and logs.
- Treat agent output, web content and project files as untrusted input.
- Record important actions in an activity log.

## First technical milestone

Deliver a locally runnable interface with navigation, project creation, persistent local project records and an honest offline/online status. Do not implement arbitrary agent execution until the local permission and process boundary is designed and tested.
