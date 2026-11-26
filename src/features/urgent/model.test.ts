import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyDemoAction, restoreFixedBuckets } from "../../domain";
import { DemoCardSessions } from "../../demo-card-sessions";
import { createSeed } from "../../seed";
import { compareUrgency, isUrgentLabel, orderedLabels, urgencyPatch } from "./model";

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2026-11-26T12:00:00Z")); });
afterEach(() => vi.useRealTimers());
const fixture = () => { const state = createSeed(); return { state, actor: state.profiles[0], card: state.cards[0], urgent: state.labels.find(isUrgentLabel)! }; };

describe("Urgent persistence contract", () => {
  it("orders deadlines first with stable activation ties and keeps normal manual order", () => {
    const { card } = fixture();
    const cards = [
      { ...card, id: "normal", position: -20 },
      { ...card, id: "newer", urgent_due_on: "2026-11-27", urgent_marked_at: "2026-11-26T12:00:01Z" },
      { ...card, id: "older", urgent_due_on: "2026-11-27", urgent_marked_at: "2026-11-26T12:00:00Z" },
      { ...card, id: "today", urgent_due_on: "2026-11-26" },
    ];
    expect(cards.sort(compareUrgency).map(c => c.id)).toEqual(["today", "older", "newer", "normal"]);
  });
  it("pins the system identity first while keeping custom-label order unchanged", () => {
    const { state, urgent } = fixture();
    const custom = state.labels.filter(label => !isUrgentLabel(label));
    expect(orderedLabels([custom[2], custom[0], urgent, custom[1]])).toEqual([urgent, custom[2], custom[0], custom[1]]);
    expect(isUrgentLabel({ ...custom[0], name: "Urgent" })).toBe(false);
  });
  it("creates an urgent card and its deadline together for normal workspace members", () => {
    const { state, urgent } = fixture(), actor = state.profiles.find(p => p.role === "mitarbeiter")!;
    const next = applyDemoAction(state, actor, { type: "card.create", id: "urgent-new", title: "Report", column_id: "spark", project_id: "spark", label_ids: ["feature"], urgent_due_on: "2026-11-27" });
    expect(next.cards.find(card => card.id === "urgent-new")).toMatchObject({ urgent_due_on: "2026-11-27", label_ids: [urgent.id, "feature"] });
  });
  it("requires a valid date and the workspace's own system label", () => {
    const { state, card, urgent } = fixture();
    for (const invalid of ["2026-11-25", "2026-11-31", "not-a-date"])
      expect(() => urgencyPatch(card, invalid, state.labels)).toThrow();
    expect(() => urgencyPatch({ ...card, label_ids: [urgent.id] }, null, state.labels)).toThrow(/Deadline/);
    expect(() => urgencyPatch(card, "2026-11-27", [{ ...urgent, workspace_id: "other" }])).toThrow(/Workspace/);
  });
  it("clears only Urgent and preserves custom labels and the imported due date", () => {
    const { state, actor, card, urgent } = fixture();
    card.due_at = "2000-01-01T12:00:00Z";
    let next = applyDemoAction(state, actor, { type: "card.update", id: card.id, patch: { urgent_due_on: "2026-11-27" } });
    next = applyDemoAction(next, actor, { type: "card.update", id: card.id, patch: { urgent_due_on: null } });
    const saved = next.cards.find(c => c.id === card.id)!;
    expect(saved.label_ids).toEqual(card.label_ids);
    expect(saved.label_ids).not.toContain(urgent.id);
    expect(saved.due_at).toBe(card.due_at);
  });
  it("keeps an overdue deadline during unrelated card edits", () => {
    const { state, actor, card, urgent } = fixture();
    card.urgent_due_on = "2026-11-24"; card.label_ids.unshift(urgent.id);
    const next = applyDemoAction(state, actor, { type: "card.update", id: card.id, patch: { title: "Updated title" } });
    expect(next.cards.find(c => c.id === card.id)).toMatchObject({ title: "Updated title", urgent_due_on: "2026-11-24" });
  });
  it("protects the fixed label and reserves its name", () => {
    const { state, actor, urgent } = fixture();
    expect(() => applyDemoAction(state, actor, { type: "label.save", label: { ...urgent, name: "Changed" } })).toThrow(/fest/);
    expect(() => applyDemoAction(state, actor, { type: "label.save", label: { id: "custom", workspace_id: "salescrew", name: " urgent ", color: "green" } })).toThrow(/fest/);
  });
  it("journals and undoes the complete urgency change", () => {
    const { state, actor, card } = fixture(), sessions = new DemoCardSessions();
    sessions.operate(state, actor, "edit", "begin", card.id);
    const changed = sessions.operate(state, actor, "edit", "mutate", card.id, { type: "card.update", id: card.id, patch: { urgent_due_on: "2026-11-27" } });
    expect(changed.receipt.events.some(event => event.field === "urgent_due_on")).toBe(true);
    sessions.operate(changed.state, actor, "edit", "close", card.id);
    const undone = sessions.operate(changed.state, actor, "edit", "undo", card.id);
    const { updated_at: _, ...original } = card;
    expect(undone.state.cards.find(c => c.id === card.id)).toMatchObject(original);
    expect(undone.state.cards.find(c => c.id === card.id)?.urgent_due_on).toBeUndefined();
  });
  it("upgrades old local demos without resetting any original card", () => {
    const { state } = fixture(); state.labels = state.labels.filter(label => !isUrgentLabel(label));
    const prior = structuredClone(state.cards), upgraded = restoreFixedBuckets(state);
    expect(upgraded.cards).toEqual(prior);
    expect(upgraded.labels.filter(isUrgentLabel)).toHaveLength(1);
  });
});
