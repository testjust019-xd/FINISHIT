import { describe, expect, it } from "vitest";
import { getDueState, getTaskProgress, isTaskBlocked, type ProjectTask } from "./projectTasks";

const tasks: ProjectTask[] = [
  { id: "setup", title: "Set up", done: false, createdAt: "2026-01-01" },
  { id: "build", title: "Build", done: false, createdAt: "2026-01-01", dependsOnTaskId: "setup" },
];

describe("project task planning", () => {
  it("blocks a task until its prerequisite is complete", () => {
    expect(isTaskBlocked(tasks[1], tasks)).toBe(true);
    expect(isTaskBlocked(tasks[1], [{ ...tasks[0], done: true }, tasks[1]])).toBe(false);
  });

  it("does not block tasks without a dependency", () => {
    expect(isTaskBlocked(tasks[0], tasks)).toBe(false);
  });

  it("calculates progress and handles an empty project", () => {
    expect(getTaskProgress([])).toBe(0);
    expect(getTaskProgress([{ ...tasks[0], done: true }, tasks[1]])).toBe(50);
  });

  it("classifies task due dates", () => {
    expect(getDueState({ ...tasks[0], dueDate: "2026-12-04" }, "2026-12-05")).toBe("overdue");
    expect(getDueState({ ...tasks[0], dueDate: "2026-12-05" }, "2026-12-05")).toBe("today");
    expect(getDueState({ ...tasks[0], dueDate: "2026-12-06" }, "2026-12-05")).toBe("upcoming");
    expect(getDueState({ ...tasks[0], dueDate: "2026-12-04", done: true }, "2026-12-05")).toBe("none");
  });
});
