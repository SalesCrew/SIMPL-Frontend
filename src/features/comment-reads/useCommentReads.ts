import { useEffect, useMemo, useRef, useState } from "react";
import { demoMode } from "../../data";
import type { Comment } from "../../types";
import { latestCommentAt, mergeReads, needsStamp, unreadCommentCards, COMMENT_READS_START, type CommentReads } from "./model";
import { defaultReads, type ReadsDeps } from "./store";

type Owned = { userId: string; values: CommentReads };
const none: ReadonlySet<string> = new Set();

/**
 * Blue dot for unread comments. Opening a card stamps every comment on it that
 * exists at that moment as read, for the signed-in person only. Until the stamps
 * have loaded, no dots are shown rather than a dot on every card.
 */
export function useCommentReads(
  userId: string | null,
  comments: readonly Comment[] | undefined,
  openCardId: string | null,
  deps: ReadsDeps = defaultReads(),
): ReadonlySet<string> {
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const [loaded, setLoaded] = useState<Owned | null>(null);
  const [local, setLocal] = useState<Owned | null>(null);

  // Load once per account and again when the tab comes back, so a card read on
  // another device loses its dot here too.
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const load = () =>
      depsRef.current.load(userId).then(
        (values) => alive && setLoaded({ userId, values }),
        () => {
          // Keep what is shown; the next visit or tab switch tries again.
        },
      );
    void load();
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId]);

  const own = (value: Owned | null) => (value && value.userId === userId ? value.values : null);
  const loadedValues = own(loaded);
  const localValues = own(local);
  const reads = useMemo(
    () => (loadedValues ? mergeReads(loadedValues, localValues || {}) : null),
    [loadedValues, localValues],
  );
  const readsRef = useRef<CommentReads>({});
  readsRef.current = reads || localValues || {};

  // Opening a card, and any comment that arrives while it is open, moves the stamp forward.
  const latest = userId && openCardId && comments ? latestCommentAt(comments, openCardId) : null;
  useEffect(() => {
    if (!userId || !openCardId || !needsStamp(readsRef.current, openCardId, latest)) return;
    setLocal((value) => ({
      userId,
      values: mergeReads(value?.userId === userId ? value.values : {}, { [openCardId]: latest }),
    }));
    void depsRef.current.save(userId, openCardId, latest).catch(() => {
      // Shown as read on this device; the stamp is written again the next time the card opens.
    });
  }, [userId, openCardId, latest]);

  return useMemo(
    () => (userId && reads && comments ? unreadCommentCards(comments, reads, userId, demoMode ? null : COMMENT_READS_START) : none),
    [userId, reads, comments],
  );
}
