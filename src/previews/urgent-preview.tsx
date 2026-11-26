import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Archive, ArrowUpRight, Bell, CheckCheck, ChevronDown, FolderKanban, LayoutDashboard, ListFilter, Plus, RotateCcw, Search, Settings2, SlidersHorizontal } from "lucide-react";
import { Board, Avatar } from "../components/Board";
import { CardEditor } from "../components/Editors";
import { BrandLogo } from "../components/BrandLogo";
import { Select } from "../components/ui/Select";
import { TooltipProvider } from "../components/ui/Tooltip";
import { shiftDay, viennaToday } from "../features/urgent/deadline";
import { createSeed } from "../seed";
import { applyDemoAction, type Action } from "../domain";
import type { BoardState } from "../types";
import "../styles.css";
import "../card-editing.css";
import "./urgent-preview.css";

function fixture(): BoardState {
  const state = createSeed();
  state.workspaces[0].name = "Development";
  state.columns = state.columns.filter(c => ["spark", "obi", "work", "done"].includes(c.id));
  state.columns.find(c => c.id === "spark")!.name = "Coke SPARK";
  state.cards = state.cards.filter(c => state.columns.some(column => column.id === c.column_id));
  state.cards[0].title = "Dashboard – Mitbewerb";
  state.profiles[0].name = "Kilian Sternath";
  state.labels = [{ id: "spark-label", name: "SPARK", color: "slate", workspace_id: "salescrew" }, { id: "gm-label", name: "GM", color: "pink", workspace_id: "salescrew" }, ...state.labels.filter(l => ["feature", "bug", "feedback"].includes(l.id))];
  state.cards[0].label_ids = ["spark-label", "gm-label", "feature"];
  state.comments = [];
  state.attachments = [];
  return state;
}
function Preview() {
  const [state, setState] = useState(fixture), [editing, setEditing] = useState<string | null>("c1"), [creating, setCreating] = useState(false);
  const [urgentDeadlines, setUrgentDeadlines] = useState<Record<string, string>>(() => ({ c2: shiftDay(viennaToday(), 1) }));
  const [draftUrgent, setDraftUrgent] = useState<string | null>(null), [filter, setFilter] = useState(""), [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const actor = state.profiles[0], current = state.cards.find(c => c.id === editing);
  function updateUrgency(id: string, deadline: string | null) { setUrgentDeadlines(previous => { const next = { ...previous }; if (deadline) next[id] = deadline; else delete next[id]; return next; }); }
  async function mutate(action: Action) {
    try {
      const next = applyDemoAction(state, actor, action);
      if (action.type === "card.create" && draftUrgent) { const card = next.cards.find(c => !state.cards.some(old => old.id === c.id)); if (card) updateUrgency(card.id, draftUrgent); }
      setState(next); return true;
    } catch (error) { setNotice((error as Error).message); return false; }
  }
  function create(column?: string) { setEditing(column || "spark"); setCreating(true); setDraftUrgent(null); }
  function close() { setEditing(null); setCreating(false); }
  const visible = state.cards.filter(card => !card.archived_at && !card.deleted_at && (!filter || (filter === "urgent" ? !!urgentDeadlines[card.id] : card.label_ids.includes(filter))) && card.title.toLocaleLowerCase("de").includes(search.toLocaleLowerCase("de")));
  return <TooltipProvider><div className="urgent-preview-shell">
    <div className="urgent-preview-banner"><span><span className="preview-dot" />Lokale UI-Vorschau<span className="preview-banner-divider" />Urgent &amp; Deadlines</span><div><span>Beispielkarten · nur in dieser Sitzung</span><button type="button" onClick={() => { setState(fixture()); setUrgentDeadlines({ c2: shiftDay(viennaToday(), 1) }); setEditing("c1"); setCreating(false); setDraftUrgent(null); setFilter(""); setSearch(""); }}><RotateCcw size={11} />Zurücksetzen</button></div></div>
    <div className="app-shell urgent-preview-app">
      <aside className="sidebar"><a className="brand" href="/urgent-preview.html"><BrandLogo /></a><button className="workspace-switch" type="button"><span className="workspace-icon green">D</span><span className="workspace-switch-copy"><b>Development</b><small>Unser Workspace</small></span><ChevronDown size={13} /></button><div className="urgent-preview-nav"><small>WORKSPACE</small><button className="is-current" type="button" onClick={close}><LayoutDashboard size={16} />Taskboard<span>{state.cards.length}</span></button><button type="button" onClick={() => setNotice("Du bist in der lokalen Urgent-Vorschau.")}><FolderKanban size={16} />Meine Karten</button><button type="button" onClick={() => setNotice("Du bist in der lokalen Urgent-Vorschau.")}><CheckCheck size={16} />Erledigt</button><button type="button" onClick={() => setNotice("Du bist in der lokalen Urgent-Vorschau.")}><Archive size={16} />Archiv</button><small>PROJEKTE</small>{state.columns.filter(c => c.kind === "project").map(column => <button type="button" key={column.id} onClick={close}><i className={column.color} />{column.name}</button>)}</div><div className="urgent-preview-profile"><Avatar profile={actor} small /><div><b>Kilian Sternath</b><small>Development</small></div><Settings2 size={14} /></div></aside>
      <main className="urgent-preview-main"><header className="urgent-preview-topbar"><span>Development <ChevronDown size={10} /><b>Taskboard</b></span><div><Bell size={16} /><Avatar profile={actor} small /></div></header><div className="urgent-preview-heading"><div><small>DEVELOPMENT</small><h1>Gemeinsam weiter.</h1><p>Ein klarer Platz für alles, was als Nächstes ansteht.</p></div><button type="button" className="primary" onClick={() => create("spark")}><Plus size={14} />Neue Karte</button></div>
        <div className="urgent-preview-toolbar"><div className="urgent-preview-view"><LayoutDashboard size={14} />Board<ChevronDown size={12} /></div><div className="urgent-preview-label-filter"><Select label="Labels filtern" variant="filter" value={filter} onValueChange={setFilter} options={[{ value: "", label: "Alle Labels" }, { value: "urgent", label: "Urgent", icon: <span className="urgent-preview-filter-dot" aria-hidden="true" /> }, ...state.labels.map(label => ({ value: label.id, label: label.name, icon: <i className={`select-color ${label.color}`} /> }))]} /></div><label className="urgent-preview-search"><Search size={14} /><input placeholder="Karten suchen" aria-label="Karten suchen" value={search} onChange={event => setSearch(event.target.value)} /></label><button type="button" aria-label="Vorschau-Information" onClick={() => setNotice("Urgent bleibt an erster Stelle. Die Deadline wird erst nach deiner Bestätigung übernommen.")}><SlidersHorizontal size={15} /></button></div>
        <Board state={state} current={actor} visible={visible} open={id => { setEditing(id); setCreating(false); }} create={create} editColumn={() => setNotice("Projektverwaltung ist nicht Teil dieser Vorschau.")} mutate={mutate} busy={false} urgentDeadlines={urgentDeadlines} />
        <footer className="urgent-preview-status"><span><i />Lokale Vorschau</span><span>Urgent zuerst · Deadline bewusst bestätigen</span></footer>
      </main>
    </div>
    {editing && (creating || current) && <CardEditor key={creating ? "new" : current!.id} state={state} current={actor} card={creating ? undefined : current} initialColumn={creating ? editing : undefined} workspaceId="salescrew" mutate={mutate} busy={false} close={close} editLabels={() => setNotice("Das feste Urgent-Label wird nicht umbenannt oder gelöscht.")} urgency={{ deadline: creating ? draftUrgent : urgentDeadlines[current!.id] || null, onChange: deadline => creating ? setDraftUrgent(deadline) : updateUrgency(current!.id, deadline) }} />}
    {notice && <div className="urgent-preview-notice" role="status"><ListFilter size={14} /><span>{notice}</span><button type="button" aria-label="Hinweis schließen" onClick={() => setNotice("")}><ArrowUpRight size={13} /></button></div>}
  </div></TooltipProvider>;
}
createRoot(document.getElementById("root")!).render(<Preview />);
