import { describeForAi } from "./aiActions";
import { isSafePath, parseCodeReply, type CodeProposal, type TreeEntry } from "./code";
import type { ManagedProject } from "./ProjectsPage";

/** Hard ceilings: the agent stops here even if the model wants to go on. */
export const AGENT_LIMITS = { steps: 8, reads: 12, readsPerStep: 5, readChars: 150_000, contextChars: 300_000 };

type Message = { role: "system" | "user" | "assistant"; content: string };

export type AgentOptions = {
  project: ManagedProject;
  tree: TreeEntry[];
  task: string;
  note?: string;
  report?: string;
  previousFiles?: string[];
  ask: (messages: Message[]) => Promise<string>;
  read: (path: string) => Promise<string>;
  signal?: AbortSignal;
  onLog?: (line: string) => void;
};

export type AgentResult = { proposal: CodeProposal | null; text: string; read: Map<string, string>; steps: number; stopped: boolean };

const AGENT_FORMAT = `You are an autonomous coding agent inside FINISHIT. You work on one task and only prepare changes: you cannot run or test code, and the user reviews and applies everything.
Work in two phases. First read the files you need. To read, answer with only lines like:
=== READ: relative/path.ext ===
(at most ${AGENT_LIMITS.readsPerStep} per answer, ${AGENT_LIMITS.reads} files and ${AGENT_LIMITS.steps} answers in total).
When you are ready, write a short explanation, then every changed or new file in full using exactly this format:
=== FILE: relative/path.ext ===
<the complete new content of the file>
=== END FILE ===
Rules: paths are relative to the project folder. You may only change files you have read, or create new files. Never delete files, never read or write secrets, make the smallest change that completes the task, and do not claim you ran or tested anything. If the task is unclear, ask one question instead. Reply in the user's language.`;

export function buildAgentMessages(options: Pick<AgentOptions, "project" | "tree" | "task" | "note" | "report" | "previousFiles">): Message[] {
  const files = options.tree.filter((entry) => entry.type === "file").map((entry) => entry.path);
  const listing = files.slice(0, 300).join("\n") + (files.length > 300 ? "\n..." : "");
  const lines = [`Task: ${options.task}`];
  if (options.note) lines.push(`Notes from the user: ${options.note}`);
  if (options.previousFiles?.length) lines.push(`Files changed by the previous attempt: ${options.previousFiles.join(", ")}`);
  if (options.report) lines.push(`The user applied the previous attempt and reports this problem:\n${options.report}\nRead the current files again before fixing it.`);
  return [
    { role: "system", content: `${AGENT_FORMAT}\n\nProject files:\n${listing || "(empty folder)"}\n\nProject context:\n${describeForAi(options.project)}` },
    { role: "user", content: lines.join("\n") },
  ];
}

function parseReads(reply: string): string[] {
  const paths = [...reply.matchAll(/^=== READ: (.+?) ===[ \t]*$/gm)].map((match) => match[1].trim().replace(/^`|`$/g, ""));
  return [...new Set(paths)];
}

const sizeOf = (messages: Message[]) => messages.reduce((total, message) => total + message.content.length, 0);

/** Runs the read-then-propose loop. The model, the file reader and the stop signal are injected. */
export async function runAgent(options: AgentOptions): Promise<AgentResult> {
  const { ask, read: readFile, signal, onLog } = options;
  const messages = buildAgentMessages(options);
  const read = new Map<string, string>();
  let readChars = 0;
  const outcome = (proposal: CodeProposal | null, text: string, steps: number, stopped = false): AgentResult => ({ proposal, text, read, steps, stopped });

  for (let step = 1; step <= AGENT_LIMITS.steps; step++) {
    if (signal?.aborted) { onLog?.("Stopped by you."); return outcome(null, "Agent stopped.", step - 1, true); }
    let reply: string;
    try {
      reply = await ask(messages);
    } catch (error) {
      if (signal?.aborted) { onLog?.("Stopped by you."); return outcome(null, "Agent stopped.", step - 1, true); }
      throw error;
    }
    messages.push({ role: "assistant", content: reply });

    const proposal = parseCodeReply(reply);
    if (proposal && step < AGENT_LIMITS.steps) {
      // A file that already exists must be read before it is rewritten: read it for the model and ask again.
      const blocks: string[] = [];
      for (const change of proposal.changes) {
        if (read.has(change.path) || read.size >= AGENT_LIMITS.reads) continue;
        try {
          const content = await readFile(change.path);
          if (readChars + content.length > AGENT_LIMITS.readChars || sizeOf(messages) + content.length > AGENT_LIMITS.contextChars) continue;
          readChars += content.length;
          read.set(change.path, content);
          blocks.push(`--- ${change.path} ---\n${content}`);
        } catch { /* a new file: nothing to read */ }
      }
      if (blocks.length) {
        onLog?.(`Step ${step}: the agent tried to rewrite files it had not read; read ${blocks.length} of them for it.`);
        messages.push({ role: "user", content: `Requested files:\nYou proposed changes to existing files you had not read. Their current content is below. Send your complete answer again, based on it.\n\n${blocks.join("\n\n")}` });
        continue;
      }
    }
    if (proposal) {
      onLog?.(`Step ${step}: proposed ${proposal.changes.length} file(s) to review.`);
      return outcome(proposal, proposal.explanation, step);
    }
    const wanted = parseReads(reply);
    if (!wanted.length) {
      onLog?.(`Step ${step}: the agent answered without changing files.`);
      return outcome(null, reply.trim().slice(0, 1500) || "The agent returned an empty answer.", step);
    }
    if (step === AGENT_LIMITS.steps) break;

    const blocks: string[] = [];
    const opened: string[] = [];
    for (const path of wanted.slice(0, AGENT_LIMITS.readsPerStep)) {
      if (read.has(path)) { blocks.push(`${path}: already provided above.`); continue; }
      if (!isSafePath(path)) { blocks.push(`${path}: not available (protected or invalid path).`); continue; }
      if (read.size >= AGENT_LIMITS.reads) { blocks.push(`${path}: not available (read limit reached).`); continue; }
      try {
        const content = await readFile(path);
        if (readChars + content.length > AGENT_LIMITS.readChars || sizeOf(messages) + content.length > AGENT_LIMITS.contextChars) { blocks.push(`${path}: not available (too much already read).`); continue; }
        readChars += content.length;
        read.set(path, content);
        opened.push(path);
        blocks.push(`--- ${path} ---\n${content}`);
      } catch (error) {
        blocks.push(`${path}: not available (${error instanceof Error ? error.message : "cannot be read"}).`);
      }
    }
    onLog?.(opened.length ? `Step ${step}: read ${opened.join(", ")}` : `Step ${step}: no file could be read.`);
    const left = AGENT_LIMITS.steps - step;
    const budget = read.size >= AGENT_LIMITS.reads || left <= 1 ? "You cannot read more files now: answer with your change, or explain what blocks you." : `Answers left: ${left}. Files read: ${read.size} of ${AGENT_LIMITS.reads}.`;
    messages.push({ role: "user", content: `Requested files:\n${blocks.join("\n\n")}\n\n${budget}` });
  }
  onLog?.("The agent used all its steps without proposing a change.");
  return outcome(null, "The agent used all its steps without proposing a change. Give it a narrower task or more detail.", AGENT_LIMITS.steps);
}
