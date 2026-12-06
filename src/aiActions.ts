import type { ManagedProject } from "./ProjectsPage";
import type { Milestone, ProjectTask, TaskPriority } from "./projectTasks";
import type { Report, ReportKind } from "./v1";

/** One change proposed by the AI. Nothing is applied before the user accepts it. */
export type Operation = { key: string } & (
  | { type: "set_plan"; text: string }
  | { type: "set_criteria"; text: string }
  | { type: "add_notes"; text: string }
  | { type: "add_task"; ref: string; title: string; priority: TaskPriority; dueDate?: string; after?: string }
  | { type: "update_task"; id: string; title?: string; priority?: TaskPriority; dueDate?: string; after?: string }
  | { type: "add_milestone"; title: string; dueDate: string }
  | { type: "update_milestone"; id: string; title?: string; dueDate?: string }
  | { type: "add_report"; title: string; kind: ReportKind }
  | { type: "set_report_kind"; id: string; kind: ReportKind }
);

export type Proposal = { operations: Operation[]; ignored: number };

const MAX_OPERATIONS = 60;

/** Short references are easier for a model to repeat than UUIDs. */
export function describeForAi(project: ManagedProject): string {
  const tasks = project.tasks ?? [];
  const ref = (id?: string) => { const index = tasks.findIndex((task) => task.id === id); return index < 0 ? "" : `T${index + 1}`; };
  const list = (title: string, lines: string[]) => lines.length ? `${title}:\n${lines.join("\n")}` : "";
  return [
    `Project: ${project.name}`,
    project.description,
    project.notes && `Notes:\n${project.notes}`,
    project.plan && `V1 plan:\n${project.plan}`,
    project.criteria && `Success criteria:\n${project.criteria}`,
    list("Tasks", tasks.map((task, i) => `T${i + 1} [${task.done ? "done" : "open"}] ${task.title} (priority ${task.priority ?? "medium"}${task.dueDate ? `, due ${task.dueDate}` : ""}${ref(task.dependsOnTaskId) ? `, after ${ref(task.dependsOnTaskId)}` : ""})`)),
    list("Milestones", (project.milestones ?? []).map((item, i) => `M${i + 1} [${item.done ? "reached" : "open"}] ${item.title} (${item.dueDate})`)),
    list("Bugs and ideas", (project.reports ?? []).map((item, i) => `R${i + 1} [${item.kind}${item.done ? ", done" : ""}] ${item.title}`)),
    project.lockedAt && "The V1 is LOCKED. The plan, criteria, task list, task titles and dependencies cannot change. You may reschedule or reprioritise tasks, manage milestones, and record or classify bugs and ideas.",
  ].filter(Boolean).join("\n\n");
}

export const FORMAT = `Answer with JSON only, no other text: {"operations": [...]}. Allowed operations:
{"type":"set_plan","text":"objective and what must work"}
{"type":"set_criteria","items":["observable success criterion"]}
{"type":"add_notes","text":"short summary"}
{"type":"add_task","ref":"N1","title":"...","priority":"low|medium|high","dueDate":"YYYY-MM-DD","after":"T1 or N1"}
{"type":"update_task","ref":"T1","title":"...","priority":"...","dueDate":"YYYY-MM-DD","after":"T2"}
{"type":"add_milestone","title":"...","dueDate":"YYYY-MM-DD"}
{"type":"update_milestone","ref":"M1","title":"...","dueDate":"YYYY-MM-DD"}
{"type":"add_report","title":"...","kind":"idea|minor|blocker"}
{"type":"set_report_kind","ref":"R1","kind":"idea|minor|blocker"}
dueDate and after are optional, and updates only include the fields that change. You cannot delete anything or mark anything done. Write the values in the language of the discussion.`;

type Fields = Record<string, unknown>;
const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const priorityOf = (value: unknown) => ["low", "medium", "high"].includes(value as string) ? value as TaskPriority : undefined;
const kindOf = (value: unknown) => ["idea", "minor", "blocker"].includes(value as string) ? value as ReportKind : undefined;

function dateOf(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? value : undefined;
}

function pick<T>(items: T[], prefix: string, ref: unknown): T | undefined {
  const match = typeof ref === "string" ? new RegExp(`^${prefix}(\\d+)$`).exec(ref.trim()) : null;
  return match ? items[Number(match[1]) - 1] : undefined;
}

