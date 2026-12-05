import { describe, expect, it } from "vitest";
import { parseProjects } from "./projectStorage";
import { countCompletedTasks, type ProjectTask } from "./projectTasks";

describe("stored projects", () => {
  it("accepts an empty store and a project list", () => {
    expect(parseProjects(null)).toEqual([]);
    expect(parseProjects('[{"name":"A"}]')).toEqual([{ name: "A" }]);
  });

  it("rejects unreadable or wrongly shaped data", () => {
    expect(parseProjects("{}")).toBeNull();
    expect(parseProjects("[null]")).toBeNull();
    expect(parseProjects("not json")).toBeNull();
  });

  it("counts completed tasks across projects", () => {
    const task: ProjectTask = { id: "1", title: "T", done: true, createdAt: "2026-01-01" };
    expect(countCompletedTasks([{ tasks: [task, { ...task, id: "2", done: false }] }, {}, { tasks: [task] }])).toBe(2);
  });
});
