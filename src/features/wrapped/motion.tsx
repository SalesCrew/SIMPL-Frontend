import { Fragment, useEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

const reduced = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
/** True when the person asked for less motion: nothing moves on by itself, nothing animates. */
export const useMotionOff = () =>
  useSyncExternalStore(
    (cb) => { reduced?.addEventListener("change", cb); return () => reduced?.removeEventListener("change", cb); },
    () => !!reduced?.matches,
    () => false,
  );

export const at = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

const nf = new Intl.NumberFormat("de-AT");
export const num = (v: number) => nf.format(v);

/** Counts up to a number once, from when the page appears. */
export function Count({ to, delay = 0.2, duration = 1.3, format = num }: { to: number; delay?: number; duration?: number; format?: (v: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const off = useMotionOff();
  const fmt = useRef(format);
  fmt.current = format;
  useEffect(() => {
    const el = ref.current;
    if (!el || off) return;
    const start = performance.now() + delay * 1000;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / (duration * 1000)));
      el.textContent = fmt.current(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    el.textContent = fmt.current(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, delay, duration, off]);
  return <span ref={ref}>{format(to)}</span>;
}

/** Fades and lifts its content in. */
export function Rise({ children, delay = 0.1, className = "", as: Tag = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "p" | "span" }) {
  return <Tag className={`wr-rise ${className}`} style={at(delay)}>{children}</Tag>;
}

/**
 * Headline in the Wrapped style: words arrive one by one, dimmed; the words in **…** light up
 * once the sentence is complete.
 */
export function Say({ text, delay = 0.25, className = "", as: Tag = "p" }: { text: string; delay?: number; className?: string; as?: "p" | "h2" }) {
  const words = useMemo(() => {
    let lit = false;
    return text.split(" ").filter(Boolean).map((word) =>
      word.split("**").map((t, k) => {
        if (k > 0) lit = !lit;
        return { t, lit };
      }).filter((part) => part.t),
    );
  }, [text]);
  const step = 0.05;
  const light = delay + words.length * step + 0.25;
  return (
    <Tag className={`wr-say ${className}`} style={{ "--light": `${light}s` } as CSSProperties}>
      {words.map((parts, i) => (
        <Fragment key={i}>
          <span className="wr-w" style={at(delay + i * step)}>
            {parts.map((part, k) => <span key={k} className={part.lit ? "wr-lit" : undefined}>{part.t}</span>)}
          </span>
          {i < words.length - 1 && " "}
        </Fragment>
      ))}
    </Tag>
  );
}

/** Big display text whose letters fall into place. */
export function Letters({ text, delay = 0.15 }: { text: string; delay?: number }) {
  return (
    <span aria-label={text}>
      {[...text].map((ch, i) => <span key={i} aria-hidden="true" className="wr-letter" style={at(delay + i * 0.07)}>{ch}</span>)}
    </span>
  );
}
