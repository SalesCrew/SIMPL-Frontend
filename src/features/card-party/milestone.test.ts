import { describe, expect, it, vi } from "vitest";
import type { Card, Workspace } from "../../types";
import { isMilestoneCard, nearMilestone, PARTY_CARD } from "./milestone";

const card = (index: number, patch: Partial<Card> = {}) => ({ id: `c${index}`, workspace_id: "dev", ...patch }) as Card;
const board = (count: number, patch: Partial<Card> = {}) => ({
  workspaces: [{ id: "dev", name: "Development" }, { id: "office", name: "Office" }] as Workspace[],
  cards: Array.from({ length: count }, (_, index) => card(index, patch)),
});

describe("card 500 party", () => {
  it("counts archived cards, but neither deleted cards nor other workspaces", () => {
    expect(nearMilestone(board(PARTY_CARD, { archived_at: "2026-12-01" }), "dev")).toBe(true);
    expect(nearMilestone(board(PARTY_CARD, { deleted_at: "2026-12-01" }), "dev")).toBe(false);
    expect(nearMilestone(board(PARTY_CARD, { workspace_id: "office" }), "office")).toBe(false);
    expect(nearMilestone(board(PARTY_CARD, { workspace_id: "office" }), "dev")).toBe(false);
  });

  it("does not ask the server while the milestone is far away", async () => {
    const load = vi.fn(async () => "new");
    expect(await isMilestoneCard(board(343), "dev", "new", load)).toBe(false);
    expect(await isMilestoneCard(board(900), "dev", "new", load)).toBe(false);
    expect(load).not.toHaveBeenCalled();
  });

  it("fires only for the card that really is number 500, even on a stale board", async () => {
    const load = vi.fn(async () => "mine");
    expect(await isMilestoneCard(board(497), "dev", "mine", load)).toBe(true);
    expect(await isMilestoneCard(board(497), "dev", "colleague", load)).toBe(false);
    expect(load).toHaveBeenCalledWith("dev", PARTY_CARD);
  });

  it("stays silent when fewer cards exist or the lookup fails", async () => {
    expect(await isMilestoneCard(board(499), "dev", "mine", async () => null)).toBe(false);
    expect(await isMilestoneCard(board(499), "dev", "mine", async () => { throw new Error("offline"); })).toBe(false);
  });
});
