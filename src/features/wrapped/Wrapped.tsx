import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useMemo } from "react";
import { buildPages } from "./pages";
import { StoryPlayer } from "./Player";
import type { WrappedStats } from "./types";
import "./wrapped.css";

export default function Wrapped({ stats, onClose }: { stats: WrappedStats; onClose: () => void }) {
  const pages = useMemo(() => buildPages(stats), [stats]);
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="wr-overlay" />
        <DialogPrimitive.Content className="wr-dialog" aria-describedby={undefined}>
          <DialogPrimitive.Title className="wr-sr">SIMPL Wrapped {stats.year}</DialogPrimitive.Title>
          <StoryPlayer pages={pages} chip="SIMPL" title={`${stats.workspace} · ${stats.year}`} onClose={onClose} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
