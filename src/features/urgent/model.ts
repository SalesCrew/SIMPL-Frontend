import type { Card, Label } from "../../types";
import { parseDay, viennaToday } from "./deadline";

export const isUrgentLabel = (label: Label) => label.system_key === "urgent";
export function orderedLabels(labels: readonly Label[]): Label[] {
  return [...labels.filter(isUrgentLabel), ...labels.filter(label => !isUrgentLabel(label))];
}
export function urgencyPatch(card: Pick<Card, "workspace_id" | "label_ids" | "urgent_due_on" | "urgent_marked_at">, deadline: string | null, labels: readonly Label[], today = viennaToday()) {
  const urgent = labels.find(label => isUrgentLabel(label) && (!label.workspace_id || label.workspace_id === card.workspace_id));
  if (deadline !== null && (parseDay(deadline) !== deadline || deadline < today && deadline !== card.urgent_due_on))
    throw new Error("Die Urgent Deadline muss heute oder in der Zukunft liegen.");
  if (deadline === null && urgent && card.label_ids.includes(urgent.id) && !card.urgent_due_on) throw new Error("Für Urgent ist eine Deadline erforderlich.");
  if (deadline && !urgent) throw new Error("Das Urgent-Label fehlt. Bitte Workspace neu laden.");
  return { urgent_marked_at: deadline ? card.urgent_marked_at || new Date().toISOString() : null, urgent_due_on: deadline, label_ids: urgent ? [...(deadline ? [urgent.id] : []), ...card.label_ids.filter(id => id !== urgent.id)] : card.label_ids };
}

/** Urgent stays in its own column. Equal deadlines keep activation order; normal cards keep manual order. */
export function compareUrgency(a: Card, b: Card) {
  if (!!a.urgent_due_on !== !!b.urgent_due_on) return a.urgent_due_on ? -1 : 1;
  if (a.urgent_due_on && b.urgent_due_on) return a.urgent_due_on.localeCompare(b.urgent_due_on)
    || (a.urgent_marked_at || a.created_at).localeCompare(b.urgent_marked_at || b.created_at)
    || a.id.localeCompare(b.id);
  return a.position - b.position || a.id.localeCompare(b.id);
}
