# Linux Development Guide

## Requirements

- Linux distribution with a current browser.
- Node.js 20 or newer.
- npm.

## Start the development server

```bash
git clone https://github.com/testjust019-xd/FINISHIT.git
cd FINISHIT
npm install
npm run dev
```

Vite binds to 127.0.0.1 by default. Open the localhost address printed in the terminal.

## Verify changes

```bash
npm run typecheck
npm test
npx playwright install chromium   # once, for the UI tests
npm run e2e
npm run build
```

## AI discussion

Start FreeLLMAPI, copy `.env.example` to `.env`, put your unified key in it, then restart `npm run dev`. The key is read by the local server and is not part of the browser bundle or backups. Discussions are stored with the project and included in backups.

## Coding space

In a project, choose Open code and type the full path of the project folder on this device. The local server only reads and writes inside that folder: it does not follow symbolic links, and `.env` files, keys, `.git`, `node_modules` and `dist` are never listed, read or changed. The AI sees the open file and the files you keep in its context, never a file it was not shown. Before an accepted AI change, FINISHIT commits the files about to change to Git, so Undo this change (or `git checkout <snapshot> -- <file>`) brings them back. The service works only where FINISHIT runs locally (`npm run dev` or `npm run preview`), not on a static host.

## Agent

In the coding space, choose an open task and press Run agent. The agent uses the same local AI service as the discussion. It reads files (read only, at most 12 files and 8 steps), then proposes changes that you review, apply and can undo. Press Stop at any time. After applying, test the result yourself, then press Mark task done, or paste the error and press Fix with the agent. The agent cannot run commands.

## Backup and restore

Open Settings and use Export backup to download projects, tasks and build issues as one JSON file. Import backup replaces the current data after a confirmation. A file that fails validation changes nothing.

## Current implementation boundary

The first interface milestone includes responsive navigation, an overview screen, project creation and local browser persistence. The calendar shows task due dates and project milestones. Reminders, agent execution, AI conversations, focus sessions and analytics are currently planned screens, not implemented features.

Project records currently use browser localStorage. This is suitable only for the first UI milestone; it is not the final database, a secure vault, or a backup system. Do not store API keys or sensitive credentials there.

Keep the dev server bound to loopback. Do not change it to listen on all network interfaces unless a later, reviewed requirement calls for it.
