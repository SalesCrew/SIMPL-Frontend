import { entryIdFromPath } from "./meta";
import type { ChangelogEntry } from "./types";

const modules = import.meta.glob<ChangelogEntry>("./entries/*.json", { eager: true, import: "default" });

export const byNewest = (a: { publishedAt: string }, b: { publishedAt: string }) =>
  Date.parse(b.publishedAt) - Date.parse(a.publishedAt);

export const changelogEntries: ChangelogEntry[] = Object.entries(modules)
  .map(([path, entry]) => ({ ...entry, id: entryIdFromPath(path) }))
  .sort(byNewest);
