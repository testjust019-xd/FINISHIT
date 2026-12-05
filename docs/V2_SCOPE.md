# FINISHIT V2 Scope

Status: approved and locked by the user on 2026-12-05. V1 is tagged v1.0.0.

## In V2

1. Connection to FreeLLMAPI (OpenAI-compatible) through the local FINISHIT server.
2. A discussion in each project, one question at a time.
3. "Generate plan": notes, V1 plan, tasks and a later list.
4. The user validates before anything is added.
5. Manual mode keeps working without AI, with automated tests.

## Moved to V3

Coding agents, multi-agent work, streaming replies, reminders, Focus Mode and anything new.

## Release gates

- [x] The key is read by the local server only.
- [x] Automated tests with a fake AI service.
- [ ] A real discussion and plan generation with the user's FreeLLMAPI.
- [ ] Manual mode checked with FreeLLMAPI stopped.

## Limits

The bridge runs in the Vite dev and preview servers. A static host has no AI; the manual workflow still works. Project interface labels such as "V1 plan" refer to each managed project's own first version.
