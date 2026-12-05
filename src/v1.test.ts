import { describe, expect, it } from "vitest";
import { createBackup, parseBackup } from "./backup";
import type { ManagedProject } from "./ProjectsPage";
import { getV1Remaining, lockV1, publishV1, unlockV1 } from "./v1";

const draft: ManagedProject = { id: "p", name: "P", description: "", status: "Planning", createdAt: "2026-01-01", plan: "Ship it", tasks: [{ id: "t", title: "T", done: true, createdAt: "2026-01-01" }] };

describe("V1 workflow", () => {
  it("needs a plan and a task before locking", () => {
    expect(lockV1({ ...draft, plan: " " }).lockedAt).toBe(undefined);
    expect(lockV1({ ...draft, tasks: [] }).lockedAt).toBe(undefined);
    expect(lockV1(draft).status).toBe("V1 locked");
  });

  it("lets ideas and minor bugs wait but not blockers", () => {
    const report = { id: "r", title: "R", done: false, createdAt: "2026-01-01" };
    const locked = lockV1(draft);
    expect(getV1Remaining({ ...locked, reports: [{ ...report, kind: "idea" }, { ...report, id: "s", kind: "minor" }] })).toEqual([]);
    expect(getV1Remaining({ ...locked, reports: [{ ...report, kind: "blocker" }] })).toEqual(["1 blocking bug(s) in this project"]);
  });

  it("publishes only a finished, locked V1", () => {
    expect(publishV1(draft).publishedAt).toBe(undefined);
    expect(publishV1(lockV1(draft), 1).publishedAt).toBe(undefined);
    const published = publishV1(lockV1(draft));
    expect(published.status).toBe("V1 published");
    expect(unlockV1(published).status).toBe("V1 published");
  });

  it("keeps V1 fields in backups", () => {
    const project: ManagedProject = { ...lockV1(draft), notes: "n", reports: [{ id: "r", title: "R", kind: "idea", done: false, createdAt: "2026-01-01" }] };
    expect(parseBackup(createBackup([project], []))?.projects).toEqual([project]);
  });
});
