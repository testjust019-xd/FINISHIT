# FINISHIT Build & Bug Handling Policy

Status: confirmed product behavior.

## Purpose

FINISHIT must protect delivery momentum without hiding defects or allowing broken foundations to spread. It should not interrupt every implementation step for a cosmetic or non-blocking issue.

## Standard build loop

1. Work through the approved blueprint and current task.
2. When an issue is discovered, record it with reproduction context and impact.
3. Classify it as **blocking** or **non-blocking**.
4. Continue the planned build when the issue is non-blocking.
5. Pause the affected work when the issue is blocking.
6. After the planned build scope is implemented, run a dedicated correction session.
7. Re-test fixes and run the relevant regression checks before delivery.

## Blocking issues — handle immediately

An issue is blocking when continuing would be unsafe, would corrupt or lose data, would invalidate a core architectural decision, would make the current task impossible, or would cause later work to depend on a broken foundation.

Required behavior:
- Pause the affected task or dependent tasks; do not necessarily stop unrelated safe work.
- Explain the impact and the evidence.
- Propose the smallest safe correction.
- Ask for approval when the correction changes scope, data, permissions or architecture.
- Verify the correction before resuming affected work.

## Non-blocking issues — defer

Examples include cosmetic defects, minor layout inconsistencies, low-impact wording problems, and isolated defects that do not prevent the next planned task.

Required behavior:
- Record the title, context, steps to reproduce, expected result, actual result, affected area and severity.
- Add it to the correction queue.
- Continue the approved build plan.
- Do not silently discard, downgrade or mark the issue as fixed.
- Do not let deferred issues become invisible in the final report.

## Dedicated correction session

At the end of the planned build phase:
- Review and group the issue queue.
- Fix issues in priority order, considering dependencies and risk.
- Add or update regression tests where appropriate.
- Verify each fix and record the evidence.
- Reopen issues that fail verification.
- Report any remaining known issues and their impact.

A correction session is a planned quality phase, not permission to ship known critical defects.

## Agent behavior

- The primary agent records issues and keeps the task context.
- Secondary agents may review or suggest fixes only when explicitly configured.
- An agent must never claim a fix was applied unless it changed the project and verified the result.
- External agents must respect FINISHIT's permission and scope rules.
- The user remains the final approver for scope changes and consequential actions.

## Non-negotiable rule

**Build through non-blocking defects; stop for blockers; finish with a documented correction and verification session.**

This policy governs FINISHIT's own execution workflow. It does not mean the application itself should hide errors or suppress security warnings.
