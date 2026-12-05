import { useEffect, useState, type ReactNode, type FormEvent } from "react";\nimport BuildControl from "./BuildControl";
import { Activity, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, CircleHelp, Clock3, Command, FolderKanban, Gauge, LayoutDashboard, Menu, MessageSquareText, MoreHorizontal, Plus, Search, Settings2, ShieldCheck, Sparkles, Target, Wifi, WifiOff, X, Zap } from "lucide-react";

type Page = "Overview" | "Projects" | "Build Control" | "Calendar" | "Reminders" | "Agent Center" | "AI Workspace" | "Focus Mode" | "Analytics" | "Settings";
type Project = { id: string; name: string; description: string; status: string; createdAt: string };
const nav = [
  { label: "Overview" as Page, icon: LayoutDashboard, group: "WORKSPACE" },
  { label: "Projects" as Page, icon: FolderKanban, group: "WORKSPACE" },\n  { label: "Build Control" as Page, icon: ShieldCheck, group: "WORKSPACE" },
  { label: "Calendar" as Page, icon: CalendarDays, group: "PLAN" },
  { label: "Reminders" as Page, icon: Bell, group: "PLAN" },
  { label: "Agent Center" as Page, icon: Activity, group: "INTELLIGENCE" },
  { label: "AI Workspace" as Page, icon: MessageSquareText, group: "INTELLIGENCE" },
  { label: "Focus Mode" as Page, icon: Target, group: "PERSONAL" },
  { label: "Analytics" as Page, icon: Gauge, group: "PERSONAL" },
  { label: "Settings" as Page, icon: Settings2, group: "SYSTEM" },
];
const groups = ["WORKSPACE", "PLAN", "INTELLIGENCE", "PERSONAL", "SYSTEM"];
function loadProjects(): Project[] {
  try { return JSON.parse(localStorage.getItem("finishit.projects.v1") || "[]") as Project[]; }
  catch { return []; }
}
function App() {
  const [page, setPage] = useState<Page>("Overview");
  const [projects, setProjects] = useState<Project[]>(loadProjects);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [query, setQuery] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => { localStorage.setItem("finishit.projects.v1", JSON.stringify(projects)); }, [projects]);
  useEffect(() => {
    const on = () => setOnline(true); const off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  function addProject(e: FormEvent) {
    e.preventDefault(); if (!name.trim()) return;
    setProjects((items) => [{ id: crypto.randomUUID(), name: name.trim(), description: description.trim(), status: "Planning", createdAt: new Date().toISOString() }, ...items]);
    setName(""); setDescription(""); setCreating(false); setPage("Projects");
  }
  const today = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const visibleProjects = projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));
  return <div className="app-shell">
    <aside className={mobileNav ? "sidebar sidebar-open" : "sidebar"}>
      <div className="brand"><div className="brand-mark"><Command size={19}/></div><div><strong>FINISHIT</strong><span>PROJECT COMMAND CENTER</span></div><button className="icon-button mobile-close" onClick={() => setMobileNav(false)} aria-label="Close"><X size={18}/></button></div>
      <button className="workspace-switch"><div className="workspace-avatar">F</div><span><b>Personal workspace</b><small>Local environment</small></span><ChevronDown size={15}/></button>
      <nav className="nav-list">{groups.map((group) => <div className="nav-group" key={group}><div className="nav-label">{group}</div>{nav.filter((item) => item.group === group).map(({ label, icon: Icon }) => <button key={label} className={page === label ? "nav-item active" : "nav-item"} onClick={() => { setPage(label); setMobileNav(false); }}><Icon size={17}/><span>{label}</span>{label === "Reminders" && <i className="nav-dot"/>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="storage-card"><div className="storage-icon"><ShieldCheck size={16}/></div><div><b>Your work stays local</b><span>Stored on this device</span></div><span className="local-pulse"/></div><div className="profile-row"><div className="profile-avatar">FD</div><div><b>Workspace owner</b><span>Personal workspace</span></div><MoreHorizontal size={18}/></div></div>
    </aside>
    {mobileNav && <button className="scrim" onClick={() => setMobileNav(false)} aria-label="Close menu"/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={19}/></button><div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><b>{page}</b></div></div><div className="topbar-actions"><div className={online ? "connection-pill is-online" : "connection-pill is-offline"}>{online ? <Wifi size={13}/> : <WifiOff size={13}/>}<span>{online ? "Online" : "Offline"}</span></div><button className="icon-button" aria-label="Help"><CircleHelp size={18}/></button><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">F</div></div></header>
      <div className="content">
        {page === "Overview" && <section className="page-enter">
          <div className="welcome-row"><div><div className="eyebrow">{today.toUpperCase()}</div><h1>Good to see you<span className="period">.</span></h1><p className="subheading">A clear view of what matters. Let's move things forward.</p></div><button className="primary-button" onClick={() => setCreating(true)}><Plus size={16}/> New project</button></div>
          <div className="stat-grid"><Stat label="Active projects" value={String(projects.length)} note="Across your workspace" icon={<FolderKanban size={17}/>}/><Stat label="Tasks completed" value="—" note="Task tracking is next" icon={<Check size={17}/>}/><Stat label="Upcoming deadlines" value="0" note="Nothing scheduled yet" icon={<CalendarDays size={17}/>}/><Stat label="Connected agents" value="0" note="No agents configured" icon={<Zap size={17}/>}/></div>
          <div className="section-grid"><div className="panel"><div className="panel-heading"><div><h2>Your projects</h2><p>Everything you're moving forward</p></div><button className="text-button" onClick={() => setPage("Projects")}>View all <ArrowUpRight size={14}/></button></div>{projects.length === 0 ? <Empty icon={<FolderKanban size={21}/>} title="Your next finished project starts here" body="Create a project to give your ideas a home, a plan and a clear next step." action="Create your first project" onAction={() => setCreating(true)}/> : <div className="project-list">{projects.slice(0, 4).map((p) => <button className="project-row" key={p.id} onClick={() => setPage("Projects")}><div className="project-symbol"><FolderKanban size={17}/></div><div className="project-info"><b>{p.name}</b><span>{p.description || "No description yet"}</span></div><span className="status-tag">{p.status}</span><ArrowUpRight size={15}/></button>)}</div>}</div>
            <div className="panel"><div className="panel-heading"><div><h2>Daily briefing</h2><p>Your day, without the noise</p></div><div className="briefing-icon"><Sparkles size={17}/></div></div><div className="briefing-empty"><div className="briefing-orbit"><Clock3 size={20}/></div><b>Space to make progress</b><span>Your priorities and upcoming deadlines will appear here as you add project tasks.</span></div><div className="briefing-footer"><span><i className="tiny-dot"/> Local data only</span><span>Updates as you work</span></div></div></div>
          <div className="bottom-grid"><div className="panel"><div className="panel-heading"><div><h2>Coming up</h2><p>Your next milestones and reminders</p></div><button className="icon-button" onClick={() => setPage("Calendar")} aria-label="Open calendar"><ArrowUpRight size={17}/></button></div><Empty compact icon={<CalendarDays size={19}/>} title="Your calendar is clear" body="Add a milestone or reminder to start planning." action="Open calendar" onAction={() => setPage("Calendar")}/></div><div className="panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>A timeline of your work</p></div><Activity size={17}/></div><div className="activity-empty"><div className="activity-node"><Plus size={12}/></div><div><b>Your workspace is ready</b><span>Project activity will show up here.</span></div></div></div></div>
        </section>}
        {page === "Build Control" && <BuildControl />}\n        {page === "Projects" && <section className="page-enter"><div className="page-title-row"><div><div className="eyebrow">YOUR WORK</div><h1>Projects<span className="period">.</span></h1><p className="subheading">A home for every idea you intend to finish.</p></div><button className="primary-button" onClick={() => setCreating(true)}><Plus size={16}/> New project</button></div><div className="toolbar"><div className="search-field"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects..."/></div><span className="result-count">{visibleProjects.length} projects</span></div>{visibleProjects.length ? <div className="project-card-grid">{visibleProjects.map((p) => <article className="project-card" key={p.id}><div className="project-card-top"><div className="project-symbol"><FolderKanban size={18}/></div><span className="status-tag">{p.status}</span></div><h3>{p.name}</h3><p>{p.description || "No description added yet."}</p><div className="project-card-bottom"><span>Created {new Date(p.createdAt).toLocaleDateString()}</span><ArrowUpRight size={16}/></div></article>)}</div> : <div className="panel"><Empty icon={<FolderKanban size={21}/>} title={query ? "No matching projects" : "No projects yet"} body={query ? "Try another search term." : "Start with one project. You can refine the plan as your idea becomes clearer."} action={query ? undefined : "Create a project"} onAction={() => setCreating(true)}/></div>}</section>}
        {page !== "Overview" && page !== "Projects" && <section className="page-enter"><div className="eyebrow">FINISHIT WORKSPACE</div><h1>{page}<span className="period">.</span></h1><p className="subheading">{descriptionFor(page)}</p><div className="panel coming-panel"><div className="coming-icon"><Sparkles size={20}/></div><h2>This workspace is being prepared</h2><p>We're building this area in small, testable steps. Your project data stays on this device while the core experience takes shape.</p><div className="coming-meta"><i className="tiny-dot"/> Planned for the V1 build</div></div></section>}
      </div>
      <footer className="app-footer"><span>FINISHIT <i>/</i> LOCAL WORKSPACE</span><span>Built to finish what matters.</span></footer>
    </main>
    {creating && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setCreating(false); }}><form className="modal" onSubmit={addProject}><div className="modal-heading"><div><div className="eyebrow">NEW WORKSPACE ITEM</div><h2>Create a project</h2></div><button type="button" className="icon-button" onClick={() => setCreating(false)} aria-label="Close"><X size={18}/></button></div><label>Project name<input autoFocus required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="What are you building?"/></label><label>Description <span className="optional">(optional)</span><textarea maxLength={240} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A short note about the outcome you want..." rows={3}/></label><div className="modal-note"><ShieldCheck size={15}/> Saved locally on this device.</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setCreating(false)}>Cancel</button><button type="submit" className="primary-button"><Plus size={15}/> Create project</button></div></form></div>}
  </div>;
}
function Stat({ label, value, note, icon }: { label: string; value: string; note: string; icon: ReactNode }) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className="stat-icon">{icon}</div></div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>; }
function Empty({ icon, title, body, action, onAction, compact = false }: { icon: ReactNode; title: string; body: string; action?: string; onAction?: () => void; compact?: boolean }) { return <div className={compact ? "empty-state compact" : "empty-state"}><div className="empty-icon">{icon}</div><b>{title}</b><p>{body}</p>{action && <button className="text-button" onClick={onAction}>{action} <ArrowUpRight size={14}/></button>}</div>; }
function descriptionFor(page: Page) {
  const values: Partial<Record<Page, string>> = { "Build Control": "Build through non-blocking defects, stop for blockers, and reserve a dedicated correction session.", Calendar: "See your milestones, deadlines and planned work in one place.", Reminders: "Keep important follow-ups visible without relying on memory.", "Agent Center": "Manage the external agents that help move your projects forward.", "AI Workspace": "Think through ideas, clarify requirements and shape a blueprint.", "Focus Mode": "Give one important task your full attention.", Analytics: "Understand progress through real project activity, not vanity metrics.", Settings: "Control your local workspace, data and preferences." };
  return values[page] || "Your workspace.";
}
export default App;
