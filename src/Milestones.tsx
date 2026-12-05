import { useState, type FormEvent } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import type { Milestone } from "./projectTasks";
import "./calendar.css";

export default function Milestones({ milestones, onChange }: { milestones: Milestone[]; onChange: (next: Milestone[]) => void }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");

  function add(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !dueDate) return;
    onChange([...milestones, { id: crypto.randomUUID(), title: title.trim(), dueDate, done: false }]);
    setTitle("");
    setDueDate("");
  }

  return <>
    <div className="task-panel-heading"><div><h3>Milestones</h3><span>{milestones.filter((item) => item.done).length} of {milestones.length} reached</span></div></div>
    <form className="milestone-form" onSubmit={add}>
      <input type="text" aria-label="New milestone" placeholder="Add a milestone..." maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)}/>
      <input type="date" aria-label="Milestone date" value={dueDate} onChange={(event) => setDueDate(event.target.value)}/>
      <button className="primary-button" type="submit" disabled={!title.trim() || !dueDate}><Plus size={14}/> Add milestone</button>
    </form>
    <div className="managed-task-list">{[...milestones].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map((item) => <div className="managed-task" key={item.id}>
      <button className={item.done ? "task-check checked" : "task-check"} onClick={() => onChange(milestones.map((other) => other.id === item.id ? { ...other, done: !other.done } : other))} aria-label={item.done ? "Mark milestone not reached" : "Mark milestone reached"}>{item.done && <Check size={13}/>}</button>
      <span className={item.done ? "task-done" : ""}>{item.title} · {new Date(item.dueDate + "T00:00:00").toLocaleDateString()}</span>
      <button className="task-delete" onClick={() => onChange(milestones.filter((other) => other.id !== item.id))} aria-label="Delete milestone"><Trash2 size={14}/></button>
    </div>)}</div>
  </>;
}
