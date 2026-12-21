import { lazy, Suspense, useRef, useState } from "react";
import { Tooltip } from "../../components/ui/Tooltip";
import { canSeeWrapped, wrappedStats } from "./source";
import "./wrapped-button.css";

const Wrapped = lazy(() => import("./Wrapped"));

/** Opens the year story from the header. Only rendered for people who may see it. */
export function WrappedButton({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    // The dialog unmounts on close, so hand focus back to the button ourselves.
    requestAnimationFrame(() => button.current?.focus({ preventScroll: true }));
  };
  if (!wrappedStats || !canSeeWrapped(userId)) return null;
  const year = String(wrappedStats.year).slice(2);
  return (
    <>
      <Tooltip content={`Euer Jahr ${wrappedStats.year} in Karten`}>
        <button ref={button} type="button" className="wrapped-button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          <span>Wrapped</span>
          <b>{year}</b>
        </button>
      </Tooltip>
      {open && (
        <Suspense fallback={null}>
          <Wrapped stats={wrappedStats} onClose={close} />
        </Suspense>
      )}
    </>
  );
}
