import { describe, expect, it } from "vitest";
import { createBackup, parseBackup } from "./backup";
import { getCalendarItems, getMonthCells } from "./calendar";

const project = {
  id: "p", name: "P", description: "", status: "Planning", createdAt: "2026-01-01",
  tasks: [{ id: "t", title: "T", done: false, createdAt: "2026-01-01", dueDate: "2026-12-10" }, { id: "u", title: "Undated", done: false, createdAt: "2026-01-01" }],
  milestones: [{ id: "m", title: "M", dueDate: "2026-12-08", done: false }],
};

describe("calendar", () => {
  it("lists dated items in date order", () => {
    expect(getCalendarItems([project]).map((item) => item.id)).toEqual(["m", "t"]);
  });

  it("ignores archived projects", () => {
    expect(getCalendarItems([{ ...project, archived: true }])).toEqual([]);
  });

  it("builds Monday-first month cells", () => {
    const cells = getMonthCells(2026, 11);
    expect(cells.length).toBe(35);
    expect(cells[0]).toBeNull();
    expect(cells[1]).toBe("2026-12-01");
    expect(cells[31]).toBe("2026-12-31");
  });

  it("keeps milestones in backups and rejects damaged ones", () => {
    expect(parseBackup(createBackup([project], []))?.projects).toEqual([project]);
    expect(parseBackup(createBackup([{ ...project, milestones: [{ id: "m", title: "M", dueDate: "soon", done: false }] }], []))).toBeNull();
  });
});
