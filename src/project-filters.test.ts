import { describe, expect, it } from "vitest";
import { createSeed } from "./seed";
import { matchesProject, projectFilters } from "./project-filters";

describe("project label filters", () => {
  it("uses stable label membership across columns and keeps the renamed MEGA history", () => {
    const state = createSeed();
    const id = "6f0d718e-e16c-4e0b-a1cb-850ee2d6e3ff";
    state.labels.push({ id, workspace_id: "salescrew", name: "PULSE", color: "blue" });
    expect(projectFilters(state).find(p => p.id === "label:" + id)?.name).toBe("PULSE / MEGA");
    const card = { ...state.cards[0], project_id: "different", label_ids: [id] };
    expect(matchesProject(card, "label:" + id)).toBe(true);
    expect(matchesProject(card, "different")).toBe(true);
    expect(matchesProject(card, "label:unknown")).toBe(false);
  });
  it("keeps removed columns available only in the archive without rewriting cards", () => {
    const state = createSeed(); const project = state.columns.find(c => c.kind === "project")!;
    project.archived_at = "2026-11-01T00:00:00Z";
    expect(projectFilters(state).some(p => p.id === project.id)).toBe(false);
    expect(projectFilters(state, true).some(p => p.id === project.id)).toBe(true);
  });
});
