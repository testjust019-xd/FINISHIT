# FINISHIT Delivery Roadmap

The roadmap is intentionally staged. Later phases do not become V1 requirements merely because they appear here.

## Phase 0 — Foundation

- [x] Create repository
- [x] Record initial product direction
- [x] Start decision log
- [x] Add portable Project Architect skill
- [ ] Confirm remaining discovery questions
- [x] Review and approve the V1 blueprint

## Phase 1 — Local application skeleton (in progress)

The first implementation slice is underway. The V1 blueprint remains subject to explicit user approval; this implementation does not silently lock the full product scope.

- [x] Establish the Vite + React + TypeScript app shell.
- [x] Add responsive navigation and the minimal-premium design foundation.
- [x] Add project creation with browser-local persistence.
- [x] Add Build Control with blocking/deferred issue triage and a correction queue.
- [x] Add TypeScript checks, unit tests and a GitHub Actions workflow.
- [ ] Verify the latest CI run and install/start the app on the target Linux machine.
- [x] Add project editing, archiving/restoring and task create/complete/delete.
- [ ] Verify the project workflow with automated UI tests and on the target Linux machine.
- [x] Add task priorities, due dates and prerequisite dependencies.
- [x] Add milestones and calendar views backed by project task dates.
- [ ] Verify the latest task-planning changes through CI and on the target Linux machine.

## Phase 2 — Project control

- Global project overview.
- Project workspace.
- Tasks, priorities, milestones and status.
- Blueprint versions, decisions and explicit lock state.
- Change-request workflow.

## Phase 3 — Planning workspace

- Conversational discovery UI.
- Requirement and constraint capture.
- Blueprint generation and review.
- Roadmap generation and acceptance criteria.

## Phase 4 — First agent connector

- Agent registry and connection status.
- One reliable local or cloud connector selected from discovery.
- Task handoff, result reporting and user review.
- Permission boundaries and execution logs.

## Phase 5 — Time management

- Calendar and reminders.
- Daily briefing.
- Focus Mode.
- Notification preferences.

## Phase 6 — Verification and delivery

- Validation checklist.
- Test evidence and delivery report.
- Export and backup/restore.
- Documentation and release checklist.

## Later milestones

- Additional local and cloud agent connectors.
- Experimental DeepSeek Web workflow.
- Secondary-agent review.
- Multi-agent collaboration and orchestration.
- Desktop packaging.
- External calendar integrations and optional sync.

## Approved V1 (2026-12-05)

The scope in docs/V1_SCOPE.md takes priority over the phase order above.

- [x] Discussion notes and V1 plan per project.
- [x] Explicit V1 lock.
- [x] V2 list and per-project blockers.
- [x] Ready-to-publish state.
- [x] Automated UI tests for the critical flows (passing in CI).
- [x] Automated check that core screens request nothing outside the local server.
- [ ] Install, start, use offline and restore a backup on the target Linux machine.

## Release rule

Do not mark a phase complete because its screens exist. Complete it only when the agreed behavior works, relevant tests pass, and known limitations are documented.
