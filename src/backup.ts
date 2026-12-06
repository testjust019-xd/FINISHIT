import type { BuildIssue } from "./BuildControl";
import type { ManagedProject } from "./ProjectsPage";

export type Backup = { app: "finishit"; version: 1; exportedAt: string; projects: ManagedProject[]; issues: BuildIssue[] };

export function createBackup(projects: ManagedProject[], issues: BuildIssue[], now = new Date()): string {
  const backup: Backup = { app: "finishit", version: 1, exportedAt: now.toISOString(), projects, issues };
  return JSON.stringify(backup, null, 2);
}

type Fields = Record<string, unknown>;
const isObject = (value: unknown): value is Fields => typeof value === "object" && value !== null && !Array.isArray(value);
const hasStrings = (value: Fields, keys: string[]) => keys.every((key) => typeof value[key] === "string");
const isOptional = (value: unknown, test: (present: unknown) => boolean) => value === undefined || test(value);

function isTask(value: unknown): boolean {
  return isObject(value) && hasStrings(value, ["id", "title", "createdAt"]) && typeof value.done === "boolean"
    && isOptional(value.priority, (priority) => ["low", "medium", "high"].includes(priority as string))
    && isOptional(value.dueDate, (date) => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date))
    && isOptional(value.dependsOnTaskId, (id) => typeof id === "string");
}

function isMilestone(value: unknown): boolean {
  return isObject(value) && hasStrings(value, ["id", "title", "dueDate"]) && typeof value.done === "boolean"
    && /^\d{4}-\d{2}-\d{2}$/.test(value.dueDate as string);
}

function isReport(value: unknown): boolean {
  return isObject(value) && hasStrings(value, ["id", "title", "createdAt"]) && typeof value.done === "boolean"
    && ["idea", "minor", "blocker"].includes(value.kind as string);
}

function isChatMessage(value: unknown): boolean {
  return isObject(value) && hasStrings(value, ["content"]) && ["user", "assistant"].includes(value.role as string);
}

function isProject(value: unknown): boolean {
  return isObject(value) && hasStrings(value, ["id", "name", "description", "status", "createdAt"])
    && isOptional(value.archived, (archived) => typeof archived === "boolean")
    && isOptional(value.tasks, (tasks) => Array.isArray(tasks) && tasks.every(isTask))
    && isOptional(value.milestones, (milestones) => Array.isArray(milestones) && milestones.every(isMilestone))
    && ["notes", "plan", "criteria", "lockedAt", "publishedAt", "codeRoot"].every((key) => isOptional(value[key], (text) => typeof text === "string"))
    && isOptional(value.reports, (reports) => Array.isArray(reports) && reports.every(isReport))
    && isOptional(value.chat, (chat) => Array.isArray(chat) && chat.every(isChatMessage));
}

function isIssue(value: unknown): boolean {
  return isObject(value) && hasStrings(value, ["id", "title", "detail", "createdAt"])
    && ["blocking", "deferred"].includes(value.severity as string)
    && ["open", "resolved"].includes(value.status as string)
    && isOptional(value.resolvedAt, (date) => typeof date === "string");
}

/** Returns null unless the whole file is a valid FINISHIT backup. */
export function parseBackup(raw: string): Backup | null {
  try {
    const data: unknown = JSON.parse(raw);
    const valid = isObject(data) && data.app === "finishit" && data.version === 1
      && Array.isArray(data.projects) && data.projects.every(isProject)
      && Array.isArray(data.issues) && data.issues.every(isIssue);
    return valid ? (data as Backup) : null;
  } catch {
    return null;
  }
}
