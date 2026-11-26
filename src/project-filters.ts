import type { BoardState, Card } from "./types";
// Stable identities preserve renamed project labels and historical membership.
export const PROJECT_LABEL_IDS = new Set([
  "b8f71d57-9822-5aba-a977-d3dc7ff95655", "ebf05b9e-4ab2-5e5c-a94e-2f988c15ab8e",
  "87b09cf1-2557-4c94-923d-5329fc2db9d6", "8b97b68c-57fa-503f-a92d-a722ccc23626",
  "587b794f-b1ea-53b4-ad2c-3c4cdef36b92", "5df72174-f609-4eeb-a5ea-c3dd585f298e",
  "91984a63-b73b-49f5-b34b-ca4ed773834c", "6f0d718e-e16c-4e0b-a1cb-850ee2d6e3ff",
  "fbaba61f-ec02-47e0-a63c-87740a70f8b1",
]);
export function projectFilters(state: BoardState, archived = false) {
  return [
    ...state.columns.filter(c => c.kind === "project" && (archived || !c.archived_at)).sort((a,b) => a.position-b.position)
      .map(c => ({ id: c.id, name: c.name, color: c.color, archived: !!c.archived_at })),
    ...state.labels.filter(l => PROJECT_LABEL_IDS.has(l.id)).map(l => ({ id: "label:" + l.id,
      name: l.id === "6f0d718e-e16c-4e0b-a1cb-850ee2d6e3ff" && l.name.toUpperCase() === "PULSE" ? "PULSE / MEGA" : l.name,
      color: l.color, archived: false })),
  ];
}
export function matchesProject(card: Pick<Card, "project_id" | "label_ids">, selection: string) {
  return !selection || (selection === "unassigned" ? !card.project_id : selection.startsWith("label:")
    ? card.label_ids.includes(selection.slice(6)) : card.project_id === selection);
}
