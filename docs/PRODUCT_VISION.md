# FINISHIT — Product Vision

## 1. Purpose

Help a person finish projects by turning an idea into a clear, approved plan, then keeping execution aligned with that plan until the result is verified.

FINISHIT is not intended to become a giant project-management suite in its first release. It should make the next useful action obvious and reduce abandoned work.

## 2. Target user and initial usage

Current assumption: a single primary user managing several personal software and creative projects, often with external coding agents. This must be confirmed before the product blueprint is finalized.

## 3. Core experience

1. Create a project from a rough idea.
2. Explore the idea through a natural conversation.
3. Record requirements, constraints, decisions and unresolved questions.
4. Generate a complete blueprint only when discovery is mature.
5. Review and explicitly approve the blueprint.
6. Lock an approved baseline.
7. Break work into ordered, testable tasks.
8. Assign tasks to a selected external agent.
9. Review changes, tests and evidence.
10. Validate acceptance criteria and prepare delivery.

## 4. Product principles

### Conversational discovery

Discovery is a discussion, not a long questionnaire. The assistant asks one useful question at a time, contributes options, challenges unclear assumptions respectfully and follows the user's ideas without forcing premature closure.

### Explicit project lock

A project is not locked until the user explicitly approves a specific blueprint version. Silence, enthusiasm or a request to continue is not approval.

### Controlled change

After lock, changes to goals, requirements, architecture or scope are recorded as change requests. The user decides whether to approve them. Implementation details needed to complete an approved task are not automatically scope changes.

### Evidence-based completion

A task is complete only when its acceptance checks have been performed and evidence is recorded. A project is complete only when its agreed acceptance criteria pass or remaining limitations are explicitly accepted.

### External agents only

FINISHIT coordinates existing external agents and models. It does not build or train a proprietary foundation model.

## 5. Agent connection direction

The product should distinguish connection types:

- Cloud/API: official APIs and supported tool interfaces.
- Local: installed command-line agents, local services or supported local runtimes.
- Web: browser-mediated workflows where allowed and technically reliable.

DeepSeek Web is an experimental web workflow, not an official API. Browser interaction may be fragile, require user participation and be limited by the service interface and terms. A manual prompt/response fallback should remain available.

Each connector must declare its actual capabilities. Do not imply every agent supports file access, tool execution, streaming, cancellation or structured task reporting.

## 6. First-release restraint

Proposed V1 baseline:

- One primary agent selected per project.
- Optional secondary-agent review only where a reliable connector exists.
- Human approval for consequential actions and scope changes.
- No autonomous swarm or complex agent-to-agent negotiation requirement.
- Localhost-first application.
- Local persistence first; sync and hosted collaboration remain undecided.

This is a proposed boundary, pending the user's final review.

## 7. Main product areas

- Command Center: global view of projects, priorities, upcoming deadlines and recent activity.
- Project Workspace: overview, blueprint, decisions, roadmap, tasks, files and validation.
- AI Workspace: natural discovery and planning conversation.
- Agent Center: configured agents, connection health, capabilities and permissions.
- Calendar & Reminders: dated tasks, milestones, reminders and agenda views.
- Daily Briefing: concise summary of priorities, deadlines and blocked work.
- Focus Mode: a focused session around one selected project or task.
- Analytics: progress and delivery history based on recorded project data.

## 8. Visual direction

Minimal-premium: charcoal and neutral surfaces, restrained accent color, clear typography, comfortable spacing, purposeful motion and readable data visualization. Avoid a crowded dashboard or decorative metrics without meaning.

## 9. Open questions before the blueprint

- Exact operating systems and minimum hardware expectations.
- Whether V1 is single-user only and whether authentication is needed.
- Offline expectations and backup/export requirements.
- Local storage and database choice.
- Exact agent connectors to support first.
- What DeepSeek Web interaction is permitted and reliable.
- Notification delivery requirements on each platform.
- Calendar scope: internal calendar only or external calendar integration.
- Distribution and update strategy.
- License and contribution model.

Resolve these questions or explicitly accept them as limitations before the final blueprint is locked.
