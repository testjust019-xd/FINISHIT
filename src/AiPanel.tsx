import { useEffect, useState, type FormEvent } from "react";
import { applyProposal, askAi, buildChatMessages, buildPlanMessages, parseProposal, type ChatMessage, type Proposal, type Selection } from "./ai";
import type { ManagedProject } from "./ProjectsPage";
import "./ai.css";

type Update = (change: (current: ManagedProject) => ManagedProject) => void;

export default function AiPanel({ project, onUpdate }: { project: ManagedProject; onUpdate: Update }) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [selection, setSelection] = useState<Selection>({ notes: true, plan: true, tasks: [], later: [] });
  const chat = project.chat ?? [];
  const locked = Boolean(project.lockedAt);

  useEffect(() => {
    fetch("/api/ai/status").then((response) => response.json()).then((data: { configured?: boolean }) => setConfigured(Boolean(data.configured))).catch(() => setConfigured(false));
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  function sendMessage(event: FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    const history: ChatMessage[] = [...chat, { role: "user", content }];
    void run(async () => {
      const reply = await askAi(buildChatMessages(project, history));
      // Saved only once answered, so a failed message stays in the input for a retry.
      onUpdate((current) => ({ ...current, chat: [...(current.chat ?? []), { role: "user", content }, { role: "assistant", content: reply }] }));
      setDraft("");
    });
  }

  function generate() {
    void run(async () => {
      const next = parseProposal(await askAi(buildPlanMessages(project, chat)));
      if (!next) throw new Error("The AI did not return a readable plan. Try again.");
      setProposal(next);
      setSelection({ notes: Boolean(next.notes), plan: !locked && Boolean(next.plan), tasks: locked ? [] : next.tasks, later: next.later });
    });
  }

  function accept() {
    if (!proposal) return;
    onUpdate((current) => applyProposal(current, proposal, selection, () => crypto.randomUUID()));
    setProposal(null);
  }

  const choice = (label: string, checked: boolean, change: () => void, disabled = false, key = label) =>
    <label className="ai-choice" key={key}><input type="checkbox" checked={checked} disabled={disabled} onChange={change}/><span>{label}</span></label>;
  const flip = (list: string[], item: string) => list.includes(item) ? list.filter((other) => other !== item) : [...list, item];

  return <div className="ai-panel">
    <div className="task-panel-heading"><div><h3>AI discussion</h3><span>Messages and project details are sent to your AI service. Keep secrets out.</span></div>{chat.length > 0 && <button className="text-button" disabled={busy} onClick={() => { if (window.confirm("Clear this discussion?")) onUpdate((current) => ({ ...current, chat: [] })); }}>Clear</button>}</div>
    {configured === false && <p className="ai-note">AI is not set up. Copy .env.example to .env, add your key and restart. Everything else works without it.</p>}
    {chat.length > 0 && <div className="ai-chat">{chat.map((message, index) => <p className={"ai-message from-" + message.role} key={index}><b>{message.role === "user" ? "You" : "AI"}</b>{message.content}</p>)}</div>}
    <form className="ai-form" onSubmit={sendMessage}>
      <textarea aria-label="Message to the AI" rows={3} maxLength={6000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Explain your idea..."/>
      <div className="ai-actions">
        <button className="primary-button" type="submit" disabled={!configured || busy || !draft.trim()}>Send</button>
        <button className="secondary-button" type="button" disabled={!configured || busy || !chat.length} onClick={generate}>Generate plan</button>
        {busy && <span role="status">Waiting for the AI...</span>}
      </div>
    </form>
    {error && <p className="ai-error" role="alert">{error}</p>}
    {proposal && <div className="ai-proposal">
      <h4>Proposal: nothing is added until you accept</h4>
      {locked && <p className="ai-note">The V1 is locked: the plan and tasks cannot change.</p>}
      {proposal.notes && choice("Notes: " + proposal.notes, selection.notes, () => setSelection({ ...selection, notes: !selection.notes }))}
      {proposal.plan && choice("V1 plan: " + proposal.plan, selection.plan, () => setSelection({ ...selection, plan: !selection.plan }), locked)}
      {proposal.tasks.map((task) => choice("Task: " + task, selection.tasks.includes(task), () => setSelection({ ...selection, tasks: flip(selection.tasks, task) }), locked, "t" + task))}
      {proposal.later.map((idea) => choice("Later: " + idea, selection.later.includes(idea), () => setSelection({ ...selection, later: flip(selection.later, idea) }), false, "l" + idea))}
      <div className="ai-actions"><button className="primary-button" onClick={accept}>Add selected</button><button className="secondary-button" onClick={() => setProposal(null)}>Reject</button></div>
    </div>}
  </div>;
}
