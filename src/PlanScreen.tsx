import { X } from "lucide-react";
import { getNextTask, orderRoadmap } from "./planView";
import type { ManagedProject } from "./ProjectsPage";
import { getDueState, getTaskProgress, isTaskBlocked } from "./projectTasks";
import "./plan.css";

const formatDate = (date: string) => new Date(date + "T00:00:00").toLocaleDateString("en", { month: "short", day: "numeric" });

export default function PlanScreen({ project, onClose }: { project: ManagedProject; onClose: () => void }) {
  const tasks = project.tasks ?? [];
  const roadmap = orderRoadmap(tasks);
  const next = getNextTask(tasks);
  const done = tasks.filter((task) => task.done).length;
  const progress = getTaskProgress(tasks);
  const criteria = (project.criteria ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
  const milestones = [...(project.milestones ?? [])].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const later = (project.reports ?? []).filter((report) => report.kind !== "blocker" && !report.done);
  const blockers = (project.reports ?? []).filter((report) => report.kind === "blocker" && !report.done);

  return <div className="plan-screen" role="dialog" aria-modal="true" aria-label={"Plan of " + project.name}>
    <div className="plan-inner">
      <header className="plan-header"><div><div className="eyebrow">PROJECT PLAN</div><h1>{project.name}</h1><span className="status-tag">{project.status}</span></div><button className="icon-button" onClick={onClose} aria-label="Close plan"><X size={20}/></button></header>
      <section className="plan-card">
        <div className="plan-progress-label"><b>{progress}%</b><span>{done} of {tasks.length} tasks done</span></div>
        <div className="plan-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{ width: progress + "%" }}/></div>
        {next && <div className="plan-next"><span>NEXT TASK</span><b>{next.title}</b></div>}
      </section>
      {blockers.length > 0 && <section className="plan-card plan-blockers"><h2>Blocking bugs</h2><ul>{blockers.map((report) => <li key={report.id}>{report.title}</li>)}</ul></section>}
      <section className="plan-card"><h2>Objective</h2><p className="plan-objective">{project.plan?.trim() || "No plan yet. Write it in the project, or use Generate plan."}</p>
        {criteria.length > 0 && <><h2>Success criteria</h2><ul>{criteria.map((line, index) => <li key={index}>{line}</li>)}</ul></>}
      </section>
      <section className="plan-card"><h2>Roadmap</h2>
        {roadmap.length ? <ol className="plan-roadmap">{roadmap.map((task, index) => {
          const blocked = !task.done && isTaskBlocked(task, tasks);
          const due = getDueState(task);
          const dependency = tasks.find((item) => item.id === task.dependsOnTaskId);
          return <li key={task.id} className={task.done ? "is-done" : task.id === next?.id ? "is-next" : blocked ? "is-blocked" : ""}>
            <span className="plan-step">{task.done ? "✓" : index + 1}</span>
            <div><b>{task.title}</b><small>{[task.done ? "Done" : blocked ? "Blocked by " + dependency?.title : "To do", (task.priority ?? "medium") + " priority", task.dueDate && (due === "overdue" ? "overdue " : "due ") + formatDate(task.dueDate)].filter(Boolean).join(" · ")}</small></div>
          </li>;
        })}</ol> : <p>No tasks yet.</p>}
      </section>
      {milestones.length > 0 && <section className="plan-card"><h2>Milestones</h2><ul className="plan-milestones">{milestones.map((item) => <li key={item.id} className={item.done ? "is-done" : ""}><span>{formatDate(item.dueDate)}</span><b>{item.title}</b></li>)}</ul></section>}
      {later.length > 0 && <section className="plan-card"><h2>For later</h2><ul>{later.map((report) => <li key={report.id}>{report.title}</li>)}</ul></section>}
    </div>
  </div>;
}
