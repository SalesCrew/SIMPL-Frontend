import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlignLeft,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Images,
  Info,
  Lightbulb,
  Maximize2,
  Rocket,
  TrendingUp,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { changelogEntries } from "./entries";
import { focusPoint, formatDay, formatShortDay, groupByMonth, kindLabel, markerPosition, paragraphs } from "./format";
import { visibleTo } from "./meta";
import { isNew } from "./seen";
import type { ChangelogAnnotation, ChangelogEntry, ChangelogKind, ChangelogSection, ChangelogStep } from "./types";
import "./changelog.css";

const kindIcon = { feature: Rocket, improvement: TrendingUp, fix: Wrench } satisfies Record<ChangelogKind, unknown>;

type Escape = () => boolean;

export default function ChangelogDialog({
  admin,
  newSince,
  initialEntryId,
  onClose,
}: {
  admin: boolean;
  newSince: number;
  /** Opens straight into this entry (from a card's megaphone); "Alle Änderungen" still leads to the list. */
  initialEntryId?: string;
  onClose: () => void;
}) {
  const entries = useMemo(() => changelogEntries.filter(visibleTo(admin)), [admin]);
  const groups = useMemo(() => groupByMonth(entries), [entries]);
  const freshCount = entries.filter((entry) => isNew(entry, newSince)).length;
  const [selectedId, setSelectedId] = useState<string | null>(initialEntryId ?? null);
  const selected = entries.find((entry) => entry.id === selectedId) ?? null;
  const visual = !!selected?.steps?.length;
  const lastOpened = useRef<string | null>(initialEntryId ?? null);
  const listRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  // Children register handlers so Escape and arrow keys work wherever focus is inside the dialog.
  const escapeRef = useRef<Escape | null>(null);
  const arrowRef = useRef<((direction: 1 | -1) => void) | null>(null);

  useEffect(() => {
    if (selectedId) backRef.current?.focus({ preventScroll: true });
    else if (lastOpened.current)
      listRef.current?.querySelector<HTMLButtonElement>(`[data-entry="${lastOpened.current}"]`)?.focus({ preventScroll: true });
  }, [selectedId]);

  const open = (id: string) => {
    lastOpened.current = id;
    setSelectedId(id);
  };
  const back = () => setSelectedId(null);

  return (
    <DialogPrimitive.Root open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="modal-overlay changelog-overlay" />
        <DialogPrimitive.Content
          className={`changelog-dialog${selected ? " is-detail" : ""}${visual ? " is-visual" : ""}`}
          aria-describedby={undefined}
          onEscapeKeyDown={(event) => {
            if (escapeRef.current?.()) event.preventDefault();
            else if (selected) {
              event.preventDefault();
              back();
            }
          }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            if ((event.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
            arrowRef.current?.(event.key === "ArrowRight" ? 1 : -1);
          }}
        >
          <section className="cl-view cl-overview" inert={!!selected} aria-hidden={!!selected || undefined}>
            <header className="cl-hero">
              <div className="cl-hero-copy">
                <span className="cl-eyebrow">
                  <span className="cl-eyebrow-dot" aria-hidden="true" />
                  Changelog
                  {freshCount > 0 && <span className="cl-fresh-count">{freshCount} neu für dich</span>}
                </span>
                <DialogPrimitive.Title className="cl-hero-title">
                  Was ist neu<span aria-hidden="true">.</span>
                </DialogPrimitive.Title>
                <p className="cl-hero-sub">Jede fertige SIMPL-Aufgabe landet hier – mit Bildern, wo sich etwas sichtbar ändert.</p>
              </div>
              <DialogPrimitive.Close className="icon-button cl-close" aria-label="Schließen">
                <X size={19} />
              </DialogPrimitive.Close>
            </header>
            <div className="cl-list" ref={listRef}>
              {groups.map((group) => (
                <section className="cl-month" key={group.month} aria-label={group.month}>
                  <h3>{group.month}</h3>
                  <ul>
                    {group.entries.map((entry, index) => (
                      <li key={entry.id} style={{ "--row": index } as CSSProperties}>
                        <EntryRow entry={entry} fresh={isNew(entry, newSince)} onOpen={() => open(entry.id)} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              {!entries.length && <p className="cl-empty">Noch keine Änderungen – sobald eine Aufgabe fertig ist, steht sie hier.</p>}
            </div>
          </section>
          {selected && (
            <section className="cl-view cl-detail" key={selected.id} aria-labelledby={`cl-title-${selected.id}`}>
              <header className="cl-detail-header">
                <div className="cl-detail-bar">
                  <button ref={backRef} type="button" className="cl-back" onClick={back}>
                    <ChevronLeft size={16} />
                    Alle Änderungen
                  </button>
                  <DialogPrimitive.Close className="icon-button cl-close" aria-label="Schließen">
                    <X size={19} />
                  </DialogPrimitive.Close>
                </div>
                <EntryMeta entry={selected} long />
                <h2 id={`cl-title-${selected.id}`}>{selected.title}</h2>
              </header>
              {selected.steps?.length ? (
                <Story entry={selected} steps={selected.steps} done={back} escapeRef={escapeRef} arrowRef={arrowRef} />
              ) : (
                <Article entry={selected} done={back} />
              )}
            </section>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function KindChip({ kind }: { kind: ChangelogKind }) {
  return <span className={`cl-kind cl-kind-${kind}`}>{kindLabel[kind]}</span>;
}

function EntryMeta({ entry, long = false }: { entry: ChangelogEntry; long?: boolean }) {
  return (
    <span className="cl-meta">
      <KindChip kind={entry.kind} />
      <time dateTime={entry.publishedAt}>{long ? formatDay(entry.publishedAt) : formatShortDay(entry.publishedAt)}</time>
      {entry.area && <span className="cl-area">{entry.area}</span>}
      {entry.audience === "admin" && <span className="cl-area">Nur Admins</span>}
    </span>
  );
}

function EntryRow({ entry, fresh, onOpen }: { entry: ChangelogEntry; fresh: boolean; onOpen: () => void }) {
  const count = entry.steps?.length ?? 0;
  return (
    <button type="button" className={`cl-row${fresh ? " is-new" : ""}`} data-entry={entry.id} onClick={onOpen}>
      <EntryThumb entry={entry} />
      <span className="cl-row-body">
        <EntryMeta entry={entry} />
        <span className="cl-row-title">
          {fresh && (
            <>
              <i className="cl-new-dot" aria-hidden="true" />
              <span className="cl-sr">Neu: </span>
            </>
          )}
          {entry.title}
        </span>
        <span className="cl-row-summary">{entry.summary}</span>
      </span>
      <span className="cl-row-aside">
        {count ? <Images size={14} /> : <AlignLeft size={14} />}
        {count ? `${count} ${count === 1 ? "Bild" : "Bilder"}` : "Text"}
        <ChevronRight size={16} className="cl-row-chevron" />
      </span>
    </button>
  );
}

function EntryThumb({ entry }: { entry: ChangelogEntry }) {
  const step = entry.steps?.[0];
  if (!step) {
    const Icon = kindIcon[entry.kind];
    return (
      <span className={`cl-thumb cl-thumb-${entry.kind}`} aria-hidden="true">
        <Icon size={20} strokeWidth={1.8} />
      </span>
    );
  }
  const focus = focusPoint(entry);
  return (
    <span className="cl-thumb has-image" aria-hidden="true">
      <img
        src={step.image}
        alt=""
        loading="lazy"
        decoding="async"
        style={{ transformOrigin: `${focus.x * 100}% ${focus.y * 100}%`, "--zoom": focus.zoom } as CSSProperties}
      />
    </span>
  );
}

function Story({
  entry,
  steps,
  done,
  escapeRef,
  arrowRef,
}: {
  entry: ChangelogEntry;
  steps: ChangelogStep[];
  done: () => void;
  escapeRef: RefObject<Escape | null>;
  arrowRef: RefObject<((direction: 1 | -1) => void) | null>;
}) {
  const [index, setIndex] = useState(0);
  const [focus, setFocus] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const step = steps[index];
  const last = index === steps.length - 1;
  const annotations = step.annotations ?? [];

  const go = (next: number) => {
    if (next < 0 || next >= steps.length) return;
    setIndex(next);
    setFocus(null);
  };
  arrowRef.current = (direction) => go(index + direction);
  escapeRef.current = () => {
    if (!zoomed) return false;
    setZoomed(false);
    return true;
  };
  useEffect(
    () => () => {
      arrowRef.current = null;
      escapeRef.current = null;
    },
    [arrowRef, escapeRef],
  );
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([item]) => setFrameWidth(item.contentRect.width));
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div className="cl-story">
        <div className="cl-story-main">
          <div className="cl-stage" style={{ "--ratio": `${step.width} / ${step.height}` } as CSSProperties}>
            <div className="cl-frame" ref={frameRef}>
              {steps.map((item, i) => (
                <StepLayer
                  key={item.image}
                  step={item}
                  state={i < index ? "past" : i > index ? "future" : "active"}
                  unit={frameWidth ? item.width / frameWidth : 1}
                  weight={frameWidth ? Math.min(1, Math.max(0.55, frameWidth / 760)) : 1}
                  focus={i === index ? focus : null}
                  setFocus={setFocus}
                />
              ))}
              <button type="button" className="cl-zoom" aria-label="Bild vergrößern" onClick={() => setZoomed(true)}>
                <Maximize2 size={15} />
              </button>
            </div>
          </div>
          <div className="cl-caption" aria-live="polite">
            <div key={index} className="cl-caption-inner">
              <span className="cl-step-count">
                Schritt {index + 1} von {steps.length}
              </span>
              <h3>{step.title}</h3>
              {paragraphs(step.text).map((text) => (
                <p key={text}>{text}</p>
              ))}
            </div>
          </div>
        </div>
        <aside className="cl-rail" aria-label="Erklärungen">
          <p className="cl-rail-summary">{entry.summary}</p>
          {annotations.length > 0 && (
            <div className="cl-rail-block" key={index}>
              <h4>Im Bild</h4>
              <ol className="cl-callouts">
                {annotations.map((annotation, i) => (
                  <li
                    key={i}
                    className={focus === i ? "is-focused" : undefined}
                    style={{ "--i": i } as CSSProperties}
                    onMouseEnter={() => setFocus(i)}
                    onMouseLeave={() => setFocus(null)}
                  >
                    <span className="cl-num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div>
                      <strong>{annotation.label}</strong>
                      {annotation.text && <p>{annotation.text}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {entry.sections?.map((section) => (
            <Section key={section.title} section={section} compact />
          ))}
        </aside>
      </div>
      <footer className="cl-footer">
        <div className="cl-steps" role="tablist" aria-label="Schritte">
          {steps.length > 1 &&
            steps.map((item, i) => (
              <button
                key={item.image}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Schritt ${i + 1}: ${item.title}`}
                className={`cl-step-thumb${i === index ? " is-active" : ""}${i < index ? " is-done" : ""}`}
                onClick={() => go(i)}
              >
                <img src={item.image} alt="" decoding="async" />
                <span>{i < index ? <Check size={10} strokeWidth={3} /> : i + 1}</span>
              </button>
            ))}
        </div>
        <div className="cl-nav">
          {steps.length > 1 && (
            <button type="button" className="secondary" disabled={index === 0} onClick={() => go(index - 1)}>
              <ArrowLeft size={14} />
              Zurück
            </button>
          )}
          <button type="button" className="primary" onClick={() => (last ? done() : go(index + 1))}>
            {last ? "Fertig" : "Weiter"}
            {last ? <Check size={14} /> : <ArrowRight size={14} />}
          </button>
        </div>
      </footer>
      {zoomed && (
        <div className="cl-zoom-view" role="presentation" onClick={() => setZoomed(false)}>
          <div className="cl-zoom-frame" style={{ "--ratio": `${step.width} / ${step.height}` } as CSSProperties}>
            <StepLayer step={step} state="active" unit={step.width / Math.min(window.innerWidth - 80, step.width)} focus={null} setFocus={() => {}} />
          </div>
          <button type="button" className="cl-zoom-close" aria-label="Vergrößerung schließen" onClick={() => setZoomed(false)}>
            <X size={18} />
          </button>
        </div>
      )}
    </>
  );
}

function StepLayer({
  step,
  state,
  unit,
  weight = 1,
  focus,
  setFocus,
}: {
  step: ChangelogStep;
  state: "past" | "active" | "future";
  /** Image pixels per screen pixel, so strokes keep their on-screen width. */
  unit: number;
  /** Thinner strokes on small images. */
  weight?: number;
  focus: number | null;
  setFocus: (index: number | null) => void;
}) {
  const id = useId();
  const annotations = step.annotations ?? [];
  const active = state === "active";
  return (
    <figure className={`cl-layer is-${state}${focus !== null ? " has-focus" : ""}`} aria-hidden={!active || undefined}>
      <img src={step.image} alt={step.alt} width={step.width} height={step.height} decoding="async" draggable={false} />
      {annotations.length > 0 && (
        <svg className="cl-overlay" viewBox={`0 0 ${step.width} ${step.height}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={5 * unit} />
            </filter>
            <mask id={`${id}-mask`}>
              <rect width={step.width} height={step.height} fill="white" />
              <g filter={`url(#${id}-soft)`}>
                {annotations.map((annotation, i) => (
                  <Shape key={i} annotation={annotation} step={step} unit={unit} fill="black" />
                ))}
              </g>
            </mask>
          </defs>
          <rect className="cl-dim" width={step.width} height={step.height} mask={`url(#${id}-mask)`} />
          {annotations.map((annotation, i) => (
            <g key={i} className={`cl-mark${focus === i ? " is-focused" : ""}`} style={{ "--delay": `${i * 140}ms` } as CSSProperties}>
              <Shape annotation={annotation} step={step} unit={unit} className="cl-shape-halo" strokeWidth={7 * weight * unit} />
              <Shape annotation={annotation} step={step} unit={unit} className="cl-shape" strokeWidth={2.5 * weight * unit} />
            </g>
          ))}
        </svg>
      )}
      {annotations.map((annotation, i) => {
        const position = markerPosition(annotation);
        return (
          <button
            key={i}
            type="button"
            className={`cl-marker${focus === i ? " is-focused" : ""}`}
            style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%`, "--delay": `${i * 140}ms` } as CSSProperties}
            tabIndex={active ? 0 : -1}
            aria-label={`${i + 1}: ${annotation.label}`}
            onMouseEnter={() => setFocus(i)}
            onMouseLeave={() => setFocus(null)}
            onFocus={() => setFocus(i)}
            onBlur={() => setFocus(null)}
          >
            {i + 1}
          </button>
        );
      })}
    </figure>
  );
}

function Shape({
  annotation,
  step,
  unit,
  ...props
}: {
  annotation: ChangelogAnnotation;
  step: ChangelogStep;
  unit: number;
  className?: string;
  fill?: string;
  strokeWidth?: number;
}) {
  const x = annotation.x * step.width;
  const y = annotation.y * step.height;
  const w = annotation.w * step.width;
  const h = annotation.h * step.height;
  if (annotation.shape === "circle")
    return <ellipse cx={x + w / 2} cy={y + h / 2} rx={w / 2} ry={h / 2} pathLength={1} {...props} />;
  const radius = Math.min(12 * unit, w / 2, h / 2);
  return <rect x={x} y={y} width={w} height={h} rx={radius} pathLength={1} {...props} />;
}

function Section({ section, compact = false }: { section: ChangelogSection; compact?: boolean }) {
  const tone = section.tone ?? "default";
  const Icon = tone === "tip" ? Lightbulb : tone === "note" ? Info : null;
  return (
    <section className={`cl-section cl-tone-${tone}${compact ? " is-compact" : ""}`}>
      <h4>
        {Icon && <Icon size={15} />}
        {section.title}
      </h4>
      {section.text && paragraphs(section.text).map((text) => <p key={text}>{text}</p>)}
      {section.items && (
        <ul>
          {section.items.map((item) => (
            <li key={item}>
              <Check size={13} strokeWidth={2.4} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Article({ entry, done }: { entry: ChangelogEntry; done: () => void }) {
  return (
    <>
      <div className="cl-article">
        <p className="cl-lead">{entry.summary}</p>
        {entry.sections?.map((section, index) => (
          <div key={section.title} className="cl-article-part" style={{ "--i": index } as CSSProperties}>
            <Section section={section} />
          </div>
        ))}
      </div>
      <footer className="cl-footer">
        <span className="cl-footer-note">Keine sichtbare Änderung – deshalb ohne Bilder.</span>
        <div className="cl-nav">
          <button type="button" className="primary" onClick={done}>
            Fertig
            <Check size={14} />
          </button>
        </div>
      </footer>
    </>
  );
}
