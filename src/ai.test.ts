import { describe, expect, it } from "vitest";
import { buildChatMessages } from "./ai";
import { applyOperations, parseProposal } from "./aiActions";
import { getNextTask, orderRoadmap } from "./planView";
import type { ManagedProject } from "./ProjectsPage";

const task = { id: "a", title: "Base", done: false, createdAt: "2026-01-01" };
const project: ManagedProject = { id: "p", name: "P", description: "", status: "Planning", createdAt: "2026-01-01", tasks: [task] };
const ids = () => { let n = 0; return () => "new" + ++n; };
const reply = (...operations: unknown[]) => "```json\n" + JSON.stringify({ operations }) + "\n```";
const run = (target: ManagedProject, ...operations: unknown[]) => applyOperations(target, parseProposal(reply(...operations), target)!.operations, ids());

describe("AI actions", () => {
  it("builds a plan with ordered, dated tasks", () => {
    const next = run(project, { type: "set_plan", text: "Ship" }, { type: "set_criteria", items: ["Works", "Saved"] }, { type: "add_task", ref: "N1", title: "Login", priority: "high", dueDate: "2026-12-10", after: "T1" }, { type: "add_task", ref: "N2", title: "Menu", after: "N1" });
    expect(next.plan).toBe("Ship");
    expect(next.criteria).toBe("Works\nSaved");
    expect(next.tasks?.map((item) => item.dependsOnTaskId)).toEqual([undefined, "a", "new1"]);
    expect(next.tasks?.[1].dueDate).toBe("2026-12-10");
  });

  it("ignores invalid, unknown and destructive operations", () => {
    const proposal = parseProposal(reply({ type: "delete_task", ref: "T1" }, { type: "update_task", ref: "T9", priority: "high" }, { type: "add_milestone", title: "M", dueDate: "2026-02-30" }, { type: "add_task", title: "base" }, null), project);
    expect(proposal?.operations).toEqual([]);
    expect(proposal?.ignored).toBe(5);
    expect(parseProposal("no json", project)).toBeNull();
  });

  it("protects a locked V1 but still allows scheduling", () => {
    const locked = { ...project, plan: "Old", lockedAt: "2026-01-02" };
    const next = run(locked, { type: "set_plan", text: "New" }, { type: "add_task", title: "More" }, { type: "update_task", ref: "T1", title: "Renamed", dueDate: "2026-12-11" }, { type: "add_milestone", title: "Beta", dueDate: "2026-12-12" }, { type: "add_report", title: "Theme", kind: "idea" });
    expect(next.plan).toBe("Old");
    expect(next.tasks?.length).toBe(1);
    expect(next.tasks?.[0].title).toBe("Base");
    expect(next.tasks?.[0].dueDate).toBe("2026-12-11");
    expect(next.milestones?.length).toBe(1);
    expect(next.reports?.length).toBe(1);
  });

  it("refuses dependency loops", () => {
    const next = run(project, { type: "add_task", ref: "N1", title: "A", after: "N2" }, { type: "add_task", ref: "N2", title: "B", after: "N1" });
    expect(next.tasks?.filter((item) => item.dependsOnTaskId).length).toBe(1);
  });

  it("gives the model short references and the date", () => {
    const system = buildChatMessages(project, [], "2026-12-05")[0].content;
    expect(system.includes("T1 [open] Base")).toBe(true);
    expect(system.includes("2026-12-05")).toBe(true);
  });
});

describe("plan screen", () => {
  it("orders tasks after their dependency and picks the next one", () => {
    const tasks = [{ ...task, id: "b", dependsOnTaskId: "a" }, task];
    expect(orderRoadmap(tasks).map((item) => item.id)).toEqual(["a", "b"]);
    expect(getNextTask(tasks)?.id).toBe("a");
  });
});
