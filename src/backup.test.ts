import { describe, expect, it } from "vitest";
import { createBackup, parseBackup } from "./backup";
import { countDeadlines, toLocalDate, type ProjectTask } from "./projectTasks";

const task: ProjectTask = { id: "t", title: "T", done: false, createdAt: "2026-01-01", dueDate: "2026-12-06" };
const project = { id: "p", name: "P", description: "", status: "Planning", createdAt: "2026-01-01", tasks: [task] };

describe("backup", () => {
  it("restores what it exported", () => {
    expect(parseBackup(createBackup([project], []))?.projects).toEqual([project]);
  });

  it("rejects foreign or damaged files", () => {
    expect(parseBackup("not json")).toBeNull();
    expect(parseBackup("{}")).toBeNull();
    expect(parseBackup(createBackup([{ ...project, tasks: [null as unknown as ProjectTask] }], []))).toBeNull();
  });
});

describe("deadlines", () => {
  it("formats the local calendar date", () => {
    expect(toLocalDate(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });

  it("separates overdue from upcoming and ignores finished tasks", () => {
    const tasks = [task, { ...task, dueDate: "2026-12-05" }, { ...task, dueDate: "2026-12-04" }, { ...task, done: true }];
    expect(countDeadlines([{ tasks }, {}], "2026-12-05")).toEqual({ upcoming: 2, overdue: 1 });
  });
});
