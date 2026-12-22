import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { ComponentProps, ComponentType } from "react";
import { Tooltip } from "../../components/ui/Tooltip";
import { demoMode } from "../../data";
import { useFeatureTour } from "../feature-tour/useFeatureTour";
import { canPreviewWrapped, isWrappedWorkspace, loadWrappedStats, WRAPPED_STARTS_AT, WRAPPED_TOUR } from "./source";
import type { WrappedStats } from "./types";
import "./wrapped-button.css";

const loadStory = () => import("./Wrapped");
/** If the file cannot be loaded, the story closes again and the board stays; it returns with the next page load. */
function StoryMissing({ onClose }: { onClose: () => void }) {
  useEffect(onClose, []);
  return null;
}
const Wrapped = lazy<ComponentType<ComponentProps<typeof import("./Wrapped")["default"]>>>(() =>
  loadStory().catch(() => ({ default: StoryMissing })));

/** True from `at` on; flips by itself when that moment passes while SIMPL is open. */
function useStarted(at: number) {
  const [started, setStarted] = useState(() => Date.now() >= at);
  useEffect(() => {
    if (started) return;
    const check = () => { if (Date.now() >= at) setStarted(true); };
    const wait = at - Date.now();
    const timer = wait < 2 ** 31 - 1 ? window.setTimeout(check, Math.max(0, wait) + 250) : undefined;
    // Timers stall while a laptop sleeps: check again when the tab comes back.
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [at, started]);
  return started;
}

function useWrappedStats(enabled: boolean, workspaceId: string | null) {
  const [stats, setStats] = useState<WrappedStats | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadWrappedStats(workspaceId).then(
      (loaded) => { if (alive) setStats(loaded); },
      () => { /* No numbers, no story: SIMPL just carries on. */ },
    );
    return () => { alive = false; };
  }, [enabled, workspaceId]);
  return enabled ? stats : null;
}

/**
 * The year story. From the start time it opens once by itself for everyone in Development and can
 * only be left from the last page; after that it can be watched again from the header, with a close button.
 */
export function WrappedButton({ accountId, workspaces, blocked }: {
  accountId: string | null;
  workspaces: { id: string; name: string }[] | undefined;
  /** Another dialog is open (card, „Was ist neu“ tour): the story waits for it. */
  blocked: boolean;
}) {
  const started = useStarted(WRAPPED_STARTS_AT) || demoMode;
  const preview = accountId ? canPreviewWrapped(accountId) : false;
  const workspaceId = workspaces?.find(isWrappedWorkspace)?.id ?? null;
  const stats = useWrappedStats(Boolean(accountId) && (started || preview), workspaceId);
  const tour = useFeatureTour(WRAPPED_TOUR, started && stats ? accountId : null);
  const [mode, setMode] = useState<"first" | "again" | null>(null);
  const autoOpened = useRef(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (tour.show && !blocked && !mode && !autoOpened.current) {
      autoOpened.current = true;
      setMode("first");
    }
  }, [tour.show, blocked, mode]);

  // A deploy removes the story's file from the server, so a tab that is already open fetches it early.
  useEffect(() => {
    if (accountId && workspaceId) loadStory().catch(() => { /* StoryMissing handles it if it is still missing later. */ });
  }, [accountId, workspaceId]);

  const close = () => {
    setMode(null);
    // The dialog unmounts on close, so hand focus back to the button ourselves.
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  };

  if (!accountId || !stats || !(started || preview)) return null;
  const year = String(stats.year).slice(2);
  return (
    <>
      <Tooltip content={`Euer Jahr ${stats.year} in Karten`}>
        <button
          ref={button}
          type="button"
          className="wrapped-button"
          aria-haspopup="dialog"
          aria-expanded={Boolean(mode)}
          onClick={() => setMode(tour.show ? "first" : "again")}
        >
          <span>Wrapped</span>
          <b>{year}</b>
        </button>
      </Tooltip>
      {mode && (
        <Suspense fallback={null}>
          <Wrapped
            stats={stats}
            mustFinish={mode === "first"}
            onEnd={() => { if (tour.show) tour.acknowledge(); }}
            onClose={close}
          />
        </Suspense>
      )}
    </>
  );
}
