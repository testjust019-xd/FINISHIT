# FINISHIT

AI-first project completion workspace. Plan deliberately, coordinate external agents, and carry projects through verified delivery.

> Ambitious vision. Focused first release.

## Product direction

FINISHIT is a local-first application that helps a person take an idea from an open conversation to a reviewed blueprint, controlled execution, and verified completion.

The AI layer uses external agents only. FINISHIT does not train or ship its own foundation model.

## Confirmed direction

- Professional, minimal-premium Command Center.
- Localhost-first runtime; packaged desktop app can follow.
- Global overview of multiple projects, with a dedicated workspace for each.
- Both cloud/API and local agent connections where supported.
- DeepSeek Web as an experimental browser workflow, distinct from an official API integration.
- Natural, iterative discovery and explicit approval before locking a blueprint.
- One primary agent per project for the first release; complex multi-agent orchestration is later.

## Product areas

- Command Center and global project overview
- Project workspaces, blueprint, decisions, roadmap and tasks
- AI Workspace for conversational discovery and planning
- Agent Center for connection status, capabilities and permissions
- Calendar, reminders and daily briefing
- Focus Mode
- Progress, activity history and completion validation

These are product areas, not a claim that every feature is implemented or committed to V1.

## Principles

1. Finish a small, useful release before expanding the vision.
2. Never silently change an approved project scope.
3. Ask before consequential actions or permission changes.
4. Separate verified facts, assumptions and proposals.
5. Never report work or tests as complete without evidence.
6. Prefer reliable integrations over fragile browser automation.
7. Keep the user in control of approvals and delivery.

## Repository map

- docs/PRODUCT_VISION.md — product understanding and open questions
- docs/DECISIONS.md — decisions and their status
- ROADMAP.md — staged delivery plan
- docs/BUILD_AND_BUG_POLICY.md — build-first issue triage and correction workflow
- skills/finishit-project-architect/SKILL.md — portable project-architecture skill

## Status

The initial localhost UI foundation is implemented: responsive navigation, a global overview, project creation with browser-local persistence, and a Build Control issue queue. This is an early development build, not a stable release. A calendar shows task due dates and project milestones. Projects can hold discussion notes, a lockable V1 plan and a V2 list. V2 adds an optional AI discussion through a local OpenAI-compatible service (see docs/DEVELOPMENT.md). V3 adds a full-screen Plan view and AI changes that you validate. V4 adds a coding space limited to one project folder, where the AI proposes file changes that you review and apply. V5 adds an agent that works on a project task: it reads the files it needs, proposes changes for you to review and apply, and you mark the task done yourself. Running commands, external agents and reminders are planned later. See ROADMAP.md for verified progress.

## Skill

The FINISHIT Project Architect skill is maintained in skills/finishit-project-architect/. It uses the open Agent Skills SKILL.md format. See docs/SKILL_INSTALL.md for installation guidance.

## License

Not selected yet.
