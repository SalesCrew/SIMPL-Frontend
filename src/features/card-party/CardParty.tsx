import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { PARTY_CARD } from "./milestone";
import { SCENES } from "./scenes";
import { shredInterface } from "./shred";
import { SHOW } from "./show";
import { Boom, Figure, Photo, PHOTOS, SHEETS } from "./sprites";
import "./card-party.css";

export { preloadCast } from "./sprites";

const calmMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
type Click = { id: number; x: number; y: number };

export default function CardParty({ name, cardTitle, onDone }: { name: string; cardTitle: string; onDone: () => void }): ReactNode {
  const [calm] = useState(calmMotion);
  const [act, setAct] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [clicks, setClicks] = useState<Click[]>([]);
  const shreds = useRef<ReturnType<typeof shredInterface> | null>(null);
  const firstName = name.trim().split(/\s+/)[0] || "Hey";
  const { scene } = SHOW[Math.min(act, SHOW.length - 1)];
  const Scene = SCENES[scene];

  useLayoutEffect(() => {
    const shell = document.querySelector<HTMLElement>("#root .app-shell");
    if (calm || !shell) return;
    try {
      shreds.current = shredInterface(shell);
    } catch {
      shreds.current = null; // The party also works in front of an interface that stayed in one piece.
    }
    return () => shreds.current?.remove();
  }, [calm]);

  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    if (shreds.current) void shreds.current.repair().then(onDone, onDone);
    else window.setTimeout(onDone, 180);
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;

  useEffect(() => {
    if (calm || leaving) return;
    const timer = window.setTimeout(() => (act + 1 < SHOW.length ? setAct(act + 1) : leaveRef.current()), SHOW[act].ms);
    return () => window.clearTimeout(timer);
  }, [act, calm, leaving]);

  const mood = `${calm ? " cp-calm" : ""}${leaving ? " cp-leaving" : ""}`;
  return (
    <DialogPrimitive.Root open>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={`cp-stage cp-${calm ? "disco" : scene}${mood}`}>
          <div className="cp-rays" />
        </DialogPrimitive.Overlay>
        <DialogPrimitive.Content
          className={`cp-scene${mood}`}
          tabIndex={-1}
          onEscapeKeyDown={(event) => {
            event.preventDefault();
            leave();
          }}
          onInteractOutside={(event) => event.preventDefault()}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus({ preventScroll: true });
          }}
          onPointerDown={(event) => {
            // Clicking is never needed, but it must not feel dead either.
            if (calm || leaving || scene === "silence") return;
            const click = { id: event.timeStamp, x: event.clientX, y: event.clientY };
            setClicks((all) => [...all.slice(-4), click]);
          }}
        >
          <DialogPrimitive.Title className="cp-hidden">{firstName}, du hast Karte {PARTY_CARD} in Development angelegt.</DialogPrimitive.Title>
          <DialogPrimitive.Description className="cp-hidden">
            {calm ? "Zur Feier gibt es ein Hundefoto." : "Eine kurze Feier mit tanzenden Katzen. Danach erscheint das Taskboard von selbst wieder."}
          </DialogPrimitive.Description>

          {calm ? (
            <div className="cp-poster">
              <p className="cp-number" aria-hidden="true">{[..."500"].map((digit, index) => <span key={index}><i>{digit}</i></span>)}</p>
              <p className="cp-label">{firstName}, du hast Karte {PARTY_CARD} angelegt!</p>
              <div className="cp-poster-cast" aria-hidden="true">
                <Figure sheet={SHEETS.orange} /><Photo src={PHOTOS.dog} title="POV: Kilian liest deine Karte" /><Figure sheet={SHEETS.tuxedo} />
              </div>
              <button type="button" className="cp-exit cp-exit-main" onClick={leave}>Zurück zum Board</button>
            </div>
          ) : (
            <>
              {!leaving && (
                <div className={`cp-act cp-act-${scene}`} key={scene} aria-hidden="true">
                  <Scene firstName={firstName} cardTitle={cardTitle} />
                </div>
              )}
              {clicks.map(({ id, x, y }) => <Boom key={id} size={34} style={{ left: x, top: y }} />)}
              {!leaving && <button type="button" className="cp-exit" onPointerDown={(event) => event.stopPropagation()} onClick={leave}>Überspringen</button>}
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
