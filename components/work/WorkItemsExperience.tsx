"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type Kind = "outcome" | "project" | "task" | "decision" | "person";
type WorkItem = { id: string; title?: string; display_name?: string; description?: string; status?: string; priority?: number; decision?: string; rationale?: string; notes?: string; due_at?: string; target_date?: string; project_id?: string | null; outcome_id?: string | null };
type Payload = { outcomes: WorkItem[]; projects: WorkItem[]; tasks: WorkItem[]; decisions: WorkItem[]; people: WorkItem[] };

const EMPTY: Payload = { outcomes: [], projects: [], tasks: [], decisions: [], people: [] };
const LABELS: Record<Kind, string> = { outcome: "Outcome", project: "Project", task: "Task", decision: "Decision", person: "Person" };

export default function WorkItemsExperience() {
  const [data, setData] = useState<Payload>(EMPTY);
  const [kind, setKind] = useState<Kind>("task");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [decision, setDecision] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/work-items", { credentials: "same-origin" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Your workspace could not be loaded.");
      setData({ ...EMPTY, ...body });
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your workspace could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const sections = useMemo(() => [
    { key: "outcomes", label: "Outcomes", rows: data.outcomes },
    { key: "projects", label: "Projects", rows: data.projects },
    { key: "tasks", label: "Tasks", rows: data.tasks },
    { key: "decisions", label: "Decisions", rows: data.decisions },
    { key: "people", label: "People", rows: data.people },
  ], [data]);

  async function createItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setNotice("");
    setError("");
    const body: Record<string, unknown> = { kind, title: title.trim(), description: description.trim() };
    if (kind === "decision") body.decision = decision.trim();
    if (kind === "person") { body.displayName = title.trim(); body.notes = description.trim(); delete body.title; delete body.description; }
    try {
      const response = await fetch("/api/work-items", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to save this item.");
      setTitle(""); setDescription(""); setDecision("");
      setNotice(LABELS[kind] + " added to your workspace.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save this item.");
    } finally {
      setBusy(false);
    }
  }

  async function updateTask(item: WorkItem, status: string) {
    try {
      const response = await fetch("/api/work-items", { method: "PATCH", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "task", id: item.id, status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to update task.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update task.");
    }
  }

  return (
    <main className="work-page">
      <header className="work-header">
        <a href="/" className="work-back">← Exelta</a>
        <p className="work-eyebrow">YOUR LIVING WORKSPACE</p>
        <h1>Bring the thought.<br /><span>Give it somewhere to grow.</span></h1>
        <p className="work-intro">Capture outcomes, projects, tasks, decisions, and people. Your records stay inside your authenticated workspace.</p>
      </header>

      <section className="work-create">
        <div><p className="work-eyebrow">MAKE IT REAL</p><h2>Add to your world</h2></div>
        <form onSubmit={createItem}>
          <label>Type<select value={kind} onChange={(event) => setKind(event.target.value as Kind)}>{Object.entries(LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>{kind === "person" ? "Name" : "Title"}<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={240} required placeholder={kind === "task" ? "What needs to move forward?" : "Give this a name"} /></label>
          {kind === "decision" && <label>Decision<input value={decision} onChange={(event) => setDecision(event.target.value)} required placeholder="What was decided?" /></label>}
          <label>{kind === "person" ? "Notes" : "Context"}<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} placeholder="Add useful context (optional)" /></label>
          <button disabled={busy || !title.trim() || (kind === "decision" && !decision.trim())}>{busy ? "Saving…" : "Add to workspace"}</button>
        </form>
        {notice && <p className="work-notice" role="status">{notice}</p>}
        {error && <p className="work-error" role="alert">{error}</p>}
      </section>

      <section className="work-records">
        <div className="work-records-heading"><div><p className="work-eyebrow">WHAT EXISTS</p><h2>Your work, connected</h2></div><button className="work-refresh" onClick={() => void refresh()} disabled={loading}>Refresh</button></div>
        {loading ? <p className="work-muted">Opening your workspace…</p> : sections.map((section) => (
          <section className="work-group" key={section.key}>
            <div className="work-group-title"><h3>{section.label}</h3><span>{section.rows.length}</span></div>
            {section.rows.length === 0 ? <p className="work-empty">Nothing here yet.</p> : section.rows.map((item) => {
              const label = item.title ?? item.display_name ?? "Untitled";
              return <article className="work-record" key={item.id}>
                <div><h4>{label}</h4>{(item.description || item.notes || item.decision) && <p>{item.description || item.notes || item.decision}</p>}</div>
                {section.key === "tasks" ? <select aria-label={"Status for " + label} value={item.status ?? "todo"} onChange={(event) => void updateTask(item, event.target.value)}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="done">Done</option><option value="cancelled">Cancelled</option></select> : <span className="work-status">{item.status ?? "saved"}</span>}
              </article>;
            })}
          </section>
        ))}
      </section>
      <style jsx global>{`
        .work-page{min-height:100vh;padding:56px clamp(20px,6vw,92px) 100px;color:#f3f2ff;background:radial-gradient(ellipse at 50% 0%,#1c2450 0%,#0b1025 42%,#050713 100%);font-family:Inter,ui-sans-serif,system-ui,sans-serif}
        .work-header,.work-create,.work-records{width:min(100%,1040px);margin:0 auto}
        .work-back{color:#b9b6ff;text-decoration:none;font-size:14px}.work-eyebrow{margin:28px 0 10px;color:#a8a5ed;letter-spacing:.18em;font-size:10px;font-weight:700}
        .work-header h1{font-size:clamp(42px,7vw,78px);line-height:1.02;letter-spacing:-.055em;margin:0;font-weight:550}.work-header h1 span{color:#aaa7f7}
        .work-intro{max-width:620px;color:#b7bdd5;line-height:1.7;font-size:16px;margin:22px 0 56px}
        .work-create,.work-records{border:1px solid #ffffff1a;border-radius:24px;background:#ffffff08;padding:clamp(20px,4vw,36px);backdrop-filter:blur(16px);margin-bottom:24px}
        .work-create h2,.work-records h2{font-size:26px;letter-spacing:-.03em;margin:0 0 22px}
        .work-create form{display:grid;grid-template-columns:1fr 2fr;gap:14px}.work-create label{display:grid;gap:7px;color:#c7c9df;font-size:12px}
        .work-create input,.work-create textarea,.work-create select,.work-record select{width:100%;border:1px solid #ffffff22;border-radius:10px;background:#0d1430;color:#f5f4ff;padding:12px;font:inherit;min-width:0}
        .work-create button,.work-refresh{border:1px solid #a9a2ff66;border-radius:999px;background:#a39aff1c;color:#fff;padding:12px 20px;cursor:pointer;align-self:end}
        .work-create button:disabled,.work-refresh:disabled{opacity:.5;cursor:wait}.work-notice{color:#a8e9cf}.work-error{color:#ffb4c0}
        .work-records-heading,.work-group-title,.work-record{display:flex;align-items:center;justify-content:space-between;gap:16px}.work-group{border-top:1px solid #ffffff18;padding:18px 0}.work-group-title h3{font-size:15px;margin:0}.work-group-title span,.work-status{font-size:11px;color:#aeb5d0;background:#ffffff10;border-radius:999px;padding:5px 9px}
        .work-record{padding:14px 0;border-top:1px solid #ffffff0d}.work-record h4{font-size:14px;margin:0 0 5px}.work-record p,.work-empty,.work-muted{font-size:12px;color:#aeb5d0;margin:0;line-height:1.5}.work-record select{max-width:145px;font-size:12px}
        @media(max-width:640px){.work-page{padding:28px 16px 64px}.work-create form{grid-template-columns:1fr}.work-records-heading{align-items:flex-start}.work-header h1{font-size:44px}}
      `}</style>
    </main>
  );
}
