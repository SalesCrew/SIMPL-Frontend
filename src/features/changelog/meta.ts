import type { ChangelogAudience, ChangelogMeta } from "./types";

// Only these two required keys are bundled with the app shell; full entries load with the dialog.
const publishedAt = import.meta.glob<string>("./entries/*.json", { eager: true, import: "publishedAt" });
const audience = import.meta.glob<ChangelogAudience>("./entries/*.json", { eager: true, import: "audience" });

export const entryIdFromPath = (path: string) => path.slice(path.lastIndexOf("/") + 1, -".json".length);

export const changelogMeta: ChangelogMeta[] = Object.keys(publishedAt).map((path) => ({
  id: entryIdFromPath(path),
  publishedAt: publishedAt[path],
  audience: audience[path],
}));

export const visibleTo = (admin: boolean) => <T extends { audience: ChangelogAudience }>(entry: T) =>
  admin || entry.audience !== "admin";
