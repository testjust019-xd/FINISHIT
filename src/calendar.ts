import type { ManagedProject } from "./ProjectsPage";
import { toLocalDate } from "./projectTasks";

export type CalendarItem = { id: string; kind: "task" | "milestone"; title: string; date: string; done: boolean; projectName: string };

/** Dated tasks and milestones of active projects, sorted by date. */
export function getCalendarItems(projects: ManagedProject[]): CalendarItem[] {
  return projects.filter((project) => !project.archived).flatMap((project) => [
    ...(project.milestones ?? []).map((item): CalendarItem => ({ id: item.id, kind: "milestone", title: item.title, date: item.dueDate, done: item.done, projectName: project.name })),
    ...(project.tasks ?? []).flatMap((task): CalendarItem[] => task.dueDate ? [{ id: task.id, kind: "task", title: task.title, date: task.dueDate, done: task.done, projectName: project.name }] : []),
  ]).sort((a, b) => a.date.localeCompare(b.date));
}

/** Weeks start on Monday; null marks a cell outside the month. */
export function getMonthCells(year: number, month: number): (string | null)[] {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = Array(offset).fill(null);
  for (let day = 1; day <= length; day++) cells.push(toLocalDate(new Date(year, month, day)));
  while (cells.length % 7) cells.push(null);
  return cells;
}