function toOperation(raw: Fields, project: ManagedProject, key: string): Operation | null {
  const tasks = project.tasks ?? [];
  const locked = Boolean(project.lockedAt);
  const title = text(raw.title, 120);
  const priority = priorityOf(raw.priority);
  const dueDate = dateOf(raw.dueDate);
  const kind = kindOf(raw.kind);
  // "T2" points at an existing task, anything else at a task added by this proposal.
  const after = typeof raw.after === "string" ? pick(tasks, "T", raw.after)?.id ?? (raw.after.trim() || undefined) : undefined;

  switch (raw.type) {
    case "set_plan": { const value = text(raw.text, 4000); return !locked && value ? { key, type: "set_plan", text: value } : null; }
    case "set_criteria": {
      const value = Array.isArray(raw.items) ? raw.items.map((item) => text(item, 200)).filter(Boolean).slice(0, 20).join("\n") : "";
      return !locked && value ? { key, type: "set_criteria", text: value } : null;
    }
    case "add_notes": { const value = text(raw.text, 4000); return value ? { key, type: "add_notes", text: value } : null; }
    case "add_task":
      if (locked || !title || tasks.some((task) => task.title.toLowerCase() === title.toLowerCase())) return null;
      return { key, type: "add_task", ref: text(raw.ref, 20) || key, title, priority: priority ?? "medium", dueDate, after };
    case "update_task": {
      const task = pick(tasks, "T", raw.ref);
      if (!task) return null;
      const change = { title: !locked && title && title !== task.title ? title : undefined, priority: priority !== task.priority ? priority : undefined, dueDate: dueDate !== task.dueDate ? dueDate : undefined, after: !locked && after !== task.dependsOnTaskId ? after : undefined };
      return Object.values(change).some(Boolean) ? { key, type: "update_task", id: task.id, ...change } : null;
    }
    case "add_milestone": return title && dueDate ? { key, type: "add_milestone", title, dueDate } : null;
    case "update_milestone": {
      const item = pick(project.milestones ?? [], "M", raw.ref);
      if (!item) return null;
      const change = { title: title && title !== item.title ? title : undefined, dueDate: dueDate !== item.dueDate ? dueDate : undefined };
      return change.title || change.dueDate ? { key, type: "update_milestone", id: item.id, ...change } : null;
    }
    case "add_report": return title && kind ? { key, type: "add_report", title, kind } : null;
    case "set_report_kind": {
      const item = pick(project.reports ?? [], "R", raw.ref);
      return item && kind && kind !== item.kind ? { key, type: "set_report_kind", id: item.id, kind } : null;
    }
    default: return null;
  }
}

/** Reads the model answer, which may wrap the JSON in text or code fences. */
export function parseProposal(reply: string, project: ManagedProject): Proposal | null {
  try {
    const data = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1)) as { operations?: unknown };
    if (!Array.isArray(data.operations)) return null;
    const operations = data.operations.slice(0, MAX_OPERATIONS)
      .map((raw, index) => typeof raw === "object" && raw !== null ? toOperation(raw as Fields, project, `op${index}`) : null)
      .filter((operation): operation is Operation => operation !== null);
    return { operations, ignored: data.operations.length - operations.length };
  } catch {
    return null;
  }
}

function createsCycle(tasks: ProjectTask[], taskId: string, dependencyId: string): boolean {
  const seen = new Set<string>();
  for (let current: string | undefined = dependencyId; current && !seen.has(current); current = tasks.find((task) => task.id === current)?.dependsOnTaskId) {
    if (current === taskId) return true;
    seen.add(current);
  }
  return false;
}

