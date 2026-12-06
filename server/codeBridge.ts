// Local file access for the coding space. Every path is confined to one folder chosen by the user.
import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);

const MAX_READ = 200_000;
const MAX_WRITE = 500_000;
const MAX_BODY = 2_000_000;
const MAX_ENTRIES = 2000;
const MAX_DEPTH = 8;
const MAX_CHANGES = 10;
const SKIP_DIRS = new Set([".git", "node_modules", "dist", ".vite", "coverage", "__pycache__", ".venv"]);
const IDENTITY = ["-c", "user.name=FINISHIT", "-c", "user.email=finishit@localhost"];

class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

/** Secrets and generated folders are never listed, read or written, so they cannot reach the AI. */
export function isBlockedName(name: string): boolean {
  return SKIP_DIRS.has(name) || /^\.env(\.|$)/i.test(name) || /\.(pem|key|p12|pfx)$/i.test(name) || /^id_(rsa|ed25519|ecdsa|dsa)/.test(name);
}

function send(response: ServerResponse, status: number, data: unknown) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(data));
}

function isLocalHost(request: IncomingMessage): boolean {
  const host = (request.headers.host ?? "").replace(/:\d+$/, "").toLowerCase();
  return ["127.0.0.1", "localhost", "[::1]"].includes(host);
}

function isSameOrigin(request: IncomingMessage): boolean {
  const origin = request.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === request.headers.host; } catch { return false; }
}

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new HttpError(413, "The request is too large.");
    chunks.push(chunk as Buffer);
  }
  try {
    const data: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (typeof data === "object" && data !== null && !Array.isArray(data)) return data as Record<string, unknown>;
  } catch { /* handled below */ }
  throw new HttpError(400, "Invalid request.");
}

export async function resolveRoot(value: unknown): Promise<string> {
  if (typeof value !== "string" || !path.isAbsolute(value) || value.includes("\0")) throw new HttpError(400, "Enter the full path of the project folder, for example /home/me/ghost.");
  let root: string;
  try {
    root = await fs.realpath(value);
    if (!(await fs.stat(root)).isDirectory()) throw new Error("not a folder");
  } catch {
    throw new HttpError(404, "This folder does not exist.");
  }
  const home = await fs.realpath(os.homedir()).catch(() => os.homedir());
  const relativeHome = path.relative(root, home);
  // Refuse the filesystem root, the home folder and any folder that contains it.
  if (root === path.parse(root).root || !(relativeHome.startsWith("..") || path.isAbsolute(relativeHome))) throw new HttpError(403, "Choose a project folder, not your home folder or a parent of it.");
  return root;
}

/** Resolves a relative path inside the root without following symbolic links. */
export async function resolveInside(root: string, value: unknown): Promise<{ full: string; rel: string }> {
  if (typeof value !== "string" || !value || value.includes("\0") || value.includes("\\") || value.startsWith("/")) throw new HttpError(400, "Invalid file path.");
  const segments = value.split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === "..")) throw new HttpError(400, "Invalid file path.");
  if (segments.some(isBlockedName)) throw new HttpError(403, "This file is protected: secrets, Git data and generated folders are off limits.");
  let current = root;
  for (const segment of segments) {
    current = path.join(current, segment);
    try {
      if ((await fs.lstat(current)).isSymbolicLink()) throw new HttpError(403, "Symbolic links are not followed.");
    } catch (error) {
      if (error instanceof HttpError) throw error;
      break; // The rest does not exist yet.
    }
  }
  return { full: path.join(root, ...segments), rel: segments.join("/") };
}

async function isRepo(root: string): Promise<boolean> {
  try {
    await exec("git", ["-C", root, "rev-parse", "--is-inside-work-tree"]);
    return true;
  } catch {
    return false;
  }
}

async function listTree(root: string) {
  const entries: { path: string; type: "file" | "dir" }[] = [];
  let truncated = false;
  async function walk(dir: string, prefix: string, depth: number) {
    const items = (await fs.readdir(dir, { withFileTypes: true })).filter((item) => !isBlockedName(item.name) && !item.isSymbolicLink() && (item.isFile() || item.isDirectory()))
      .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name));
    for (const item of items) {
      if (entries.length >= MAX_ENTRIES) { truncated = true; return; }
      const rel = prefix + item.name;
      entries.push({ path: rel, type: item.isDirectory() ? "dir" : "file" });
      if (item.isDirectory() && depth < MAX_DEPTH) await walk(path.join(dir, item.name), rel + "/", depth + 1);
    }
  }
  await walk(root, "", 0);
  return { entries, truncated };
}

async function readText(full: string): Promise<string> {
  const stat = await fs.lstat(full).catch(() => null);
  if (!stat) throw new HttpError(404, "File not found.");
  if (!stat.isFile()) throw new HttpError(400, "This is not a file.");
  if (stat.size > MAX_READ) throw new HttpError(413, "This file is too large to open here.");
  const buffer = await fs.readFile(full);
  if (buffer.includes(0)) throw new HttpError(415, "Binary files cannot be opened here.");
  return buffer.toString("utf8");
}

