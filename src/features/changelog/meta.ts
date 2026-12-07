import type { ChangelogAudience, ChangelogMeta } from "./types";

// Only these small required keys are bundled with the app shell; full entries load with the dialog.
const publishedAt = import.meta.glob<string>("./entries/*.json", { eager: true, import: "publishedAt" });
const audience = import.meta.glob<ChangelogAudience>("./entries/*.json", { eager: true, import: "audience" });
const cardId = import.meta.glob<string | null>("./entries/*.json", { eager: true, import: "cardId" });

export const entryIdFromPath = (path: string) => path.slice(path.lastIndexOf("/") + 1, -".json".length);

export const changelogMeta: ChangelogMeta[] = Object.keys(publishedAt).map((path) => ({
  id: entryIdFromPath(path),
  publishedAt: publishedAt[path],
  audience: audience[path],
  cardId: cardId[path] ?? null,
}));

export const visibleTo = (admin: boolean) => <T extends { audience: ChangelogAudience }>(entry: T) =>
  admin || entry.audience !== "admin";

/** Newest entry written for a card, if the viewer may see it. `links` maps extra card ids to entry ids (demo only). */
export function entryForCard(
  id: string,
  admin: boolean,
  links: Record<string, string> = {},
  meta: ChangelogMeta[] = changelogMeta,
): ChangelogMeta | undefined {
  return meta
    .filter((entry) => (entry.cardId === id || links[id] === entry.id) && visibleTo(admin)(entry))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))[0];
}
