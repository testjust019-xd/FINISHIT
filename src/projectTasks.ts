export type TaskPriority = "low" | "medium" | "high";
export type ProjectTask = {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
  priority?: TaskPriority;
  dueDate?: string;
  dependsOnTaskId?: string;
};

export type Milestone = { id: string; title: string; dueDate: string; done: boolean };

export function isTaskBlocked(task: ProjectTask, tasks: ProjectTask[]): boolean {
  if (!task.dependsOnTaskId) return false;
  const dependency = tasks.find((candidate) => candidate.id === task.dependsOnTaskId);
  return Boolean(dependency && !dependency.done);
}

export function getTaskProgress(tasks: ProjectTask[]): number {
  if (tasks.length === 0) return 0;
  return Math.round((tasks.filter((task) => task.done).length / tasks.length) * 100);
}

/** Calendar date (YYYY-MM-DD) in the device's own time zone. */
export function toLocalDate(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getDueState(task: ProjectTask, today = toLocalDate()): "none" | "overdue" | "today" | "upcoming" {
  if (!task.dueDate || task.done) return "none";
  if (task.dueDate < today) return "overdue";
  if (task.dueDate === today) return "today";
  return "upcoming";
}

export function countCompletedTasks(projects: { tasks?: ProjectTask[] }[]): number {
  return projects.reduce((total, project) => total + (project.tasks ?? []).filter((task) => task.done).length, 0);
}

/** Open tasks that have a due date, split into overdue and due today or later. */
export function countDeadlines(projects: { tasks?: ProjectTask[] }[], today = toLocalDate()): { upcoming: number; overdue: number } {
  const states = projects.flatMap((project) => project.tasks ?? []).map((task) => getDueState(task, today));
  return {
    upcoming: states.filter((state) => state === "today" || state === "upcoming").length,
    overdue: states.filter((state) => state === "overdue").length,
  };
}
