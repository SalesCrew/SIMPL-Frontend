import { demoMode, supabase } from "../../data";
import type { BoardState } from "../../types";

export const PARTY_CARD = 500;
const PARTY_WORKSPACE = "development";
/** The loaded board can lag behind colleagues, so it only decides whether asking the server is worth it. */
const ASK_WITHIN = 50;

type CountedBoard = Pick<BoardState, "cards" | "workspaces">;
type LoadCardIdAt = (workspaceId: string, number: number) => Promise<string | null>;

/** Cheap local check: every card counts, including archived ones, never deleted ones. */
export function nearMilestone(state: CountedBoard, workspaceId: string) {
  const workspace = state.workspaces.find((candidate) => candidate.id === workspaceId);
  if (workspace?.name.trim().toLowerCase() !== PARTY_WORKSPACE) return false;
  const count = state.cards.filter((card) => card.workspace_id === workspaceId && !card.deleted_at).length;
  return Math.abs(count - PARTY_CARD) <= ASK_WITHIN;
}

/** The n-th card by creation time. Two people creating at once still yield exactly one 500th card. */
const loadCardIdAt: LoadCardIdAt = async (workspaceId, number) => {
  const { data, error } = await supabase!
    .from("cards")
    .select("id")
    .eq("workspace_id", workspaceId)
    .order("created_at")
    .order("id")
    .range(number - 1, number - 1);
  if (error) throw error;
  return data[0]?.id ?? null;
};

export async function isMilestoneCard(
  state: CountedBoard,
  workspaceId: string,
  cardId: string,
  load: LoadCardIdAt = loadCardIdAt,
) {
  if (!nearMilestone(state, workspaceId)) return false;
  try {
    return (await load(workspaceId, PARTY_CARD)) === cardId;
  } catch {
    return false; // A missed party must never look like a failed card.
  }
}

/** Local demo only. `?party`: the next new card is the 500th. `?party=now`: play right away. */
export function partyPreview(): "next" | "now" | null {
  if (!demoMode) return null;
  const value = new URLSearchParams(window.location.search).get("party");
  return value === null ? null : value === "now" ? "now" : "next";
}
