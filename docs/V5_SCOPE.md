# V5 scope: built-in coding agent

Status: locked by the user on 2026-12-06.

## Goal
Pick a task and let an agent do the first pass on the code, while you stay in control of every change.

## In scope
- An Agent section in the code space: choose an open task, add optional instructions, Run agent, Stop.
- The agent reads the files it needs (read only), then proposes whole-file changes through the same review, apply and undo flow as V4 (Git snapshot before every apply).
- A visible log of what the agent read, step by step.
- After applying: "Mark task done" (you decide) and "Fix with the agent", where you paste an error or describe the problem and the agent tries again.
- Hard limits: 8 steps, 12 files read, 150 000 characters read in total. The agent can only change files it has read, or create new ones.

## Out of scope (moved to V6)
- Terminal and command execution, and running tests by the agent.
- Integrating an existing external agent such as OpenCode.
- Several agents at once.

## Safety
- Same protections as V4: one folder, no secrets, no deletions, nothing written before you accept.
- The agent never marks a task done and never changes a locked V1 plan.

## Release gates
- [x] Unit tests for the loop (read then propose, unsafe reads, step limit, stop) and for change review.
- [x] End-to-end test: run the agent, review, apply, mark done.
- [x] Real test with FreeLLMAPI on the user's device (confirmed 2026-12-07).
