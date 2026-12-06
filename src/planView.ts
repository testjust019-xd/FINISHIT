import { isTaskBlocked, type ProjectTask } from "./projectTasks";

/** Keeps the user's order, but never lists a task before the one it depends on. */
export function orderRoadmap(tasks: ProjectTask[]): ProjectTask[] {
  const ordered: ProjectTask[] = [];
  const seen = new Set<string>();
  function visit(task: ProjectTask) {
    if (seen.has(task.id)) return;
    seen.add(task.id);
    const dependency = tasks.find((item) => item.id === task.dependsOnTaskId);
    if (dependency) visit(dependency);
    ordered.push(task);
  }
  tasks.forEach(visit);
  return ordered;
}

export function getNextTask(tasks: ProjectTask[]): ProjectTask | undefined {
  return orderRoadmap(tasks).find((task) => !task.done && !isTaskBlocked(task, tasks));
}
