import { describeForAi } from "./aiActions";
import type { ManagedProject } from "./ProjectsPage";

export type TreeEntry = { path: string; type: "file" | "dir" };
export type CodeChange = { path: string; content: string };
export type CodeProposal = { explanation: string; changes: CodeChange[] };
export type Reviewed = { path: string; before: string | null; after: string };

const MAX_FILES = 10;
const MAX_CONTEXT_CHARS = 100_000;
const MAX_TREE_LINES = 300;
const BLOCKED = /^(\.git|node_modules|dist|\.vite|coverage|__pycache__|\.venv)$|^\.env(\.|$)|\.(pem|key|p12|pfx)$|^id_(rsa|ed25519|ecdsa|dsa)/i;

/** Same rules as the local file service, so a bad path is caught before it is shown. */
export function isSafePath(value: string): boolean {
  if (!value || value.length > 300 || value.includes("\\") || value.includes("\0") || value.startsWith("/")) return false;
  return value.split("/").every((segment) => segment && segment !== "." && segment !== ".." && !BLOCKED.test(segment));
}

export async function codeApi<T>(action: string, body: object): Promise<T> {
  const response = await fetch("/api/code/" + action, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw Object.assign(new Error(data.error || "The file service is not available. Is FINISHIT running from the terminal?"), { status: response.status });
  return data;
}

export const CODE_FORMAT = `To change or create files, write a short explanation, then each file in full using exactly this format:
=== FILE: relative/path.ext ===
<the complete new content of the file>
=== END FILE ===
Rules: paths are relative to the project folder. You may only change files whose content is shown below, or create new files. Never delete files. Never include secrets. Do not claim you ran or tested anything.`;

export function buildCodeMessages(project: ManagedProject, tree: TreeEntry[], files: CodeChange[], skipped: string[], request: string) {
  const paths = tree.filter((entry) => entry.type === "file").map((entry) => entry.path);
  const shown = paths.slice(0, MAX_TREE_LINES).join("\n") + (paths.length > MAX_TREE_LINES ? "\n..." : "");
  const contents = files.map((file) => `--- ${file.path} ---\n${file.content}`).join("\n\n");
  return [
    { role: "system", content: `You are a careful coding assistant inside FINISHIT. Make the smallest change that does what is asked and keep the existing style. Reply in the user's language.\n\n${CODE_FORMAT}\n\nProject files:\n${shown || "(empty folder)"}\n\nFiles you may change:\n${contents || "(none: you can only create new files)"}${skipped.length ? `\n\nToo large to show, do not change: ${skipped.join(", ")}` : ""}\n\nProject context:\n${describeForAi(project)}` },
    { role: "user", content: request },
  ];
}

/** Total size of the files sent to the AI, to stay inside what the local bridge accepts. */
export const fitsContext = (files: CodeChange[]) => files.reduce((total, file) => total + file.content.length, 0) <= MAX_CONTEXT_CHARS;

const unfence = (text: string) => {
  const match = /^```[^\n]*\n([\s\S]*?)\n```$/.exec(text.trim());
  return match ? match[1] : text;
};

/** Reads the model answer: an explanation followed by complete files in the agreed format. */
export function parseCodeReply(reply: string): CodeProposal | null {
  const pattern = /^=== FILE: (.+?) ===[ \t]*\r?\n([\s\S]*?)\r?\n=== END FILE ===[ \t]*$/gm;
  const changes: CodeChange[] = [];
  let first = -1;
  for (const match of reply.matchAll(pattern)) {
    if (first < 0) first = match.index ?? 0;
    const path = match[1].trim().replace(/^`|`$/g, "");
    if (!isSafePath(path) || changes.some((change) => change.path === path)) continue;
    changes.push({ path, content: unfence(match[2]) + "\n" });
  }
  if (!changes.length) return null;
  return { explanation: reply.slice(0, Math.max(first, 0)).trim().slice(0, 1500), changes: changes.slice(0, MAX_FILES) };
}

/**
 * Splits proposed changes into those safe to show and those to ignore.
 * A file the AI was not shown must never be overwritten blindly.
 */
export async function reviewChanges(changes: CodeChange[], known: Map<string, string>, exists: (path: string) => Promise<boolean>): Promise<{ changes: Reviewed[]; ignored: string[] }> {
  const reviewed: Reviewed[] = [];
  const ignored: string[] = [];
  for (const change of changes) {
    if (known.has(change.path)) reviewed.push({ path: change.path, before: known.get(change.path) ?? "", after: change.content });
    else if (await exists(change.path)) ignored.push(change.path);
    else reviewed.push({ path: change.path, before: null, after: change.content });
  }
  return { changes: reviewed.filter((change) => change.before !== change.after), ignored };
}
