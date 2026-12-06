import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { askAi } from "./ai";
import { AGENT_LIMITS, runAgent } from "./agent";
import { buildCodeMessages, codeApi, fitsContext, parseCodeReply, reviewChanges, type CodeChange, type Reviewed, type TreeEntry } from "./code";
import DiffView from "./DiffView";
import type { ManagedProject } from "./ProjectsPage";
import "./code.css";

type Proposal = { explanation: string; changes: Reviewed[]; ignored: string[] };
type Applied = { commit: string | null; files: { path: string; existed: boolean }[] };

export default function CodeScreen({ project, onSetRoot, onUpdate, onClose }: { project: ManagedProject; onSetRoot: (root: string) => void; onUpdate: (change: (current: ManagedProject) => ManagedProject) => void; onClose: () => void }) {
  const root = project.codeRoot ?? "";
  const [rootInput, setRootInput] = useState(root);
  const [tree, setTree] = useState<{ entries: TreeEntry[]; truncated: boolean } | null>(null);
  const [repo, setRepo] = useState<boolean | null>(null);
  const [aiReady, setAiReady] = useState(false);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState("");
  const [pinned, setPinned] = useState<string[]>([]);
  const [request, setRequest] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [applied, setApplied] = useState<Applied | null>(null);
  const [agentTask, setAgentTask] = useState("");
  const [agentNote, setAgentNote] = useState("");
  const [agentRunning, setAgentRunning] = useState(false);
  const [agentLog, setAgentLog] = useState<string[]>([]);
  const [agentUsed, setAgentUsed] = useState<{ id: string; title: string } | null>(null);
  const [report, setReport] = useState("");
  const stopper = useRef<AbortController | null>(null);
  const openTasks = (project.tasks ?? []).filter((task) => !task.done);
  const dirty = openPath !== null && content !== saved;

  const refresh = useCallback(async () => {
    if (!root) { setTree(null); setRepo(null); return; }
    try {
      const [listing, status] = await Promise.all([codeApi<{ entries: TreeEntry[]; truncated: boolean }>("tree", { root }), codeApi<{ repo: boolean }>("status", { root })]);
      setTree(listing);
      setRepo(status.repo);
      setError("");
    } catch (failure) {
      setTree(null);
      setError(failure instanceof Error ? failure.message : "Could not open this folder.");
    }
  }, [root]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { fetch("/api/ai/status").then((response) => response.json()).then((data: { configured?: boolean }) => setAiReady(Boolean(data.configured))).catch(() => setAiReady(false)); }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  const readFile = (path: string) => codeApi<{ content: string }>("read", { root, path }).then((data) => data.content);
  const exists = (path: string) => readFile(path).then(() => true).catch((failure: { status?: number }) => failure.status !== 404);

  function openFile(path: string) {
    if (dirty && !window.confirm("Discard your unsaved changes?")) return;
    void run(async () => { const text = await readFile(path); setOpenPath(path); setContent(text); setSaved(text); });
  }

  function saveFile() {
    if (!openPath) return;
    void run(async () => { await codeApi("save", { root, path: openPath, content }); setSaved(content); setNotice("Saved."); });
  }

  function setFolder() {
    const value = rootInput.trim();
    if (!value || value === root) return;
    if (dirty && !window.confirm("Discard your unsaved changes?")) return;
    setOpenPath(null); setContent(""); setSaved(""); setPinned([]); setProposal(null); setApplied(null);
    onSetRoot(value);
  }

  function initGit() {
    if (!window.confirm("Run git init in this folder? It only creates a hidden .git folder.")) return;
    void run(async () => { await codeApi("git-init", { root }); await refresh(); });
  }

  function pin(path: string) { setPinned((list) => list.includes(path) ? list.filter((item) => item !== path) : [...list, path]); }

  function propose() {
    setProposal(null);
    setApplied(null);
    void run(async () => {
      const context = [...new Set([...(openPath ? [openPath] : []), ...pinned])];
      const files: CodeChange[] = [];
      const skipped: string[] = [];
      for (const path of context) {
        try { files.push({ path, content: await readFile(path) }); } catch { skipped.push(path); }
      }
      if (!fitsContext(files)) throw new Error("The selected files are too large to send together. Remove some from the AI context.");
      const reply = await askAi(buildCodeMessages(project, tree?.entries ?? [], files, skipped, request.trim()));
      const parsed = parseCodeReply(reply);
      if (!parsed) throw new Error("The AI did not propose any file change. Rephrase, or give it more detail.");
      const { changes, ignored } = await reviewChanges(parsed.changes, new Map(files.map((file) => [file.path, file.content])), exists);
      if (!changes.length) throw new Error(ignored.length ? "The AI only proposed changes to files it was not shown. Add those files to the AI context and retry." : "The AI proposed no real change.");
      setProposal({ explanation: parsed.explanation, changes, ignored });
      setAccepted(changes.map((change) => change.path));
    });
  }

  function startAgent(problem?: string) {
    const found = openTasks.find((item) => item.id === agentTask);
    const task = problem && agentUsed ? agentUsed : found ? { id: found.id, title: found.title } : null;
    if (!task) return;
    const { id, title } = task;
    const controller = new AbortController();
    stopper.current = controller;
    setProposal(null);
    setAgentLog([]);
    setAgentRunning(true);
    void run(async () => {
      try {
        const result = await runAgent({
          project, tree: tree?.entries ?? [], task: title, note: agentNote.trim() || undefined, report: problem, previousFiles: problem ? applied?.files.map((file) => file.path) : undefined,
          ask: (messages) => askAi(messages, controller.signal), read: readFile, signal: controller.signal, onLog: (line) => setAgentLog((lines) => [...lines, line]),
        });
        if (result.stopped) { setNotice("Agent stopped."); return; }
        if (!result.proposal) throw new Error(result.text);
        const reviewed = await reviewChanges(result.proposal.changes, result.read, exists);
        if (!reviewed.changes.length) throw new Error(reviewed.ignored.length ? "The agent only proposed changes to files it had not read. Try again." : "The agent proposed no real change.");
        setAgentUsed({ id, title });
        setApplied(null);
        setProposal({ explanation: result.proposal.explanation, changes: reviewed.changes, ignored: reviewed.ignored });
        setAccepted(reviewed.changes.map((change) => change.path));
        setReport("");
      } finally {
        stopper.current = null;
        setAgentRunning(false);
      }
    });
  }

  function markDone() {
    if (!agentUsed) return;
    const { id } = agentUsed;
    onUpdate((current) => ({ ...current, tasks: (current.tasks ?? []).map((task) => task.id === id ? { ...task, done: true } : task) }));
    setAgentUsed(null);
    setNotice("Task marked done.");
  }

  function applyChanges() {
    if (!proposal) return;
    const chosen = proposal.changes.filter((change) => accepted.includes(change.path));
    void run(async () => {
      const result = await codeApi<Applied>("apply", { root, changes: chosen.map((change) => ({ path: change.path, content: change.after })) });
      setApplied(result);
      setProposal(null);
      setRequest("");
      await refresh();
      if (openPath && result.files.some((file) => file.path === openPath)) { const text = await readFile(openPath); setContent(text); setSaved(text); }
      setNotice(result.commit ? `Applied. Snapshot ${result.commit.slice(0, 7)} saved in Git.` : "Applied. Only new files were created, so there was nothing to snapshot.");
    });
  }

  function undoChanges() {
    if (!applied || !window.confirm("Restore the files to how they were before this AI change? Edits made since will be lost.")) return;
    void run(async () => {
      await codeApi("undo", { root, commit: applied.commit, files: applied.files });
      setApplied(null);
      await refresh();
      if (openPath && applied.files.some((file) => file.path === openPath)) { const text = await readFile(openPath).catch(() => ""); setContent(text); setSaved(text); }
      setNotice("Restored.");
    });
  }

  const files = tree?.entries ?? [];
  return <div className="plan-screen code-screen" role="dialog" aria-modal="true" aria-label={"Code of " + project.name}>
    <div className="code-inner">
      <header className="plan-header"><div><div className="eyebrow">CODING SPACE</div><h1>{project.name}</h1></div><button className="icon-button" onClick={() => { if (!dirty || window.confirm("Close and discard your unsaved changes?")) onClose(); }} aria-label="Close code"><X size={20}/></button></header>
      <section className="plan-card code-folder">
        <label>Project folder (full path on this device)<input aria-label="Project folder path" value={rootInput} onChange={(event) => setRootInput(event.target.value)} placeholder="/home/me/ghost"/></label>
        <button className="primary-button" disabled={!rootInput.trim() || rootInput.trim() === root} onClick={setFolder}>Open folder</button>
        {root && repo === false && <p className="ai-note">This folder is not a Git repository. The AI cannot change files without a restore point. <button className="text-button" onClick={initGit}>Initialize Git</button></p>}
        {root && repo && <p className="ai-note">Git is ready: each accepted AI change is preceded by a snapshot.</p>}
      </section>
      {error && <p className="ai-error" role="alert">{error}</p>}
      {notice && <p className="ai-note" role="status">{notice}</p>}
      {tree && <div className="code-layout">
        <details className="plan-card code-tree" open>
          <summary>Files{tree.truncated ? " (list truncated)" : ""}</summary>
          {files.length ? <ul>{files.map((entry) => <li key={entry.path} style={{ paddingLeft: (entry.path.split("/").length - 1) * 12 }}>
            {entry.type === "dir" ? <span className="code-dir">{entry.path.split("/").pop()}/</span> : <button className={entry.path === openPath ? "code-file is-open" : "code-file"} onClick={() => openFile(entry.path)}>{entry.path.split("/").pop()}</button>}
          </li>)}</ul> : <p className="ai-note">This folder is empty. The AI can still create files.</p>}
        </details>
        <div className="code-main">
          <section className="plan-card">
            <h2>{openPath ?? "Editor"}</h2>
            {openPath ? <>
              <textarea className="code-editor" aria-label="File editor" spellCheck={false} value={content} onChange={(event) => setContent(event.target.value)}/>
              <div className="ai-actions"><button className="primary-button" disabled={!dirty || busy} onClick={saveFile}>Save</button><button className="secondary-button" onClick={() => pin(openPath)}>{pinned.includes(openPath) ? "Stop sending this file to the AI" : "Keep this file in the AI context"}</button>{dirty && <span>Unsaved changes</span>}</div>
            </> : <p className="ai-note">Choose a file on the list.</p>}
          </section>
          <section className="plan-card">
            <h2>Ask the AI</h2>
            <p className="ai-note">The AI sees the open file{pinned.length ? ` and ${pinned.length} kept file(s)` : ""}, the file list and your plan. File contents are sent to your AI service. Secrets such as .env files are never sent.</p>
            {aiReady === false && <p className="ai-note">AI is not set up. You can still edit files by hand.</p>}
            <textarea aria-label="Code request" rows={3} maxLength={4000} value={request} onChange={(event) => setRequest(event.target.value)} placeholder="Describe the change you want..."/>
            <div className="ai-actions"><button className="primary-button" disabled={!aiReady || busy || dirty || !request.trim()} onClick={propose}>Propose code changes</button>{dirty && <span>Save the file first</span>}{busy && <span role="status">Working...</span>}</div>
          </section>
          <section className="plan-card">
            <h2>Agent</h2>
            <p className="ai-note">Pick a task. The agent reads the files it needs (read only, at most {AGENT_LIMITS.reads} files and {AGENT_LIMITS.steps} steps), then proposes changes for you to review. It cannot run anything, delete files or see secrets.</p>
            {openTasks.length ? <>
              <select className="agent-select" aria-label="Agent task" value={agentTask} onChange={(event) => setAgentTask(event.target.value)}><option value="">Choose a task...</option>{openTasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}</select>
              <textarea aria-label="Extra instructions for the agent" rows={2} maxLength={2000} value={agentNote} onChange={(event) => setAgentNote(event.target.value)} placeholder="Optional: details, constraints, files to look at..."/>
              <div className="ai-actions"><button className="primary-button" disabled={!aiReady || busy || dirty || !agentTask} onClick={() => startAgent()}>Run agent</button>{agentRunning && <button className="secondary-button" onClick={() => stopper.current?.abort()}>Stop</button>}{dirty && <span>Save the file first</span>}</div>
            </> : <p className="ai-note">No open task. Add tasks in the project, or use Ask the AI above.</p>}
            {agentLog.length > 0 && <ol className="agent-log" aria-label="Agent log">{agentLog.map((line, index) => <li key={index}>{line}</li>)}</ol>}
          </section>
          {proposal && <section className="plan-card ai-proposal">
            <h2>Proposal: nothing changes until you apply it</h2>
            {proposal.explanation && <p className="ai-note">{proposal.explanation}</p>}
            {proposal.ignored.length > 0 && <p className="ai-note">Ignored, the AI was not shown these files: {proposal.ignored.join(", ")}</p>}
            {proposal.changes.map((change) => <div key={change.path}>
              <label className="ai-choice"><input type="checkbox" aria-label={"Apply " + change.path} checked={accepted.includes(change.path)} onChange={() => setAccepted((list) => list.includes(change.path) ? list.filter((item) => item !== change.path) : [...list, change.path])}/><span><b>{change.path}</b></span></label>
              <DiffView before={change.before} after={change.after}/>
            </div>)}
            <div className="ai-actions"><button className="primary-button" disabled={!accepted.length || busy || repo === false} onClick={applyChanges}>Apply selected</button><button className="secondary-button" onClick={() => setProposal(null)}>Reject</button>{repo === false && <span>Initialize Git first</span>}</div>
          </section>}
          {applied && <section className="plan-card">
            <h2>Last AI change</h2>
            <p className="ai-note">{applied.files.map((file) => file.path).join(", ")}{applied.commit ? ` · to go back later: git checkout ${applied.commit.slice(0, 7)} -- <file>` : ""}</p>
            <button className="secondary-button" disabled={busy} onClick={undoChanges}>Undo this change</button>
            {agentUsed && <div className="agent-followup">
              <p className="ai-note">Test it yourself. If it works, mark the task done. If not, paste the error or describe what failed.</p>
              <button className="primary-button" disabled={busy} onClick={markDone}>Mark task done</button>
              <textarea aria-label="Problem report" rows={3} maxLength={4000} value={report} onChange={(event) => setReport(event.target.value)} placeholder="Paste the error message or describe what went wrong..."/>
              <button className="secondary-button" disabled={!aiReady || busy || !report.trim()} onClick={() => startAgent(report.trim())}>Fix with the agent</button>
            </div>}
          </section>}
        </div>
      </div>}
    </div>
  </div>;
}
