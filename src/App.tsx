import { projectFilters, matchesProject } from "./project-filters";
import { isUrgentLabel, orderedLabels } from "./features/urgent/model";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import {
  LayoutGrid,
  Archive,
  SquareCheck,
  Users,
  ChevronsUpDown,
  Search,
  Bell,
  Plus,
  SlidersHorizontal,
  ChevronRight,
  CheckCheck,
  ArrowUpRight,
  LogOut,
  X,
  ChevronDown,
  Tag,
  LoaderCircle,
  LockKeyhole,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  BookOpen,
  ChartNoAxesCombined,
} from "lucide-react";
import { useWorkspace } from "./useWorkspace";
import { workspaceAccessProfiles, workspaceBoard } from "./domain";
import { cardMatchesMember } from "./card-filters";
import { WorkspaceSwitcher, WorkspaceEditor } from "./components/Workspaces";
import { demoMode, supabase } from "./data";
import { Board, Avatar } from "./components/Board";
import { BoardViewport } from "./components/BoardViewport";
import { BrandLogo } from "./components/BrandLogo";
import { TeamAvatars } from "./components/TeamAvatars";
import { NotificationBell } from "./components/NotificationBell";
import { ChangelogButton } from "./features/changelog/ChangelogButton";
import { WrappedButton } from "./features/wrapped/WrappedButton";
import { CHANGELOG_TOUR } from "./features/feature-tour/acknowledgement";
import { useFeatureTour } from "./features/feature-tour/useFeatureTour";
import { useCardParty } from "./features/card-party/useCardParty";
import { useCommentReads } from "./features/comment-reads/useCommentReads";
import { InitialPassword } from "./components/InitialPassword";
import { AccessLoading } from "./components/AccessLoading";
import { ArchiveHeading, ArchiveList, ArchivedCard } from "./components/Archive";
import type { CardEditSession } from "./card-edit-session";
import { CardUndoToast } from "./components/CardUndoToast";
import "./card-editing.css";
import {
  CardEditor,
  ColumnEditor,
  LabelEditor,
  ProfileEditor,
} from "./components/Editors";
import { Dialog } from "./components/ui/Dialog";
import { Select } from "./components/ui/Select";
import { Tooltip, TooltipProvider } from "./components/ui/Tooltip";
import { DocsPage, DocsSearchPopover } from "./components/Docs";
import { timestamp, type Column, type Profile, type Workspace } from "./types";
import { notificationAction } from "./notification-copy";
import { cardMatchesReadFilter, type ReadFilter } from "./read-filter";
import { ReadFilterButton } from "./components/ReadFilterButton";
import { EmailPreferences } from "./components/EmailPreferences";
import {
  cardDeepLinkTarget,
  initialCardDeepLink,
  withoutCardDeepLink,
} from "./card-deep-link";

