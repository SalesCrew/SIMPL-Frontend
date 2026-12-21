import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useMemo, useState } from "react";
import { buildPages } from "./pages";
import { StoryPlayer } from "./Player";
import type { WrappedStats } from "./types";
import "./wrapped.css";

/**
 * The year story as a full-screen dialog. On the first viewing (`mustFinish`) there is no close button
 * at all: it is left through „Zurück zum Board“ on the last page; Escape and clicks outside do nothing before that.
 */
export default function Wrapped({ stats, mustFinish = false, onEnd, onClose }: {
  stats: WrappedStats;
  mustFinish?: boolean;
  onEnd?: () => void;
  onClose: () => void;
}) {
  const pages = useMemo(() => buildPages(stats), [stats]);
  const [ended, setEnded] = useState(false);
  const locked = mustFinish && !ended;
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && !locked && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="wr-overlay" />
        <DialogPrimitive.Content
          className="wr-dialog"
          aria-describedby={undefined}
          onEscapeKeyDown={(event) => { if (locked) event.preventDefault(); }}
          onInteractOutside={(event) => { if (locked) event.preventDefault(); }}
        >
          <DialogPrimitive.Title className="wr-sr">SIMPL Wrapped {stats.year}</DialogPrimitive.Title>
          <StoryPlayer
            pages={pages}
            chip="SIMPL"
            title={`${stats.workspace} · ${stats.year}`}
            closable={!mustFinish}
            onEnd={() => { setEnded(true); onEnd?.(); }}
            onClose={onClose}
          />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
