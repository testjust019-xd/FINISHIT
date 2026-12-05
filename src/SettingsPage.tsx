import { useState, type ChangeEvent } from "react";
import { createBackup, parseBackup } from "./backup";
import { readIssues, STORAGE_KEY as ISSUES_KEY } from "./BuildControl";
import type { ManagedProject } from "./ProjectsPage";
import { toLocalDate } from "./projectTasks";

export default function SettingsPage({ projects, onRestore }: { projects: ManagedProject[]; onRestore: (next: ManagedProject[]) => void }) {
  const [message, setMessage] = useState("");

  function exportData() {
    const url = URL.createObjectURL(new Blob([createBackup(projects, readIssues())], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `finishit-backup-${toLocalDate()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Backup file created. Check your downloads.");
  }

  async function importData(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      if (!backup) {
        setMessage("This file is not a valid FINISHIT backup. Nothing was changed.");
        return;
      }
      if (!window.confirm(`Replace all current projects and issues with ${backup.projects.length} project(s) and ${backup.issues.length} issue(s) from this file?`)) return;
      localStorage.setItem(ISSUES_KEY, JSON.stringify(backup.issues));
      onRestore(backup.projects);
      setMessage("Backup restored.");
    } catch {
      setMessage("The backup could not be restored.");
    } finally {
      input.value = "";
    }
  }

  return <section className="page-enter">
    <div className="eyebrow">FINISHIT WORKSPACE</div>
    <h1>Settings<span className="period">.</span></h1>
    <p className="subheading">Back up and restore the data stored in this browser.</p>
    <div className="panel backup-panel">
      <div className="panel-heading"><div><h2>Your data</h2><p>Projects, tasks and build issues, as one JSON file.</p></div></div>
      <div className="backup-actions">
        <button className="primary-button" onClick={exportData}>Export backup</button>
        <label>Import backup (replaces current data)<input type="file" accept=".json,application/json" onChange={importData}/></label>
      </div>
      <p className="backup-message" role="status">{message}</p>
    </div>
  </section>;
}
