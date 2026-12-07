/** Per-device "last seen" marker for the changelog, stored as the newest publishedAt a user opened. */
const storageKey = (userId: string) => `simpl.changelog.seen.${userId}`;

/** Without a marker, only changes from the last two weeks count as new. */
export const FIRST_VISIT_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

export function readSeen(userId: string, storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage) {
  try {
    const value = storage?.getItem(storageKey(userId));
    return value && Number.isFinite(Date.parse(value)) ? value : null;
  } catch {
    return null;
  }
}

export function writeSeen(userId: string, publishedAt: string, storage: Pick<Storage, "setItem"> | undefined = globalThis.localStorage) {
  try {
    storage?.setItem(storageKey(userId), publishedAt);
  } catch {
    // Private mode or full storage: the dot simply comes back next time.
  }
}

/** Entries published after this instant are new for the user. */
export const newSince = (seen: string | null, now = Date.now()) =>
  seen ? Date.parse(seen) : now - FIRST_VISIT_WINDOW_MS;

export const isNew = (entry: { publishedAt: string }, since: number) => Date.parse(entry.publishedAt) > since;

export const latestPublishedAt = (entries: { publishedAt: string }[]) =>
  entries.reduce<string | null>(
    (latest, entry) => (!latest || Date.parse(entry.publishedAt) > Date.parse(latest) ? entry.publishedAt : latest),
    null,
  );
