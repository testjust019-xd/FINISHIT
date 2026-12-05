import { useState } from "react";
import { getCalendarItems, getMonthCells, type CalendarItem } from "./calendar";
import type { ManagedProject } from "./ProjectsPage";
import { toLocalDate } from "./projectTasks";
import "./calendar.css";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const formatDate = (date: string) => new Date(date + "T00:00:00").toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });

export function CalendarItemList({ items, today }: { items: CalendarItem[]; today: string }) {
  return <ul className="calendar-list">{items.map((item) => <li key={item.kind + item.id} className={item.done ? "is-done" : item.date < today ? "is-overdue" : ""}>
    <span className={"calendar-kind kind-" + item.kind}>{item.kind === "milestone" ? "Milestone" : "Task"}</span>
    <div><b>{item.title}</b><small>{item.projectName} · {formatDate(item.date)}{item.done ? " · Done" : item.date < today ? " · Overdue" : ""}</small></div>
  </li>)}</ul>;
}

export default function CalendarPage({ projects }: { projects: ManagedProject[] }) {
  const today = toLocalDate();
  const [cursor, setCursor] = useState(() => ({ year: new Date().getFullYear(), month: new Date().getMonth() }));
  const [selected, setSelected] = useState<string | null>(today);
  const items = getCalendarItems(projects);
  const monthKey = toLocalDate(new Date(cursor.year, cursor.month, 1)).slice(0, 7);
  const shown = items.filter((item) => selected ? item.date === selected : item.date.startsWith(monthKey));

  function move(step: number) {
    const next = new Date(cursor.year, cursor.month + step, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
    setSelected(null);
  }

  return <section className="page-enter">
    <div className="eyebrow">PLAN</div>
    <h1>Calendar<span className="period">.</span></h1>
    <p className="subheading">Task due dates and milestones from your active projects.</p>
    <div className="panel calendar-panel">
      <div className="calendar-toolbar">
        <button className="secondary-button" onClick={() => move(-1)} aria-label="Previous month">‹</button>
        <h2>{new Date(cursor.year, cursor.month, 1).toLocaleDateString("en", { month: "long", year: "numeric" })}</h2>
        <button className="secondary-button" onClick={() => move(1)} aria-label="Next month">›</button>
      </div>
      <div className="calendar-grid">
        {WEEKDAYS.map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
        {getMonthCells(cursor.year, cursor.month).map((date, index) => {
          if (!date) return <span key={"empty" + index}/>;
          const dayItems = items.filter((item) => item.date === date);
          const classes = ["calendar-day", date === today && "is-today", date === selected && "is-selected"].filter(Boolean).join(" ");
          return <button key={date} className={classes} aria-pressed={date === selected} aria-label={`${formatDate(date)}, ${dayItems.length} item(s)`} onClick={() => setSelected(date === selected ? null : date)}>
            <span>{Number(date.slice(8))}</span>
            <span className="calendar-dots">{dayItems.slice(0, 3).map((item) => <i key={item.kind + item.id} className={item.done ? "is-done" : "kind-" + item.kind}/>)}</span>
          </button>;
        })}
      </div>
    </div>
    <div className="panel calendar-panel">
      <div className="panel-heading"><div><h2>{selected ? formatDate(selected) : "This month"}</h2><p>{shown.length} item(s)</p></div>{selected && <button className="text-button" onClick={() => setSelected(null)}>Show whole month</button>}</div>
      {shown.length ? <CalendarItemList items={shown} today={today}/> : <p className="task-empty">Nothing scheduled. Add a due date to a task or a milestone in a project.</p>}
    </div>
  </section>;
}
