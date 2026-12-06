import { useState, type FormEvent } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { readIssues } from "./BuildControl";
import type { ManagedProject } from "./ProjectsPage";
import { canLockV1, getV1Remaining, lockV1, publishV1, unlockV1, type Report, type ReportKind } from "./v1";
import "./v1.css";

const LABELS: Record<ReportKind, string> = { idea: "New idea", minor: "Minor bug", blocker: "Blocking bug" };

export default function V1Panel({ project, onChange }: { project: ManagedProject; onChange: (next: ManagedProject) => void }) {
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<ReportKind>("idea");
  const reports = project.reports ?? [];
  const blockers = reports.filter((report) => report.kind === "blocker");
  const later = reports.filter((report) => report.kind !== "blocker");
  const globalBlockers = readIssues().filter((issue) => issue.status === "open" && issue.severity === "blocking").length;
  const remaining = getV1Remaining(project, globalBlockers);
  const locked = Boolean(project.lockedAt);

  function addReport(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    const report: Report = { id: crypto.randomUUID(), title: title.trim(), kind, done: false, createdAt: new Date().toISOString() };
    onChange({ ...project, reports: [...reports, report] });
    setTitle("");
  }
  const toggle = (id: string) => onChange({ ...project, reports: reports.map((report) => report.id === id ? { ...report, done: !report.done } : report) });
  const remove = (id: string) => onChange({ ...project, reports: reports.filter((report) => report.id !== id) });

  const list = (items: Report[]) => <div className="managed-task-list">{items.map((report) => <div className="managed-task" key={report.id}>
    <button className={report.done ? "task-check checked" : "task-check"} onClick={() => toggle(report.id)} aria-label={report.done ? "Reopen report" : "Mark report done"}>{report.done && <Check size={13}/>}</button>
    <span className={report.done ? "task-done" : ""}>{LABELS[report.kind]}: {report.title}</span>
    <button className="task-delete" onClick={() => remove(report.id)} aria-label="Delete report"><Trash2 size={14}/></button>
  </div>)}</div>;

  return <div className="v1-panel">
    <div className="task-panel-heading"><div><h3>Discussion and V1 plan</h3><span>{locked ? "Plan locked" : "Discuss, write the plan, add tasks, then lock"}</span></div></div>
    <label>Discussion notes<textarea rows={4} value={project.notes ?? ""} onChange={(event) => onChange({ ...project, notes: event.target.value })} placeholder="The idea, questions, decisions..."/></label>
    <label>V1 plan<textarea rows={5} readOnly={locked} value={project.plan ?? ""} onChange={(event) => onChange({ ...project, plan: event.target.value })} placeholder="What must work for V1 to ship?"/></label>

    <label>Success criteria (one per line)<textarea rows={3} readOnly={locked} value={project.criteria ?? ""} onChange={(event) => onChange({ ...project, criteria: event.target.value })} placeholder="How do you know it works?"/></label>

    <div className={project.publishedAt || (locked && !remaining.length) ? "v1-status is-ready" : "v1-status"} role="status">
      {project.publishedAt ? <><b>V1 published</b><span>Marked on {new Date(project.publishedAt).toLocaleDateString()}. Next ideas belong to V2.</span></>
        : locked && !remaining.length ? <><b>V1 ready to publish</b><span>All tasks are done and no blocker is open. Publish it, then mark it here.</span><button className="primary-button" onClick={() => onChange(publishV1(project, globalBlockers))}>Mark V1 as published</button></>
        : <><b>{locked ? "V1 locked" : "V1 not locked"}</b><span>Remaining: {remaining.join(", ")}.</span></>}
      {!locked && <><button className="primary-button" disabled={!canLockV1(project)} onClick={() => { if (window.confirm("Lock the V1? No task can be added or removed afterwards without unlocking.")) onChange(lockV1(project)); }}>Lock V1</button>{!canLockV1(project) && <span>Write the plan and add at least one task first.</span>}</>}
      {locked && !project.publishedAt && <button className="text-button" onClick={() => { if (window.confirm("Unlock and change the V1 scope? This is how a project drifts.")) onChange(unlockV1(project)); }}>Unlock V1</button>}
    </div>

    <div className="task-panel-heading"><div><h3>Bugs and new ideas</h3><span>Ideas and minor bugs go to V2. Only blockers stop V1.</span></div></div>
    <form className="v1-report-form" onSubmit={addReport}>
      <input aria-label="Report title" placeholder="What came up?" maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)}/>
      <select aria-label="Report type" value={kind} onChange={(event) => setKind(event.target.value as ReportKind)}>{(Object.keys(LABELS) as ReportKind[]).map((key) => <option key={key} value={key}>{LABELS[key]}</option>)}</select>
      <button className="primary-button" type="submit" disabled={!title.trim()}><Plus size={14}/> Record</button>
    </form>
    {blockers.length > 0 && <><h4>Blockers</h4>{list(blockers)}</>}
    {later.length > 0 && <><h4>V2 list ({later.length})</h4>{list(later)}</>}
  </div>;
}
