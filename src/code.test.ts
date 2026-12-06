import { describe, expect, it } from "vitest";
import { buildCodeMessages, isSafePath, parseCodeReply } from "./code";
import { collapseDiff, diffLines } from "./codeDiff";
import type { ManagedProject } from "./ProjectsPage";

const project: ManagedProject = { id: "p", name: "P", description: "", status: "Planning", createdAt: "2026-01-01" };

describe("code paths", () => {
  it("accepts project files and refuses unsafe or protected ones", () => {
    expect(isSafePath("src/app.ts")).toBe(true);
    for (const bad of ["../x", "/etc/passwd", "a//b", "src\\x", ".env", "config/.env.local", ".git/config", "node_modules/x/y.js", "keys/server.pem", "~/.ssh/id_rsa"]) expect(isSafePath(bad)).toBe(false);
  });
});

describe("AI code reply", () => {
  const reply = "I added a greeting.\n\n=== FILE: src/hello.ts ===\n```ts\nexport const hi = 1;\n```\n=== END FILE ===\n\n=== FILE: ../escape.ts ===\nbad\n=== END FILE ===\n=== FILE: notes.md ===\nHello\n=== END FILE ===";

  it("reads files, removes fences and drops unsafe paths", () => {
    const proposal = parseCodeReply(reply);
    expect(proposal?.explanation).toBe("I added a greeting.");
    expect(proposal?.changes).toEqual([{ path: "src/hello.ts", content: "export const hi = 1;\n" }, { path: "notes.md", content: "Hello\n" }]);
  });

  it("returns nothing when no file is proposed", () => {
    expect(parseCodeReply("Sure, you could rename it.")).toBeNull();
  });

  it("tells the model which files it may change", () => {
    const system = buildCodeMessages(project, [{ path: "a.ts", type: "file" }], [{ path: "a.ts", content: "let x" }], [], "do it")[0].content;
    expect(system.includes("--- a.ts ---\nlet x")).toBe(true);
    expect(system.includes("Never delete files")).toBe(true);
  });
});

describe("diff", () => {
  it("marks added and removed lines", () => {
    const lines = diffLines("a\nb\nc\n", "a\nB\nc\nd\n");
    expect(lines.filter((line) => line.type === "del").map((line) => line.text)).toEqual(["b"]);
    expect(lines.filter((line) => line.type === "add").map((line) => line.text)).toEqual(["B", "d"]);
  });

  it("treats a new file as all added and identical text as unchanged", () => {
    expect(diffLines("", "x\ny\n").map((line) => line.type)).toEqual(["add", "add"]);
    expect(diffLines("same\n", "same\n").every((line) => line.type === "same")).toBe(true);
  });

  it("collapses long unchanged stretches", () => {
    const before = Array.from({ length: 40 }, (_, i) => "l" + i).join("\n") + "\n";
    const rows = collapseDiff(diffLines(before, before.replace("l20", "changed")));
    expect(rows.some((row) => row.type === "skip")).toBe(true);
    expect(rows.length < 20).toBe(true);
  });
});
