import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { explode } from "./boom";
import { useMotionOff } from "./motion";
import { SCENES, type SceneKey } from "./scenes";

export type StoryPage = {
  key: string;
  scene: SceneKey;
  /** Spoken summary of the page for screen readers. */
  label: string;
  /** Time on screen before the story moves on (ms). The last page always waits. */
  duration?: number;
  render: (api: { restart: () => void; close: () => void }) => ReactNode;
};

const HOLD_MS = 220;
const FULL: CSSProperties = { transform: "scaleX(1)" };
const EMPTY: CSSProperties = { transform: "scaleX(0)" };
const LEAVE_MS = 380;

/**
 * Story player: timed pages with progress bars, tap left or right, hold to pause, arrow keys and space.
 * With reduced motion nothing moves on by itself.
 */
const isControl = (target: EventTarget | null) => target instanceof Element && !!target.closest("button, a");

export function StoryPlayer({ pages, chip, title, closable = true, onEnd, onClose }: {
  pages: StoryPage[];
  chip: string;
  title: string;
  /** False on the first viewing: no close button until the last page. */
  closable?: boolean;
  /** Called when the last page is reached. */
  onEnd?: () => void;
  onClose: () => void;
}) {
  const off = useMotionOff();
  const [view, setView] = useState({ index: 0, dir: 0, run: 0 });
  const [leaving, setLeaving] = useState<{ index: number; id: string; dir: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const bar = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const booming = useRef(false);
  const press = useRef<{ x: number; held: boolean } | null>(null);
  const hold = useRef<number | undefined>(undefined);
  const leaveTimer = useRef<number | undefined>(undefined);
  const viewRef = useRef(view);
  viewRef.current = view;
  pausedRef.current = paused;

  const last = pages.length - 1;
  const page = pages[view.index];
  const id = (index: number, run: number) => `${pages[index].key}-${run}`;

  const go = useCallback((next: number) => {
    const { index, run } = viewRef.current;
    if (next > last) return;
    const target = Math.max(0, next);
    const dir = target > index ? 1 : target < index ? -1 : 0;
    if (!off && target !== index) {
      window.clearTimeout(leaveTimer.current);
      setLeaving({ index, id: id(index, run), dir });
      leaveTimer.current = window.setTimeout(() => setLeaving(null), LEAVE_MS);
    }
    // Update the ref right away, so quick taps or key presses in a row each move one page.
    const nextView = { index: target, dir, run: run + 1 };
    viewRef.current = nextView;
    setView(nextView);
    setPaused(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last, off, pages]);

  const restart = useCallback(() => go(0), [go]);
  // „Zurück zum Board“: the window explodes first (not with reduced motion), then closes.
  const leave = useCallback(async () => {
    if (booming.current) return;
    booming.current = true;
    if (!off && stage.current) await explode(stage.current).catch(() => undefined);
    onClose();
  }, [off, onClose]);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  useEffect(() => {
    if (view.index === last) onEndRef.current?.();
  }, [view.index, last]);
  useEffect(() => () => { window.clearTimeout(leaveTimer.current); window.clearTimeout(hold.current); }, []);

  // Page timer on animation frames: it stops while held or paused and in background tabs.
  const timed = !off && view.index < last;
  const duration = page.duration ?? 6500;
  useEffect(() => {
    const el = bar.current;
    if (!timed || !el) return;
    let elapsed = 0;
    let prev = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      if (!pausedRef.current) elapsed += Math.min(now - prev, 100);
      prev = now;
      const p = Math.min(1, elapsed / duration);
      el.style.transform = `scaleX(${p})`;
      if (p >= 1) { go(viewRef.current.index + 1); return; }
      frame = requestAnimationFrame(tick);
    };
    el.style.transform = "scaleX(0)";
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [view.index, view.run, timed, duration, go]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isControl(e.target) || e.button !== 0) return;
    press.current = { x: e.clientX, held: false };
    window.clearTimeout(hold.current);
    hold.current = window.setTimeout(() => {
      if (press.current) press.current.held = true;
      setPaused(true);
    }, HOLD_MS);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    window.clearTimeout(hold.current);
    const p = press.current;
    press.current = null;
    if (!p) return;
    if (p.held) { setPaused(false); return; }
    const box = e.currentTarget.getBoundingClientRect();
    go(viewRef.current.index + (e.clientX - box.left < box.width * 0.3 ? -1 : 1));
  };
  // Keys work wherever focus sits inside the open dialog, also after tapping the story itself.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || booming.current) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(viewRef.current.index + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(viewRef.current.index - 1); }
      else if (e.key === " " && !isControl(e.target)) { e.preventDefault(); setPaused((v) => !v); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go]);

  const scene = SCENES[page.scene];
  const api = { restart, close: () => void leave() };
  const shown = leaving && leaving.index !== view.index ? [leaving.index, view.index] : [view.index];

  return (
    <div className="wr-shell">
      <button type="button" className="wr-side wr-side-prev" aria-label="Vorherige Seite" disabled={view.index === 0} onClick={() => go(view.index - 1)}><ChevronLeft size={22} /></button>
      <div
        ref={stage}
        className="wr-stage"
        data-paused={paused || undefined}
        data-motion={off ? "off" : undefined}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { window.clearTimeout(hold.current); press.current = null; setPaused(false); }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="wr-bg" style={{ background: scene.bg }} aria-hidden="true">
          {scene.fields.map((f, i) => (
            <i key={i} className={`wr-field wr-field-${i}`} style={{ "--c": f.color, transform: `translate(${f.x}, ${f.y}) scale(${f.scale})` } as CSSProperties} />
          ))}
          <i className="wr-grain" />
        </div>

        <header className="wr-top">
          <div className="wr-progress" aria-hidden="true">
            {pages.map((p, i) => (
              <span key={p.key} className={i < view.index ? "done" : undefined}>
                <i
                  ref={i === view.index ? bar : undefined}
                  style={i < view.index || (i === view.index && !timed) ? FULL : i > view.index ? EMPTY : undefined}
                />
              </span>
            ))}
          </div>
          <div className="wr-head">
            <span className="wr-chip-brand">{chip}</span>
            <span className="wr-head-title">{title}</span>
            <button type="button" className="wr-round" aria-label={paused ? "Weiter abspielen" : "Anhalten"} onClick={() => setPaused((v) => !v)} hidden={!timed}>
              {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
            </button>
            {closable && <button type="button" className="wr-round" aria-label="Schließen" onClick={onClose}><X size={17} /></button>}
          </div>
        </header>

        {shown.map((index) => {
          const current = index === view.index;
          const key = current ? id(index, view.run) : leaving!.id;
          return (
            <section
              key={key}
              className={`wr-page ${current ? "wr-enter" : "wr-leave"}`}
              data-dir={current ? view.dir : leaving!.dir}
              aria-hidden={!current}
              aria-label={current ? `${pages[index].label} (Seite ${index + 1} von ${pages.length})` : undefined}
            >
              {pages[index].render(api)}
            </section>
          );
        })}
        <p className="wr-sr" aria-live="polite">{page.label}</p>
      </div>
      <button type="button" className="wr-side wr-side-next" aria-label="Nächste Seite" disabled={view.index === last} onClick={() => go(view.index + 1)}><ChevronRight size={22} /></button>
    </div>
  );
}
