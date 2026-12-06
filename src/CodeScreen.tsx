import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { askAi } from "./ai";
import { buildCodeMessages, codeApi, fitsContext, parseCodeReply, type CodeChange, type TreeEntry } from "./code";
import DiffView from "./DiffView";
import type { ManagedProject } from "./ProjectsPage";
import "./code.css";

type Reviewed = { path: string; before: string | null; after: string };
type Proposal = { explanation: string; changes: Reviewed[]; ignored: string[] };
type Applied = { commit: string | null; files: { path: string; existed: boolean }[] };

export default function CodeScreen({ project, onSetRoot, onClose }: { project: ManagedProject; onSetRoot: (root: string) => void; onClose: () => void }) {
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
      const known = new Map(files.map((file) => [file.path, file.content]));
      const changes: Reviewed[] = [];
      const ignored: string[] = [];
      for (const change of parsed.changes) {
        if (known.has(change.path)) { changes.push({ path: change.path, before: known.get(change.path) ?? "", after: change.content }); continue; }
        // A file the AI was not shown must not be overwritten blindly.
        const exists = await readFile(change.path).then(() => true).catch((failure: { status?: number }) => failure.status !== 404);
        if (exists) ignored.push(change.path); else changes.push({ path: change.path, before: null, after: change.content });
      }
      const useful = changes.filter((change) => change.before !== change.after);
      if (!useful.length) throw new Error(ignored.length ? "The AI only proposed changes to files it was not shown. Add those files to the AI context and retry." : "The AI proposed no real change.");
      setProposal({ explanation: parsed.explanation, changes: useful, ignored });
      setAccepted(useful.map((change) => change.path));
    });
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
          </section>}
        </div>
      </div>}
    </div>
  </div>;
}
