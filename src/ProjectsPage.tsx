import { useMemo, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import AiPanel from "./AiPanel";
import PlanScreen from "./PlanScreen";
import CodeScreen from "./CodeScreen";
import type { ChatMessage } from "./ai";
import { Archive, Check, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { getDueState, getTaskProgress, isTaskBlocked, type Milestone, type ProjectTask, type TaskPriority } from "./projectTasks";
import Milestones from "./Milestones";
import V1Panel from "./V1Panel";
import type { Report } from "./v1";
import "./project-tasks.css";

export type { ProjectTask } from "./projectTasks";
export type ManagedProject = { id: string; name: string; description: string; status: string; createdAt: string; archived?: boolean; tasks?: ProjectTask[]; milestones?: Milestone[]; notes?: string; plan?: string; lockedAt?: string; publishedAt?: string; reports?: Report[]; chat?: ChatMessage[]; criteria?: string; codeRoot?: string };

export default function ProjectsPage({ projects, onChange, onCreate }: { projects: ManagedProject[]; onChange: Dispatch<SetStateAction<ManagedProject[]>>; onCreate: () => void }) {
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskDependency, setTaskDependency] = useState("");
  const [planOpen, setPlanOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const selected = projects.find((project) => project.id === selectedId) ?? null;
  const selectedTasks = selected?.tasks ?? [];
  const visible = useMemo(() => projects.filter((project) => Boolean(project.archived) === showArchived && project.name.toLowerCase().includes(query.toLowerCase())), [projects, query, showArchived]);

  function saveProject(event: FormEvent) {
    event.preventDefault();
    if (!selected || !editName.trim()) return;
    onChange(projects.map((project) => project.id === selected.id ? { ...project, name: editName.trim(), description: editDescription.trim() } : project));
    setEditing(false);
  }
  function addTask(event: FormEvent) {
    event.preventDefault();
    if (!selected || selected.lockedAt || !taskTitle.trim()) return;
    const task: ProjectTask = {
      id: crypto.randomUUID(),
      title: taskTitle.trim(),
      done: false,
      createdAt: new Date().toISOString(),
      priority: taskPriority,
      ...(taskDueDate ? { dueDate: taskDueDate } : {}),
      ...(taskDependency ? { dependsOnTaskId: taskDependency } : {}),
    };
    onChange(projects.map((project) => project.id === selected.id ? { ...project, tasks: [...(project.tasks ?? []), task] } : project));
    setTaskTitle("");
    setTaskDueDate("");
    setTaskDependency("");
    setTaskPriority("medium");
  }
  function toggleTask(taskId: string) {
    if (!selected) return;
    const task = selectedTasks.find((item) => item.id === taskId);
    if (!task) return;
    if (!task.done && isTaskBlocked(task, selectedTasks)) {
      window.alert("Complete the prerequisite task before completing this one.");
      return;
    }
    if (task.done && selectedTasks.some((item) => item.done && item.dependsOnTaskId === taskId)) {
      window.alert("Reopen dependent tasks before reopening this prerequisite.");
      return;
    }
    onChange(projects.map((project) => project.id === selected.id ? { ...project, tasks: (project.tasks ?? []).map((item) => item.id === taskId ? { ...item, done: !item.done } : item) } : project));
  }
  function deleteTask(taskId: string) {
    if (!selected || selected.lockedAt) return;
    onChange(projects.map((project) => project.id === selected.id ? { ...project, tasks: (project.tasks ?? []).filter((task) => task.id !== taskId).map((task) => task.dependsOnTaskId === taskId ? { ...task, dependsOnTaskId: undefined } : task) } : project));
  }
  function archiveProject() {
    if (!selected) return;
    onChange(projects.map((project) => project.id === selected.id ? { ...project, archived: !project.archived } : project));
    setSelectedId(null);
  }
  function removeProject() {
    if (!selected || !window.confirm("Delete this project, its tasks and milestones permanently?")) return;
    onChange(projects.filter((project) => project.id !== selected.id));
    setSelectedId(null);
  }

  return <section className="page-enter">
    <div className="page-title-row"><div><div className="eyebrow">YOUR WORK</div><h1>Projects<span className="period">.</span></h1><p className="subheading">Organise projects, track tasks and see progress at a glance.</p></div><button className="primary-button" onClick={onCreate}><Plus size={16}/> New project</button></div>
    <div className="toolbar"><div className="search-field"><input aria-label="Search projects" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects..."/></div><div className="project-filters"><button className={showArchived ? "secondary-button" : "secondary-button selected"} onClick={() => setShowArchived(false)}>Active</button><button className={showArchived ? "secondary-button selected" : "secondary-button"} onClick={() => setShowArchived(true)}>Archived</button><span className="result-count">{visible.length} projects</span></div></div>
    {visible.length ? <div className="project-card-grid">{visible.map((project) => {
      const tasks = project.tasks ?? [];
      const done = tasks.filter((task) => task.done).length;
      return <article className="project-card managed-project-card" key={project.id}><div className="project-card-top"><span className="status-tag">{project.archived ? "Archived" : project.status}</span><span className="result-count">{done}/{tasks.length} tasks</span></div><button className="project-open" onClick={() => { setSelectedId(project.id); setEditing(false); }}><h3>{project.name}</h3><p>{project.description || "No description added yet."}</p></button><div className="task-progress"><span style={{ width: getTaskProgress(tasks) + "%" }}/></div><div className="project-card-bottom"><span>Created {new Date(project.createdAt).toLocaleDateString()}</span><button className="text-button" onClick={() => { setSelectedId(project.id); setEditing(false); }}>Manage <Pencil size={13}/></button></div></article>;
    })}</div> : <div className="panel"><div className="empty-state"><b>{query ? "No matching projects" : showArchived ? "No archived projects" : "No projects yet"}</b><p>{query ? "Try another search." : "Create a project to start organising your work."}</p>{!showArchived && <button className="text-button" onClick={onCreate}>Create a project <Plus size={14}/></button>}</div></div>}
    {selected && codeOpen && <CodeScreen project={selected} onUpdate={(change) => onChange((current) => current.map((project) => project.id === selected.id ? change(project) : project))} onSetRoot={(codeRoot) => onChange((current) => current.map((project) => project.id === selected.id ? { ...project, codeRoot } : project))} onClose={() => setCodeOpen(false)}/>}
    {selected && planOpen && <PlanScreen project={selected} onClose={() => setPlanOpen(false)}/>}
    {selected && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedId(null); }}><div className="modal project-detail-modal"><div className="modal-heading"><div><div className="eyebrow">PROJECT WORKSPACE</div><h2>{selected.name}</h2></div><button className="icon-button" onClick={() => setSelectedId(null)} aria-label="Close"><X size={18}/></button></div>
      {editing ? <form onSubmit={saveProject}><label>Project name<input required maxLength={80} value={editName} onChange={(event) => setEditName(event.target.value)}/></label><label>Description<textarea rows={3} maxLength={240} value={editDescription} onChange={(event) => setEditDescription(event.target.value)}/></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setEditing(false)}>Cancel</button><button className="primary-button">Save changes</button></div></form> : <><p className="project-detail-description">{selected.description || "No description yet."}</p><div className="project-detail-actions"><button className="primary-button open-plan" onClick={() => setPlanOpen(true)}>Open plan</button><button className="secondary-button open-code" onClick={() => setCodeOpen(true)}>Open code</button><button className="secondary-button" onClick={() => { setEditName(selected.name); setEditDescription(selected.description); setEditing(true); }}><Pencil size={13}/> Edit</button><button className="secondary-button" onClick={archiveProject}>{selected.archived ? <RotateCcw size={13}/> : <Archive size={13}/>} {selected.archived ? "Restore" : "Archive"}</button><button className="secondary-button danger-action" onClick={removeProject}><Trash2 size={13}/> Delete</button></div>
        <AiPanel key={"ai" + selected.id} project={selected} onUpdate={(change) => onChange((current) => current.map((project) => project.id === selected.id ? change(project) : project))}/>
        <V1Panel key={"v1" + selected.id} project={selected} onChange={(next) => onChange(projects.map((project) => project.id === next.id ? next : project))}/>
        <Milestones key={selected.id} milestones={selected.milestones ?? []} onChange={(milestones) => onChange(projects.map((project) => project.id === selected.id ? { ...project, milestones } : project))}/>
        <div className="task-panel-heading"><div><h3>Tasks</h3><span>{selectedTasks.filter((task) => task.done).length} of {selectedTasks.length} completed · {getTaskProgress(selectedTasks)}%</span></div></div>
        {selected.lockedAt ? <p className="task-empty">The V1 task list is locked. Record anything new above.</p> : <form className="task-add-form task-add-form-expanded" onSubmit={addTask}>
          <input aria-label="New task" value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} placeholder="Add a task..." maxLength={120}/>
          <div className="task-options">
            <label>Priority<select aria-label="Task priority" value={taskPriority} onChange={(event) => setTaskPriority(event.target.value as TaskPriority)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
            <label>Due date<input aria-label="Task due date" type="date" value={taskDueDate} onChange={(event) => setTaskDueDate(event.target.value)}/></label>
            <label>Depends on<select aria-label="Task dependency" value={taskDependency} onChange={(event) => setTaskDependency(event.target.value)}><option value="">No dependency</option>{selectedTasks.filter((task) => !task.done).map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}</select></label>
          </div>
          <button className="primary-button" type="submit" disabled={!taskTitle.trim()}><Plus size={14}/> Add task</button>
        </form>}
        <div className="managed-task-list">{selectedTasks.length ? selectedTasks.map((task) => {
          const blocked = isTaskBlocked(task, selectedTasks);
          const dependency = selectedTasks.find((item) => item.id === task.dependsOnTaskId);
          const dueState = getDueState(task);
          return <div className={`managed-task managed-task-detailed ${task.done ? "is-done" : ""}`} key={task.id}>
            <button className={task.done ? "task-check checked" : "task-check"} onClick={() => toggleTask(task.id)} aria-label={task.done ? "Mark task incomplete" : "Mark task complete"}>{task.done && <Check size={13}/>}</button>
            <div className="managed-task-main"><span className={task.done ? "task-done" : ""}>{task.title}</span><div className="task-meta">
              <span className={`priority-chip priority-${task.priority ?? "medium"}`}>{task.priority ?? "medium"} priority</span>
              {task.dueDate && <span className={`due-chip due-${dueState}`}>{dueState === "overdue" ? "Overdue · " : dueState === "today" ? "Due today · " : "Due · "}{new Date(task.dueDate + "T00:00:00").toLocaleDateString()}</span>}
              {dependency && <span className={blocked ? "dependency-chip is-blocked" : "dependency-chip"}>{blocked ? "Blocked by" : "Depends on"}: {dependency.title}</span>}
            </div></div>
            {!selected.lockedAt && <button className="task-delete" onClick={() => deleteTask(task.id)} aria-label="Delete task"><Trash2 size={14}/></button>}
          </div>;
        }) : <p className="task-empty">No tasks yet. Add the first next step above.</p>}</div>
      </>}
    </div></div>}
  </section>;
}
