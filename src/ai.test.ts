import { describe, expect, it } from "vitest";
import { applyProposal, buildChatMessages, parseProposal } from "./ai";
import type { ManagedProject } from "./ProjectsPage";

const project: ManagedProject = { id: "p", name: "P", description: "", status: "Planning", createdAt: "2026-01-01" };
const proposal = { notes: "N", plan: "Plan", tasks: ["A", "B"], later: ["C"] };
const ids = () => { let n = 0; return () => String(++n); };

describe("AI proposal", () => {
  it("reads JSON wrapped in text", () => {
    expect(parseProposal('Sure:\n```json\n{"notes":"N","plan":"Plan","tasks":["A"," A ",3,"B"],"later":["C"]}\n```')).toEqual(proposal);
  });

  it("rejects unreadable or empty answers", () => {
    expect(parseProposal("no plan here")).toBeNull();
    expect(parseProposal("{}")).toBeNull();
  });

  it("adds only the selected items", () => {
    const next = applyProposal(project, proposal, { notes: false, plan: true, tasks: ["B"], later: [] }, ids());
    expect(next.notes).toBe(undefined);
    expect(next.plan).toBe("Plan");
    expect(next.tasks?.map((task) => task.title)).toEqual(["B"]);
    expect(next.reports).toBe(undefined);
  });

  it("never changes a locked plan or task list", () => {
    const next = applyProposal({ ...project, lockedAt: "2026-01-02" }, proposal, { notes: true, plan: true, tasks: ["A"], later: ["C"] }, ids());
    expect(next.plan).toBe(undefined);
    expect(next.tasks).toBe(undefined);
    expect(next.reports?.length).toBe(1);
  });

  it("starts the conversation with the project context", () => {
    expect(buildChatMessages(project, [{ role: "user", content: "hi" }]).map((message) => message.role)).toEqual(["system", "user"]);
  });
});
