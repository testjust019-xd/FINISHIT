import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, Check, CircleDot, Clock3, Plus, ShieldAlert, Wrench } from "lucide-react";

type Severity = "blocking" | "deferred";
type IssueStatus = "open" | "resolved";
export type BuildIssue = {
  id: string;
  title: string;
  detail: string;
  severity: Severity;
  status: IssueStatus;
  createdAt: string;
  resolvedAt?: string;
};

export const STORAGE_KEY = "finishit.build-issues.v1";

export function readIssues(): BuildIssue[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as BuildIssue[] : [];
  } catch {
    return [];
  }
}

/**
 * FINISHIT's build rule:
 * - A blocking issue pauses the affected work and must be handled immediately.
 * - A non-blocking issue is recorded and deferred to the dedicated correction session.
 */
export function classifyBuildIssue(severity: Severity): "pause" | "defer" {
  return severity === "blocking" ? "pause" : "defer";
}

export default function BuildControl() {
  const [issues, setIssues] = useState<BuildIssue[]>(readIssues);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [severity, setSeverity] = useState<Severity>("deferred");
  const [showForm, setShowForm] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(issues));
  }, [issues]);

  const openIssues = useMemo(() => issues.filter((issue) => issue.status === "open"), [issues]);
  const blockingIssues = openIssues.filter((issue) => issue.severity === "blocking");
  const deferredIssues = openIssues.filter((issue) => issue.severity === "deferred");
  const resolvedIssues = issues.filter((issue) => issue.status === "resolved");

  function addIssue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    const issue: BuildIssue = {
      id: crypto.randomUUID(),
      title: title.trim(),
      detail: detail.trim(),
      severity,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    setIssues((current) => [issue, ...current]);
    setTitle("");
    setDetail("");
    setSeverity("deferred");
    setShowForm(false);
    if (issue.severity === "deferred") setReviewMode(false);
  }

  function resolveIssue(id: string) {
    setIssues((current) => current.map((issue) =>
      issue.id === id ? { ...issue, status: "resolved", resolvedAt: new Date().toISOString() } : issue,
    ));
  }

  function reopenIssue(id: string) {
    setIssues((current) => current.map((issue) =>
      issue.id === id ? { ...issue, status: "open", resolvedAt: undefined } : issue,
    ));
  }

  const reviewReady = deferredIssues.length > 0 && blockingIssues.length === 0;

  return (
    <section className="page-enter build-control-page">
      <div className="page-title-row">
        <div>
          <div className="eyebrow">EXECUTION GOVERNANCE</div>
          <h1>Build control<span className="period">.</span></h1>
          <p className="subheading">Keep building when it is safe. Stop only when a problem blocks progress.</p>
        </div>
        <button className="primary-button" onClick={() => setShowForm((value) => !value)}>
          <Plus size={16} /> Log an issue
        </button>
      </div>

      <div className="build-rule-banner">
        <div className="build-rule-icon"><ShieldAlert size={19} /></div>
        <div>
          <b>Build first. Correct in a dedicated session.</b>
          <p>Non-blocking bugs are recorded and queued. A blocking bug pauses the affected work and is handled immediately.</p>
        </div>
      </div>

      <div className="stat-grid build-stats">
        <div className="stat-card"><div className="stat-top"><span>Open issues</span><div className="stat-icon"><CircleDot size={17}/></div></div><div className="stat-value">{openIssues.length}</div><div className="stat-note">All recorded issues</div></div>
        <div className="stat-card"><div className="stat-top"><span>Blocking</span><div className="stat-icon blocker"><AlertTriangle size={17}/></div></div><div className="stat-value">{blockingIssues.length}</div><div className="stat-note">Must be handled now</div></div>
        <div className="stat-card"><div className="stat-top"><span>Deferred</span><div className="stat-icon"><Clock3 size={17}/></div></div><div className="stat-value">{deferredIssues.length}</div><div className="stat-note">For the correction session</div></div>
        <div className="stat-card"><div className="stat-top"><span>Resolved</span><div className="stat-icon resolved"><Check size={17}/></div></div><div className="stat-value">{resolvedIssues.length}</div><div className="stat-note">Closed issues</div></div>
      </div>

      {blockingIssues.length > 0 && <div className="blocker-alert"><AlertTriangle size={17}/><div><b>Execution paused for a blocker</b><span>{blockingIssues.length} blocking issue(s) need attention before the affected work continues.</span></div></div>}

      {showForm && <form className="panel issue-form" onSubmit={addIssue}>
        <div className="panel-heading"><div><h2>Record an issue</h2><p>Capture it without losing the current build context.</p></div></div>
        <label>Short description<input required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What went wrong?"/></label>
        <label>Details <span className="optional">(optional)</span><textarea rows={3} maxLength={1000} value={detail} onChange={(event) => setDetail(event.target.value)} placeholder="What were you doing, and what did you expect?"/></label>
        <label>Impact<select value={severity} onChange={(event) => setSeverity(event.target.value as Severity)}><option value="deferred">Non-blocking — defer to correction session</option><option value="blocking">Blocking — pause affected work</option></select></label>
        <div className="issue-form-footer"><span className="local-note"><ShieldAlert size={14}/> Saved in this browser</span><div><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button><button className="primary-button" type="submit">Save issue</button></div></div>
      </form>}

      <div className="issue-section-heading"><div><h2>Correction queue</h2><p>Non-blocking issues to address after the build phase.</p></div><button className={reviewMode ? "secondary-button selected" : "secondary-button"} disabled={!reviewReady && !reviewMode} onClick={() => setReviewMode((value) => !value)}><Wrench size={14}/>{reviewMode ? "Exit review" : "Start correction session"}</button></div>

      {reviewMode && <div className="review-session"><Wrench size={17}/><div><b>Correction session active</b><span>Work through the deferred queue, verify each fix, then mark it resolved. This does not run code fixes automatically.</span></div></div>}

      {deferredIssues.length === 0 ? <div className="panel"><div className="empty-state compact"><div className="empty-icon"><Check size={20}/></div><b>No deferred issues</b><p>Non-blocking bugs recorded during development will appear here for the dedicated correction session.</p></div></div> : <div className="issue-list">{deferredIssues.map((issue) => <IssueRow key={issue.id} issue={issue} onResolve={resolveIssue}/>)}</div>}

      {blockingIssues.length > 0 && <><div className="issue-section-heading blocker-heading"><div><h2>Blocking issues</h2><p>These stop the affected work until resolved.</p></div></div><div className="issue-list">{blockingIssues.map((issue) => <IssueRow key={issue.id} issue={issue} onResolve={resolveIssue}/>)}</div></>}

      {resolvedIssues.length > 0 && <details className="resolved-disclosure"><summary>Resolved issues ({resolvedIssues.length})</summary><div className="issue-list">{resolvedIssues.map((issue) => <IssueRow key={issue.id} issue={issue} onResolve={reopenIssue} resolved/>)}</div></details>}
    </section>
  );
}

function IssueRow({ issue, onResolve, resolved = false }: { issue: BuildIssue; onResolve: (id: string) => void; resolved?: boolean }) {
  return <article className={resolved ? "issue-row issue-resolved" : "issue-row"}>
    <div className={issue.severity === "blocking" ? "issue-marker blocker" : "issue-marker"}>{issue.severity === "blocking" ? <AlertTriangle size={16}/> : <Clock3 size={16}/>}</div>
    <div className="issue-content"><div className="issue-title-line"><b>{issue.title}</b><span className={issue.severity === "blocking" ? "issue-tag blocker-tag" : "issue-tag"}>{issue.severity === "blocking" ? "Blocking" : "Deferred"}</span></div>{issue.detail && <p>{issue.detail}</p>}<span className="issue-date">Logged {new Date(issue.createdAt).toLocaleString()}</span></div>
    <button className={resolved ? "text-button" : "resolve-button"} onClick={() => onResolve(issue.id)}>{resolved ? "Reopen" : <><Check size={14}/> Resolve</>}</button>
  </article>;
}
