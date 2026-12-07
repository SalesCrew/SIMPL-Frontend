import type { ChangelogEntry, ChangelogKind } from "./types";

const timeZone = "Europe/Vienna";
const dayFormat = new Intl.DateTimeFormat("de-AT", { day: "numeric", month: "long", year: "numeric", timeZone });
const shortDayFormat = new Intl.DateTimeFormat("de-AT", { day: "numeric", month: "short", timeZone });
const monthFormat = new Intl.DateTimeFormat("de-AT", { month: "long", year: "numeric", timeZone });

export const formatDay = (iso: string) => dayFormat.format(new Date(iso));
export const formatShortDay = (iso: string) => shortDayFormat.format(new Date(iso));
export const formatMonth = (iso: string) => monthFormat.format(new Date(iso));

export const kindLabel: Record<ChangelogKind, string> = {
  feature: "Neue Funktion",
  improvement: "Verbesserung",
  fix: "Behoben",
};

/** Consecutive entries of the same Vienna month, newest first (input must be sorted). */
export function groupByMonth(entries: ChangelogEntry[]) {
  const groups: { month: string; entries: ChangelogEntry[] }[] = [];
  for (const entry of entries) {
    const month = formatMonth(entry.publishedAt);
    const last = groups.at(-1);
    if (last?.month === month) last.entries.push(entry);
    else groups.push({ month, entries: [entry] });
  }
  return groups;
}

/** Centre and zoom of the first marked area, used to crop list thumbnails onto the change. */
export function focusPoint(entry: ChangelogEntry) {
  const annotation = entry.steps?.[0]?.annotations?.[0];
  if (!annotation) return { x: 0.5, y: 0.5, zoom: 1 };
  return {
    x: annotation.x + annotation.w / 2,
    y: annotation.y + annotation.h / 2,
    zoom: Math.min(2.6, Math.max(1.2, 0.5 / Math.max(annotation.w, annotation.h))),
  };
}

/** Where a numbered marker sits: the top-left corner of a box, or the 10:30 point of an ellipse. */
export function markerPosition(annotation: { shape: "box" | "circle"; x: number; y: number; w: number; h: number }) {
  const clamp = (value: number) => Math.min(0.98, Math.max(0.02, value));
  if (annotation.shape === "box") return { x: clamp(annotation.x), y: clamp(annotation.y) };
  const rx = annotation.w / 2;
  const ry = annotation.h / 2;
  return {
    x: clamp(annotation.x + rx - rx * Math.SQRT1_2),
    y: clamp(annotation.y + ry - ry * Math.SQRT1_2),
  };
}

export const paragraphs = (text: string) => text.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