import { initialAppView, writeAppViewLocation, type AppView } from "./app-navigation";
import { canRequestPersonalAnalytics } from "./features/personal-analytics/access";
import { usePersonalAnalyticsAccess } from "./features/personal-analytics/usePersonalAnalyticsAccess";
import { PersonalAnalyticsEntry } from "./features/personal-analytics/PersonalAnalyticsEntry";
import { PersonalAnalyticsSkeleton } from "./features/personal-analytics/PersonalAnalyticsSkeleton";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await supabase!.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (result.error)
        setError(
          "E-Mail oder Passwort stimmen nicht. Bitte versuche es erneut.",
        );
    } catch {
      setError("Die Anmeldung ist gerade nicht erreichbar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <div className="login-shell">
        <a href="/" className="login-brand" aria-label="SIMPL Startseite">
          <BrandLogo />
        </a>
        <div className="login-accent" aria-hidden="true"><span /></div>
        <form className="login-form" onSubmit={login}>
          <h1>Anmelden</h1>
          <label className="field">
            E-Mail-Adresse
            <input
              type="email"
              required
              autoComplete="username"
              placeholder="du@salescrew.at"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            Passwort
            <input
              required
              type="password"
              autoComplete="current-password"
              placeholder="Dein Passwort"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? (
              <LoaderCircle className="spin" size={15} />
            ) : (
              <>
                Zum Workspace
                <ArrowRight size={16} />
              </>
            )}
          </button>
          <p className="login-help">
            Noch keinen Zugang oder Passwort vergessen?
            <br />
            Wende dich an deinen Administrator.
          </p>
        </form>
        <small className="login-companies">
          SalesCrew · Inkognito · Merchandising
        </small>
      </div>
    </main>
  );
}
const ChangelogTour = lazy(() => import("./features/feature-tour/ChangelogTour"));
// A party that fails to load stays away quietly instead of breaking the app.
const CardParty = lazy(() => import("./features/card-party/CardParty").then(async (party) => { await party.preloadCast(); return party; }).catch(() => ({ default: () => null })));
export default function App() {
  const w = useWorkspace();
  // The tour check starts as soon as the account is known, in parallel with loading the board.
  const accountId = demoMode ? w.current?.id ?? null : w.passwordGate === "ready" ? w.user?.id ?? null : null;
  const changelogTour = useFeatureTour(CHANGELOG_TOUR, accountId);
  const cardParty = useCardParty(w.state, w.current, w.mutate);
  const [deepLinkCardId, setDeepLinkCardId] = useState(initialCardDeepLink);
  const requestedView = useRef(initialAppView());
  const hasOpenedAccount = useRef(false);
  const analyticsActor = !demoMode && w.passwordGate === "ready" && w.current?.active && w.user?.id === w.current.id && canRequestPersonalAnalytics(w.current.id) ? w.current.id : null;
  const analyticsAccess = usePersonalAnalyticsAccess(analyticsActor, w.state?.access_revision?.authorization_version);
  const initialActor = useRef<string | null>(null);
  const previousWorkspace = useRef<string | null>(null);
  const [view, setView] = useState<AppView>(requestedView.current);
  const changeView = useCallback((next: AppView) => {
    writeAppViewLocation(next);
    setView(next);
  }, []);
  const [workspaceEditor, setWorkspaceEditor] = useState<{
    workspace?: Workspace;
  } | null>(null);
  const [projectFilter, setProjectFilter] = useState("");
  const [search, setSearch] = useState("");
  const [memberFilter, setMemberFilter] = useState("");
  const [readFilter, setReadFilter] = useState<ReadFilter>("");
  const [labelFilter, setLabelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showNews, setShowNews] = useState(false);
  const [newsCollapsed, setNewsCollapsed] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [cardEditor, setCardEditor] = useState<{
    id?: string;
    column?: string;
    session?: CardEditSession;
  } | null>(null);
  const openCard = (id: string) =>
    setCardEditor({ id, session: w.state?.cards.find((card) => card.id === id)?.archived_at ? undefined : w.beginCardEdit(id) });
  useEffect(() => {
    const session = cardEditor?.session;
    return () => session?.close();
  }, [cardEditor?.session]);
  const [columnEditor, setColumnEditor] = useState<{ column?: Column } | null>(
    null,
  );
  const [profileEditor, setProfileEditor] = useState<{
    profile?: Profile;
  } | null>(null);
  useEffect(() => {
    if (view !== "archive" && w.state?.columns.find((column) => column.id === projectFilter)?.archived_at)
      setProjectFilter("");
  }, [view, projectFilter, w.state?.columns]);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        (searchRef.current || document.querySelector<HTMLInputElement>(".personal-productivity #task-search"))?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    if (w.current && w.current.role !== "admin" && view === "team") changeView("board");
  }, [w.current?.role, view, changeView]);
  useEffect(() => {
    const id = w.current?.id || null;
    const firstForAccount = id !== initialActor.current;
    if (firstForAccount) {
      if (id) {
        const firstView = hasOpenedAccount.current ? "board" : requestedView.current;
        hasOpenedAccount.current = true;
        changeView(firstView === "team" && w.current?.role !== "admin" ? "board" : firstView);
      } else changeView("board");
    } else if (id && previousWorkspace.current !== (w.activeWorkspaceId || null)) changeView("board");
    initialActor.current = id;
    previousWorkspace.current = w.activeWorkspaceId || null;
    setProjectFilter("");
    setSearch("");
    setMemberFilter("");
    setReadFilter("");
    setLabelFilter("");
    setStatusFilter("");
    setShowFilters(false);
    setCardEditor((editor) =>
      editor?.id &&
      w.state?.cards.some(
        (c) => c.id === editor.id && c.workspace_id === w.activeWorkspaceId,
      )
        ? editor
        : null,
    );
    setColumnEditor(null);
    setWorkspaceEditor(null);
    setProfileEditor(null);
    setShowLabels(false);
  }, [w.current?.id, w.activeWorkspaceId, changeView]);
  useEffect(() => {
    if (!deepLinkCardId || !w.state || !w.current?.active) return;
    const target = cardDeepLinkTarget(w.state.cards, deepLinkCardId);
    if (!target) {
      setDeepLinkCardId(null);
      window.history.replaceState(
        window.history.state,
        "",
        withoutCardDeepLink(window.location.href),
      );
      w.setError("Die Karte wurde nicht gefunden oder du hast keinen Zugriff.");
      return;
    }
    if (w.activeWorkspaceId !== target.workspaceId) {
      w.selectWorkspace(target.workspaceId);
      return;
    }
    changeView(target.archived ? "archive" : "board");
    setCardEditor({
      id: target.id,
      session: target.archived ? undefined : w.beginCardEdit(target.id),
    });
    setDeepLinkCardId(null);
    window.history.replaceState(
      window.history.state,
      "",
      withoutCardDeepLink(window.location.href),
    );
  }, [deepLinkCardId, w]);
  // Opening a card (also an archived one) reads its comments for the signed-in person.
  const unreadComments = useCommentReads(accountId, w.state?.comments, cardEditor?.id ?? null);
  if (!demoMode && !supabase)
    return (
      <main className="setup">
        <ShieldCheck size={32} />
        <h1>Der Workspace wird eingerichtet.</h1>
        <p>
          Die Supabase-Verbindung fehlt noch. Hinterlege die Werte aus der
          Einrichtung, um dich sicher anzumelden.
        </p>
      </main>
    );
  if (!w.authReady)
    return <AccessLoading message="Workspace wird geladen" />;
  if (!demoMode && !w.user) return <Login />;
  if (!demoMode && w.passwordGate === "checking")
    return <AccessLoading error={w.error} retry={w.refresh} />;
  if (!demoMode && w.passwordGate === "required")
    return <InitialPassword email={w.user!.email || ""} complete={w.refresh} />;
  if (!demoMode && (w.passwordGate === "reauthenticate" || w.passwordGate === "unavailable"))
    return (
      <main className="password-gate">
        <div className="password-gate-form">
          <h1>{w.passwordGate === "reauthenticate" ? "Bitte erneut anmelden." : "Zugang noch nicht freigeschaltet."}</h1>
          <button className="primary" onClick={() => void supabase?.auth.signOut({ scope: "local" })}>Zur Anmeldung</button>
        </div>
      </main>
    );
  if (!w.state)
    return <AccessLoading error={w.error} retry={w.refresh} />;
  if (!w.current?.active)
    return (
      <main className="setup">
        <LockKeyhole size={30} />
        <h1>Zugang noch nicht freigeschaltet.</h1>
        <p>Dein Administrator muss deinen Zugang aktivieren.</p>
        <button
          className="secondary"
          onClick={() => void supabase?.auth.signOut()}
        >
          Abmelden
        </button>
      </main>
    );
  const { current, busy } = w;
  const { mutate } = cardParty;
  const allState = w.state;
  const state = workspaceBoard(allState, w.activeWorkspaceId);
  const activeWorkspace = allState.workspaces.find(
    (workspace) => workspace.id === w.activeWorkspaceId,
  )!;
  const workspaceProfiles = workspaceAccessProfiles(
    allState,
    w.activeWorkspaceId,
  );
  const admin = current.role === "admin";
  const projects = projectFilters(state, view === "archive");
  const cards = state.cards.filter(
    (c) =>
      (view === "archive" ? !!c.archived_at : !c.archived_at) &&
      matchesProject(c, projectFilter) &&
      (view !== "urgent" || !!c.urgent_due_on && !c.completed_at) &&
      (!search ||
        `${c.title} ${c.description}`
          .toLowerCase()
          .includes(search.toLowerCase())) &&
      (!memberFilter || cardMatchesMember(c, memberFilter)) &&
      cardMatchesReadFilter(c, readFilter) &&
      (!labelFilter || c.label_ids.includes(labelFilter)) &&
      (!statusFilter ||
        (statusFilter === "open" ? !c.completed_at : !!c.completed_at)) &&
      (view !== "mine" || cardMatchesMember(c, current.id)) &&
      (view !== "done" || !!c.completed_at),
  );
  const unread = allState.notifications
    .filter((n) => n.recipient_id === current.id && !n.seen_at)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const title =
    view === "urgent" ? "Urgent" :
    view === "analytics" ? (analyticsActor ? "Dein Fortschritt" : "Seite nicht gefunden") :
    view === "archive"
      ? "Archiv"
      : view === "mine"
      ? "Meine Karten"
      : view === "done"
        ? "Erledigt"
        : view === "team"
          ? "Unser Team"
          : view === "docs"
            ? "Docs"
          : projectFilter
            ? projects.find((c) => c.id === projectFilter)?.name ||
              "Taskboard"
            : "Taskboard";
  const filtersActive = [
    projectFilter,
    memberFilter,
    readFilter,
    labelFilter,
    statusFilter,
    search,
  ].some(Boolean);
  const resetFilters = () => {
    setProjectFilter("");
    setMemberFilter("");
    setReadFilter("");
    setLabelFilter("");
    setStatusFilter("");
    setSearch("");
  };
  const navigate = (next: typeof view, project = "") => {
    if (next === "analytics" && analyticsAccess.status !== "allowed") return;
    changeView(next);
    resetFilters();
    setProjectFilter(project);
  };
  const signOut = async () => {
    if (demoMode || !supabase) return;
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      setShowAccount(false);
    } catch {
      w.setError("Abmelden hat nicht geklappt. Bitte versuche es erneut.");
    }
  };
  const editedCard = cardEditor?.id
    ? state.cards.find((c) => c.id === cardEditor.id)
    : undefined;
  const editorProps = { state, current, mutate, busy };
  const boardHeading = (
    <section className="board-heading">
      <div>
        {view === "team" ? (
          <div className="eyebrow">
            <span className="live-dot" />
            GUTE ARBEIT IST TEAMARBEIT
          </div>
        ) : (
          <div className="board-eyebrow-space" aria-hidden="true" />
        )}
        <h1>
          {title}
          <span className="title-dot">.</span>
        </h1>
        <p>
          {view === "team"
            ? "Die richtigen Menschen. Der gemeinsame Überblick."
            : view === "done"
              ? "Kleine Schritte. Zusammen viel geschafft."
              : "Trello nur schöner und gratis."}
        </p>
      </div>
      <div className="heading-right">
        <TeamAvatars
          key={w.activeWorkspaceId}
          profiles={workspaceProfiles}
          label={`Zugriff auf ${activeWorkspace.name}`}
        />
        <span className="team-copy">
          {workspaceProfiles.length}{" "}
          {workspaceProfiles.length === 1 ? "Person" : "Personen"} mit Zugriff
        </span>
      </div>
    </section>
  );
  return (
    <TooltipProvider>
      <div className="app-shell">
        <aside className="sidebar">
          <a
            href="/"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              navigate("board");
            }}
            aria-label="SIMPL Taskboard"
          >
            <BrandLogo />
          </a>
          <WorkspaceSwitcher
            state={allState}
            current={current}
            activeId={w.activeWorkspaceId}
            select={w.selectWorkspace}
            edit={(workspace) => setWorkspaceEditor({ workspace })}
          />
          <div className="sidebar-scroll">
            <span className="section-label">WORKSPACE</span>
            <nav aria-label="Hauptnavigation">
              <button
                aria-label="Taskboard"
                className={`nav-item ${view === "board" && !projectFilter ? "active" : ""}`}
                onClick={() => navigate("board")}
              >
                <LayoutGrid />
                Taskboard<span className="nav-count">{state.cards.filter((card) => !card.archived_at).length}</span>
              </button>
              <button aria-label="Urgent" className={`nav-item ${view === "urgent" ? "active" : ""}`} onClick={() => navigate("urgent")}>
                <span className="urgent-filter-mark" aria-hidden="true" />Urgent
                <span className="nav-count">{state.cards.filter(card => card.urgent_due_on && !card.completed_at && !card.archived_at).length}</span>
              </button>
              <button
                aria-label="Meine Karten"
                className={`nav-item ${view === "mine" ? "active" : ""}`}
                onClick={() => navigate("mine")}
              >
                <SquareCheck />
                Meine Karten
              </button>
              <button
                aria-label="Erledigt"
                className={`nav-item ${view === "done" ? "active" : ""}`}
                onClick={() => navigate("done")}
              >
                <CheckCheck />
                Erledigt
              </button>
              <button aria-label="Archiv" className={`nav-item ${view === "archive" ? "active" : ""}`} onClick={() => navigate("archive")}>
                <Archive />Archiv
              </button>
            </nav>
            <span className="section-label project-caption">
              PROJEKTE{" "}
              {admin && (
                <button
                  className="icon-button"
                  aria-label="Projekt erstellen"
                  onClick={() => setColumnEditor({})}
                >
                  <Plus size={14} />
                </button>
              )}
            </span>
            <nav aria-label="Projektfilter">
              {projects.map((c) => (
                  <button
                    className={`nav-item project-nav ${projectFilter === c.id ? "active" : ""}`}
                    key={c.id}
                    onClick={() => navigate(c.archived ? "archive" : "board", c.id)}
                  >
                    <i className={`dot ${c.color}`} />
                    {c.name}
                    <span className="subtle-count">
                      {
                        state.cards.filter(
                          (t) => matchesProject(t, c.id) && (view === "archive" ? !!t.archived_at : !t.completed_at && !t.archived_at),
                        ).length
                      }
                    </span>
                  </button>
                ))}
            </nav>
            <div className="sidebar-bottom">
              {analyticsAccess.status === "allowed" && analyticsActor && (
                <button type="button" className={`nav-item personal-analytics-nav ${view === "analytics" ? "active" : ""}`} onClick={() => navigate("analytics")} aria-label="Dein Fortschritt"><ChartNoAxesCombined />Dein Fortschritt<ArrowUpRight size={14} /></button>
              )}
              {admin && (
                <button
                  className={`nav-item ${view === "team" ? "active" : ""}`}
                  onClick={() => navigate("team")}
                  aria-label="Team & Zugänge"
                >
                  <Users />
                  Team & Zugänge
                  <ArrowUpRight size={14} />
                </button>
              )}
              <button
                className="profile-bar"
                onClick={() => setShowAccount(true)}
                aria-label="Mein Profil"
              >
                <Avatar profile={current} />
                <div>
                  <b>{current.name}</b>
                  <small>{admin ? "Administrator" : "Mitarbeiter"}</small>
                </div>
                <ChevronsUpDown size={14} />
              </button>
              <button
                className={`nav-item sidebar-docs ${view === "docs" ? "active" : ""}`}
                onClick={() => navigate("docs")}
                aria-label="Docs"
              >
                <BookOpen />
                Docs
                <ArrowUpRight size={14} />
              </button>
              <Tooltip
                content={
                  demoMode
                    ? "In der lokalen Demo gibt es keine angemeldete Sitzung."
                    : "Abmelden"
                }
              >
                <button
                  type="button"
                  className="nav-item sidebar-logout"
                  aria-label="Abmelden"
                  disabled={demoMode || busy}
                  onClick={() => void signOut()}
                >
                  <LogOut />
                  Abmelden
                </button>
              </Tooltip>
            </div>
          </div>
        </aside>
        <main className="main-area">
          <header className="topbar">
            <div className="breadcrumb">
              {view === "analytics" && analyticsActor ? "Development" : activeWorkspace.name}
              <ChevronRight size={14} />
              <span>{title}</span>
            </div>
            <div className="topbar-actions">
              {view !== "analytics" && <div className={`search${view === "docs" ? " docs-header-search" : ""}`}>
                <Search size={17} />
                <input
                  ref={searchRef}
                  placeholder={view === "docs" ? "Frage zu SIMPL stellen …" : "Karten durchsuchen …"}
                  aria-label={view === "docs" ? "Fragen und Antworten durchsuchen" : "Karten durchsuchen"}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    if (view === "team") changeView("board");
                  }}
                />
                <kbd>⌘ K</kbd>
                {view === "docs" && <DocsSearchPopover query={search} />}
              </div>}
              <WrappedButton accountId={accountId} workspaces={allState?.workspaces} blocked={changelogTour.show || Boolean(cardEditor)} />
              <NotificationBell
                unreadCount={unread.length}
                open={showNews}
                onClick={() => setShowNews((v) => !v)}
              />
              <ChangelogButton userId={current.id} admin={admin} />
              <button
                className="avatar-button"
                aria-label="Profil öffnen"
                onClick={() => setShowAccount(true)}
              >
                <Avatar profile={current} />
              </button>
            </div>
          </header>
          {showNews && (
            <section
              className={`news-panel ${newsCollapsed ? "collapsed" : ""}`}
              aria-label="Neuigkeiten"
            >
              <header>
                <Bell size={17} />
                <h2>Neuigkeiten</h2>
                <span className="news-count">{unread.length}</span>
                <button
                  className="icon-button"
                  aria-label={
                    newsCollapsed
                      ? "Neuigkeiten aufklappen"
                      : "Neuigkeiten einklappen"
                  }
                  onClick={() => setNewsCollapsed((v) => !v)}
                >
                  <ChevronDown
                    size={16}
                    style={{
                      transform: newsCollapsed ? "rotate(180deg)" : undefined,
                    }}
                  />
                </button>
                <button
                  className="icon-button"
                  aria-label="Neuigkeiten schließen"
                  onClick={() => setShowNews(false)}
                >
                  <X size={16} />
                </button>
              </header>
              {!newsCollapsed && (
                <>
                  {unread.length ? (
                    <>
                      <div className="news-actions">
                        <span>Das ist neu für dich</span>
                        <button
                          onClick={() =>
                            void mutate({ type: "notifications.seen" })
                          }
                          disabled={busy}
                        >
                          <CheckCheck size={13} />
                          Alle gesehen
                        </button>
                      </div>
                      <div className="news-list">
                        {unread.map((n) => (
                          <button
                            className="news-item"
                            key={n.id}
                            onClick={() => {
                              const target = allState.cards.find(
                                (c) => c.id === n.card_id,
                              );
                              const workspaceId = n.workspace_id || target?.workspace_id;
                              if (workspaceId) w.selectWorkspace(workspaceId);
                              if (target) openCard(target.id);
                              else navigate("board");
                              void mutate({
                                type: "notifications.seen",
                                id: n.id,
                              });
                            }}
                          >
                            <Avatar
                              profile={allState.profiles.find(
                                (p) => p.id === n.actor_id,
                              )}
                            />
                            <div>
                              <b>
                                {
                                  allState.profiles.find(
                                    (p) => p.id === n.actor_id,
                                  )?.name || "Ein Teammitglied"
                                }
                              </b>
                              <span> {notificationAction(n.event_type)}</span>
                              <strong>{n.subject || "Karte"}</strong>
                              <small>
                                {
                                  allState.workspaces.find(
                                    (workspace) => workspace.id === n.workspace_id,
                                  )?.name
                                }
                              </small>
                              <p>{n.body}</p>
                              <time dateTime={n.created_at}>
                                {timestamp(n.created_at)}
                              </time>
                            </div>
                            <i className="live-dot" />
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="news-empty">
                      <span>
                        <CheckCheck size={26} />
                      </span>
                      <b>Alles auf dem neuesten Stand.</b>
                      <p>
                        Neue Karten, Kommentare und Änderungen
                        <br />
                        findest du hier.
                      </p>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
          {view === "analytics" ? analyticsActor && analyticsAccess.status === "checking" ? <PersonalAnalyticsSkeleton /> : analyticsAccess.status === "allowed" && analyticsActor ? <PersonalAnalyticsEntry actorId={analyticsActor} revision={allState.access_revision?.board_version} /> : <section className="personal-entry-state" role={analyticsActor ? "alert" : undefined}><h1>{analyticsActor ? "Dein Bereich ist gerade nicht erreichbar." : "Seite nicht gefunden."}</h1>{analyticsActor && <button type="button" className="secondary" onClick={analyticsAccess.retry}><RefreshCw size={14} />Erneut versuchen</button>}<button type="button" className="secondary" onClick={() => navigate("board")}>Zum Taskboard</button></section> : view === "docs" ? <DocsPage search={search} onSearchChange={setSearch} /> : <>
          {view === "team" && admin && boardHeading}
          {view === "team" && admin ? (
            <div className="team-page">
              <div className="team-toolbar">
                <p>{state.profiles.length} Mitglieder · alle Workspaces</p>
                <button
                  className="primary"
                  onClick={() => setProfileEditor({})}
                >
                  <Plus size={16} />
                  Zugang erstellen
                </button>
              </div>
              <div className="team-grid">
                {state.profiles.map((p) => (
                  <article
                    className={`member-card ${!p.active ? "inactive" : ""}`}
                    key={p.id}
                  >
                    <Avatar profile={p} />
                    <div>
                      <h3>{p.name}</h3>
                      <p>{p.email}</p>
                    </div>
                    <span
                      className={`label ${p.role === "admin" ? "green" : "slate"}`}
                    >
                      {p.role === "admin" ? "Admin" : "Mitarbeiter"}
                    </span>
                    <dl>
                      <dt>Start-Workspace</dt>
                      <dd>
                        {
                          allState.workspaces.find(
                            (workspace) =>
                              workspace.id === p.default_workspace_id,
                          )?.name
                        }
                      </dd>
                      <dt>Status</dt>
                      <dd>{p.active ? "Aktiv" : "Deaktiviert"}</dd>
                    </dl>
                    <button
                      className="secondary"
                      onClick={() => setProfileEditor({ profile: p })}
                    >
                      Zugang bearbeiten
                      <ArrowUpRight size={13} />
                    </button>
                  </article>
                ))}
              </div>
              <p className="team-note">
                <ShieldCheck size={16} />
                Alle aktiven Mitglieder sehen und bearbeiten alle Karten. Nur
                Admins verwalten Workspaces, Projekte und Zugänge.
              </p>
            </div>
          ) : (
            <BoardViewport
              key={`${w.activeWorkspaceId}:${view}`}
              heading={view === "archive" ? <ArchiveHeading /> : boardHeading}
              controls={
                <div className={`board-toolbar${view === "archive" ? " archive-toolbar" : ""}`}>
                  <div className="board-tabs">
                    {view === "archive" ? <div className="view-tab selected archive-view-label">
                      <Archive size={16} />Archiv<span>{cards.length}</span>
                    </div> : <button
                      className="view-tab selected"
                      onClick={() => navigate("board")}
                    >
                      <LayoutGrid size={16} />
                      Board<span>{cards.length}</span>
                    </button>}
                    <span className="toolbar-divider" />
                    <div className="member-select">
                      {view === "archive" ? <Select
                        label="Archiv nach Projekt filtern"
                        variant="toolbar"
                        value={projectFilter}
                        onValueChange={setProjectFilter}
                        options={[
                          { value: "", label: "Alle Projekte", icon: <LayoutGrid size={15} /> },
                          ...projects.map((column) => ({
                            value: column.id, label: column.name, icon: <i className={`dot ${column.color}`} />,
                          })),
                          { value: "unassigned", label: "Nicht zugeordnet", icon: <Archive size={15} /> },
                        ]}
                      /> : <Select
                        label="Nach Mitglied filtern"
                        variant="toolbar"
                        icon={<Users size={15} />}
                        value={memberFilter}
                        onValueChange={setMemberFilter}
                        options={[
                          {
                            value: "",
                            label: "Alle Mitglieder",
                            icon: <Users size={15} />,
                          },
                          ...state.profiles
                            .filter((p) => p.active)
                            .map((p) => ({
                              value: p.id,
                              label: p.name,
                              icon: (
                                <Avatar profile={p} small tooltip={false} />
                              ),
                            })),
                        ]}
                      />}
                    </div>
                  </div>
                  <div className="toolbar-actions">
                    {view !== "archive" && (
                      <ReadFilterButton
                        value={readFilter}
                        onValueChange={setReadFilter}
                      />
                    )}
                    {view !== "archive" && <button
                      className="secondary label-manage"
                      onClick={() => setShowLabels(true)}
                    >
                      <Tag size={14} />
                      Labels
                    </button>}
                    <PopoverPrimitive.Root
                      open={showFilters}
                      onOpenChange={setShowFilters}
                    >
                      <PopoverPrimitive.Trigger asChild>
                        <button
                          className={`secondary ${showFilters ? "filter-active" : ""}`}
                        >
                          <SlidersHorizontal size={15} />
                          Filter{filtersActive && <i className="live-dot" />}
                        </button>
                      </PopoverPrimitive.Trigger>
                      <PopoverPrimitive.Portal>
                        <PopoverPrimitive.Content
                          className="filter-panel"
                          sideOffset={9}
                          align="end"
                          collisionPadding={12}
                          aria-label={view === "archive" ? "Archiv filtern" : "Board filtern"}
                        >
                          <header className="filter-heading">
                            <span>
                              <SlidersHorizontal size={15} />
                              {view === "archive" ? "Archiv filtern" : "Board filtern"}
                            </span>
                            <PopoverPrimitive.Close
                              className="icon-button"
                              aria-label="Filter schließen"
                            >
                              <X size={15} />
                            </PopoverPrimitive.Close>
                          </header>
                          {view === "archive" && <label className="field">
                            Erstellt von / zugewiesen an
                            <Select label="Archiv nach Mitglied filtern" variant="filter" value={memberFilter} onValueChange={setMemberFilter}
                              options={[
                                { value: "", label: "Alle Mitglieder", icon: <Users size={15} /> },
                                ...state.profiles.map((profile) => ({ value: profile.id, label: profile.name, icon: <Avatar profile={profile} small tooltip={false} /> })),
                              ]}
                            />
                          </label>}
                          <label className="field">
                            Label
                            <Select
                              label="Nach Label filtern"
                              variant="filter"
                              value={labelFilter}
                              onValueChange={setLabelFilter}
                              options={[
                                {
                                  value: "",
                                  label: "Alle Labels",
                                  icon: <Tag size={14} />,
                                },
                                ...orderedLabels(state.labels).map((l) => ({
                                  value: l.id,
                                  label: l.name,
                                  icon: (
                                    <i className={`select-color ${isUrgentLabel(l) ? "urgent-filter-mark" : l.color}`} />
                                  ),
                                })),
                              ]}
                            />
                          </label>
                          <label className="field">
                            Status
                            <Select
                              label="Nach Status filtern"
                              variant="filter"
                              value={statusFilter}
                              onValueChange={setStatusFilter}
                              options={[
                                {
                                  value: "",
                                  label: "Alle Karten",
                                  icon: <LayoutGrid size={14} />,
                                },
                                {
                                  value: "open",
                                  label: "Offen",
                                  icon: <SquareCheck size={14} />,
                                },
                                {
                                  value: "done",
                                  label: "Erledigt",
                                  icon: <CheckCheck size={14} />,
                                },
                              ]}
                            />
                          </label>
                          <footer className="filter-footer">
                            <span>
                              {cards.length}{" "}
                              {cards.length === 1 ? "Karte" : "Karten"}
                            </span>
                            <button
                              className="text-button"
                              disabled={!filtersActive}
                              onClick={resetFilters}
                            >
                              Zurücksetzen
                              <RefreshCw size={12} />
                            </button>
                          </footer>
                        </PopoverPrimitive.Content>
                      </PopoverPrimitive.Portal>
                    </PopoverPrimitive.Root>
                    {view !== "archive" && <button
                      className="primary"
                      onClick={() =>
                        setCardEditor({ column: projectFilter && !projectFilter.startsWith("label:") ? projectFilter : undefined })
                      }
                      disabled={
                        !state.columns.some((c) => c.kind === "project" && !c.archived_at)
                      }
                    >
                      <Plus size={17} />
                      Neue Karte
                    </button>}
                  </div>
                </div>
              }
            >
              {view !== "archive" && filtersActive && cards.length === 0 && (
                <div className="no-results">
                  <Search size={17} />
                  Keine Karten gefunden. Passe die Suche oder deine Filter an.
                </div>
              )}
              {view === "archive" ? <ArchiveList cards={cards} state={state} open={openCard} filtered={filtersActive} reset={resetFilters} /> : <Board
                {...{ state, current, mutate, busy }}
                movingCardIds={w.movingCardIds}
                unreadComments={unreadComments}
                visible={cards}
                open={openCard}
                create={(column) => setCardEditor({ column })}
                editColumn={(column) => {
                  if (!column || column.kind === "project")
                    setColumnEditor({ column });
                }}
              />}
            </BoardViewport>
          )}
          </>}
          <footer className="board-status">
            <span>
              <span className="live-dot" />
              {busy
                ? "Wird gespeichert …"
                : demoMode
                  ? "Lokale Demo · nur auf diesem Gerät"
                  : w.connected
                    ? "Verbunden · Änderungen live"
                    : "Zugriffsprüfung alle 5 Sekunden"}
            </span>
            <span>
              {view === "analytics" ? "Dein Fortschritt. Nur für dich." : view === "archive" ? "Originale Inhalte. Jederzeit nachlesen." : view === "docs" ? "Einfach nachlesen. Direkt weiterarbeiten." : "Karten verschieben. Fortschritt schaffen."}
              <CheckCheck size={14} />
            </span>
          </footer>
        </main>
        {w.error && (
          <div className="error-toast" role="alert">
            <p>{w.error}</p>
            <button
              aria-label="Fehlermeldung schließen"
              onClick={() => w.setError("")}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {cardEditor && editedCard?.archived_at && <ArchivedCard card={editedCard} state={state} close={() => setCardEditor(null)} />}
        {cardEditor && !editedCard?.archived_at && (!cardEditor.id || editedCard) && (
          <CardEditor
            key={cardEditor.id || "new"}
            {...editorProps}
            workspaceId={w.activeWorkspaceId}
            card={editedCard}
            initialColumn={cardEditor.column}
            session={cardEditor.session}
            close={() => {
              cardEditor.session?.close();
              setCardEditor(null);
            }}
            editLabels={() => setShowLabels(true)}
          />
        )}
        {columnEditor &&
          (!columnEditor.column || columnEditor.column.kind === "project") && (
            <ColumnEditor
              {...editorProps}
              workspaceId={w.activeWorkspaceId}
              column={columnEditor.column}
              close={() => setColumnEditor(null)}
            />
          )}
        <div className="card-undo-stack">
          {w.undoOffers?.map((offer) => (
            <CardUndoToast
              key={offer.id}
              offer={offer}
              state={allState}
              update={w.updateUndoOffer}
              remove={w.finishUndoOffer}
            />
          ))}
        </div>
        {showLabels && (
          <LabelEditor
            {...editorProps}
            workspaceId={w.activeWorkspaceId}
            close={() => setShowLabels(false)}
          />
        )}
        {profileEditor && admin && (
          <ProfileEditor
            {...editorProps}
            state={allState}
            initialWorkspaceId={w.activeWorkspaceId}
            demo={demoMode}
            profile={profileEditor.profile}
            close={() => setProfileEditor(null)}
          />
        )}
        {showAccount && (
          <Dialog
            title="Dein Konto."
            description={current.email}
            onClose={() => setShowAccount(false)}
            wide
          >
            <div className="account-settings">
              <section className="simple-form account-profile-pane">
              <div className="account-info">
                <Avatar profile={current} />
                <div>
                  <h3>{current.name}</h3>
                  <p>
                    {admin ? "Administrator" : "Mitarbeiter"} ·{" "}
                    {
                      allState.workspaces.find(
                        (workspace) =>
                          workspace.id === current.default_workspace_id,
                      )?.name
                    }
                  </p>
                </div>
              </div>
              {demoMode ? (
                <>
                  <div className="demo-notice">
                    Lokale Vorschau: Änderungen bleiben nur in diesem Browser.
                    Es werden keine echten Konten erstellt. Die
                    Demo-Zugriffssperren sind keine Sicherheitsgrenze.
                  </div>
                  <label className="field">
                    Demo-Perspektive wechseln
                    <Select
                      label="Demo-Perspektive wechseln"
                      value={w.demoUser}
                      onValueChange={(next) => {
                        w.setDemoUser(next);
                        setShowAccount(false);
                        navigate("board");
                      }}
                      options={w.demoProfiles
                        .filter((p) => p.active)
                        .map((p) => ({
                          value: p.id,
                          label: `${p.name} · ${p.role === "admin" ? "Admin" : "Mitarbeiter"}`,
                          icon: <Avatar profile={p} small tooltip={false} />,
                        }))}
                    />
                  </label>
                </>
              ) : (
                <>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setPasswordBusy(true);
                      setPasswordMessage("");
                      try {
                        const result = await supabase!.auth.updateUser({
                          password: newPassword,
                        });
                        if (result.error)
                          setPasswordMessage(
                            "Passwort konnte nicht geändert werden. Bitte erneut anmelden und versuchen.",
                          );
                        else {
                          setPasswordMessage("Dein Passwort wurde geändert.");
                          setNewPassword("");
                        }
                      } catch {
                        setPasswordMessage(
                          "Verbindung fehlgeschlagen. Bitte erneut versuchen.",
                        );
                      } finally {
                        setPasswordBusy(false);
                      }
                    }}
                  >
                    <label className="field">
                      Neues Passwort
                      <input
                        required
                        type="password"
                        autoComplete="new-password"
                        minLength={12}
                        maxLength={128}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Mindestens 12 Zeichen"
                      />
                    </label>
                    <button className="secondary" disabled={passwordBusy}>
                      Passwort ändern
                    </button>
                    {passwordMessage && (
                      <p role="status" className="form-hint">
                        {passwordMessage}
                      </p>
                    )}
                  </form>
                  <button className="secondary" onClick={() => void signOut()}>
                    <LogOut size={15} />
                    Abmelden
                  </button>
                </>
              )}
              </section>
              <EmailPreferences
                userId={current.id}
                workspaces={allState.workspaces}
                columns={allState.columns}
                activeWorkspaceId={w.activeWorkspaceId}
                demo={demoMode}
              />
            </div>
          </Dialog>
        )}
        {workspaceEditor && admin && (
          <WorkspaceEditor
            state={allState}
            workspace={workspaceEditor.workspace}
            mutate={mutate}
            busy={busy}
            close={() => setWorkspaceEditor(null)}
            created={w.selectWorkspace}
          />
        )}
        {changelogTour.show && (
          <Suspense fallback={null}>
            <ChangelogTour onDone={changelogTour.acknowledge} />
          </Suspense>
        )}
        {cardParty.party && !cardEditor && !changelogTour.show && (
          <Suspense fallback={null}>
            <CardParty name={cardParty.party.name} cardTitle={cardParty.party.cardTitle} onDone={cardParty.endParty} />
          </Suspense>
        )}
      </div>
    </TooltipProvider>
  );
}
