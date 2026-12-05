import type { ManagedProject } from "./ProjectsPage";

export type ReportKind = "idea" | "minor" | "blocker";
/** Ideas and minor bugs wait for V2; blockers must be resolved before V1 ships. */
export type Report = { id: string; title: string; kind: ReportKind; done: boolean; createdAt: string };

export function canLockV1(project: ManagedProject): boolean {
  return !project.lockedAt && Boolean(project.plan?.trim()) && (project.tasks ?? []).length > 0;
}

/** What still stands between a locked project and publication. */
export function getV1Remaining(project: ManagedProject, globalBlockers = 0): string[] {
  const openTasks = (project.tasks ?? []).filter((task) => !task.done).length;
  const blockers = (project.reports ?? []).filter((report) => report.kind === "blocker" && !report.done).length;
  const remaining: string[] = [];
  if (!project.lockedAt) remaining.push("Lock the V1");
  if (openTasks) remaining.push(`${openTasks} task(s) to finish`);
  if (blockers) remaining.push(`${blockers} blocking bug(s) in this project`);
  if (globalBlockers) remaining.push(`${globalBlockers} blocking issue(s) in Build Control`);
  return remaining;
}

export function lockV1(project: ManagedProject, now = new Date()): ManagedProject {
  return canLockV1(project) ? { ...project, lockedAt: now.toISOString(), status: "V1 locked" } : project;
}

export function unlockV1(project: ManagedProject): ManagedProject {
  return project.publishedAt ? project : { ...project, lockedAt: undefined, status: "Planning" };
}

export function publishV1(project: ManagedProject, globalBlockers = 0, now = new Date()): ManagedProject {
  if (project.publishedAt || getV1Remaining(project, globalBlockers).length) return project;
  return { ...project, publishedAt: now.toISOString(), status: "V1 published" };
}
