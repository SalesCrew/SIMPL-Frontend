import { lazy, Suspense, useState, type SyntheticEvent } from "react";
import { Tooltip } from "../../components/ui/Tooltip";
import { demoMode } from "../../data";
import { demoCardEntries } from "./demo-links";
import { ChangelogIcon } from "./icons";
import { entryForCard } from "./meta";
import { newSince, readSeen } from "./seen";
import "./changelog-button.css";

const ChangelogDialog = lazy(() => import("./ChangelogDialog"));

// The dialog is portalled, but React still bubbles its events through the card:
// stop them here so clicks inside the changelog never open or drag the card.
const stop = (event: SyntheticEvent) => event.stopPropagation();

/** Megaphone left of the card's avatar when a changelog entry exists for this card. */
export function CardChangelogButton({ cardId, cardTitle, userId, admin }: { cardId: string; cardTitle: string; userId: string; admin: boolean }) {
  const entry = entryForCard(cardId, admin, demoMode ? demoCardEntries : undefined);
  const [since, setSince] = useState<number | null>(null);
  if (!entry) return null;
  return (
    <>
      <Tooltip content="Changelog ansehen">
        <button
          type="button"
          className="card-changelog"
          aria-label={`Changelog zu „${cardTitle}“ ansehen`}
          aria-haspopup="dialog"
          aria-expanded={since !== null}
          onClick={() => setSince(newSince(readSeen(userId)))}
        >
          <ChangelogIcon size={14} />
        </button>
      </Tooltip>
      {since !== null && (
        <span className="card-changelog-portal" onClick={stop} onMouseDown={stop} onTouchStart={stop} onKeyDown={stop}>
          <Suspense fallback={null}>
            <ChangelogDialog admin={admin} newSince={since} initialEntryId={entry.id} onClose={() => setSince(null)} />
          </Suspense>
        </span>
      )}
    </>
  );
}
