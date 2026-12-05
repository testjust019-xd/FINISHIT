import type { ManagedProject } from "./ProjectsPage";
import type { ProjectTask } from "./projectTasks";

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type Proposal = { notes: string; plan: string; tasks: string[]; later: string[] };
export type Selection = { notes: boolean; plan: boolean; tasks: string[]; later: string[] };

const HISTORY = 30;

function context(project: ManagedProject): string {
  const tasks = (project.tasks ?? []).map((task) => `- [${task.done ? "x" : " "}] ${task.title}`).join("\n");
  return [`Project: ${project.name}`, project.description, project.notes && `Notes:\n${project.notes}`, project.plan && `V1 plan:\n${project.plan}`, tasks && `Tasks:\n${tasks}`, project.lockedAt && "The V1 is LOCKED: new ideas and minor bugs must wait for the next version."].filter(Boolean).join("\n\n");
}

export function buildChatMessages(project: ManagedProject, history: ChatMessage[]) {
  return [
    { role: "system", content: `You are the project architect inside FINISHIT. Help the user ship a small, working V1. Ask one question at a time. Push non-essential ideas to a later list. Never claim to have written or run code. Reply in the user's language.\n\n${context(project)}` },
    ...history.slice(-HISTORY),
  ];
}

export function buildPlanMessages(project: ManagedProject, history: ChatMessage[]) {
  return [
    ...buildChatMessages(project, history),
    { role: "user", content: 'Now propose the plan from this discussion. Answer with JSON only, no other text: {"notes": "short summary", "plan": "what must work for V1", "tasks": ["ordered V1 task"], "later": ["idea for after V1"]}. Do not repeat existing tasks. Write the values in the language of the discussion.' },
  ];
}

const cleanList = (value: unknown) => Array.isArray(value)
  ? [...new Set(value.filter((item): item is string => typeof item === "string").map((item) => item.trim().slice(0, 120)).filter(Boolean))].slice(0, 30)
  : [];

/** Reads the model answer, which may wrap the JSON in text or code fences. */
export function parseProposal(reply: string): Proposal | null {
  try {
    const data = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1)) as Record<string, unknown>;
    const proposal = {
      notes: typeof data.notes === "string" ? data.notes.trim() : "",
      plan: typeof data.plan === "string" ? data.plan.trim() : "",
      tasks: cleanList(data.tasks),
      later: cleanList(data.later),
    };
    return proposal.notes || proposal.plan || proposal.tasks.length || proposal.later.length ? proposal : null;
  } catch {
    return null;
  }
}

/** Adds only what the user selected. A locked V1 keeps its plan and task list. */
export function applyProposal(project: ManagedProject, proposal: Proposal, selection: Selection, makeId: () => string, now = new Date()): ManagedProject {
  const createdAt = now.toISOString();
  const append = (current: string | undefined, added: string) => [current?.trim(), added].filter(Boolean).join("\n\n");
  const tasks: ProjectTask[] = selection.tasks.map((title) => ({ id: makeId(), title, done: false, createdAt, priority: "medium" }));
  return {
    ...project,
    ...(selection.notes && proposal.notes ? { notes: append(project.notes, proposal.notes) } : {}),
    ...(!project.lockedAt && selection.plan && proposal.plan ? { plan: append(project.plan, proposal.plan) } : {}),
    ...(!project.lockedAt && tasks.length ? { tasks: [...(project.tasks ?? []), ...tasks] } : {}),
    ...(selection.later.length ? { reports: [...(project.reports ?? []), ...selection.later.map((title) => ({ id: makeId(), title, kind: "idea" as const, done: false, createdAt }))] } : {}),
  };
}

export async function askAi(messages: { role: string; content: string }[]): Promise<string> {
  const response = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages }) });
  const data = await response.json().catch(() => ({})) as { reply?: string; error?: string };
  if (!response.ok || !data.reply) throw new Error(data.error || "The AI is not available here. Manual mode still works.");
  return data.reply;
}
