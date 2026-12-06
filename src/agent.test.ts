import { describe, expect, it } from "vitest";
import { AGENT_LIMITS, buildAgentMessages, runAgent } from "./agent";
import { reviewChanges } from "./code";
import type { ManagedProject } from "./ProjectsPage";

const project: ManagedProject = { id: "p", name: "P", description: "", status: "Planning", createdAt: "2026-01-01" };
const tree = [{ path: "src/app.js", type: "file" as const }];
const files: Record<string, string> = { "src/app.js": "let a = 1;\n" };
const reader = async (path: string) => { if (!(path in files)) throw new Error("missing"); return files[path]; };
const script = (replies: string[]) => { let i = 0; const seen: string[] = []; return { seen, ask: async (messages: { content: string }[]) => { seen.push(messages.at(-1)?.content ?? ""); return replies[Math.min(i++, replies.length - 1)]; } }; };

describe("agent loop", () => {
  it("reads a file, then proposes a change", async () => {
    const ai = script(["=== READ: src/app.js ===", "Done.\n\n=== FILE: src/app.js ===\nlet a = 2;\n=== END FILE ==="]);
    const result = await runAgent({ project, tree, task: "bump", ask: ai.ask, read: reader });
    expect(result.proposal?.changes[0].content).toBe("let a = 2;\n");
    expect(result.steps).toBe(2);
    expect(result.read.get("src/app.js")).toBe("let a = 1;\n");
    expect(ai.seen[1].startsWith("Requested files:")).toBe(true);
  });

  it("reads an existing file the model tried to overwrite blindly, then accepts the second answer", async () => {
    const blind = "=== FILE: src/app.js ===\nlet a = 9;\n=== END FILE ===";
    const ai = script([blind, "Done.\n\n=== FILE: src/app.js ===\nlet a = 2;\n=== END FILE ==="]);
    const result = await runAgent({ project, tree, task: "bump", ask: ai.ask, read: reader });
    expect(result.steps).toBe(2);
    expect(result.read.has("src/app.js")).toBe(true);
    expect(ai.seen[1].includes("let a = 1;")).toBe(true);
    expect(result.proposal?.changes[0].content).toBe("let a = 2;\n");
  });

  it("reports unsafe and missing files without reading them", async () => {
    const ai = script(["=== READ: .env ===\n=== READ: nope.js ===", "I cannot continue."]);
    const result = await runAgent({ project, tree, task: "x", ask: ai.ask, read: reader });
    expect(result.read.size).toBe(0);
    expect(ai.seen[1].includes(".env: not available (protected")).toBe(true);
    expect(ai.seen[1].includes("nope.js: not available (missing)")).toBe(true);
    expect(result.proposal).toBeNull();
  });

  it("gives up after its step limit", async () => {
    const ai = script(["=== READ: src/app.js ==="]);
    const result = await runAgent({ project, tree, task: "x", ask: ai.ask, read: reader });
    expect(result.proposal).toBeNull();
    expect(ai.seen.length).toBe(AGENT_LIMITS.steps);
    expect(result.text.includes("all its steps")).toBe(true);
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const early = await runAgent({ project, tree, task: "x", ask: async () => "", read: reader, signal: controller.signal });
    expect(early.stopped).toBe(true);
    const during = new AbortController();
    const result = await runAgent({ project, tree, task: "x", read: reader, signal: during.signal, ask: async () => { during.abort(); throw new Error("aborted"); } });
    expect(result.stopped).toBe(true);
  });

  it("includes the problem report in the prompt", () => {
    const user = buildAgentMessages({ project, tree, task: "fix", report: "TypeError x", previousFiles: ["src/app.js"] })[1].content;
    expect(user.includes("TypeError x") && user.includes("src/app.js")).toBe(true);
  });
});

describe("reviewChanges", () => {
  it("keeps shown and new files, ignores unseen existing ones, drops no-ops", async () => {
    const known = new Map([["a.js", "1"], ["same.js", "x"]]);
    const result = await reviewChanges([{ path: "a.js", content: "2" }, { path: "same.js", content: "x" }, { path: "b.js", content: "n" }, { path: "c.js", content: "z" }], known, async (path) => path === "c.js");
    expect(result.changes).toEqual([{ path: "a.js", before: "1", after: "2" }, { path: "b.js", before: null, after: "n" }]);
    expect(result.ignored).toEqual(["c.js"]);
  });
});
