# FINISHIT V1 Scope

Status: approved and locked by the user on 2026-12-05. New ideas and minor bugs go to V2. Only a blocking bug changes the V1 work.

## In V1

- Projects, tasks and milestones.
- Build Control for blocking and deferred issues.
- Backup export and import.
- Discussion notes and a V1 plan for each project.
- Explicit V1 lock: the task list and plan are frozen until the user unlocks.
- A V2 list for each project (ideas and minor bugs).
- A "V1 ready to publish" state: locked, all tasks done, no open blocker.

Discussion happens with an external AI of the user's choice, using the Project Architect skill. The user pastes the result into FINISHIT.

## Moved to V2

- First after V1: an external AI API for the project discussion.
- Connected agents, agent registry and handoff.
- Built-in AI chat and blueprint generation.
- Reminders, daily briefing and Focus Mode.
- Analytics.
- Cloud sync, team features and desktop packaging.

The calendar view already exists and stays, but gets no further V1 work.

## Release gates

1. The app starts on Linux through documented commands.
2. Project data survives a browser refresh and an application restart.
3. The user can create and manage more than one project.
4. Core screens remain usable with no internet connection.
5. No agent action is represented as executed unless a connector actually performed it.
6. Backup/export and restore behavior is documented and tested before stable release.
7. Critical user flows have automated tests.
