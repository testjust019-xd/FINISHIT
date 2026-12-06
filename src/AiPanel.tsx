import { useEffect, useState, type FormEvent } from "react";
import { askAi, buildActionMessages, buildChatMessages, buildPlanMessages, type ChatMessage } from "./ai";
import { applyOperations, describeOperation, parseProposal, type Proposal } from "./aiActions";
import type { ManagedProject } from "./ProjectsPage";
import "./ai.css";

type Update = (change: (current: ManagedProject) => ManagedProject) => void;

export default function AiPanel({ project, onUpdate }: { project: ManagedProject; onUpdate: Update }) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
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

  function propose(messages: { role: string; content: string }[], usedDraft: boolean) {
    setProposal(null);
    void run(async () => {
      const next = parseProposal(await askAi(messages), project);
      if (!next) throw new Error("The AI did not return a readable proposal. Try again.");
      if (!next.operations.length) throw new Error(next.ignored ? "None of the proposed changes is allowed or valid here. Rephrase and try again." : "The AI proposed no change.");
      setProposal(next);
      setSelection(next.operations.map((operation) => operation.key));
      if (usedDraft) setDraft("");
    });
  }

  function accept() {
    if (!proposal) return;
    const accepted = proposal.operations.filter((operation) => selection.includes(operation.key));
    onUpdate((current) => applyOperations(current, accepted, () => crypto.randomUUID()));
    setProposal(null);
  }

  return <div className="ai-panel">
    <div className="task-panel-heading"><div><h3>AI discussion</h3><span>Messages and project details are sent to your AI service. Keep secrets out.</span></div>{chat.length > 0 && <button className="text-button" disabled={busy} onClick={() => { if (window.confirm("Clear this discussion?")) onUpdate((current) => ({ ...current, chat: [] })); }}>Clear</button>}</div>
    {configured === false && <p className="ai-note">AI is not set up. Copy .env.example to .env, add your key and restart. Everything else works without it.</p>}
    {chat.length > 0 && <div className="ai-chat">{chat.map((message, index) => <p className={"ai-message from-" + message.role} key={index}><b>{message.role === "user" ? "You" : "AI"}</b>{message.content}</p>)}</div>}
    <form className="ai-form" onSubmit={sendMessage}>
      <textarea aria-label="Message to the AI" rows={3} maxLength={6000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Explain your idea, or ask for a change: schedule my tasks this week..."/>
      <div className="ai-actions">
        <button className="primary-button" type="submit" disabled={!configured || busy || !draft.trim()}>Send</button>
        <button className="secondary-button" type="button" disabled={!configured || busy || !chat.length} onClick={() => propose(buildPlanMessages(project, chat), false)}>Generate plan</button>
        <button className="secondary-button" type="button" disabled={!configured || busy || !draft.trim()} onClick={() => propose(buildActionMessages(project, chat, draft.trim()), true)}>Propose changes</button>
        {busy && <span role="status">Waiting for the AI...</span>}
      </div>
    </form>
    {error && <p className="ai-error" role="alert">{error}</p>}
    {proposal && <div className="ai-proposal">
      <h4>Proposal: nothing changes until you accept</h4>
      {proposal.ignored > 0 && <p className="ai-note">{proposal.ignored} change(s) ignored: invalid, duplicate or blocked by the V1 lock.</p>}
      {proposal.operations.map((operation) => <label className="ai-choice" key={operation.key}>
        <input type="checkbox" checked={selection.includes(operation.key)} onChange={() => setSelection((keys) => keys.includes(operation.key) ? keys.filter((key) => key !== operation.key) : [...keys, operation.key])}/>
        <span>{describeOperation(operation, project, proposal.operations)}</span>
      </label>)}
      <div className="ai-actions"><button className="primary-button" disabled={!selection.length} onClick={accept}>Apply selected</button><button className="secondary-button" onClick={() => setProposal(null)}>Reject</button></div>
    </div>}
  </div>;
}