/** Applies the accepted operations to the current project and re-checks the lock. */
export function applyOperations(project: ManagedProject, operations: Operation[], makeId: () => string, now = new Date()): ManagedProject {
  const createdAt = now.toISOString();
  const locked = Boolean(project.lockedAt);
  let { plan, criteria, notes } = project;
  let tasks: ProjectTask[] = [...(project.tasks ?? [])];
  let milestones: Milestone[] = [...(project.milestones ?? [])];
  let reports: Report[] = [...(project.reports ?? [])];
  const added = new Map<string, string>();
  const links: { taskId: string; after: string }[] = [];

  for (const op of operations) {
    if (op.type === "set_plan" && !locked) plan = op.text;
    else if (op.type === "set_criteria" && !locked) criteria = op.text;
    else if (op.type === "add_notes") notes = [notes?.trim(), op.text].filter(Boolean).join("\n\n");
    else if (op.type === "add_task" && !locked) {
      const id = makeId();
      added.set(op.ref, id);
      tasks.push({ id, title: op.title, done: false, createdAt, priority: op.priority, ...(op.dueDate ? { dueDate: op.dueDate } : {}) });
      if (op.after) links.push({ taskId: id, after: op.after });
    } else if (op.type === "update_task") {
      tasks = tasks.map((task) => task.id !== op.id ? task : { ...task, ...(op.title && !locked ? { title: op.title } : {}), ...(op.priority ? { priority: op.priority } : {}), ...(op.dueDate ? { dueDate: op.dueDate } : {}) });
      if (op.after && !locked) links.push({ taskId: op.id, after: op.after });
    } else if (op.type === "add_milestone") milestones.push({ id: makeId(), title: op.title, dueDate: op.dueDate, done: false });
    else if (op.type === "update_milestone") milestones = milestones.map((item) => item.id !== op.id ? item : { ...item, ...(op.title ? { title: op.title } : {}), ...(op.dueDate ? { dueDate: op.dueDate } : {}) });
    else if (op.type === "add_report") reports.push({ id: makeId(), title: op.title, kind: op.kind, done: false, createdAt });
    else if (op.type === "set_report_kind") reports = reports.map((item) => item.id === op.id ? { ...item, kind: op.kind } : item);
  }

  for (const { taskId, after } of links) {
    const dependency = tasks.find((task) => task.id === (added.get(after) ?? after));
    const task = tasks.find((item) => item.id === taskId);
    // Skip links to rejected tasks, loops, and finished tasks that would depend on open ones.
    if (!task || !dependency || (task.done && !dependency.done) || createsCycle(tasks, taskId, dependency.id)) continue;
    tasks = tasks.map((item) => item.id === taskId ? { ...item, dependsOnTaskId: dependency.id } : item);
  }

  return {
    ...project,
    ...(plan !== undefined ? { plan } : {}),
    ...(criteria !== undefined ? { criteria } : {}),
    ...(notes !== undefined ? { notes } : {}),
    ...(tasks.length ? { tasks } : {}),
    ...(milestones.length ? { milestones } : {}),
    ...(reports.length ? { reports } : {}),
  };
}

/** Human readable line for the validation list. */
export function describeOperation(op: Operation, project: ManagedProject, all: Operation[]): string {
  const tasks = project.tasks ?? [];
  const taskName = (ref: string) => tasks.find((task) => task.id === ref)?.title ?? all.flatMap((item) => item.type === "add_task" && item.ref === ref ? [item.title] : [])[0] ?? ref;
  const parts = (...values: (string | false | undefined)[]) => values.filter(Boolean).join(" · ");
  switch (op.type) {
    case "set_plan": return `${project.plan ? "Replace the V1 plan" : "V1 plan"}: ${op.text}`;
    case "set_criteria": return `${project.criteria ? "Replace the success criteria" : "Success criteria"}:\n${op.text}`;
    case "add_notes": return `Add to notes: ${op.text}`;
    case "add_task": return parts(`New task: ${op.title}`, `${op.priority} priority`, op.dueDate && `due ${op.dueDate}`, op.after && `after ${taskName(op.after)}`);
    case "update_task": { const task = tasks.find((item) => item.id === op.id); return parts(`Change task: ${task?.title ?? "removed task"}`, op.title && `rename to ${op.title}`, op.priority && `priority ${task?.priority ?? "medium"} → ${op.priority}`, op.dueDate && `date ${task?.dueDate ?? "none"} → ${op.dueDate}`, op.after && `after ${taskName(op.after)}`); }
    case "add_milestone": return `New milestone: ${op.title} · ${op.dueDate}`;
    case "update_milestone": { const item = project.milestones?.find((other) => other.id === op.id); return parts(`Change milestone: ${item?.title ?? "removed milestone"}`, op.title && `rename to ${op.title}`, op.dueDate && `date ${item?.dueDate} → ${op.dueDate}`); }
    case "add_report": return `Record ${op.kind}: ${op.title}`;
    case "set_report_kind": { const item = project.reports?.find((other) => other.id === op.id); return `Classify "${item?.title ?? "removed item"}": ${item?.kind} → ${op.kind}`; }
  }
}
