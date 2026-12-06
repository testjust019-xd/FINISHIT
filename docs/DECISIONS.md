# Decision Log

This file distinguishes confirmed choices from proposals.

| ID | Decision | Status | Notes |
|---|---|---|---|
| D-001 | FINISHIT is AI-first; AI is central to the workflow. | Confirmed | The AI layer coordinates external agents. |
| D-002 | Use external agents only; do not build or train a proprietary model. | Confirmed | Cloud and local agents are both desired. |
| D-003 | Include a DeepSeek Web workflow as an experiment. | Confirmed direction | Label it experimental; it is not an official API integration. |
| D-004 | Support a global view of multiple projects. | Confirmed | Each project also gets its own workspace. |
| D-005 | Initial runtime should be localhost-oriented, with a future desktop package considered. | Direction selected | Exact packaging and stack remain open. |
| D-006 | Visual direction is minimal-premium. | Confirmed | Dark/neutral, spacious, restrained accents. |
| D-007 | Include calendar and reminders in the product vision. | Confirmed | Exact V1 depth and notification channels remain open. |
| D-008 | Full multi-agent collaboration is desirable but must not block V1. | Confirmed principle | Start with one primary agent and optional review. |
| D-009 | Discovery must be conversational and iterative, not a large questionnaire. | Confirmed | Ask one useful question at a time. |
| D-010 | The blueprint is explicitly approved before project lock. | Confirmed | No inferred approval. |
| D-011 | The core application must remain useful offline while online agent services are optional. | Confirmed | Local project data is available without internet; cloud agents require connectivity. |
| D-012 | Linux is the first supported development and runtime platform. | Confirmed | Localhost-first; desktop packaging can follow. |
| D-013 | Vite + React + TypeScript is the initial frontend foundation. | Implemented foundation | Stack choice is provisional until local build and workflow tests pass. |
| D-014 | Non-blocking implementation bugs are deferred to a dedicated correction session. | Confirmed | Blocking bugs pause affected work and are handled immediately. |
| D-011 | The core application must remain useful offline while online agent services are optional. | Confirmed | Local project data is available without internet; cloud agents require connectivity. |
| D-012 | Linux is the first supported development and runtime platform. | Confirmed | Localhost-first; desktop packaging can follow. |
| D-013 | Vite + React + TypeScript is the initial frontend foundation. | Implemented foundation | Stack choice is provisional until local build and workflow tests pass. |
| D-015 | V1 is reduced to the finish workflow in docs/V1_SCOPE.md; agents, built-in AI chat, reminders, Focus Mode and analytics move to V2. Supersedes the earlier V1 depth for D-007 and D-008. | Confirmed | Approved by the user on 2026-12-05. |
| D-016 | The V1 scope is locked. An external AI API is the first item after V1. | Confirmed | Decided by the user on 2026-12-05. |
| D-017 | V2 scope in docs/V2_SCOPE.md: AI discussion and plan generation through FreeLLMAPI; coding agents move to V3. | Confirmed | Locked by the user on 2026-12-05. |
| D-018 | V3 scope in docs/V3_SCOPE.md: Plan view and validated AI actions; the coding space moves to V4. | Confirmed | Locked by the user on 2026-12-05. |
| D-019 | V4 scope in docs/V4_SCOPE.md: a coding space limited to one folder, AI proposals with before and after, Git snapshots; terminal and command execution move to V5. | Confirmed | Locked by the user on 2026-12-06. |
| D-020 | V5 scope in docs/V5_SCOPE.md: a read-only coding agent built into FINISHIT, using FreeLLMAPI. It reads files, proposes changes, you review and apply. Terminal, command execution and external agents such as OpenCode move to V6 (supersedes the V5 mention in D-019). | Confirmed | Locked by the user on 2026-12-06. |

## Decision rules

- Add a row for every consequential product or architecture decision.
- Use Proposed, Confirmed, Rejected or Superseded as status values.
- When a decision changes, preserve the old row and add a new row explaining what superseded it.
- Do not silently convert a proposal into a confirmed decision.
