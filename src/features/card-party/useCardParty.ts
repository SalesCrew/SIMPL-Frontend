import { useCallback, useEffect, useRef, useState } from "react";
import type { Action } from "../../domain";
import type { BoardState, Profile } from "../../types";
import { isMilestoneCard, partyPreview } from "./milestone";

type Mutate = (action: Action) => Promise<boolean>;

/** Watches successful card creations and raises the party for the person who created card 500. */
export function useCardParty(state: BoardState | null, current: Profile | undefined, mutate: Mutate) {
  const [party, setParty] = useState<{ userId: string; name: string; cardTitle: string } | null>(null);
  const userId = current?.id;
  // The demo runs as Kilian, but the party is written for the colleagues who feed him cards.
  const name = partyPreview() ? "Anna" : current?.name ?? "";
  const latest = useRef({ state, userId });
  latest.current = { state, userId };

  useEffect(() => {
    if (userId && partyPreview() === "now") setParty({ userId, name, cardTitle: "Nur kurz eine Kleinigkeit" });
  }, [userId, name]);

  const mutateWithParty: Mutate = async (action) => {
    const ok = await mutate(action);
    if (ok && userId && action.type === "card.create" && action.id) {
      const { id, title, column_id } = action;
      const board = latest.current.state;
      const workspaceId = board?.columns.find((column) => column.id === column_id)?.workspace_id;
      if (partyPreview()) setParty({ userId, name, cardTitle: title });
      else if (board && workspaceId)
        void isMilestoneCard(board, workspaceId, id).then((hit) => {
          if (hit && latest.current.userId === userId) setParty({ userId, name, cardTitle: title });
        });
    }
    return ok;
  };

  const endParty = useCallback(() => setParty(null), []);
  return { party: party && party.userId === userId ? party : null, endParty, mutate: mutateWithParty };
}
