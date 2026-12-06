// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync, existsSync } from "node:fs";
import { createServer, request as httpRequest, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCodeHandler } from "../server/codeBridge";

let server: Server;
let base = "";
const dir = realpathSync(mkdtempSync(path.join(tmpdir(), "finishit-code-")));
const outside = realpathSync(mkdtempSync(path.join(tmpdir(), "finishit-outside-")));
const git = (...args: string[]) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" });

async function call(action: string, body: object, headers: Record<string, string> = {}) {
  const response = await fetch(`${base}/api/code/${action}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify({ root: dir, ...body }) });
  return { status: response.status, data: await response.json() as Record<string, any> };
}

beforeAll(async () => {
  mkdirSync(path.join(dir, "src"));
  mkdirSync(path.join(dir, "node_modules"));
  writeFileSync(path.join(dir, "src", "a.ts"), "one\n");
  writeFileSync(path.join(dir, ".env"), "SECRET=1\n");
  writeFileSync(path.join(dir, "node_modules", "x.js"), "x");
  writeFileSync(path.join(outside, "secret.txt"), "outside");
  symlinkSync(outside, path.join(dir, "link"));
  const handler = createCodeHandler();
  server = createServer((request, response) => { void handler(request, response, () => { response.statusCode = 404; response.end(); }); });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => { server.close(); });

describe("file service safety", () => {
  it("lists project files but hides secrets, Git data, dependencies and links", async () => {
    const { data } = await call("tree", {});
    const paths = (data.entries as { path: string }[]).map((entry) => entry.path);
    expect(paths).toEqual(["src", "src/a.ts"]);
  });

  it("refuses traversal, secrets, links and protected folders", async () => {
    for (const bad of ["../x", "/etc/passwd", ".env", "node_modules/x.js", "link/secret.txt", ".git/config"]) expect((await call("read", { path: bad })).status >= 400).toBe(true);
    expect((await call("save", { path: "link/new.txt", content: "x" })).status).toBe(403);
    expect(existsSync(path.join(outside, "new.txt"))).toBe(false);
  });

  it("refuses the home folder, missing folders and relative roots", async () => {
    expect((await call("tree", { root: tmpdir() === "/" ? "/" : path.parse(dir).root })).status).toBe(403);
    expect((await call("tree", { root: homedir() })).status).toBe(403);
    expect((await call("tree", { root: "relative/path" })).status).toBe(400);
    expect((await call("tree", { root: path.join(dir, "missing") })).status).toBe(404);
  });

  it("refuses other origins, other hosts and non JSON", async () => {
    expect((await call("tree", {}, { Origin: "https://example.com" })).status).toBe(403);
    expect((await call("tree", {}, { "Content-Type": "text/plain" })).status).toBe(403);
    const status = await new Promise<number>((resolve, reject) => {
      const probe = httpRequest(base + "/api/code/tree", { method: "POST", headers: { "Content-Type": "application/json", Host: "evil.example" } }, (reply) => { reply.resume(); resolve(reply.statusCode ?? 0); });
      probe.on("error", reject);
      probe.end(JSON.stringify({ root: dir }));
    });
    expect(status).toBe(403);
  });

  it("reads and saves a file", async () => {
    expect((await call("read", { path: "src/a.ts" })).data.content).toBe("one\n");
    await call("save", { path: "src/b.ts", content: "two\n" });
    expect(readFileSync(path.join(dir, "src", "b.ts"), "utf8")).toBe("two\n");
  });
});

describe("AI changes with Git snapshots", () => {
  it("needs Git, then snapshots, applies and undoes", async () => {
    const change = { changes: [{ path: "src/a.ts", content: "AI\n" }, { path: "src/new.ts", content: "fresh\n" }] };
    expect((await call("apply", change)).status).toBe(409);
    expect(readFileSync(path.join(dir, "src", "a.ts"), "utf8")).toBe("one\n");

    expect((await call("status", {})).data.repo).toBe(false);
    expect((await call("git-init", {})).data.repo).toBe(true);
    const applied = await call("apply", change);
    expect(applied.status).toBe(200);
    expect(readFileSync(path.join(dir, "src", "a.ts"), "utf8")).toBe("AI\n");
    expect(applied.data.commit).toBe(git("rev-parse", "HEAD").trim());
    expect(git("show", `${applied.data.commit}:src/a.ts`)).toBe("one\n");

    const undone = await call("undo", { commit: applied.data.commit, files: applied.data.files });
    expect(undone.status).toBe(200);
    expect(readFileSync(path.join(dir, "src", "a.ts"), "utf8")).toBe("one\n");
    expect(existsSync(path.join(dir, "src", "new.ts"))).toBe(false);
  });

  it("changes nothing when one path is refused", async () => {
    const result = await call("apply", { changes: [{ path: "src/a.ts", content: "X\n" }, { path: ".env", content: "leak" }] });
    expect(result.status).toBe(403);
    expect(readFileSync(path.join(dir, "src", "a.ts"), "utf8")).toBe("one\n");
  });

  it("refuses an unknown snapshot", async () => {
    expect((await call("undo", { commit: "0".repeat(40), files: [{ path: "src/a.ts", existed: true }] })).status).toBe(404);
    expect((await call("undo", { commit: "--force", files: [{ path: "src/a.ts", existed: true }] })).status).toBe(400);
  });
});
