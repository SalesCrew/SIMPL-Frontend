import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChangelogIcon } from "../changelog/icons";
import type { FeatureTour } from "./tours";
import "./feature-tour.css";

const keep = (event: Event) => event.preventDefault();

/**
 * One-time step-by-step tour. It cannot be skipped or closed: Escape and clicks outside are
 * ignored, and the only way out is „Alles klar“ on the last step.
 */
export default function FeatureTourDialog({ tour, onDone }: { tour: FeatureTour; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<"next" | "back">("next");
  const contentRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const total = tour.steps.length;
  const step = tour.steps[index];
  const last = index === total - 1;

  // Load every picture up front so each step appears without a gap.
  useEffect(() => {
    for (const { image } of tour.steps) new Image().src = image;
  }, [tour]);

  // "Zurück" disappears on the first step; keep keyboard focus inside the tour.
  useEffect(() => {
    const content = contentRef.current;
    if (content && document.activeElement !== content && !content.contains(document.activeElement)) primaryRef.current?.focus({ preventScroll: true });
  }, [index]);

  const go = (next: number) => {
    if (next < 0 || next >= total) return;
    setDirection(next > index ? "next" : "back");
    setIndex(next);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight" && !last) go(index + 1);
    else if (event.key === "ArrowLeft") go(index - 1);
    else return;
    event.preventDefault();
  };

  return (
    <DialogPrimitive.Root open>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="modal-overlay feature-tour-overlay" />
        <DialogPrimitive.Content
          ref={contentRef}
          className="feature-tour"
          tabIndex={-1}
          onEscapeKeyDown={keep}
          onPointerDownOutside={keep}
          onInteractOutside={keep}
          onOpenAutoFocus={(event) => {
            // Focus the tour itself: arrow keys work right away, Tab reaches the buttons,
            // and no focus ring sits on "Weiter" before anyone has touched the keyboard.
            event.preventDefault();
            contentRef.current?.focus({ preventScroll: true });
          }}
          onKeyDown={onKeyDown}
        >
          <div className="ft-stage">
            {tour.steps.map((item, i) => (
              <img
                key={item.image}
                src={item.image}
                alt={i === index ? item.alt : ""}
                aria-hidden={i !== index}
                className={i === index ? "is-active" : i < index ? "is-before" : undefined}
                draggable={false}
              />
            ))}
          </div>

          <div className="ft-body">
            <div className="ft-eyebrow">
              <span className="ft-eyebrow-label">
                <ChangelogIcon size={13} />
                {tour.label}
              </span>
              <span className="ft-count" aria-live="polite">
                Schritt {index + 1} von {total}
              </span>
            </div>
            <div key={index} className={`ft-copy is-${direction}`}>
              <DialogPrimitive.Title className="ft-title">{step.title}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="ft-text">{step.text}</DialogPrimitive.Description>
            </div>
          </div>

          <footer className="ft-footer">
            <ol className="ft-progress" aria-hidden="true">
              {tour.steps.map((item, i) => (
                <li key={item.image} className={i === index ? "is-active" : i < index ? "is-done" : undefined} />
              ))}
            </ol>
            <div className="ft-nav">
              {index > 0 && (
                <button type="button" className="secondary ft-back" aria-label="Zurück" onClick={() => go(index - 1)}>
                  <ArrowLeft size={14} />
                  <span>Zurück</span>
                </button>
              )}
              <button
                ref={primaryRef}
                type="button"
                className={`primary ft-next${last ? " is-done" : ""}`}
                onClick={() => (last ? onDone() : go(index + 1))}
              >
                {last ? "Alles klar" : "Weiter"}
                {last ? <Check size={14} /> : <ArrowRight size={14} />}
              </button>
            </div>
          </footer>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
