import { describeForAi, FORMAT } from "./aiActions";
import type { ManagedProject } from "./ProjectsPage";
import { toLocalDate } from "./projectTasks";

export type ChatMessage = { role: "user" | "assistant"; content: string };

const HISTORY = 30;

export function buildChatMessages(project: ManagedProject, history: ChatMessage[], today = toLocalDate()) {
  return [
    { role: "system", content: `You are the project architect inside FINISHIT. Help the user ship a small, working V1. Ask one question at a time. Push non-essential ideas to a later list. Never claim to have written or run code, or to have changed the project yourself. Reply in the user's language. Today is ${today}.\n\n${describeForAi(project)}` },
    ...history.slice(-HISTORY),
  ];
}

export function buildPlanMessages(project: ManagedProject, history: ChatMessage[]) {
  return [
    ...buildChatMessages(project, history),
    { role: "user", content: `Now propose a complete, concrete plan from this discussion: a clear objective, observable success criteria, small ordered tasks that each start with a verb, with priority, dependencies and realistic due dates from today, a few milestones, and non-essential ideas as reports of kind "idea". Do not repeat what already exists.\n\n${FORMAT}` },
  ];
}

export function buildActionMessages(project: ManagedProject, history: ChatMessage[], request: string) {
  return [...buildChatMessages(project, history), { role: "user", content: `Propose only the changes needed for this request: ${request}\n\n${FORMAT}` }];
}

export async function askAi(messages: { role: string; content: string }[], signal?: AbortSignal): Promise<string> {
  const response = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages }), signal });
  const data = await response.json().catch(() => ({})) as { reply?: string; error?: string };
  if (!response.ok || !data.reply) throw new Error(data.error || "The AI is not available here. Manual mode still works.");
  return data.reply;
}
