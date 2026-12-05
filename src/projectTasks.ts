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

export function isTaskBlocked(task: ProjectTask, tasks: ProjectTask[]): boolean {
  if (!task.dependsOnTaskId) return false;
  const dependency = tasks.find((candidate) => candidate.id === task.dependsOnTaskId);
  return Boolean(dependency && !dependency.done);
}

export function getTaskProgress(tasks: ProjectTask[]): number {
  if (tasks.length === 0) return 0;
  return Math.round((tasks.filter((task) => task.done).length / tasks.length) * 100);
}

export function getDueState(task: ProjectTask, today = new Date().toISOString().slice(0, 10)): "none" | "overdue" | "today" | "upcoming" {
  if (!task.dueDate || task.done) return "none";
  if (task.dueDate < today) return "overdue";
  if (task.dueDate === today) return "today";
  return "upcoming";
}

export function countCompletedTasks(projects: { tasks?: ProjectTask[] }[]): number {
  return projects.reduce((total, project) => total + (project.tasks ?? []).filter((task) => task.done).length, 0);
}
