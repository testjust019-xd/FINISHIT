# FINISHIT V3 Scope

Status: approved and locked by the user on 2026-12-05. V2 is tagged v2.0.0.

## In V3

1. A full-screen Plan view for each project.
2. A better generated plan: objective, success criteria, ordered tasks with priorities, dependencies and dates, milestones and later ideas.
3. The AI can propose changes to tasks, the calendar, milestones, and bug and idea classification.
4. Every change needs the user's validation, and a locked plan stays protected.
5. Automated tests, with manual mode preserved.

The AI cannot delete anything or mark work as done. On a locked project it may reschedule and reprioritise, manage milestones, and record or classify bugs and ideas.

## Moved to V4

A coding space in the app, where the user and the AI can edit code, and anything new.

## Release gates

- [x] Automated tests with a fake AI service.
- [ ] Plan generation and a requested change checked with the user's FreeLLMAPI.
- [ ] Plan view checked on the user's device.
