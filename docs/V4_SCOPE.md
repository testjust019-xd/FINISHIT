# FINISHIT V4 Scope

Status: approved and locked by the user on 2026-12-06. V3 is built and awaits the user's checks.

## In V4

1. A project folder path per project; the coding space is limited to that folder.
2. A file tree and an editor to open, change and save files.
3. The AI proposes changes with a before and after view; the user applies or rejects each file.
4. A Git snapshot of the files about to change, before every accepted AI change, with an undo.
5. Automated tests, with manual mode preserved.

The AI cannot delete files, run or test code, or change a file it was not shown. OPEN CODING stays a separate project.

## Moved to V5

Terminal and command execution, tests run by the AI, multiple agents, live preview and anything new.

## Release gates

- [x] Automated tests: path safety, Git snapshot and undo, diff, and the full flow with a fake AI.
- [ ] A real change on the user's own project folder with FreeLLMAPI.
- [ ] The coding space used on the user's device (Termux).
