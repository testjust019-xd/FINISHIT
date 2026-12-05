import { useMemo, useState, type FormEvent } from "react";
import { Archive, Check, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";

export type ProjectTask = { id: string; title: string; done: boolean; createdAt: string };
export type ManagedProject = { id: string; name: string; description: string; status: string; createdAt: string; archived?: boolean; tasks?: ProjectTask[] };

export default function ProjectsPage({ projects, onChange, onCreate }: { projects: ManagedProject[]; onChange: (next: ManagedProject[]) => void; onCreate: () => void }) {
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const selected = projects.find((project) => project.id === selectedId) ?? null;
  const visible = useMemo(() => projects.filter((project) => Boolean(project.archived) === showArchived && project.name.toLowerCase().includes(query.toLowerCase())), [projects, query, showArchived]);

  function saveProject(event: FormEvent) {
    event.preventDefault();
    if (!selected || !editName.trim()) return;
    onChange(projects.map((project) => project.id === selected.id ? { ...project, name: editName.trim(), description: editDescription.trim() } : project));
    setEditing(false);
  }
  function addTask(event: FormEvent) {
    event.preventDefault();
    if (!selected || !taskTitle.trim()) return;
    const task: ProjectTask = { id: crypto.randomUUID(), title: taskTitle.trim(), done: false, createdAt: new Date().toISOString() };
    onChange(projects.map((project) => project.id === selected.id ? { ...project, tasks: [...(project.tasks ?? []), task] } : project));
    setTaskTitle("");
  }
  function toggleTask(taskId: string) {
    if (!selected) return;
    onChange(projects.map((project) => project.id === selected.id ? { ...project, tasks: (project.tasks ?? []).map((task) => task.id === taskId ? { ...task, done: !task.done } : task) } : project));
  }
  function deleteTask(taskId: string) {
    if (!selected) return;
    onChange(projects.map((project) => project.id === selected.id ? { ...project, tasks: (project.tasks ?? []).filter((task) => task.id !== taskId) } : project));
  }
  function archiveProject() {
    if (!selected) return;
    onChange(projects.map((project) => project.id === selected.id ? { ...project, archived: !project.archived } : project));
    setSelectedId(null);
  }
  function removeProject() {
    if (!selected || !window.confirm("Delete this project and its tasks permanently?")) return;
    onChange(projects.filter((project) => project.id !== selected.id));
    setSelectedId(null);
  }

  return <section className="page-enter">
    <div className="page-title-row"><div><div className="eyebrow">YOUR WORK</div><h1>Projects<span className="period">.</span></h1><p className="subheading">Organise projects, track tasks and see progress at a glance.</p></div><button className="primary-button" onClick={onCreate}><Plus size={16}/> New project</button></div>
    <div className="toolbar"><div className="search-field"><input aria-label="Search projects" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects..."/></div><div className="project-filters"><button className={showArchived ? "secondary-button" : "secondary-button selected"} onClick={() => setShowArchived(false)}>Active</button><button className={showArchived ? "secondary-button selected" : "secondary-button"} onClick={() => setShowArchived(true)}>Archived</button><span className="result-count">{visible.length} projects</span></div></div>
    {visible.length ? <div className="project-card-grid">{visible.map((project) => {
      const tasks = project.tasks ?? [];
      const done = tasks.filter((task) => task.done).length;
      return <article className="project-card managed-project-card" key={project.id}><div className="project-card-top"><span className="status-tag">{project.archived ? "Archived" : project.status}</span><span className="result-count">{done}/{tasks.length} tasks</span></div><button className="project-open" onClick={() => { setSelectedId(project.id); setEditing(false); }}><h3>{project.name}</h3><p>{project.description || "No description added yet."}</p></button><div className="task-progress"><span style={{ width: tasks.length ? (done / tasks.length * 100) + "%" : "0%" }}/></div><div className="project-card-bottom"><span>Created {new Date(project.createdAt).toLocaleDateString()}</span><button className="text-button" onClick={() => { setSelectedId(project.id); setEditing(false); }}>Manage <Pencil size={13}/></button></div></article>;
    })}</div> : <div className="panel"><div className="empty-state"><b>{query ? "No matching projects" : showArchived ? "No archived projects" : "No projects yet"}</b><p>{query ? "Try another search." : "Create a project to start organising your work."}</p>{!showArchived && <button className="text-button" onClick={onCreate}>Create a project <Plus size={14}/></button>}</div></div>}
    {selected && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedId(null); }}><div className="modal project-detail-modal"><div className="modal-heading"><div><div className="eyebrow">PROJECT WORKSPACE</div><h2>{selected.name}</h2></div><button className="icon-button" onClick={() => setSelectedId(null)} aria-label="Close"><X size={18}/></button></div>
      {editing ? <form onSubmit={saveProject}><label>Project name<input required maxLength={80} value={editName} onChange={(event) => setEditName(event.target.value)}/></label><label>Description<textarea rows={3} maxLength={240} value={editDescription} onChange={(event) => setEditDescription(event.target.value)}/></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setEditing(false)}>Cancel</button><button className="primary-button">Save changes</button></div></form> : <><p className="project-detail-description">{selected.description || "No description yet."}</p><div className="project-detail-actions"><button className="secondary-button" onClick={() => { setEditName(selected.name); setEditDescription(selected.description); setEditing(true); }}><Pencil size={13}/> Edit</button><button className="secondary-button" onClick={archiveProject}>{selected.archived ? <RotateCcw size={13}/> : <Archive size={13}/>} {selected.archived ? "Restore" : "Archive"}</button><button className="secondary-button danger-action" onClick={removeProject}><Trash2 size={13}/> Delete</button></div><div className="task-panel-heading"><div><h3>Tasks</h3><span>{(selected.tasks ?? []).filter((task) => task.done).length} of {(selected.tasks ?? []).length} completed</span></div></div><form className="task-add-form" onSubmit={addTask}><input aria-label="New task" value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} placeholder="Add a task..." maxLength={120}/><button className="primary-button" type="submit" disabled={!taskTitle.trim()}><Plus size={14}/> Add</button></form><div className="managed-task-list">{(selected.tasks ?? []).length ? (selected.tasks ?? []).map((task) => <div className="managed-task" key={task.id}><button className={task.done ? "task-check checked" : "task-check"} onClick={() => toggleTask(task.id)} aria-label={task.done ? "Mark task incomplete" : "Mark task complete"}>{task.done && <Check size={13}/>}</button><span className={task.done ? "task-done" : ""}>{task.title}</span><button className="task-delete" onClick={() => deleteTask(task.id)} aria-label="Delete task"><Trash2 size={14}/></button></div>) : <p className="task-empty">No tasks yet. Add the first next step above.</p>}</div></>}
    </div></div>}
  </section>;
}