async function writeText(full: string, content: unknown) {
  if (typeof content !== "string" || content.length > MAX_WRITE) throw new HttpError(400, "The content is missing or too large.");
  const stat = await fs.lstat(full).catch(() => null);
  if (stat && !stat.isFile()) throw new HttpError(400, "This is not a file.");
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, content, "utf8");
}

async function apply(root: string, body: Record<string, unknown>) {
  const changes = body.changes;
  if (!Array.isArray(changes) || !changes.length || changes.length > MAX_CHANGES) throw new HttpError(400, `Send between 1 and ${MAX_CHANGES} changes.`);
  if (!(await isRepo(root))) throw new HttpError(409, "Git is needed before the AI can change files. Use Initialize Git first.");
  const prepared: { full: string; rel: string; content: unknown; existed: boolean }[] = [];
  for (const change of changes as { path?: unknown; content?: unknown }[]) {
    const target = await resolveInside(root, change?.path);
    if (typeof change.content !== "string" || change.content.length > MAX_WRITE) throw new HttpError(400, "A change has no valid content.");
    const stat = await fs.lstat(target.full).catch(() => null);
    if (stat && !stat.isFile()) throw new HttpError(400, "This is not a file.");
    if (prepared.some((item) => item.rel === target.rel)) throw new HttpError(400, "The same file appears twice.");
    prepared.push({ ...target, content: change.content, existed: Boolean(stat) });
  }
  const existing = prepared.filter((item) => item.existed).map((item) => item.rel);
  let commit: string | null = null;
  if (existing.length) {
    // Snapshot only the files about to change, so other staged work is left alone.
    try {
      await exec("git", ["-C", root, "add", "--", ...existing]);
      await exec("git", ["-C", root, ...IDENTITY, "commit", "--allow-empty", "--no-verify", "--only", "-m", "FINISHIT: snapshot before AI change", "--", ...existing]);
      commit = (await exec("git", ["-C", root, "rev-parse", "HEAD"])).stdout.trim();
    } catch {
      throw new HttpError(409, "Could not create the Git snapshot (is one of these files ignored by .gitignore?). Nothing was changed.");
    }
  }
  for (const item of prepared) await writeText(item.full, item.content);
  return { commit, files: prepared.map((item) => ({ path: item.rel, existed: item.existed })) };
}

async function undo(root: string, body: Record<string, unknown>) {
  const files = body.files;
  const commit = body.commit;
  if (!Array.isArray(files) || !files.length || files.length > MAX_CHANGES) throw new HttpError(400, "Invalid request.");
  if (commit !== null && (typeof commit !== "string" || !/^[0-9a-f]{40}$/.test(commit))) throw new HttpError(400, "Invalid snapshot.");
  const targets: { full: string; rel: string; existed: boolean }[] = [];
  for (const file of files as { path?: unknown; existed?: unknown }[]) targets.push({ ...(await resolveInside(root, file?.path)), existed: file?.existed === true });
  if (targets.some((item) => item.existed) && !commit) throw new HttpError(400, "Invalid snapshot.");
  if (commit) {
    try { await exec("git", ["-C", root, "cat-file", "-e", `${commit}^{commit}`]); } catch { throw new HttpError(404, "This snapshot no longer exists."); }
  }
  for (const item of targets) {
    if (item.existed) await exec("git", ["-C", root, "checkout", commit as string, "--", item.rel]);
    else await fs.unlink(item.full).catch(() => undefined); // Only files the AI created are removed.
  }
  return { restored: targets.length };
}

export function createCodeHandler() {
  return async (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    const route = /^\/api\/code\/([a-z-]+)$/.exec(request.url?.split("?")[0] ?? "");
    if (!route) return next();
    try {
      if (request.method !== "POST") throw new HttpError(405, "Use POST.");
      if (!isLocalHost(request) || !isSameOrigin(request) || !request.headers["content-type"]?.startsWith("application/json")) throw new HttpError(403, "Request refused.");
      const body = await readJson(request);
      const root = await resolveRoot(body.root);
      switch (route[1]) {
        case "status": return send(response, 200, { repo: await isRepo(root) });
        case "tree": return send(response, 200, await listTree(root));
        case "read": return send(response, 200, { content: await readText((await resolveInside(root, body.path)).full) });
        case "save": { await writeText((await resolveInside(root, body.path)).full, body.content); return send(response, 200, { ok: true }); }
        case "git-init":
          if (await isRepo(root)) return send(response, 200, { repo: true });
          await exec("git", ["-C", root, "init", "-q"]);
          return send(response, 200, { repo: true });
        case "apply": return send(response, 200, await apply(root, body));
        case "undo": return send(response, 200, await undo(root, body));
        default: throw new HttpError(404, "Unknown action.");
      }
    } catch (error) {
      if (error instanceof HttpError) return send(response, error.status, { error: error.message });
      return send(response, 500, { error: "The file service failed. Check the terminal where FINISHIT runs." });
    }
  };
}
